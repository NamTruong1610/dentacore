import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { ActiveStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PermissionRepository {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>
  ) { }

  async getPermissionsByEmployeeId(employeeId: string) {
    return await this.txHost.tx.permission.findMany({
      where: {
        rolePermissions: {
          some: {
            role: {
              deletedAt: null,
              employeeRoles: {
                some: {
                  employeeId,
                  employee: { deletedAt: null, activeStatus: ActiveStatus.ACTIVE },
                },
              },
            },
          },
        },
      },
      select: { action: true, target: true },
    });
  }

  async findAllPermissions() {
    return this.txHost.tx.permission.findMany({
      select: {
        id: true,
        action: true,
        target: true,
        description: true
      },
      orderBy: [{ target: 'asc' }, { action: 'asc' }]
    })
  }
}
