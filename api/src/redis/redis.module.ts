import { Global, Inject, Logger, Module, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis, RedisOptions } from 'ioredis';
import { REDIS_AUTH, REDIS_CACHE } from './redis.constants.js';
import { RedisUtils } from './redis.utils.js';
import { AttemptCounter } from './attempt-counter.js';

function createRedisClient(url: string, name: string, overrides: RedisOptions = {}): Redis {
  const logger = new Logger(name);
  const client = new Redis(url, {
    // Batches concurrent commands from many requests into one round trip.
    enableAutoPipelining: true,
    // Fail a command after 3 reconnect attempts instead of hanging the request.
    maxRetriesPerRequest: 3,
    ...overrides
  });
  let down = false;

  // Log only. ioredis reconnects on its own; throwing here would crash the process.
  // ioredis re-emits 'error' on every reconnect attempt; log only the first per outage.
  client.on('error', (err) => {
    if (down) return;
    down = true;
    logger.error('Connection error; reconnecting', err);
  });
  client.on('ready', () => {
    logger.log(down ? 'Reconnected' : 'Connected');
    down = false;
  });
  return client;
}

@Global()
@Module({
  providers: [
    {
      provide: REDIS_AUTH,
      inject: [ConfigService],
      useFactory: (config: ConfigService): Redis => createRedisClient(config.getOrThrow<string>('REDIS_AUTH_URL'), 'RedisSession'),
    },
    {
      provide: REDIS_CACHE,
      inject: [ConfigService],
      useFactory: (config: ConfigService): Redis => createRedisClient(config.getOrThrow<string>('REDIS_CACHE_URL'), 'RedisCache', { commandTimeout: 500 }),
    },
    RedisUtils,
    AttemptCounter
  ],
  exports: [REDIS_AUTH, REDIS_CACHE, RedisUtils, AttemptCounter],
})
export class RedisModule implements OnApplicationShutdown {
  constructor(
    @Inject(REDIS_AUTH) private readonly authClient: Redis,
    @Inject(REDIS_CACHE) private readonly cacheClient: Redis
  ) { }

  // quit() lets in-flight commands finish; disconnect() would drop them.
  // Runs on SIGTERM only if main.ts calls app.enableShutdownHooks().
  async onApplicationShutdown(): Promise<void> {
    await this.authClient.quit();
    await this.cacheClient.quit();
  }
}