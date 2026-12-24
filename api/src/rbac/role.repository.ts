import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { isForeignKeyViolation, isRecordNotFound } from '../prisma/prisma-errors.js';
import { RoleNotFoundError, UnknownPermissionError } from './rbac.errors.js';

@Injectable()
export class RoleRepository {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>
  ) { }

  async createRole(name: string, description: string | undefined, permissionIds: string[]) {
    try {
      return await this.txHost.tx.role.create({
        data: {
          name,
          description,
          rolePermissions: {
            createMany: { data: permissionIds.map(permissionId => ({ permissionId })) }
          }
        },
        select: {
          id: true,
          name: true,
          description: true,
          rolePermissions: { select: { permissionId: true } }
        }
      })
    } catch (error) {
      if (isForeignKeyViolation(error, 'RolePermission_permissionId_fkey')) return null
      throw error;
    }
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
      if (isRecordNotFound(error)) return null
      throw error
    }

  }

  async updateRolePermissions(roleId: string, permissionIds: string[]) {
    try {
      return await this.txHost.tx.role.update({
        data: {
          rolePermissions: {
            deleteMany: { permissionId: { notIn: permissionIds } },
            createMany: { data: permissionIds.map(permissionId => ({ permissionId })), skipDuplicates: true }
          }
        },
        where: {
          id: roleId,
          deletedAt: null
        },
        select: {
          id: true,
          name: true,
          description: true,
          rolePermissions: { select: { permissionId: true } }
        }
      })
    } catch (error) {
      if (isForeignKeyViolation(error, 'RolePermission_permissionId_fkey')) throw new UnknownPermissionError();
      else if (isRecordNotFound(error)) return null
      throw error;
    }
  }

  async findEmployeeRolesCount(id: string) {
    try {
      return await this.txHost.tx.role.findFirst({
        where: { id, deletedAt: null },
        select: {
          employeeRoles: {
            where: { employee: { deletedAt: null } },
            select: { employeeId: true }
          },
          _count: { select: { employeeRoles: true } }
        }
      })
    } catch (error) {
      if (isRecordNotFound(error)) return null
      throw error
    }
  }

  async findEmployeeIdsByRoleId(roleId: string) {
    return await this.txHost.tx.employeeRole.findMany({
      where: {
        roleId
      },
      select: {
        employeeId: true
      }
    })
  }

  async deleteRole(id: string) {
    const { count } = await this.txHost.tx.role.updateMany({
      where: {
        id,
        deletedAt: new Date()
      },
    })
    return count === 1
  }
}