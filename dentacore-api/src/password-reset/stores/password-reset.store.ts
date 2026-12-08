import { Inject, Injectable } from '@nestjs/common';

import { REDIS_AUTH } from '../../redis/redis.constants.js';
import { Redis } from 'ioredis';
import { AttemptCounter } from '../../redis/attempt-counter.js';
import { RedisUtils } from '../../redis/redis.utils.js';
import { PasswordResetKeys, PasswordResetTtl } from './password-reset-redis.keys.js';

@Injectable()
export class PasswordResetStore {
  constructor(
    @Inject(REDIS_AUTH) private readonly redis: Redis,
    private readonly counter: AttemptCounter,
  ) { }

  async registerAttempt(passwordResetTokenHash: string, passwordResetTokenHashSecs: number) {
    return await this.counter.hit(
      PasswordResetKeys.counterKey(passwordResetTokenHash),
      passwordResetTokenHashSecs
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