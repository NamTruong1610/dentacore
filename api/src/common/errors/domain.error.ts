export type ErrorKind = 'invalid' | 'unauthenticated' | 'forbidden' | 'not_found' | 'conflict' | 'rate_limited';

/**
 * Base class for expected business failures (bad input, missing record, rule violated).
 * Services throw subclasses; AllExceptionsFilter maps `kind` to an HTTP status, so services
 * stay free of HTTP and can also be called from outbox handlers.
 */
export abstract class DomainError extends Error {
  abstract readonly kind: ErrorKind;
  /** Stable identifier clients can switch on, e.g. 'ACTIVE_INVITE_TOKEN'. Never change one once released. */
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}