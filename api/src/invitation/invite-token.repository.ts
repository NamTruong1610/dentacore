import { TransactionHost } from "@nestjs-cls/transactional";
import { TransactionalAdapterPrisma } from "@nestjs-cls/transactional-adapter-prisma";
import { Injectable } from "@nestjs/common";
import { InviteStatus } from "../generated/prisma/enums.js";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class InviteTokenRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>) { }

  findActiveInviteToken(tokenHash: string) {
    return this.txHost.tx.inviteToken.findFirst({
      select: {
        employeeId: true,
        expiresAt: true,
        sentToEmail: true
      },
      where: {
        tokenHash,
        revokedAt: null,
        consumedAt: null,
        deletedAt: null,
        expiresAt: { gt: new Date() },
        employee: { inviteStatus: InviteStatus.INVITED, deletedAt: null },
      }
    })
  }

  createInviteToken(employeeId: string, employeeEmail: string, tokenHash: string, expiresAt: Date, issuerNationalId: string) {
    return this.txHost.tx.inviteToken.create({
      data: {
        employeeId,
        sentToEmail: employeeEmail,
        tokenHash,
        expiresAt,
        issuerNationalId,
      },
    })
  }

  async consumeInviteTokenByHash(tokenHash: string) {
    const { count } = await this.txHost.tx.inviteToken.updateMany({
      where: { tokenHash, consumedAt: null },
      data: {
        consumedAt: new Date()
      }
    })
    return count === 1
  }

  async revokeAllByEmployeeId(employeeId: string) {
    return await this.txHost.tx.inviteToken.updateMany({
      where: { employeeId, revokedAt: null, consumedAt: null, expiresAt: { gt: new Date() } },
      data: {
        revokedAt: new Date()
      }
    })
  }

}