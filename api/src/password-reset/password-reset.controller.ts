import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator.js';
import { PasswordResetConfirmDto } from './dto/password-reset-confirm.dto.js';
import { PasswordResetRequestDto } from './dto/password-reset-request.dto.js';
import { PasswordResetTokenDto } from './dto/password-reset-token.dto.js';
import { PasswordResetService } from './password-reset.service.js';

@Public()
@Controller('auth/password-reset')
export class PasswordResetController {
  constructor(
    private readonly passwordResetService: PasswordResetService,
  ) { }

  @Throttle({ default: { limit: 5, ttl: 60 * 1000 } })
  @Post('request')
  @HttpCode(HttpStatus.NO_CONTENT)
  async sendPasswordResetRequest(@Body() passwordResetDto: PasswordResetRequestDto) {
    return this.passwordResetService.requestPasswordReset(passwordResetDto)
  }

  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('token/validate')
  @HttpCode(HttpStatus.OK)
  async validate(@Body() passwordResetTokenDto: PasswordResetTokenDto) {
    return this.passwordResetService.validate(passwordResetTokenDto)
  }

  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('token/confirm')
  @HttpCode(HttpStatus.NO_CONTENT)
  async confirm(@Body() passwordResetConfirmDto: PasswordResetConfirmDto) {
    return this.passwordResetService.confirm(passwordResetConfirmDto)
  }
}
