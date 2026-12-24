import { Inject, Injectable } from '@nestjs/common';

import { REDIS_CACHE } from '../../redis/redis.constants.js';
import { Redis } from 'ioredis';
import { RedisKeys, RedisTtl } from './permission-redis.keys.js';
import { RedisUtils } from '../../redis/redis.utils.js';


@Injectable()
export class PermissionCacheStore {
  constructor(
    @Inject(REDIS_CACHE) private readonly redis: Redis,
    private readonly redisUtils: RedisUtils
  ) { }

  async get(employeeId: string) {
    const rawPayload = await this.redis.get(RedisKeys.permissions(employeeId))
    if (!rawPayload) {
      return null
    }
    const parsedPayload = JSON.parse(rawPayload)
    const permissionSet = new Set<string>(parsedPayload);
    return permissionSet
  }

  async create(employeeId: string, permissionList: string[]) {
    await this.redis.set(RedisKeys.permissions(employeeId), JSON.stringify(permissionList), 'EX', RedisTtl.rbacTtl)
  }

  async deletePermissions(employeeIds: string[]) {
    const tx = this.redis.multi()
    for (const eid of employeeIds) {
      tx.del(RedisKeys.permissions(eid))
    }
    const results = await tx.exec()
    this.redisUtils.assertExecOk(results, `delete all employee permission sets`)
  }

}

