import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { InvitationService } from './invitation.service.js';
import { InviteTokenValidityDto } from './dto/invite-token-validity.dto.js';
import { InvitePasswordSetupDto } from './dto/invite-password-setup.dto.js';
import { TOTPVerificationDto } from './dto/totp-verification.dto.js';

@Controller('invite')
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) {}
  
  @Post('validate')
  @HttpCode(HttpStatus.OK)
  async validateToken(inviteTokenDto: InviteTokenValidityDto) {
    return this.invitationService.validateInviteToken(inviteTokenDto)
  }

  @Post('password')
  @HttpCode(HttpStatus.OK)
  async setNewPassword(invitePasswordSetupDto: InvitePasswordSetupDto) {
    return this.invitationService.setNewPassword(invitePasswordSetupDto)
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(totpDto: TOTPVerificationDto) {
    return this.invitationService.verifyTotp(totpDto)
  }



}
