import { DomainError } from '../common/errors/domain.error.js';


export class RoleNotFoundError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'ROLE_NOT_FOUND';
  constructor() {
    super('Role not found');
  }
}