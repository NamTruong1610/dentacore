import { Module } from '@nestjs/common';
import { PasswordResetService } from './password-reset.service.js';
import { EmployeeModule } from '../employee/employee.module.js';
import { MfaModule } from '../mfa/mfa.module.js';
import { CryptoModule } from '../common/crypto/crypto.module.js';
import { MailModule } from '../mail/mail.module.js';
import { PasswordResetRepository } from './password-reset.repository.js';
import { PasswordResetEmailHandler } from './handlers/password-reset-email.handler.js';
import { AuthModule } from '../authentication/auth.module.js';
import { PasswordResetController } from './password-reset.controller.js';
import { PasswordResetStore } from './stores/password-reset.store.js';

@Module({
  providers: [PasswordResetService, PasswordResetRepository, PasswordResetEmailHandler, PasswordResetStore],
  imports: [EmployeeModule, MfaModule, CryptoModule, MailModule, AuthModule],
  exports: [PasswordResetService],
  controllers: [PasswordResetController]
})
export class PasswordResetModule {}
