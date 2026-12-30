import { Injectable } from '@nestjs/common';
import { AttemptCounter } from '../../redis/attempt-counter.js';
import { EmployeeManagementRedisKeys, EmployeeManagementRedisTtl } from './employee-management-redis.keys.js';

@Injectable()
export class EmailChangeLimitsStore {
  constructor(
    private readonly counter: AttemptCounter,
  ) { }

  async registerEmailChange(employeeId: string) {
    return await this.counter.hit(
      EmployeeManagementRedisKeys.emailChangeKey(employeeId),
      EmployeeManagementRedisTtl.emailChange
    );
  }

}