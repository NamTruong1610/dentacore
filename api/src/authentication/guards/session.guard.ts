import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { TokenService } from '../../common/crypto/token.service.js';
import { SessionStore } from '../stores/session.store.js';
import { SESSION_COOKIE } from '../auth.constants.js';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator.js';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly sessionStore: SessionStore,
    private reflector: Reflector
  ) { }

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }
    const request = context.switchToHttp().getRequest()
    const sessionIdRaw = request.cookies[SESSION_COOKIE]
    if (typeof sessionIdRaw !== 'string' || sessionIdRaw === '') throw new UnauthorizedException();
    const sessionIdHash = this.tokenService.digest(sessionIdRaw)

    const parsedPayload = await this.sessionStore.validateAndSlide(sessionIdHash)

    if (!parsedPayload) throw new UnauthorizedException();

    // Set request.user
    request.user = {
      id: parsedPayload.id,
      sessionIdHash
    }

    return true;
  }
}
