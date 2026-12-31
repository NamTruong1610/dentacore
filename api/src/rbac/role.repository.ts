import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { isForeignKeyViolation, isRecordNotFound } from '../prisma/prisma-errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UnknownPermissionError } from './rbac.errors.js';
import { ActiveStatus } from '../generated/prisma/enums.js';
import { ListRolesDto, SortBy } from './dto/list-roles.dto.js';
import { Prisma } from '../generated/prisma/client.js';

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

  async findRolesPage(queryParams: ListRolesDto) {
    const where: Prisma.RoleWhereInput = {
      ...(queryParams.keyword && {
        OR: [
          { name: { contains: queryParams.keyword, mode: 'insensitive' } },
          { description: { contains: queryParams.keyword, mode: 'insensitive' } },
        ],
      }),
      deletedAt: null,
      createdAt: { gte: queryParams.createdFrom, lt: queryParams.createdTo },
      updatedAt: { gte: queryParams.updatedFrom, lt: queryParams.updatedTo },
    }
    const [roles, total] = await Promise.all([
      this.txHost.tx.role.findMany({
        where,
        skip: (queryParams.page - 1) * queryParams.pageSize,
        take: queryParams.pageSize,
        orderBy: [{
          ...queryParams.sortBy === SortBy.CREATED_AT ? {
            createdAt: queryParams.order
          } : {
            ...queryParams.sortBy === SortBy.UPDATED_AT ? {
              updatedAt: queryParams.order
            } : {
              name: queryParams.order
            }
          }
        }, { id: 'asc' }],
        select: {
          id: true,
          name: true,
          description: true,
          updatedAt: true,
          createdAt: true,
          isSystem: true
        }
      }),
      this.txHost.tx.role.count({ where })
    ])
    return { roles, total }
  }

  async findRoleWithPermissions(roleId: string) {
    return this.txHost.tx.role.findFirst({
      where: {
        id: roleId,
        deletedAt: null
      },
      select: {
        rolePermissions: {
          select: {
            permission: { select: { id: true, action: true, target: true, description: true } }
          }
        },
        id: true,
        name: true,
        description: true,
        updatedAt: true,
        createdAt: true,
        isSystem: true
      }
    })
  }

  async hasSystemRole(employeeId: string) {
    const count = await this.txHost.tx.employeeRole.count({
      where: { employeeId, role: { isSystem: true, deletedAt: null } }
    })
    return count > 0
  }

  async countActiveAdminAssignments() {
    return await this.txHost.tx.employeeRole.count({
      where: {
        role: { isSystem: true, deletedAt: null },
        employee: { deletedAt: null, activeStatus: ActiveStatus.ACTIVE }
      }
    })
  }

  async lockActiveRolesForUpdate(ids: string[]) {
    return await this.txHost.tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Role"
    WHERE id = ANY(${ids}::text[]) AND "deletedAt" IS NULL
    ORDER BY id
    FOR UPDATE
  `
  }

  async lockSystemRoles() {
    return await this.txHost.tx.$queryRaw<{ id: string }[]>`
    SELECT id from "Role"
    WHERE "isSystem" = true AND "deletedAt" IS NULL 
    ORDER BY id
    FOR UPDATE
    `
  }

  async deleteRoles(ids: string[]) {
    const { count } = await this.txHost.tx.role.updateMany({
      where: { id: { in: ids }, deletedAt: null, isSystem: false },
      data: { deletedAt: new Date() }
    })
    return count
  }
}

