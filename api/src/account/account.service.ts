import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable, Logger } from '@nestjs/common';
import { Outbox } from '@nestjs/outbox';
import { MAX_OTP_FAILURES, MAX_STEP_UP_FAILURES } from '../authentication/auth.constants.js';
import { SessionInvalidError } from '../authentication/auth.errors.js';
import { AuthAttemptsStore } from '../authentication/stores/auth-attempts.store.js';
import { SessionStore } from '../authentication/stores/session.store.js';
import { PasswordHasher } from '../common/crypto/password-hasher.service.js';
import { ConcurrentUpdateError } from '../common/errors/concurrent-update.error.js';
import { PasswordsDoNotMatchError } from '../employee/employee.errors.js';
import { EmployeeService } from '../employee/employee.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { MailService } from '../mail/mail.service.js';
import { InvalidOtpError } from '../mfa/mfa.errors.js';
import { MfaService } from '../mfa/mfa.service.js';
import { PasswordResetService } from '../password-reset/password-reset.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { InvalidCurrentPasswordError, NewPasswordSameAsOldError } from './account.errors.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';

@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name)
  constructor(
    private readonly employeeService: EmployeeService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>,
    private readonly passwordHasher: PasswordHasher,
    private readonly passwordResetService: PasswordResetService,
    private readonly mailService: MailService,
    private readonly sessionStore: SessionStore,
    private readonly mfaService: MfaService,
    private readonly authAttempts: AuthAttemptsStore,
    private readonly outbox: Outbox<Prisma.TransactionClient>,
  ) { }

  private async registerStepUpFailure(employeeId: string) {
    const failures = await this.authAttempts.registerStepUpFailure(employeeId)
    if (failures === MAX_STEP_UP_FAILURES) {
      this.logger.warn('Password change locked: too many failed attempts', { employeeId })
    }
  }

  async changePassword(employeeId: string, sessionIdHash: string, changePasswordDto: ChangePasswordDto) {
    if (changePasswordDto.newPassword !== changePasswordDto.retypedPassword) {
      throw new PasswordsDoNotMatchError()
    }

    const employeeRecord = await this.employeeService.findActiveEmployeeWithPassword(employeeId)

    if (!employeeRecord || !employeeRecord.passwordHash) {
      await this.sessionStore.revokeAll(employeeId);
      throw new SessionInvalidError();
    }

    if (await this.authAttempts.stepUpFailures(employeeRecord.id) >= MAX_STEP_UP_FAILURES) {
      throw new InvalidCurrentPasswordError()
    }

    const isCorrectPassword = await this.passwordHasher.compare(changePasswordDto.currentPassword, employeeRecord.passwordHash)

    if (!isCorrectPassword) {
      await this.registerStepUpFailure(employeeRecord.id)
      throw new InvalidCurrentPasswordError()
    }

    const isMatched = await this.passwordHasher.compare(changePasswordDto.newPassword, employeeRecord.passwordHash)

    if (isMatched) {
      throw new NewPasswordSameAsOldError()
    }

    if (await this.authAttempts.otpFailures(employeeRecord.id) >= MAX_OTP_FAILURES) {
      throw new InvalidOtpError()
    }

    const newPasswordHash = await this.passwordHasher.hash(changePasswordDto.newPassword)

    await this.txHost.withTransaction(
      async () => {
        const isVerifiedOtp = await this.mfaService.verifyAndClaim(employeeId, changePasswordDto.otp)

        if (!isVerifiedOtp) {
          const otpFailures = await this.authAttempts.registerOtpFailure(employeeRecord.id)
          if (otpFailures === MAX_OTP_FAILURES) {
            this.logger.warn('OTP locked: too many failed codes', { employeeId: employeeRecord.id })
          }
          await this.registerStepUpFailure(employeeRecord.id)
          throw new InvalidOtpError()
        }

        const isSaved = await this.employeeService.saveNewPassword(employeeId, newPasswordHash)

        if (!isSaved) {
          throw new ConcurrentUpdateError()
        }

        await this.passwordResetService.revokeAllActiveTokens(employeeId)

        await this.outbox.add(
          this.txHost.tx,
          {
            topic: 'password-change.success',
            key: employeeId,
            payload: {
              employeeId
            }
          }
        )
      }
    )
    this.outbox.notify()
    await this.sessionStore.revokeAllExceptCurrent(employeeId, sessionIdHash)
  }

  async sendPasswordChangeSuccessEmail(msg: { employeeId: string }) {
    const employeeRecord = await this.employeeService.findActiveByEmployeeId(msg.employeeId)

    if (!employeeRecord || !employeeRecord.primaryEmail) {
      this.logger.log('Password-changed email not sent: no active employee with an email', { employeeId: msg.employeeId })
      return
    }

    await this.mailService.sendPasswordChanged(employeeRecord.primaryEmail)
  }

  async logout(employeeId: string, sessionIdHash: string) {
    return await this.sessionStore.revoke(employeeId, sessionIdHash)
  }

}
