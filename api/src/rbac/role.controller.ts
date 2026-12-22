import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put } from "@nestjs/common"
import { Public } from "../common/decorators/public.decorator.js"
import { CreateRoleDto } from "./dto/create-role.dto.js"
import { RoleService } from "./role.service.js"
import { UpdateRoleDto } from "./dto/update-role.dto.js"
import { Authenticated, RequirePermission } from "./decorators/permission.decorator.js"

@Controller('admin')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}
  
  @RequirePermission('CREATE', 'ROLE')
  @Post('roles')
  @HttpCode(HttpStatus.CREATED)
  async createRole(@Body() createRoleDto: CreateRoleDto) {
    return this.roleService.createRole(createRoleDto)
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

  @RequirePermission('DELETE', 'ROLE')
  @Delete('roles/:id')
  @HttpCode(HttpStatus.OK)
  async deleteRole(
    @Param('id', ParseUUIDPipe ) id: string,
  ) {
    return this.roleService.deleteRole(id)
  }
}
