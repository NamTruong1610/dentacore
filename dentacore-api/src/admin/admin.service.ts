import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EmployeeService } from '../employee/employee.service.js';
import { ChangeEmailDto } from './dtos/change-email.dto.js';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { PasswordResetService } from '../password-reset/password-reset.service.js';
import { InvitationService } from '../invitation/invitation.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { Outbox } from '@nestjs/outbox';
import { MailService } from '../mail/mail.service.js';

@Injectable()
export class AdminService {
  constructor(
    private readonly employeeService: EmployeeService,
    private readonly passwordResetService: PasswordResetService,
    private readonly inviteService: InvitationService,
    private readonly mailService: MailService,
    private readonly outbox: Outbox<Prisma.TransactionClient>,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>
  ) { }

  async changePrimaryEmail(employeeId: string, changeEmailDto: ChangeEmailDto) {
    await this.txHost.withTransaction(
      async () => {
        // Check if the new email is taken
        const activeEmailEmployee = await this.employeeService.findActiveByEmail(changeEmailDto.newEmail)

        if (activeEmailEmployee) {
          throw new ConflictException('Email already exists')
        }

        // Check if the employee has active password reset or invite tokens
        const employeeWithTokenCounts = await this.employeeService.findActiveWithTokens(employeeId)

        if (employeeWithTokenCounts !== changeEmailDto.oldEmail) {
          throw new BadRequestException('Invalid current email')
        }

        if (!employeeWithTokenCounts) {
          throw new NotFoundException('Employee not found')
        }
        if (employeeWithTokenCounts._count.inviteTokens > 0) {
          throw new ConflictException('Active invite token')
        }
        if (employeeWithTokenCounts._count.passwordResetTokens > 0) {
          throw new ConflictException('Active password reset token')
        }

        // Change email if employee has no active tokens
        await this.employeeService.changePrimaryEmail(employeeId, changeEmailDto.newEmail)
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
    const employeeRecord = await this.employeeService.findActiveByEmployeeId(msg.employeeId)

    if (!employeeRecord) return

    await this.mailService.sendEmailChangedToOldAddress(msg.oldEmail, msg.newEmail)
  }

  async sendEmailChangedToNewAddress(msg: {
    employeeId: string,
    oldEmail: string,
    newEmail: string
  }) {
    const employeeRecord = await this.employeeService.findActiveByEmployeeId(msg.employeeId)

    if (!employeeRecord) return

    await this.mailService.sendEmailChangedToNewAddress(msg.newEmail)
  }

  async revokeInviteAndPasswordResetTokens(employeeId: string) {
    await this.txHost.withTransaction(
      async () => {
        const employeeRecord = await this.employeeService.findActiveByEmployeeId(employeeId)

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
          throw new BadRequestException('Failed to deactivate account')
        }
      }
    )
  }

  async reactivateEmployeeAccount(employeeId: string) {
    await this.txHost.withTransaction(
      async () => {
        const isReactivated = await this.employeeService.reactivateAccount(employeeId)
        if (!isReactivated) {
          throw new BadRequestException('Failed to reactivate account')
        }
      }
    )
  }
}
