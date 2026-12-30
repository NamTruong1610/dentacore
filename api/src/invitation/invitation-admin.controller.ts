import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator.js';
import { InvitePasswordSetupDto } from './dto/invite-password-setup.dto.js';
import { InviteTokenValidityDto } from './dto/invite-token-validity.dto.js';
import { TOTPVerificationDto } from './dto/totp-verification.dto.js';
import { InvitationService } from './invitation.service.js';
import { RequirePermission } from '../rbac/decorators/permission.decorator.js';
import { CurrentUser } from '../authentication/decorators/current-user.decorator.js';
import type { CurrentUserPayload } from '../common/types/request-user.js';
import { InviteEmployeeDto } from './dto/invite-employee.dto.js';

@Public()
@Controller('admin')
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) { }

  @RequirePermission('CREATE', 'EMPLOYEE')
  @Post('admin/employees')
  @HttpCode(HttpStatus.NO_CONTENT)
  inviteNewEmployee(
    @CurrentUser() user: CurrentUserPayload,
    @Body() inviteEmployeeDto: InviteEmployeeDto
  ) {
    return this.invitationService.inviteEmployee(user.id, inviteEmployeeDto.email)
  }

}
