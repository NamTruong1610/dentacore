import { Injectable } from "@nestjs/common";
import { AttemptCounter } from "../../redis/attempt-counter.js";
import { RedisKeys, RedisTtl } from "./auth-redis.keys.js";

@Injectable()
export class AuthAttemptsStore {
  constructor(
    private readonly counter: AttemptCounter
  ) { }

  async registerLoginFailure(employeeNumber: string) {
    return await this.counter.hit(RedisKeys.loginFailures(employeeNumber), RedisTtl.loginFailure)
  }
  async loginFailures(employeeNumber: string) {
    return await this.counter.count(RedisKeys.loginFailures(employeeNumber))
  }
  async clearLoginFailures(employeeNumber: string) {
    return await this.counter.reset(RedisKeys.loginFailures(employeeNumber))
  }
  
  async registerOtpFailure(employeeId: string) {
    return await this.counter.hit(RedisKeys.otpFailures(employeeId), RedisTtl.otpFailure)
  }
  
  async otpFailures(employeeId: string) {
    return await this.counter.count(RedisKeys.otpFailures(employeeId))
  }
  
  async registerStepUpFailure(employeeId: string) {
    return await this.counter.hit(RedisKeys.stepUpFailures(employeeId), RedisTtl.stepUpFailure)
  }
  
  async stepUpFailures(employeeId: string) {
    return await this.counter.count(RedisKeys.stepUpFailures(employeeId))
  }
}