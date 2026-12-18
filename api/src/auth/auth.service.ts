import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { LoginPasswordDto } from './dto/login-password.dto.js';
import { TokenService } from '../common/crypto/token.service.js';
import { EmployeeService } from '../employee/employee.service.js';
import { PasswordHasher } from '../common/crypto/password-hasher.service.js';
import { VerifyOtpDto } from './dto/verify-otp.dto.js';
import { SessionStore } from './stores/session.store.js';
import { MfaChallengeStore } from './stores/mfa-challenge.store.js';
import { MfaService } from '../mfa/mfa.service.js';
import { MAX_CHALLENGE_ATTEMPTS, MAX_LOGIN_ATTEMPTS, MAX_OTP_FAILURES } from './auth.constants.js';
import { AuthAttemptsStore } from './stores/auth-attempts.store.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly employeeService: EmployeeService,
    private readonly passwordHasher: PasswordHasher,
    private readonly mfaService: MfaService,
    private readonly mfaChallengeStore: MfaChallengeStore,
    private readonly sessionStore: SessionStore,
    private readonly authAttempts: AuthAttemptsStore,
    private readonly logger = new Logger(AuthService.name)
  ) { }

  private async registerLoginFailure(employeeNumber: string) {
    const failures = await this.authAttempts.registerLoginFailure(employeeNumber)
    if (failures === MAX_LOGIN_ATTEMPTS) {
      this.logger.warn('Login locked: too many failed attempts', { employeeNumber })
    }
  }

  async login(loginPasswordDto: LoginPasswordDto) {

    if (await this.authAttempts.loginFailures(loginPasswordDto.employeeNumber) >= MAX_LOGIN_ATTEMPTS) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const employeeRecord = await this.employeeService.findActiveByEmployeeNo(loginPasswordDto.employeeNumber)

    if (!employeeRecord) {
      await this.registerLoginFailure(loginPasswordDto.employeeNumber)
      throw new UnauthorizedException('Invalid credentials')
    }

    const passwordMatched = await this.passwordHasher.compare(loginPasswordDto.password, employeeRecord.passwordHash)

    if (!passwordMatched) {
      await this.authAttempts.registerLoginFailure(loginPasswordDto.employeeNumber)
      throw new UnauthorizedException('Invalid credentials')
    }

    const mfaChallengeIdRaw = await this.mfaChallengeStore.create(employeeRecord.id, loginPasswordDto.rememberMe)

    await this.authAttempts.clearLoginFailures(loginPasswordDto.employeeNumber)
    return mfaChallengeIdRaw
  }

  async verifyOtp(verifyOtpDto: VerifyOtpDto, ip: string, userAgent: string | undefined) {
    const mfaChallengeIdHash = this.tokenService.digest(verifyOtpDto.mfaChallengeIdRaw)


    const parsedMfaPayload = await this.mfaChallengeStore.get(mfaChallengeIdHash)

    if (!parsedMfaPayload) {
      throw new UnauthorizedException('Invalid credentials')
    }

    const attempts = await this.mfaChallengeStore.registerAttempt(mfaChallengeIdHash)
    if (attempts > MAX_CHALLENGE_ATTEMPTS) {
      if (attempts === MAX_CHALLENGE_ATTEMPTS + 1) {
        this.logger.warn('MFA challenge revoked: too many attempts', { employeeId: parsedMfaPayload.employeeId })
      }
      await this.mfaChallengeStore.consume(mfaChallengeIdHash)
      throw new UnauthorizedException('Invalid credentials')
    }

    const employeeId: string = parsedMfaPayload.employeeId
    const rememberMe: boolean = parsedMfaPayload.rememberMe

    const employeeRecord = await this.employeeService.findActiveByEmployeeId(employeeId)

    if (!employeeRecord) {
      throw new UnauthorizedException('Invalid credentials')
    }

    if (await this.authAttempts.otpFailures(employeeRecord.id) >= MAX_OTP_FAILURES) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const claimed = await this.mfaService.verifyAndClaim(employeeRecord.id, verifyOtpDto.otp)
    if (!claimed) {
      const otpFailures = await this.authAttempts.registerOtpFailure(employeeRecord.id)
      if (otpFailures === MAX_OTP_FAILURES) {
        this.logger.warn('OTP locked: too many failed codes', { employeeId: employeeRecord.id })
      }
      throw new UnauthorizedException('Invalid credentials');
    }

    const consumed = await this.mfaChallengeStore.consume(mfaChallengeIdHash)
    if (!consumed) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Create new session
    const { sessionIdRaw, absoluteExpiresAt } = await this.sessionStore.create(employeeRecord.id, rememberMe, ip, userAgent)

    return { sessionIdRaw, absoluteExpiresAt, rememberMe }
  }


}

