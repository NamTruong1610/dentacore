import { Body, Controller, Post } from '@nestjs/common';
import { AccountService } from './account.service.js';
import { CurrentUser, type CurrentUserPayload } from '../auth/decorators/current-user.decorator.js';
import { ChangePasswordDto } from './dtos/change-password.dto.js';
import { AllRoles } from '../rbac/decorators/permission.decorator.js';

@AllRoles()
@Controller('me')
export class AccountController {
  constructor(
    private readonly accountService: AccountService
  ) {}

  @Post('password')
  async changePassword(
    @CurrentUser() user: CurrentUserPayload,
    @Body() changePasswordDto: ChangePasswordDto,
  ){
    return this.accountService.changePassword(user.id, user.sessionIdHash, changePasswordDto)
  }
}
