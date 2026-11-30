import { Body, Controller, Param, Post, Put } from '@nestjs/common';
import { ChangeEmailDto } from './dtos/change-email.dto.js';
import { AdminService } from './admin.service.js';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService
  ) {}

  @Post()
  async changeEmail(
    @Param('id') id: string,
    @Body() changeEmailDto: ChangeEmailDto
  ) {
    return this.adminService.changePrimaryEmail(id, changeEmailDto)
  }

  @Put(':id/deactivate')
  async deactivateEmployeeAccount(
    @Param('id') id: string,
  ) {
    return this.adminService.deactivateEmployeeAccount(id)
  }

  @Put(':id/revoke')
  async revokeInviteAndPasswordResetTokens(
    @Param('id') id: string
  ) {
    return this.adminService.revokeInviteAndPasswordResetTokens(id)
  }

  @Put(':id/reactivate')
  async reactivateEmployeeAccount(
    @Param('id') id: string,
  ) {
    return this.adminService.reactivateEmployeeAccount(id)
  }
}
