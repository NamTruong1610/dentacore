import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Put } from '@nestjs/common';
import { RequirePermission } from '../rbac/decorators/permission.decorator.js';
import { EmployeeManagementService } from './employee-management.service.js';
import { ChangeEmailDto } from './dto/change-email.dto.js';

@Controller('admin/employees')
export class EmployeeManagementController {
  constructor(
    private readonly employeeManagementService: EmployeeManagementService,
  ) {}

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Patch(':id/email')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changeEmail(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() changeEmailDto: ChangeEmailDto
  ) {
    return this.employeeManagementService.changePrimaryEmail(id, changeEmailDto)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put(':id/deactivate')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivateEmployeeAccount(
    @Param('id', ParseUUIDPipe ) id: string,
  ) {
    return this.employeeManagementService.deactivateEmployeeAccount(id)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put(':id/revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeInviteAndPasswordResetTokens(
    @Param('id', ParseUUIDPipe) id: string
  ) {
    return this.employeeManagementService.revokeInviteAndPasswordResetTokens(id)
  }

  @RequirePermission('UPDATE', 'EMPLOYEE')
  @Put(':id/reactivate')
  @HttpCode(HttpStatus.NO_CONTENT)
  async reactivateEmployeeAccount(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.employeeManagementService.reactivateEmployeeAccount(id)
  }
}
