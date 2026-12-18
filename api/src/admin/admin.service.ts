import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EmployeeService } from '../employee/employee.service.js';
import { ChangeEmailDto } from './dto/change-email.dto.js';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { PasswordResetService } from '../password-reset/password-reset.service.js';
import { InvitationService } from '../invitation/invitation.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { Outbox } from '@nestjs/outbox';
import { MailService } from '../mail/mail.service.js';
import { SessionStore } from '../auth/stores/session.store.js';
import { AdminLimitsStore } from './stores/admin-limits.store.js';
import { MAX_EMAIL_CHANGES } from './admin.constants.js';
import { ThrottlerException } from '@nestjs/throttler';

@Injectable()
export class AdminService {
  constructor(
    private readonly employeeService: EmployeeService,
    private readonly passwordResetService: PasswordResetService,
    private readonly inviteService: InvitationService,
    private readonly mailService: MailService,
    private readonly sessionStore: SessionStore,
    private readonly adminLimitsStore: AdminLimitsStore,
    private readonly outbox: Outbox<Prisma.TransactionClient>,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly logger = new Logger(AdminService.name)
  ) { }

  async changePrimaryEmail(employeeId: string, changeEmailDto: ChangeEmailDto) {
    const emailChangeAttempts = await this.adminLimitsStore.registerEmailChange(employeeId)

    if (emailChangeAttempts > MAX_EMAIL_CHANGES) {
      if (emailChangeAttempts === MAX_EMAIL_CHANGES + 1) {
        this.logger.warn('Email changes throttled for this employee', { employeeId })
      }
      throw new ThrottlerException()
    }
    await this.txHost.withTransaction(
      async () => {

        // Check if the employee has active password reset or invite tokens
        const employeeWithTokenCounts = await this.employeeService.findActiveWithTokens(employeeId)

        if (!employeeWithTokenCounts) {
          throw new NotFoundException('Employee not found')
        }

        if (employeeWithTokenCounts.primaryEmail !== changeEmailDto.oldEmail) {
          throw new BadRequestException('Invalid current email')
        }

        if (employeeWithTokenCounts._count.inviteTokens > 0) {
          throw new ConflictException('Active invite token')
        }
        if (employeeWithTokenCounts._count.passwordResetTokens > 0) {
          throw new ConflictException('Active password reset token')
        }

        // Change email if employee has no active tokens
        const isChanged = await this.employeeService.changePrimaryEmail(employeeId, employeeWithTokenCounts.primaryEmail, changeEmailDto.newEmail)
        if (!isChanged) {
          throw new ConflictException(`Failed to update employee's email`)
        }


        await this.outbox.add(this.txHost.tx, {
          topic: 'employee.email-changed',
          key: employeeWithTokenCounts.id,
          payload: {
            employeeId: employeeWithTokenCounts.id,
            oldEmail: changeEmailDto.oldEmail,
            newEmail: changeEmailDto.newEmail
          },
        });
      }
    )
    this.outbox.notify()
  }

  async sendEmailChangeToOldAddress(msg: {
    employeeId: string,
    oldEmail: string,
    newEmail: string
  }) {

    await this.mailService.sendEmailChangedToOldAddress(msg.oldEmail, msg.newEmail)
  }

  async sendEmailChangedToNewAddress(msg: {
    employeeId: string,
    oldEmail: string,
    newEmail: string
  }) {

    await this.mailService.sendEmailChangedToNewAddress(msg.newEmail)
  }

  async revokeInviteAndPasswordResetTokens(employeeId: string) {
    await this.txHost.withTransaction(
      async () => {
        const employeeRecord = await this.employeeService.findActiveWithTokens(employeeId)

        if (!employeeRecord) {
          throw new NotFoundException('Employee not found')
        }
        await this.inviteService.revokeAllActiveInviteTokens(employeeRecord.id)
        await this.passwordResetService.revokeAllActiveTokens(employeeRecord.id)
      }
    )
  }

  async deactivateEmployeeAccount(employeeId: string) {
    await this.txHost.withTransaction(
      async () => {
        const isDeactivated = await this.employeeService.deactivateAccount(employeeId)
        if (!isDeactivated) {
          throw new ConflictException('Failed to deactivate account')
        }
      }
    )
    await this.sessionStore.revokeAll(employeeId)
  }

  async reactivateEmployeeAccount(employeeId: string) {
    await this.txHost.withTransaction(
      async () => {
        const isReactivated = await this.employeeService.reactivateAccount(employeeId)
        if (!isReactivated) {
          throw new ConflictException('Failed to reactivate account')
        }
      }
    )
  }
}
