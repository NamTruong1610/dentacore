import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { PermissionService } from './permission.service.js';
import { ActiveRoleError, RoleNotFoundError, SystemRoleProtectedError, UnknownPermissionError } from './rbac.errors.js';
import { RoleRepository } from './role.repository.js';
import { PermissionCacheStore } from './stores/permission-cache.store.js';
import { ListRolesDto } from './dto/list-roles.dto.js';

export interface QueryParams {
  page: number,
  pageSize: number,
  keyword?: string,
  createdFrom?: Date,
  createdTo?: Date,
  updatedFrom?: Date,
  updatedTo?: Date,
  sortBy: string,
  order: string
}

@Injectable()
export class RoleService {
  constructor(
    private readonly roleRepo: RoleRepository,
    private readonly permissionStore: PermissionCacheStore,
    private readonly permissionService: PermissionService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma<PrismaService>>
  ) { }

  private readonly logger = new Logger(RoleService.name);

  async getAllRoles(listRolesDto: ListRolesDto) {
    const queryParams = {
      page: listRolesDto.page,
      pageSize: listRolesDto.pageSize,
      keyword: listRolesDto.keyword,
      createdFrom: listRolesDto.createdFrom,
      createdTo: listRolesDto.createdTo,
      updatedFrom: listRolesDto.updatedFrom,
      updatedTo: listRolesDto.updatedTo,
      sortBy: listRolesDto.sortBy,
      order: listRolesDto.order
    }
    const roleRecords = await this.roleRepo.findAllRoles(queryParams)
    if (!roleRecords) throw new RoleNotFoundError()

    return { 
      roles: roleRecords.roles, 
      page: listRolesDto.page, 
      pageSize: listRolesDto.pageSize, 
      total: roleRecords.total, 
      totalPages: Math.ceil(roleRecords.total / listRolesDto.pageSize) 
    }
  }

  async createRole(createRoleDto: CreateRoleDto) {
    await this.txHost.withTransaction(
      async () => {
        // Create a role with permissions selected (or not)
        const roleRecord = await this.roleRepo.createRole(createRoleDto.name, createRoleDto.description, createRoleDto.permissionIds)
        if (!roleRecord) throw new UnknownPermissionError()
      }
    )
  }

  async updateRole(roleId: string, updateRoleDto: UpdateRoleDto) {
    const roleRecord = await this.roleRepo.findActiveRoleById(roleId)
    if (!roleRecord) throw new RoleNotFoundError()
    if (roleRecord.isSystem) throw new SystemRoleProtectedError()
    const updated = await this.roleRepo.updateRole(roleId, updateRoleDto.name, updateRoleDto.description)
    if (!updated) throw new RoleNotFoundError()
    return updated
  }

  async setRolePermissions(roleId: string, permIds: string[]) {
    const roleRecord = await this.roleRepo.findActiveRoleById(roleId)
    if (!roleRecord) throw new RoleNotFoundError()
    if (roleRecord.isSystem) throw new SystemRoleProtectedError()
    const updated = await this.roleRepo.updateRolePermissions(roleId, permIds)
    if (!updated) throw new RoleNotFoundError()
    const employeeRoles = await this.roleRepo.findEmployeeRolesByRoleId(roleId)
    const employeeIds = employeeRoles.map((employeeRole) => (employeeRole.employeeId))
    await this.permissionStore.deletePermissions(employeeIds)
    return updated
  }

  async deleteRole(roleId: string) {
    await this.txHost.withTransaction(
      async () => {
        const lockedRoles = await this.roleRepo.lockActiveRolesForUpdate([roleId])
        if (lockedRoles.length !== 1) throw new RoleNotFoundError()
        // Employees count makes sure there's no employee with this role so it's available for delete  
        const roles = await this.roleRepo.findRolesForDeletion([roleId])
        if (roles.some(role => role.isSystem)) throw new SystemRoleProtectedError()
        if (roles.some(role => role._count.employeeRoles > 0)) throw new ActiveRoleError()
        const isRoleDeleted = await this.roleRepo.deleteRoles([roleId])
        if (!isRoleDeleted) {
          throw new RoleNotFoundError()
        }
        return
      }
    )
  }

  async deleteRoles(roleIds: string[]) {
    await this.txHost.withTransaction(
      async () => {
        const lockedRoles = await this.roleRepo.lockActiveRolesForUpdate(roleIds)
        if (lockedRoles.length !== roleIds.length) throw new RoleNotFoundError()

        const roles = await this.roleRepo.findRolesForDeletion(roleIds)
        if (roles.some(role => role.isSystem)) throw new SystemRoleProtectedError()
        if (roles.some(role => role._count.employeeRoles > 0)) throw new ActiveRoleError()

        const deletedCount = await this.roleRepo.deleteRoles(roleIds)
        if (deletedCount !== roleIds.length) throw new RoleNotFoundError()
      }
    )
  }

  async hasSystemRole(employeeId: string) {
    return await this.roleRepo.hasSystemRole(employeeId)
  }

  async countActiveAdminAssignments() {
    return await this.roleRepo.countActiveAdminAssignments()
  }

  async lockSystemRoles() {
    return await this.roleRepo.lockSystemRoles()
  }
}