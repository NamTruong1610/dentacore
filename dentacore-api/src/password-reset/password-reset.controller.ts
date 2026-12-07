import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator.js';
import { Throttle } from '@nestjs/throttler';
import { PasswordResetRequestDto } from './dto/password-reset-request.dto.js';
import { PasswordResetTokenDto } from './dto/password-reset-token.dto.js';
import { PasswordResetService } from './password-reset.service.js';
import { PasswordResetConfirmDto } from './dto/password-reset-confirm.dto.js';

@Public()
@Controller('auth/password-reset')
export class PasswordResetController {
  constructor(
    private readonly passwordResetService: PasswordResetService,
  ) { }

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
