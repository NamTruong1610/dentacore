import { DomainError } from '../common/errors/domain.error.js';

export class MfaAlreadyEnrolledError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'MFA_ALREADY_ENROLLED';
  constructor() {
    super('MFA is already set up for this account');
  }
}

/**
 * Thrown for a wrong code and for an OTP lockout alike, so a caller can't tell whether to keep guessing.
 * Shared by account password change, invite setup and password reset.
 */
export class InvalidOtpError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'INVALID_OTP';
  constructor() {
    super('OTP invalid or expired');
  }
}