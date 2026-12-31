import { DomainError } from '../common/errors/domain.error.js';


export class RoleNotFoundError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'ROLE_NOT_FOUND';
  constructor() {
    super('Role not found');
  }
}

export class UnknownPermissionError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'PERMISSION_NOT_FOUND';
  constructor() {
    super('Permission not found');
  }
}

export class ActiveRoleError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'ROLE_IS_ACTIVE';
  constructor() {
    super('Role is active');
  }
}

export class SystemRoleProtectedError extends DomainError {
  readonly kind = 'forbidden';
  readonly code = 'SYSTEM_ROLE_PROTECTED';
  constructor() { super('System roles cannot be modified'); }
}

export class LastAdminError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'LAST_ADMIN';
  constructor() { super('At least one active employee must keep a system role'); }
}

export class DateRangeError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'INVALID_DATE_RANGE';
  constructor() { super('Invalid date range'); }
}