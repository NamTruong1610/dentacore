import { DomainError } from '../common/errors/domain.error.js';

export class EmailChangeRateLimitedError extends DomainError {
  readonly kind = 'rate_limited';
  readonly code = 'EMAIL_CHANGE_RATE_LIMITED';
  constructor() {
    super('Too many email changes for this employee. Try again later.');
  }
}

export class CurrentEmailMismatchError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'CURRENT_EMAIL_MISMATCH';
  constructor() {
    super('Invalid current email');
  }
}

export class ActiveInviteTokenError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'ACTIVE_INVITE_TOKEN';
  constructor() {
    super('Employee has an active invite token. Revoke it before changing the email.');
  }
}

export class ActivePasswordResetTokenError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'ACTIVE_PASSWORD_RESET_TOKEN';
  constructor() {
    super('Employee has an active password reset token. Revoke it before changing the email.');
  }
}

/** The email changed between reading the employee and writing the new address. */
export class EmailUpdateConflictError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'EMAIL_UPDATE_CONFLICT';
  constructor() {
    super("Failed to update employee's email");
  }
}

export class DeactivationFailedError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'DEACTIVATION_FAILED';
  constructor() {
    super('Failed to deactivate account');
  }
}

export class ReactivationFailedError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'REACTIVATION_FAILED';
  constructor() {
    super('Failed to reactivate account');
  }
}