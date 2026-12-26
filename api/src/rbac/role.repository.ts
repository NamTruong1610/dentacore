import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { isForeignKeyViolation, isRecordNotFound } from '../prisma/prisma-errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UnknownPermissionError } from './rbac.errors.js';

@Injectable()
export class RoleRepository {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>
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
          deletedAt: null,
          isSystem: false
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
          deletedAt: null,
          isSystem: false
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
    return await this.txHost.tx.role.findFirst({
      where: { id, deletedAt: null },
      select: {
        _count: {
          select: {
            employeeRoles: {
              where: {
                employee: { deletedAt: null }
              }
            }
          }
        },
        isSystem: true
      }
    })
  }

  async findEmployeeRolesByRoleId(roleId: string) {
    return await this.txHost.tx.employeeRole.findMany({
      where: {
        roleId
      },
      select: {
        employeeId: true
      }
    })
  }

  async findActiveRoleById(id: string) {
    return await this.txHost.tx.role.findFirst({
      where: { id, deletedAt: null },
      select: { isSystem: true }
    })
  }

  async lockActiveRoleForUpdate(id: string) {
    const rows = await this.txHost.tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Role"
    WHERE id = ${id} AND "deletedAt" IS NULL
    FOR UPDATE
  `
    return rows.length === 1
  }

  async lockActiveRolesForUpdate(ids: string[]) {
    return await this.txHost.tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Role"
    WHERE id = ANY(${ids}::text[]) AND "deletedAt" IS NULL
    ORDER BY id
    FOR UPDATE
  `
  }

  async findRolesForDeletion(ids: string[]) {
    return await this.txHost.tx.role.findMany({
      where: { id: { in: ids }, deletedAt: null },
      select: {
        id: true,
        isSystem: true,
        _count: {
          select: { employeeRoles: { where: { employee: { deletedAt: null } } } }
        }
      }
    })
  }

  async deleteRole(id: string) {
    const { count } = await this.txHost.tx.role.updateMany({
      where: {
        id,
        deletedAt: null,
        isSystem: false
      },
      data: {
        deletedAt: new Date()
      }
    })
    return count === 1
  }

  async deleteRoles(ids: string[]) {
    const { count } = await this.txHost.tx.role.updateMany({
      where: { id: { in: ids }, deletedAt: null, isSystem: false },
      data: { deletedAt: new Date() }
    })
    return count
  }
}

