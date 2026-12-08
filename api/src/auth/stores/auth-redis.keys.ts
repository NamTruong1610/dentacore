// Single source of truth for key names on the sessions instance,
// so prefixes can't drift between the guard, login, logout and MFA code.
export const RedisKeys = {
  session: (sessionIdHash: string) => `auth:session:${sessionIdHash}`,
  userSessions: (userId: string) => `auth:user:${userId}:sessions`,
  mfaChallenge: (challengeId: string) => `auth:mfa:${challengeId}`,
  mfaAttempts: (challengeId: string) => `auth:mfa:${challengeId}:attempts`,
  loginFailures: (employeeNumber: string) => `auth:login:${employeeNumber}:failures`,
  otpFailures: (employeeId: string) => `auth:otp:${employeeId}:failures`,
  stepUpFailures: (employeeId: string) => `auth:stepup:${employeeId}:failures`
} as const;

// TTLs in seconds. The sessions instance runs `noeviction`, so every
// temporary key must be written with its TTL in the same command (SET ... EX).
export const RedisTtl = {
  sessionIdle: 30 * 60, // capped at the remaining absolute lifetime per request
  sessionAbsolute: 12 * 60 * 60,
  sessionIdleRememberMe: 7 * 24 * 60 * 60,
  sessionRememberMeAbsolute: 30 * 24 * 60 * 60,
  mfaChallenge: 5 * 60,
  loginFailure: 15 * 60,
  otpFailure: 15 * 60,
  stepUpFailure: 15 * 60
} as const;