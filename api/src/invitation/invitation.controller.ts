import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { InvitationService } from './invitation.service.js';
import { InviteTokenValidityDto } from './dto/invite-token-validity.dto.js';
import { InvitePasswordSetupDto } from './dto/invite-password-setup.dto.js';
import { TOTPVerificationDto } from './dto/totp-verification.dto.js';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator.js';

@Public()
@Controller('invite')
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) {}
  
  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('validate')
  @HttpCode(HttpStatus.OK)
  async validateToken(@Body() inviteTokenDto: InviteTokenValidityDto) {
    return this.invitationService.validateInviteToken(inviteTokenDto)
  }

  @Throttle({ default: { limit: 5, ttl: 60 * 1000 } })
  @Post('password')
  @HttpCode(HttpStatus.OK)
  async setNewPassword(@Body() invitePasswordSetupDto: InvitePasswordSetupDto) {
    return this.invitationService.setNewPassword(invitePasswordSetupDto)
  }

  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('verify')
  @HttpCode(HttpStatus.NO_CONTENT)
  async verifyOtp(@Body() totpDto: TOTPVerificationDto) {
    return this.invitationService.verifyTotp(totpDto)
  }



}
