import { DomainError } from '../common/errors/domain.error.js';

/** Thrown for a wrong current password and for a step-up lockout alike. */
export class InvalidCurrentPasswordError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'INVALID_CURRENT_PASSWORD';
  constructor() {
    super('Invalid password');
  }
}

export class NewPasswordSameAsOldError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'NEW_PASSWORD_SAME_AS_OLD';
  constructor() {
    super('New password must not match old password');
  }
}