import { DomainError } from './domain.error.js';

/**
 * A conditional write matched no row because the record changed after it was read in the same request
 * (e.g. the employee was deactivated between the lookup and the update). Retrying the request usually works.
 */
export class ConcurrentUpdateError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'CONCURRENT_UPDATE';
  constructor() {
    super('The record changed while this request was being processed. Try again.');
  }
}