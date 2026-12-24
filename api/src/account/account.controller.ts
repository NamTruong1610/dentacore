import { Body, Controller, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { Response } from 'express';
import { SESSION_COOKIE } from '../authentication/auth.constants.js';
import { CurrentUser } from '../authentication/decorators/current-user.decorator.js';
import type { CurrentUserPayload } from '../common/types/request-user.js';
import { Authenticated } from '../rbac/decorators/permission.decorator.js';
import { AccountService } from './account.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';

@Authenticated()
@Controller('me')
export class AccountController {
  constructor(
    private readonly accountService: AccountService,
    private readonly adapterHost: HttpAdapterHost
  ) {}

  @Post('password/change')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @CurrentUser() user: CurrentUserPayload,
    @Body() changePasswordDto: ChangePasswordDto,
  ){
    return this.accountService.changePassword(user.id, user.sessionIdHash, changePasswordDto)
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @CurrentUser() user: CurrentUserPayload,
    @Res({ passthrough: true }) res: Response
  ) {
    await this.accountService.logout(user.id, user.sessionIdHash)
    this.adapterHost.httpAdapter.clearCookie(res, SESSION_COOKIE, { 
      httpOnly: true, 
      secure: true, 
      sameSite: 'strict', 
      path: '/' 
    });
    return 
  }
}
