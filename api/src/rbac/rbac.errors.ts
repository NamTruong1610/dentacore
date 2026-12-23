import { DomainError } from '../common/errors/domain.error.js';


export class RoleNotFoundError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'ROLE_NOT_FOUND';
  constructor() {
    super('Role not found');
  }
}

export class UnknownPermissionError extends DomainError {
  readonly kind = 'not_found';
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