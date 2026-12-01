import { SetMetadata } from '@nestjs/common';

export const RequirePermission = (action: string, target: string) => SetMetadata('permission', { action, target });

export const AllRoles = () => SetMetadata('all', true);