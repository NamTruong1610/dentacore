import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put } from "@nestjs/common"
import { Public } from "../common/decorators/public.decorator.js"
import { CreateRoleDto } from "./dto/create-role.dto.js"
import { RoleService } from "./role.service.js"
import { UpdateRoleDto } from "./dto/update-role.dto.js"

@Public()
@Controller('admin')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}
  
  @Post('roles')
  @HttpCode(HttpStatus.CREATED)
  async createRole(@Body() createRoleDto: CreateRoleDto) {
    return this.roleService.createRole(createRoleDto)
  }

  @Patch('roles/:id')
  @HttpCode(HttpStatus.OK)
  async updateRole(
    @Param('id', ParseUUIDPipe ) id: string,
    @Body() updateRoleDto: UpdateRoleDto
  ) {
    return this.roleService.updateRole(id, updateRoleDto)
  }
}
