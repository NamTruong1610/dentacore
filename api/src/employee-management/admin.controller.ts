import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put } from '@nestjs/common';
import { CurrentUser } from '../authentication/decorators/current-user.decorator.js';
import type { CurrentUserPayload } from '../common/types/request-user.js';
import { InviteEmployeeDto } from '../invitation/dto/invite-employee.dto.js';
import { InvitationService } from '../invitation/invitation.service.js';
import { RequirePermission } from '../rbac/decorators/permission.decorator.js';
import { EmployeeManagementService } from './employee-management.service.js';
import { ChangeEmailDto } from './dto/change-email.dto.js';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly employeeManagementService: EmployeeManagementService,
    private readonly invitationService: InvitationService
  ) {}

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Patch('employees/:id/email')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changeEmail(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() changeEmailDto: ChangeEmailDto
  ) {
    return this.employeeManagementService.changePrimaryEmail(id, changeEmailDto)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put('employees/:id/deactivate')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivateEmployeeAccount(
    @Param('id', ParseUUIDPipe ) id: string,
  ) {
    return this.employeeManagementService.deactivateEmployeeAccount(id)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put('employees/:id/revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeInviteAndPasswordResetTokens(
    @Param('id', ParseUUIDPipe) id: string
  ) {
    return this.employeeManagementService.revokeInviteAndPasswordResetTokens(id)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put('employees/:id/reactivate')
  @HttpCode(HttpStatus.NO_CONTENT)
  async reactivateEmployeeAccount(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.employeeManagementService.reactivateEmployeeAccount(id)
  }
}
