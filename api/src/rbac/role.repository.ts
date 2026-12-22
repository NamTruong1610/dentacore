import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { ActiveStatus } from '../generated/prisma/enums.js';
import { RoleNotFoundError } from './rbac.errors.js';
import { isRecordNotFound } from '../prisma/prisma-errors.js';

@Injectable()
export class RoleRepository {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>
  ) { }

  async createRole(name: string, description: string | undefined) {
    return await this.txHost.tx.role.create({
      name,
      description,
    })
  }

  async updateRole(id: string, name: string, description: string | undefined) {
    try {
      return await this.txHost.tx.role.update({
        where: {
          id,
          deletedAt: null
        },
        data: {
          name,
          description,
        },
        select: {
          id: true,
          name: true,
          description: true,
          updatedAt: true
        }
      })
    } catch (error) {
      if (isRecordNotFound(error)) throw new RoleNotFoundError();
      throw error;
    }
  }

  async deleteRole(id: string) {
    const { count } = await this.txHost.tx.role.updateMany({
      where: {
        id,
        deletedAt: null
      },
      data: {
        deletedAt: new Date()
      }
    })
    return count === 1
  }
}