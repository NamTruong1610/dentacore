import { Inject, Injectable } from '@nestjs/common';

import { REDIS_AUTH } from '../../redis/redis.constants.js';
import { Redis } from 'ioredis';
import { InvitationRedisKeys, InvitationRedisTtl } from './invitation-redis.keys.js';
import { AttemptCounter } from '../../redis/attempt-counter.js';
import { RedisUtils } from '../../redis/redis.utils.js';


interface PendingActivation {
  passwordHash: string,
  encryptedSecret: string,
  employeeId: string
}

@Injectable()
export class PendingInvitationStore {
  constructor(
    @Inject(REDIS_AUTH) private readonly redis: Redis,
    private readonly counter: AttemptCounter,
    private readonly redisUtils: RedisUtils,
  ) { }

  async save(inviteTokenHash: string, data: PendingActivation, tokenExpiresAt: Date) {
    const remaining = Math.floor((tokenExpiresAt.getTime() - Date.now()) / 1000);
    const remainingTtl = Math.min(InvitationRedisTtl.activation, remaining)

    if (remainingTtl <= 0) return false;
    const results = await this.redis
      .multi()
      .set(
        InvitationRedisKeys.activationKey(inviteTokenHash),
        JSON.stringify({ passwordHash: data.passwordHash, encryptedSecret: data.encryptedSecret, employeeId: data.employeeId }),
        "EX",
        remainingTtl // Which ever runs out first, the token's remaining time or the invite challenge (15 mins)
      )
      .del(InvitationRedisKeys.activationAttempts(inviteTokenHash))
      .exec()
    this.redisUtils.assertExecOk(results, 'save pending activation')
    return true
  }
  async get(inviteTokenHash: string) {
    const rawPayload = await this.redis.get(InvitationRedisKeys.activationKey(inviteTokenHash))
    if (!rawPayload) return null
    else return JSON.parse(rawPayload)
  }
  async delete(inviteTokenHash: string) {
    const results = await this.redis
      .multi()
      .del(InvitationRedisKeys.activationKey(inviteTokenHash))
      .del(InvitationRedisKeys.activationAttempts(inviteTokenHash))
      .exec()
    this.redisUtils.assertExecOk(results, 'delete pending activation')
    return;
  }

  async registerAttempt(inviteTokenHash: string, inviteTokenTimeLeftMs: number) {
    return await this.counter.hit(
      InvitationRedisKeys.activationAttempts(inviteTokenHash),
      Math.floor(Math.min(InvitationRedisTtl.attempt * 1000, inviteTokenTimeLeftMs) / 1000)
    );
  }

  async registerInviteSend(email: string) {
    return await this.counter.hit(
      InvitationRedisKeys.inviteSendKey(email),
      InvitationRedisTtl.invite
    );
  }

}