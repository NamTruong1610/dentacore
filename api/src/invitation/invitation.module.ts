import { Module } from '@nestjs/common';
import { CryptoModule } from '../common/crypto/crypto.module.js';
import { EmployeeModule } from '../employee/employee.module.js';
import { MailModule } from '../mail/mail.module.js';
import { MfaModule } from '../mfa/mfa.module.js';
import { InviteEmailHandler } from './handlers/invite-email.handler.js';
import { InvitationService } from './invitation.service.js';
import { InviteTokenRepository } from './invite-token.repository.js';
import { PendingInvitationStore } from './stores/pending-invitation.store.js';
import { InvitationAdminController } from './invitation-admin.controller.js';
import { InvitationController } from './invitation.controller.js';

@Module({
  imports: [EmployeeModule, MailModule, CryptoModule, MfaModule],
  exports: [InvitationService],
  providers: [InvitationService, InviteTokenRepository, InviteEmailHandler, PendingInvitationStore],
  controllers: [InvitationController, InvitationAdminController]
})
export class InvitationModule {}
