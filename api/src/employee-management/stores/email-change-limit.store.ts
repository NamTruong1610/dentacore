import { Injectable } from '@nestjs/common';
import { AttemptCounter } from '../../redis/attempt-counter.js';
import { AdminRedisKeys, AdminRedisTtl } from './admin-redis.keys.js';

@Injectable()
export class EmailChangeLimitsStore {
  constructor(
    private readonly counter: AttemptCounter,
  ) { }

  async registerEmailChange(employeeId: string) {
    return await this.counter.hit(
      AdminRedisKeys.emailChangeKey(employeeId),
      AdminRedisTtl.emailChange
    );
  }

}