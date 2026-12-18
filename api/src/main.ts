import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConsoleLogger, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({
      logLevels: ['error', 'warn', 'debug', 'fatal', 'log', 'verbose'],
      json: process.env.LOG_JSON === 'true',
      redact: [
        'password', 'currentPassword', 'newPassword', 'retypedPassword', 'rawPassword',
        'otp', 'totp', 'inviteToken', 'resetToken', 'mfaChallengeIdRaw', 'nationalId',
      ],
    }),
  });
  app.set('trust proxy', 'loopback');
  app.useGlobalPipes(new ValidationPipe());
  app.use(cookieParser(process.env.COOKIE_SIGNATURE));
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
