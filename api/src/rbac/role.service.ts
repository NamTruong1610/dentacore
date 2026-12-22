import { Injectable, Logger } from '@nestjs/common';
import { RoleRepository } from './role.repository.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { ConcurrentUpdateError } from '../common/errors/concurrent-update.error.js';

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
    return await this.roleRepo.updateRole(roleId, updateRoleDto.name, updateRoleDto.description)
  }

  async deleteRole(roleId: string) {
    const isRoleDeleted = await this.roleRepo.deleteRole(roleId)
    if (!isRoleDeleted) {
      throw new ConcurrentUpdateError()
    }
    return 
  }
}