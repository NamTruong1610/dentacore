import { Module } from '@nestjs/common';
import { AccountController } from './account.controller.js';
import { AccountService } from './account.service.js';
import { AccountRepository } from './account.repository.js';
import { CryptoModule } from '../common/crypto/crypto.module.js';
import { MailModule } from '../mail/mail.module.js';
import { AuthModule } from '../authentication/auth.module.js';
import { MfaModule } from '../mfa/mfa.module.js';
import { EmployeeModule } from '../employee/employee.module.js';
import { PasswordResetModule } from '../password-reset/password-reset.module.js';
import { PasswordChangeEmailHandler } from './handlers/password-change.handler.js';

@Module({
  controllers: [AccountController],
  providers: [AccountService, AccountRepository, PasswordChangeEmailHandler],
  imports: [EmployeeModule, MfaModule, CryptoModule, MailModule, AuthModule, PasswordResetModule]
})
export class AccountModule {}
