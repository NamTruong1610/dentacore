import { DomainError } from '../common/errors/domain.error.js';

export class EmployeeNotFoundError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'EMPLOYEE_NOT_FOUND';
  constructor() {
    super('Employee not found');
  }
}

export class EmailInUseError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'EMAIL_IN_USE';
  constructor() {
    super('Email already in use');
  }
}

/** Shared by account password change, invite setup and password reset. */
export class PasswordsDoNotMatchError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'PASSWORDS_DO_NOT_MATCH';
  constructor() {
    super('Passwords do not match');
  }
}