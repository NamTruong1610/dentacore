import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConsoleLogger, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({
      json: process.env.LOG_JSON === 'true',
      redact: [
        'password', 'currentPassword', 'newPassword', 'retypedPassword', 'rawPassword',
        'otp', 'totp', 'inviteToken', 'resetToken', 'mfaChallengeIdRaw', 'nationalId',
      ],
    }),
  });
  app.set('trust proxy', 'loopback');
  app.useGlobalPipes(new ValidationPipe({
    transform: true,             // controllers receive the @Transform-ed DTO instance, not the raw body
    whitelist: true,             // drop properties the DTO doesn't declare
    forbidNonWhitelisted: true,  // ...and reject the request instead of silently dropping them
  }));
  app.use(cookieParser(process.env.COOKIE_SIGNATURE));
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
