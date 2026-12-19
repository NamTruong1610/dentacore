import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError, ErrorKind } from '../errors/domain.error.js';

const STATUS_BY_KIND: Record<ErrorKind, HttpStatus> = {
  invalid: HttpStatus.BAD_REQUEST,
  unauthenticated: HttpStatus.UNAUTHORIZED,
  forbidden: HttpStatus.FORBIDDEN,
  not_found: HttpStatus.NOT_FOUND,
  conflict: HttpStatus.CONFLICT,
  rate_limited: HttpStatus.TOO_MANY_REQUESTS,
};

export interface ErrorResponseBody {
  statusCode: number;
  code: string;
  message: string;
  details?: string[];
}

/**
 * The single place errors become HTTP responses.
 * - DomainError: thrown by services; status comes from `kind`.
 * - HttpException: thrown by guards, middleware, pipes and Nest itself (401, 403, 404, 429, validation); passed through.
 * - Anything else: a bug or an infrastructure failure; logged with its stack and cause, returned as a generic 500.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    // Each branch only decides the body; the response is sent once, at the end.
    let body: ErrorResponseBody;

    if (exception instanceof DomainError) {
      body = { statusCode: STATUS_BY_KIND[exception.kind], code: exception.code, message: exception.message };
    } 
    
    else if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const response = exception.getResponse();
      const message = typeof response === 'string' ? response : (response as { message?: unknown }).message;

      if (Array.isArray(message)) {
        // ValidationPipe puts one message per failed constraint in an array.
        body = { statusCode, code: 'VALIDATION_FAILED', message: 'Validation failed', details: message.map(String) };
      } 
      
      else {
        body = {
          statusCode,
          code: HttpStatus[statusCode] ?? 'HTTP_ERROR',
          message: typeof message === 'string' ? message : exception.message,
        };
      }
    } 
    
    else {
      body = { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, code: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' };
    }

    // 4xx are already recorded by LoggerMiddleware's request line; only failures need the error itself.
    if (body.statusCode >= 500) {
      this.logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, exception);
    }

    // Assumes no response has started yet: every handler returns a value and Nest sends it.
    // If an endpoint ever streams or writes to res directly, handle res.headersSent here first.
    res.status(body.statusCode).json(body);
  }
}