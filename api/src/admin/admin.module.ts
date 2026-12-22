import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { AdminRepository } from './admin.repository.js';
import { EmployeeModule } from '../employee/employee.module.js';
import { InvitationModule } from '../invitation/invitation.module.js';
import { PasswordResetModule } from '../password-reset/password-reset.module.js';
import { MailModule } from '../mail/mail.module.js';
import { EmailChangeHandler } from './handlers/email-change.handler.js';
import { AuthModule } from '../authentication/auth.module.js';
import { AdminLimitsStore } from './stores/admin-limits.store.js';

@Module({
  controllers: [AdminController],
  providers: [AdminService, AdminRepository, EmailChangeHandler, AdminLimitsStore],
  imports: [EmployeeModule, InvitationModule, PasswordResetModule, MailModule, AuthModule]
})
export class AdminModule {}
