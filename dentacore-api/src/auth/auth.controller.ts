import { Body, Controller, Headers, HttpCode, HttpStatus, Ip, Post, Res } from '@nestjs/common';
import { LoginPasswordDto } from './dto/login-password.dto.js';
import { AuthService } from './auth.service.js';
import { VerifyOtpDto } from './dto/verify-otp.dto.js';
import { HttpAdapterHost } from '@nestjs/core';
import { SESSION_COOKIE } from './auth.constants.js';
import { Public } from './decorators/public.decorator.js';
import { PasswordResetRequestDto } from '../password-reset/dto/password-reset-request.dto.js';
import { PasswordResetService } from '../password-reset/password-reset.service.js';
import { PasswordResetConfirmDto } from '../password-reset/dto/password-reset-confirm.dto.js';
import { PasswordResetTokenDto } from '../password-reset/dto/password-reset-token.dto.js';
import { Throttle } from '@nestjs/throttler';

@Controller('auth')
@Public()
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordResetService: PasswordResetService,
    private readonly adapterHost: HttpAdapterHost
  ) { }

  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginPasswordDto: LoginPasswordDto,
  ) {
    return await this.authService.login(loginPasswordDto)
  }

  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(
    @Body() verifyOtpDto: VerifyOtpDto,
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string | undefined,
    // passthrough:true here leaves response handling to framework.
    // Otherwise you would need to send response manually, like: `res.json({data})`
    @Res({ passthrough: true }) res: Response,
  ) {
    const { sessionIdRaw, rememberMe, absoluteExpiresAt } = await this.authService.verifyOtp(verifyOtpDto, ip, userAgent )
    this.adapterHost.httpAdapter.setCookie(res, SESSION_COOKIE, sessionIdRaw, {
      sameSite: 'strict',
      maxAge: rememberMe === true ? Math.floor((absoluteExpiresAt - Date.now()) / 1000) : undefined,
      secure: true,
      httpOnly: true,
    });
  }

  @Throttle({ default: { limit: 5, ttl: 60 * 1000 } })
  @Post('password-reset/request')
  @HttpCode(HttpStatus.OK)
  async sendPasswordResetRequest(@Body() passwordResetDto: PasswordResetRequestDto) {
    return this.passwordResetService.requestPasswordReset(passwordResetDto)
  }

  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('password-reset/token/validate')
  @HttpCode(HttpStatus.OK)
  async validate(@Body() passwordResetTokenDto: PasswordResetTokenDto) {
    return this.passwordResetService.validate(passwordResetTokenDto)
  }

  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('password-reset/token/confirm')
  @HttpCode(HttpStatus.OK)
  async confirm(@Body() passwordResetConfirmDto: PasswordResetConfirmDto) {
    return this.passwordResetService.confirm(passwordResetConfirmDto)
  }
}
