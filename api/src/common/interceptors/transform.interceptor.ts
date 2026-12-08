import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map, Observable } from 'rxjs';

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const response = context.switchToHttp().getResponse()
    const statusCode = response.statusCode ?? 200
    return next.handle().pipe((
      map((data) => ({
        statusCode,
        message: 'Success',
        data
      }))
    ));
  }
}
