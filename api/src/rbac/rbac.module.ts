import { Module } from '@nestjs/common';
import { PermissionRepository } from './permission.repository.js';
import { PermissionService } from './permission.service.js';
import { PermissionCacheStore } from './stores/permission-cache.store.js';
import { PermissionsGuard } from './guards/permissions.guard.js';
import { RoleController } from './role.controller.js';
import { RoleService } from './role.service.js';
import { RoleRepository } from './role.repository.js';

@Module({
  providers: [
    PermissionRepository, 
    PermissionService, 
    PermissionCacheStore, 
    PermissionsGuard,
    RoleService,
    RoleRepository
  ],
  exports: [PermissionService, PermissionsGuard],
  controllers: [
    RoleController,
  ]
})
export class RbacModule {}
