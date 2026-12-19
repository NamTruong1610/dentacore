import { DomainError } from '../common/errors/domain.error.js';

export class ResetTokenInvalidError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'RESET_TOKEN_INVALID';
  constructor() {
    super('Reset token invalid or expired');
  }
}