import { Module } from '@nestjs/common';
import { AuthModule } from '../authentication/auth.module.js';
import { EmployeeModule } from '../employee/employee.module.js';
import { InvitationModule } from '../invitation/invitation.module.js';
import { MailModule } from '../mail/mail.module.js';
import { PasswordResetModule } from '../password-reset/password-reset.module.js';
import { AdminController } from './admin.controller.js';
import { AdminRepository } from './admin.repository.js';
import { AdminService } from './admin.service.js';
import { EmailChangeHandler } from './handlers/email-change.handler.js';
import { AdminLimitsStore } from './stores/admin-limits.store.js';
import { RbacModule } from '../rbac/rbac.module.js';

@Module({
  controllers: [AdminController],
  providers: [AdminService, AdminRepository, EmailChangeHandler, AdminLimitsStore],
  imports: [EmployeeModule, InvitationModule, PasswordResetModule, MailModule, AuthModule, RbacModule]
})
export class AdminModule {}
