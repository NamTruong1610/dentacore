import { DomainError } from '../common/errors/domain.error.js';

/**
 * Every login and OTP failure throws this same error, whatever the reason (unknown number, wrong password,
 * lockout, expired challenge), so a caller can't tell which accounts exist or which step failed.
 */
export class InvalidCredentialsError extends DomainError {
  readonly kind = 'unauthenticated';
  readonly code = 'INVALID_CREDENTIALS';
  constructor() {
    super('Invalid credentials');
  }
}

/** The session is valid but its employee is no longer active (deactivated mid-session). */
export class SessionInvalidError extends DomainError {
  readonly kind = 'unauthenticated';
  readonly code = 'SESSION_INVALID';
  constructor() {
    super('Session is no longer valid. Sign in again.');
  }
}