import { DomainError } from '../common/errors/domain.error.js';

export class InviteRateLimitedError extends DomainError {
  readonly kind = 'rate_limited';
  readonly code = 'INVITE_RATE_LIMITED';
  constructor() {
    super('Too many invites sent to this email. Try again later.');
  }
}

/** No employee with this email is waiting for an invite (none exists, or they were already invited). */
export class NoUninvitedEmployeeError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'NO_UNINVITED_EMPLOYEE';
  constructor() {
    super('No uninvited employee with this email');
  }
}

/** The employee was invited or removed between the lookup and the update. */
export class EmployeeAlreadyInvitedError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'EMPLOYEE_ALREADY_INVITED';
  constructor() {
    super('Employee already invited or removed');
  }
}

export class InviteTokenInvalidError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'INVITE_TOKEN_INVALID';
  constructor() {
    super('Invite token invalid or expired');
  }
}

/** The pending MFA setup is gone: it expired, or was deleted after too many wrong codes. */
export class MfaSetupExpiredError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'MFA_SETUP_EXPIRED';
  constructor() {
    super('MFA setup expired. Set your password again to restart it.');
  }
}