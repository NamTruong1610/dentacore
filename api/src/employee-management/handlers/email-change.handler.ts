import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { OnOutboxMessage, type OutboxHandlerContext } from '@nestjs/outbox';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { EmployeeManagementService } from '../employee-management.service.js';


@Injectable()
export class EmailChangeHandler {

  constructor(
    private readonly employeeManagementService: EmployeeManagementService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>
  ) { }

  // middleware: { mount: true } sets up the context for HTTP requests only. Outbox handlers don’t arrive through HTTP. If you get a “no active CLS context” error in the handler, add @UseCls() to handle()
  @OnOutboxMessage('employee.email-changed', { consumer: 'email-changed-old-address' })
  async notifyOldAddress(
    msg: {
      employeeId: string,
      oldEmail: string,
      newEmail: string
    },
    ctx: OutboxHandlerContext<Prisma.TransactionClient>
  ) {
    await this.txHost.withTransaction({ timeout: 15_000 }, async () =>
      ctx.processInTransaction(this.txHost.tx, () => this.employeeManagementService.sendEmailChangeToOldAddress(msg)),
    );
  }

  @OnOutboxMessage('employee.email-changed', { consumer: 'email-changed-new-address' })
  async notifyNewAddress(msg: {
      employeeId: string,
      oldEmail: string,
      newEmail: string
    }, ctx: OutboxHandlerContext<Prisma.TransactionClient>) {
    await this.txHost.withTransaction({ timeout: 15_000 }, async () =>
      ctx.processInTransaction(this.txHost.tx, () =>
        this.employeeManagementService.sendEmailChangedToNewAddress(msg)),
    )
  }

}