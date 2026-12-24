import { TransactionHost } from "@nestjs-cls/transactional";
import { TransactionalAdapterPrisma } from "@nestjs-cls/transactional-adapter-prisma";
import { Injectable } from "@nestjs/common";
import { isUniqueViolation } from "../prisma/prisma-errors.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { MfaAlreadyEnrolledError } from "./mfa.errors.js";

@Injectable()
export class MfaCredentialsRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>) { }

  async create(employeeId: string, encryptedSecret: string, timeStep: number) {
    try {
      return await this.txHost.tx.mfaCredentials.create({
        data: { encryptedSecret, employeeId, lastUsedTimeStep: timeStep }
      })
    } catch (error) {
      if (isUniqueViolation(error, 'MfaCredentials_employeeId_key')) throw new MfaAlreadyEnrolledError();
      throw error;
    }

  }

  async advanceLastUsedTimeStep(employeeId: string, newTimeStep: number) {
    const { count } = await this.txHost.tx.mfaCredentials.updateMany({
      where: {
        employeeId,
        OR: [{ lastUsedTimeStep: null }, { lastUsedTimeStep: { lt: newTimeStep } }],
      },
      data: { lastUsedTimeStep: newTimeStep },
    });

    return count === 1
  }

  async findByEmployeeId(employeeId: string) {
    return await this.txHost.tx.mfaCredentials.findUnique({
      select: {
        encryptedSecret: true,
        lastUsedTimeStep: true
      },
      where: {
        employeeId
      }
    })
  }

} 
