import { Inject, Injectable } from "@nestjs/common";
import { Redis } from "ioredis";
import { REDIS_AUTH } from "./redis.constants.js";
import { RedisUtils } from "./redis.utils.js";

@Injectable()
export class AttemptCounter {
  constructor(
    @Inject(REDIS_AUTH) private readonly redis: Redis,
    private readonly redisUtils: RedisUtils
  ) {}
  async hit(key: string, ttlSeconds: number) {
    const results = await this.redis
      .multi()
      .incr(key)
      .expire(key, ttlSeconds, 'NX')
      .exec();
    
    this.redisUtils.assertExecOk(results, 'attempt counter');

    const failedAttempts = results![0][1] as number; 
    return failedAttempts;
  }

  async count(key: string) {
    return Number(await this.redis.get(key) ?? 0)
  }

  async reset(key: string) {
    return await this.redis.del(key)
  }
}