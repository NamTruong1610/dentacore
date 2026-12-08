import { Injectable } from '@nestjs/common';
import { AttemptCounter } from '../../redis/attempt-counter.js';
import { AdminRedisKeys, AdminRedisTtl } from './admin-redis.keys.js';

@Injectable()
export class AdminLimitsStore {
  constructor(
    private readonly counter: AttemptCounter,
  ) { }

  async registerInviteSend(email: string) {
    return await this.counter.hit(
      AdminRedisKeys.inviteSendKey(email),
      AdminRedisTtl.invite
    );
  }

  async registerEmailChange(employeeId: string) {
    return await this.counter.hit(
      AdminRedisKeys.emailChangeKey(employeeId),
      AdminRedisTtl.emailChange
    );
  }

}