import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator.js';
import { PermissionService } from '../permission.service.js';


@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionService: PermissionService
  ) { }
  async canActivate(
    context: ExecutionContext,
  ) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const required = this.reflector.getAllAndOverride('permission', [context.getHandler(), context.getClass()]);
    if (required) {

      const { action, target } = required

      const request = context.switchToHttp().getRequest();
      const { id } = request.user;

      const permissionSet = await this.permissionService.getPermissionsByEmployeeId(id)

      // Match permission set with { action, target }
      if (!permissionSet.has(`${action}:${target}`)) {
        throw new ForbiddenException();
      }

      return true
    }

    const authenticated = this.reflector.getAllAndOverride('authenticated', [context.getHandler(), context.getClass()])

    if (authenticated) return true
    throw new ForbiddenException();

  }
}
