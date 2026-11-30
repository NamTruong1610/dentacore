import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put } from '@nestjs/common';
import { ChangeEmailDto } from './dtos/change-email.dto.js';
import { AdminService } from './admin.service.js';
import { RequirePermission } from '../rbac/decorators/permission.decorator.js';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService
  ) {}

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Patch('employees/:id/email')
  @HttpCode(HttpStatus.OK)
  async changeEmail(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() changeEmailDto: ChangeEmailDto
  ) {
    return this.adminService.changePrimaryEmail(id, changeEmailDto)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put('employees/:id/deactivate')
  @HttpCode(HttpStatus.OK)
  async deactivateEmployeeAccount(
    @Param('id', ParseUUIDPipe ) id: string,
  ) {
    return this.adminService.deactivateEmployeeAccount(id)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put('employees/:id/revoke')
  @HttpCode(HttpStatus.OK)
  async revokeInviteAndPasswordResetTokens(
    @Param('id', ParseUUIDPipe) id: string
  ) {
    return this.adminService.revokeInviteAndPasswordResetTokens(id)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put('employees/:id/reactivate')
  @HttpCode(HttpStatus.OK)
  async reactivateEmployeeAccount(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.reactivateEmployeeAccount(id)
  }
}
