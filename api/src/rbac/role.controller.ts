import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, Query } from "@nestjs/common"
import { RequirePermission } from "./decorators/permission.decorator.js"
import { CreateRoleDto } from "./dto/create-role.dto.js"
import { UpdateRolePermissionsDto } from "./dto/update-role-permissions.dto.js"
import { UpdateRoleDto } from "./dto/update-role.dto.js"
import { RoleService } from "./role.service.js"
import { DeleteRolesDto } from "./dto/delete-roles.dto.js"
import { ListRolesDto } from "./dto/list-roles.dto.js"

@Controller('admin')
export class RoleController {
  constructor(
    private readonly roleService: RoleService,
  ) {}

  @RequirePermission('READ', 'ROLE')
  @Get('roles')
  @HttpCode(HttpStatus.OK)
  async getRoles(
    @Query() listRolesDto: ListRolesDto
  ) {
    return this.roleService.listRoles(listRolesDto)
  }
  
  @RequirePermission('CREATE', 'ROLE')
  @Post('roles')
  @HttpCode(HttpStatus.CREATED)
  async createRole(@Body() createRoleDto: CreateRoleDto) {
    return this.roleService.createRole(createRoleDto)
  }

  @RequirePermission('READ', 'ROLE')
  @Get('roles/:id')
  @HttpCode(HttpStatus.OK)
  async getRole(
    @Param('id', ParseUUIDPipe ) id: string,
  ) {
    return this.roleService.getRoleWithPermissions(id)
  }

  @RequirePermission('UPDATE', 'ROLE')
  @Patch('roles/:id')
  @HttpCode(HttpStatus.OK)
  async updateRole(
    @Param('id', ParseUUIDPipe ) id: string,
    @Body() updateRoleDto: UpdateRoleDto
  ) {
    return this.roleService.updateRole(id, updateRoleDto)
  }

  @RequirePermission('UPDATE', 'ROLE')
  @Put('roles/:id/permissions')
  @HttpCode(HttpStatus.OK)
  async updateRolePermissions(
    @Param('id', ParseUUIDPipe ) id: string,
    @Body() updateRolePermissionsDto: UpdateRolePermissionsDto
  ) {
    return this.roleService.setRolePermissions(id, updateRolePermissionsDto.permissionIds)
  }

  @RequirePermission('DELETE', 'ROLE')
  @Delete('roles/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteRole(
    @Param('id', ParseUUIDPipe ) id: string,
  ) {
    return this.roleService.deleteRole(id)
  }

  @RequirePermission('DELETE', 'ROLE')
  @Post('roles/bulk-delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteRoles(
    @Body() deleteRolesDto: DeleteRolesDto
  ) {
    return this.roleService.deleteRoles(deleteRolesDto.roleIds)
  }
}
