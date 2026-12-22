import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put } from '@nestjs/common';
import { ChangeEmailDto } from './dto/change-email.dto.js';
import { AdminService } from './admin.service.js';
import { RequirePermission } from '../rbac/decorators/permission.decorator.js';
import { InvitationService } from '../invitation/invitation.service.js';
import { CurrentUser } from '../authentication/decorators/current-user.decorator.js';
import { InviteEmployeeDto } from '../invitation/dto/invite-employee.dto.js';
import type { CurrentUserPayload } from '../common/types/request-user.js';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly invitationService: InvitationService
  ) {}

  @RequirePermission('CREATE', 'EMPLOYEE')
  @Post('employees/invite')
  @HttpCode(HttpStatus.NO_CONTENT)
  inviteNewEmployee(
    @CurrentUser() user: CurrentUserPayload,
    @Body() inviteEmployeeDto: InviteEmployeeDto
  ) {
    return this.invitationService.inviteEmployee(user.id, inviteEmployeeDto.email)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Patch('employees/:id/email')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changeEmail(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() changeEmailDto: ChangeEmailDto
  ) {
    return this.adminService.changePrimaryEmail(id, changeEmailDto)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put('employees/:id/deactivate')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivateEmployeeAccount(
    @Param('id', ParseUUIDPipe ) id: string,
  ) {
    return this.adminService.deactivateEmployeeAccount(id)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put('employees/:id/revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeInviteAndPasswordResetTokens(
    @Param('id', ParseUUIDPipe) id: string
  ) {
    return this.adminService.revokeInviteAndPasswordResetTokens(id)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put('employees/:id/reactivate')
  @HttpCode(HttpStatus.NO_CONTENT)
  async reactivateEmployeeAccount(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.reactivateEmployeeAccount(id)
  }
}
