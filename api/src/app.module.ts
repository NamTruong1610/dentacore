import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { OutboxModule, OutboxStorage } from '@nestjs/outbox';
import { fromPrisma, PostgresOutboxStore } from '@nestjs/outbox/postgres';
import { ThrottlerModule } from '@nestjs/throttler';
import { ClsModule } from 'nestjs-cls';
import { AccountModule } from './account/account.module.js';
import { EmployeeManagementModule } from './employee-management/employee-management.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './authentication/auth.module.js';
import { CryptoModule } from './common/crypto/crypto.module.js';
import { DomainError } from './common/errors/domain.error.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { ApiKeyMiddleware } from './common/middleware/api-key.middleware.js';
import { LoggerMiddleware } from './common/middleware/logger.middleware.js';
import { validateEnv } from './config/env.validation.js';
import { EmployeeModule } from './employee/employee.module.js';
import { InvitationModule } from './invitation/invitation.module.js';
import { MailModule } from './mail/mail.module.js';
import { OutboxAdminModule } from './outbox-admin/outbox-admin.module.js';
import { PasswordResetModule } from './password-reset/password-reset.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PrismaService } from './prisma/prisma.service.js';
import { RbacModule } from './rbac/rbac.module.js';
import { RedisModule } from './redis/redis.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    EmployeeModule,
    InvitationModule,
    PrismaModule,
    CryptoModule,
    OutboxModule.forRoot({
      relay: { pollInterval: '1s' },
      retry: { 
        attempts: 10, 
        backoff: { delay: '1s', maxDelay: '1m' },
        // Business failures (DomainError) won't succeed on retry; dead-letter them at once. Retry everything else.
        retryIf: (error) => !(error instanceof DomainError), 
      },
    }),
    ClsModule.forRoot({
      global: true,
      middleware: { mount: true },
      plugins: [
        new ClsPluginTransactional({
          imports: [PrismaModule],
          adapter: new TransactionalAdapterPrisma({ prismaInjectionToken: PrismaService }),
        }),
      ],
    }),
    ThrottlerModule.forRoot({
      errorMessage: 'Too many requests. Try again later.',
      throttlers: [
        // 100 requests per minute
        {
          name: 'default',
          ttl: 60 * 1000,
          limit: 100,
        },
      ],
    }),
    OutboxAdminModule,
    MailModule,
    AuthModule,
    RedisModule,
    RbacModule,
    PasswordResetModule,
    AccountModule,
    EmployeeManagementModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Registered here rather than with app.useGlobalFilters() so the filter can use dependency injection.
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    {
      provide: PostgresOutboxStore,
      inject: [PrismaService, OutboxStorage],
      useFactory: (prisma: PrismaService, storage: OutboxStorage) =>
        new PostgresOutboxStore({ executor: fromPrisma(prisma) }, storage),

    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // '*splat' applies middleware on all routes
    consumer.apply(LoggerMiddleware, ApiKeyMiddleware).forRoutes('*splat')
  }
}
