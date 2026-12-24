import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { OnOutboxMessage, type OutboxHandlerContext } from '@nestjs/outbox';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AccountService } from '../account.service.js';


@Injectable()
export class PasswordChangeEmailHandler {

  constructor(
    private readonly accountService: AccountService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>
  ) { }

  // middleware: { mount: true } sets up the context for HTTP requests only. Outbox handlers don’t arrive through HTTP. If you get a “no active CLS context” error in the handler, add @UseCls() to handle()
  @OnOutboxMessage('password-change.success', { consumer: 'password-change-email' })
  async handlePasswordChanged(
    msg: {
      employeeId: string
    },
    ctx: OutboxHandlerContext<Prisma.TransactionClient>
  ) {
    await this.txHost.withTransaction({ timeout: 15_000 }, async () =>
      ctx.processInTransaction(this.txHost.tx, () => this.accountService.sendPasswordChangeSuccessEmail(msg)),
    );
  }

}