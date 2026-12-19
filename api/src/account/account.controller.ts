import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AccountService } from './account.service.js';
import { CurrentUser, type CurrentUserPayload } from '../auth/decorators/current-user.decorator.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { Authenticated } from '../rbac/decorators/permission.decorator.js';

@Authenticated()
@Controller('me')
export class AccountController {
  constructor(
    private readonly accountService: AccountService
  ) {}

  @Post('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @CurrentUser() user: CurrentUserPayload,
    @Body() changePasswordDto: ChangePasswordDto,
  ){
    return this.accountService.changePassword(user.id, user.sessionIdHash, changePasswordDto)
  }
}
