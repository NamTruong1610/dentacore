
import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import { CurrentUserPayload } from '../../auth/decorators/current-user.decorator.js';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP')
  use(req: Request, res: Response, next: NextFunction) {
    res.on('finish', () => {
      const start = Date.now();
      res.on('finish', () => {
        const entry = {
          method: req.method,
          url: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Date.now() - start,
          ip: req.ip,
          employeeId: (req as Request & { user?: CurrentUserPayload }).user?.id,
        };
        if (res.statusCode >= 500) this.logger.error('Request failed', entry);
        else if (res.statusCode >= 400) this.logger.warn('Request rejected', entry);
        else this.logger.log('Request completed', entry);
      });
    })

    next();
  }
}
