import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable, Logger } from '@nestjs/common';
import { Outbox } from '@nestjs/outbox';
import { SessionStore } from '../authentication/stores/session.store.js';
import { EmployeeNotFoundError } from '../employee/employee.errors.js';
import { EmployeeService } from '../employee/employee.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { InvitationService } from '../invitation/invitation.service.js';
import { MailService } from '../mail/mail.service.js';
import { PasswordResetService } from '../password-reset/password-reset.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MAX_EMAIL_CHANGES } from './employee-management.constants.js';
import { ActiveInviteTokenError, ActivePasswordResetTokenError, CurrentEmailMismatchError, DeactivationFailedError, EmailChangeRateLimitedError, EmailUpdateConflictError, ReactivationFailedError } from './employee-management.errors.js';
import { ChangeEmailDto } from './dto/change-email.dto.js';
import { EmailChangeLimitsStore } from './stores/email-change-limit.store.js';
import { RoleService } from '../rbac/role.service.js';
import { LastAdminError } from '../rbac/rbac.errors.js';

@Injectable()
export class EmployeeManagementService {
  private readonly logger = new Logger(EmployeeManagementService.name)
  constructor(
    private readonly employeeService: EmployeeService,
    private readonly passwordResetService: PasswordResetService,
    private readonly inviteService: InvitationService,
    private readonly roleService: RoleService,
    private readonly mailService: MailService,
    private readonly sessionStore: SessionStore,
    private readonly emailChangeLimitsStore: EmailChangeLimitsStore,
    private readonly outbox: Outbox<Prisma.TransactionClient>,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>,
  ) { }

  async changePrimaryEmail(employeeId: string, changeEmailDto: ChangeEmailDto) {
    const emailChangeAttempts = await this.emailChangeLimitsStore.registerEmailChange(employeeId)

    if (emailChangeAttempts > MAX_EMAIL_CHANGES) {
      if (emailChangeAttempts === MAX_EMAIL_CHANGES + 1) {
        this.logger.warn('Email changes throttled for this employee', { employeeId })
      }
      throw new EmailChangeRateLimitedError()
    }
    await this.txHost.withTransaction(
      async () => {
        await this.employeeService.lockForUpdate(employeeId)

        // Check if the employee has active password reset or invite tokens
        const employeeWithTokenCounts = await this.employeeService.findActiveWithTokens(employeeId)

        if (!employeeWithTokenCounts) {
          throw new EmployeeNotFoundError()
        }

        if (employeeWithTokenCounts.primaryEmail !== changeEmailDto.oldEmail) {
          throw new CurrentEmailMismatchError()
        }

        if (employeeWithTokenCounts._count.inviteTokens > 0) {
          throw new ActiveInviteTokenError()
        }
        if (employeeWithTokenCounts._count.passwordResetTokens > 0) {
          throw new ActivePasswordResetTokenError()
        }

        // Change email if employee has no active tokens
        const isChanged = await this.employeeService.changePrimaryEmail(employeeId, employeeWithTokenCounts.primaryEmail, changeEmailDto.newEmail)
        if (!isChanged) {
          throw new EmailUpdateConflictError()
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
          throw new EmployeeNotFoundError()
        }
        await this.inviteService.revokeAllActiveInviteTokens(employeeRecord.id)
        await this.passwordResetService.revokeAllActiveTokens(employeeRecord.id)
      }
    )
  }

  async deactivateEmployeeAccount(employeeId: string) {
    await this.txHost.withTransaction(
      async () => {
        await this.roleService.lockSystemRoles()
        const isSystemAdmin = await this.roleService.hasSystemRole(employeeId)
        const isDeactivated = await this.employeeService.deactivateAccount(employeeId)
        if (!isDeactivated) {
          throw new DeactivationFailedError()
        }
        if (isSystemAdmin) {
          const count = await this.roleService.countActiveAdminAssignments()
          if (count === 0) throw new LastAdminError()
        }
        // Inside the transaction: if Redis fails, the deactivation rolls back and the admin can retry,
        // instead of committing an inactive employee whose sessions still work.
        await this.sessionStore.revokeAll(employeeId)
      }
    )
  }

  async reactivateEmployeeAccount(employeeId: string) {
    await this.txHost.withTransaction(
      async () => {
        const isReactivated = await this.employeeService.reactivateAccount(employeeId)
        if (!isReactivated) {
          throw new ReactivationFailedError()
        }
      }
    )
  }
}
