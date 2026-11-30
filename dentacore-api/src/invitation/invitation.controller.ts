import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { InviteEmployeeDto } from './dto/invite-employee.dto.js';
import { InvitationService } from './invitation.service.js';
import { CurrentUser, type CurrentUserPayload } from '../auth/decorators/current-user.decorator.js';
import { RequirePermission } from '../rbac/decorators/permission.decorator.js';

@Controller('invite')
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) {}
  
  @RequirePermission('CREATE', 'EMPLOYEE')
  @Post()
  @HttpCode(HttpStatus.OK)
  inviteNewEmployee(
    @CurrentUser() user: CurrentUserPayload,
    @Body() inviteEmployeeDto: InviteEmployeeDto
  ) {
    return this.invitationService.inviteEmployee(user.id, inviteEmployeeDto.email)
  }
}
