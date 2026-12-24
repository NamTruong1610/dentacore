import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { OnOutboxMessage, type OutboxHandlerContext } from '@nestjs/outbox';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PasswordResetService } from '../password-reset.service.js';


@Injectable()
export class PasswordResetEmailHandler {

  constructor(
    private readonly passwordResetService: PasswordResetService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>
  ) { }

  // middleware: { mount: true } sets up the context for HTTP requests only. Outbox handlers don’t arrive through HTTP. If you get a “no active CLS context” error in the handler, add @UseCls() to handle()
  @OnOutboxMessage('password-reset.requested', { consumer: 'password-reset-email' })
  async handleRequest(
    msg: {
      employeeId: string,
    },
    ctx: OutboxHandlerContext<Prisma.TransactionClient>
  ) {
    await this.txHost.withTransaction({ timeout: 15_000 }, async () =>
      ctx.processInTransaction(this.txHost.tx, () => this.passwordResetService.issuePasswordResetToken(msg)),
    );
  }

  @OnOutboxMessage('password-reset.success', { consumer: 'password-reset-success-email' })
  async handleConfirmSuccess(
    msg: {
      email: string,
    },
    ctx: OutboxHandlerContext<Prisma.TransactionClient>
  ) {
    await this.txHost.withTransaction({ timeout: 15_000 }, async () =>
      ctx.processInTransaction(this.txHost.tx, () => this.passwordResetService.confirmResetSuccess(msg))
    )
  }

}