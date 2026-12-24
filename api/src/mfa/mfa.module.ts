import { Module } from '@nestjs/common';
import { CryptoModule } from '../common/crypto/crypto.module.js';
import { MfaCredentialsRepository } from './mfa-credentials.repository.js';
import { MfaService } from './mfa.service.js';

@Module({
  providers: [MfaService, MfaCredentialsRepository],
  exports: [MfaService],
  imports: [CryptoModule]
})
export class MfaModule {}
