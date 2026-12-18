import { DomainError } from '../common/errors/domain.error.js';

export class MfaAlreadyEnrolledError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'MFA_ALREADY_ENROLLED';
  constructor() {
    super('MFA is already set up for this account');
  }
}