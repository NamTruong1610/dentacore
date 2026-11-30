import { Body, Controller, HttpCode, HttpStatus, Param, Patch, Post, Put } from '@nestjs/common';
import { ChangeEmailDto } from './dtos/change-email.dto.js';
import { AdminService } from './admin.service.js';
import { RequirePermission } from '../rbac/decorators/permission.decorator.js';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService
  ) {}

  @RequirePermission('change', 'employee')
  @Patch()
  @HttpCode(HttpStatus.OK)
  async changeEmail(
    @Param('id') id: string,
    @Body() changeEmailDto: ChangeEmailDto
  ) {
    return this.adminService.changePrimaryEmail(id, changeEmailDto)
  }

  @RequirePermission('change', 'employee')
  @Put(':id/deactivate')
  @HttpCode(HttpStatus.OK)
  async deactivateEmployeeAccount(
    @Param('id') id: string,
  ) {
    return this.adminService.deactivateEmployeeAccount(id)
  }

  @RequirePermission('change', 'employee')
  @Put(':id/revoke')
  @HttpCode(HttpStatus.OK)
  async revokeInviteAndPasswordResetTokens(
    @Param('id') id: string
  ) {
    return this.adminService.revokeInviteAndPasswordResetTokens(id)
  }

  @RequirePermission('change', 'employee')
  @Put(':id/reactivate')
  @HttpCode(HttpStatus.OK)
  async reactivateEmployeeAccount(
    @Param('id') id: string,
  ) {
    return this.adminService.reactivateEmployeeAccount(id)
  }
}
