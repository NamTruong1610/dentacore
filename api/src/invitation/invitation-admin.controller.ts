import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { InvitationService } from './invitation.service.js';
import { RequirePermission } from '../rbac/decorators/permission.decorator.js';
import { CurrentUser } from '../authentication/decorators/current-user.decorator.js';
import type { CurrentUserPayload } from '../common/types/request-user.js';
import { InviteEmployeeDto } from './dto/invite-employee.dto.js';

@Controller('admin/employees')
export class InvitationAdminController {
  constructor(private readonly invitationService: InvitationService) { }

  @RequirePermission('CREATE', 'EMPLOYEE')
  @Post('invite')
  @HttpCode(HttpStatus.NO_CONTENT)
  inviteNewEmployee(
    @CurrentUser() user: CurrentUserPayload,
    @Body() inviteEmployeeDto: InviteEmployeeDto
  ) {
    return this.invitationService.inviteEmployee(user.id, inviteEmployeeDto.email)
  }

}
