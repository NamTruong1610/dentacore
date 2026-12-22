import { Injectable, Logger } from '@nestjs/common';
import { RoleRepository } from './role.repository.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { ConcurrentUpdateError } from '../common/errors/concurrent-update.error.js';
import { RoleNotFoundError } from './rbac.errors.js';

@Injectable()
export class RoleService {
  constructor(
    private readonly roleRepo: RoleRepository,
  ) {}

  private readonly logger = new Logger(RoleService.name);

  async createRole(createRoleDto: CreateRoleDto) {
    return await this.roleRepo.createRole(createRoleDto.name, createRoleDto.description)
  }

  async updateRole(roleId: string, updateRoleDto: UpdateRoleDto) {
    const updated = await this.roleRepo.updateRole(roleId, updateRoleDto.name, updateRoleDto.description)
    if (!updated) throw new RoleNotFoundError()
    return updated
  }

  async deleteRole(roleId: string) {
    const isRoleDeleted = await this.roleRepo.deleteRole(roleId)
    if (!isRoleDeleted) {
      throw new RoleNotFoundError()
    }
    return
  }
}