import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { CryptoModule } from '../common/crypto/crypto.module.js';
import { EmployeeModule } from '../employee/employee.module.js';
import { MfaModule } from '../mfa/mfa.module.js';
import { SessionStore } from './stores/session.store.js';
import { MfaChallengeStore } from './stores/mfa-challenge.store.js';
import { APP_GUARD } from '@nestjs/core';
import { SessionGuard } from './guards/session.guard.js';
import { PermissionsGuard } from '../rbac/guards/permissions.guard.js';
import { RbacModule } from '../rbac/rbac.module.js';
import { ThrottlerBehindProxyGuard } from './guards/throttler-behind-proxy.guard.js';
import { AuthAttemptsStore } from './stores/auth-attempts.store.js';

@Module({
  imports: [CryptoModule, EmployeeModule, MfaModule, RbacModule],
  exports: [SessionStore, AuthAttemptsStore],
  providers: [
    AuthService, SessionStore, MfaChallengeStore, AuthAttemptsStore,
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useExisting: PermissionsGuard },
    { provide: APP_GUARD, useClass: ThrottlerBehindProxyGuard },
  ],
  controllers: [AuthController],
})
export class AuthModule {}
