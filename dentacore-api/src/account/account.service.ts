import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { EmployeeService } from '../employee/employee.service.js';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { PasswordHasher } from '../common/crypto/password-hasher.service.js';
import { PasswordResetService } from '../password-reset/password-reset.service.js';
import { Outbox } from '@nestjs/outbox';
import { Prisma } from '../generated/prisma/client.js';
import { MailService } from '../mail/mail.service.js';
import { SessionStore } from '../auth/stores/session.store.js';
import { MfaService } from '../mfa/mfa.service.js';
import { AuthAttemptsStore } from '../auth/stores/auth-attempts.store.js';
import { MAX_OTP_FAILURES, MAX_STEP_UP_FAILURES } from '../auth/auth.constants.js';

@Injectable()
export class AccountService {
  constructor(
    private readonly employeeService: EmployeeService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly passwordHasher: PasswordHasher,
    private readonly passwordResetService: PasswordResetService,
    private readonly mailService: MailService,
    private readonly sessionStore: SessionStore,
    private readonly mfaService: MfaService,
    private readonly authAttempts: AuthAttemptsStore,
    private readonly outbox: Outbox<Prisma.TransactionClient>
  ) { }

  async changePassword(employeeId: string, sessionIdHash: string, changePasswordDto: ChangePasswordDto) {
    if (changePasswordDto.newPassword !== changePasswordDto.retypedPassword) {
      throw new BadRequestException('Passwords do not match')
    }

    const employeeRecord = await this.employeeService.findActiveEmployeeWithPassword(employeeId)

    if (!employeeRecord) {
      throw new BadRequestException('Invalid password');
    }

    if (await this.authAttempts.stepUpFailures(employeeRecord.id) >= MAX_STEP_UP_FAILURES) {
      throw new BadRequestException('Invalid password');
    }

    const isCorrectPassword = await this.passwordHasher.compare(changePasswordDto.currentPassword, employeeRecord.passwordHash)


    if (!isCorrectPassword) {
      await this.authAttempts.registerStepUpFailure(employeeRecord.id)
      throw new BadRequestException('Invalid password');
    }

    const isMatched = await this.passwordHasher.compare(changePasswordDto.newPassword, employeeRecord.passwordHash)

    if (isMatched) {
      throw new BadRequestException('New password must not match old password')
    }

    if (await this.authAttempts.otpFailures(employeeRecord.id) >= MAX_OTP_FAILURES) {
      throw new BadRequestException('Invalid OTP');
    }

    const newPasswordHash = await this.passwordHasher.hash(changePasswordDto.newPassword)

    await this.txHost.withTransaction(
      async () => {
        const isVerifiedOtp = await this.mfaService.verifyAndClaim(employeeId, changePasswordDto.otp)

        if (!isVerifiedOtp) {
          await this.authAttempts.registerOtpFailure(employeeRecord.id)
          await this.authAttempts.registerStepUpFailure(employeeRecord.id)
          throw new BadRequestException('Invalid OTP')
        }

        const isSaved = await this.employeeService.saveNewPassword(employeeId, newPasswordHash)

        if (!isSaved) {
          throw new ConflictException()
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

    if (!employeeRecord || !employeeRecord.primaryEmail) return

    await this.mailService.sendPasswordChanged(employeeRecord.primaryEmail)
  }

}
