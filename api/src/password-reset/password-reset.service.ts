import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable, Logger } from '@nestjs/common';
import { Outbox } from '@nestjs/outbox';
import { MAX_OTP_FAILURES } from '../authentication/auth.constants.js';
import { AuthAttemptsStore } from '../authentication/stores/auth-attempts.store.js';
import { SessionStore } from '../authentication/stores/session.store.js';
import { PasswordHasher } from '../common/crypto/password-hasher.service.js';
import { TokenService } from '../common/crypto/token.service.js';
import { ConcurrentUpdateError } from '../common/errors/concurrent-update.error.js';
import { PasswordsDoNotMatchError } from '../employee/employee.errors.js';
import { EmployeeService } from '../employee/employee.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { MailService } from '../mail/mail.service.js';
import { InvalidOtpError } from '../mfa/mfa.errors.js';
import { MfaService } from '../mfa/mfa.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PasswordResetConfirmDto } from './dto/password-reset-confirm.dto.js';
import { PasswordResetRequestDto } from './dto/password-reset-request.dto.js';
import { PasswordResetTokenDto } from './dto/password-reset-token.dto.js';
import { MAX_REQ_PER_HOUR, MAX_REQ_PER_MIN, MAX_RESET_ATTEMPTS } from './password-reset.constants.js';
import { ResetTokenInvalidError } from './password-reset.errors.js';
import { PasswordResetRepository } from './password-reset.repository.js';
import { PasswordResetStore } from './stores/password-reset.store.js';

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name)
  constructor(
    private readonly outbox: Outbox<Prisma.TransactionClient>,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>,
    private readonly employeeService: EmployeeService,
    private readonly mfaService: MfaService,
    private readonly tokenService: TokenService,
    private readonly passwordResetRepo: PasswordResetRepository,
    private readonly mailService: MailService,
    private readonly passwordHasher: PasswordHasher,
    private readonly sessionStore: SessionStore,
    private readonly authAttempts: AuthAttemptsStore,
    private readonly passwordResetStore: PasswordResetStore,
  ) { }

  private readonly PASSWORD_RESET_TOKEN_MINUTES = 15
  private readonly PASSWORD_RESET_TOKEN_DURATION = this.PASSWORD_RESET_TOKEN_MINUTES * 60 * 1000
  private acceptUrl(rawToken: string) {
    return `http://localhost:3000/password/reset#token=${rawToken}`
  }
  async requestPasswordReset(resetDto: PasswordResetRequestDto) {
    const { lastMinute, lastHour } = await this.passwordResetStore.registerRequest(resetDto.employeeNumber)
    // Silent returns below are deliberate (the caller can't tell whether the number exists),
    // so these log lines are the only record of what happened.
    if (lastMinute > MAX_REQ_PER_MIN || lastHour > MAX_REQ_PER_HOUR) {
      this.logger.warn('Password reset request throttled', { employeeNumber: resetDto.employeeNumber })
      return
    }
    // look up employee by number
    await this.txHost.withTransaction(
      async () => {
        const employeeRecord = await this.employeeService.findPasswordResettable(resetDto.employeeNumber)
        if (!employeeRecord) {
          this.logger.log('Password reset requested for unknown or non-resettable employee number', {
            employeeNumber: resetDto.employeeNumber,
          })
          return
        }
        await this.outbox.add(this.txHost.tx, {
          topic: 'password-reset.requested',
          key: employeeRecord.id,
          payload: {
            employeeId: employeeRecord.id
          },
        });
      }
    )
    this.outbox.notify();
  }
  async issuePasswordResetToken(msg: { employeeId: string }) {
    await this.employeeService.lockForShare(msg.employeeId)
    const employeeRecord = await this.employeeService.findActiveByEmployeeId(msg.employeeId)

    if (!employeeRecord || !employeeRecord.primaryEmail) {
      this.logger.log('Password reset email not sent: no active employee with an email', { employeeId: msg.employeeId })
      return
    }

    await this.passwordResetRepo.revokeActive(employeeRecord.id)

    const rawToken = this.tokenService.generate();
    await this.passwordResetRepo.createToken(msg.employeeId, employeeRecord.primaryEmail, this.tokenService.digest(rawToken), new Date(Date.now() + this.PASSWORD_RESET_TOKEN_DURATION))

    await this.mailService.sendPasswordReset(
      employeeRecord.primaryEmail,
      this.acceptUrl(rawToken),
      this.PASSWORD_RESET_TOKEN_MINUTES,
    )
  }

  async validate(passwordResetTokenDto: PasswordResetTokenDto) {
    const token = await this.passwordResetRepo.findActive(this.tokenService.digest(passwordResetTokenDto.resetToken))

    if (!token) {
      throw new ResetTokenInvalidError()
    }

    return { valid: true }
  }

  async confirm(passwordResetConfirmDto: PasswordResetConfirmDto) {
    if (passwordResetConfirmDto.rawPassword !== passwordResetConfirmDto.retypedPassword) {
      throw new PasswordsDoNotMatchError()
    }

    const tokenHash = this.tokenService.digest(passwordResetConfirmDto.resetToken)
    const resetTokenRecord = await this.passwordResetRepo.findActive(tokenHash)

    if (!resetTokenRecord) {
      throw new ResetTokenInvalidError()
    }

    const attempts = await this.passwordResetStore.registerAttempt(tokenHash, Math.floor((resetTokenRecord.expiresAt.getTime() - Date.now()) / 1000))

    if (attempts > MAX_RESET_ATTEMPTS) {
      if (attempts === MAX_RESET_ATTEMPTS + 1) {
        this.logger.warn('Reset token revoked: too many attempts', { employeeId: resetTokenRecord.employeeId })
      }
      await this.passwordResetRepo.revokeActive(resetTokenRecord.employeeId)    // destroy what's being guessed
      throw new InvalidOtpError()
    }

    if (await this.authAttempts.otpFailures(resetTokenRecord.employeeId) >= MAX_OTP_FAILURES) {
      throw new InvalidOtpError()
    }

    const passwordHash = await this.passwordHasher.hash(passwordResetConfirmDto.rawPassword)

    await this.txHost.withTransaction(async () => {
      const valid = await this.mfaService.verifyAndClaim(resetTokenRecord.employeeId, passwordResetConfirmDto.totp)

      if (!valid) {
        const otpFailures = await this.authAttempts.registerOtpFailure(resetTokenRecord.employeeId)
        if (otpFailures === MAX_OTP_FAILURES) {
          this.logger.warn('OTP locked: too many failed codes', { employeeId: resetTokenRecord.employeeId })
        }
        throw new InvalidOtpError()
      }

      // Consume password reset token
      const isMatched = await this.passwordResetRepo.consumeByHash(tokenHash)
      if (!isMatched) throw new ResetTokenInvalidError()

      // Save new password
      const isSaved = await this.employeeService.saveNewPassword(resetTokenRecord.employeeId, passwordHash)
      if (!isSaved) {
        throw new ConcurrentUpdateError()
      }

      await this.outbox.add(this.txHost.tx, {
        topic: 'password-reset.success',
        key: resetTokenRecord.employeeId,
        payload: {
          email: resetTokenRecord.sentToEmail,
        },
      });

      // Delete all sessions
      await this.sessionStore.revokeAll(resetTokenRecord.employeeId)
    })

    this.outbox.notify();

  }

  async confirmResetSuccess(msg: { email: string }) {
    await this.mailService.sendPasswordResetSuccess(msg.email)
  }

  async revokeAllActiveTokens(employeeId: string) {
    return await this.passwordResetRepo.revokeActive(employeeId)
  }
}
