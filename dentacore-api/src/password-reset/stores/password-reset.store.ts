import { Injectable } from '@nestjs/common';
import { AttemptCounter } from '../../redis/attempt-counter.js';
import { PasswordResetKeys, PasswordResetTtl } from './password-reset-redis.keys.js';

@Injectable()
export class PasswordResetStore {
  constructor(
    private readonly counter: AttemptCounter,
  ) { }

  async registerAttempt(passwordResetTokenHash: string, ttlSeconds: number) {
    return await this.counter.hit(
      PasswordResetKeys.counterKey(passwordResetTokenHash),
      ttlSeconds
    );
  }

  async registerRequest(employeeNumber: string) {
    const [lastMinute, lastHour] = await Promise.all([
      this.counter.hit(PasswordResetKeys.counterMinute(employeeNumber), PasswordResetTtl.counterMin),
      this.counter.hit(PasswordResetKeys.counterHour(employeeNumber), PasswordResetTtl.counterHr),
    ])
    return { lastMinute, lastHour }
  }

}