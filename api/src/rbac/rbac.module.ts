import { Module } from '@nestjs/common';
import { PermissionsGuard } from './guards/permissions.guard.js';
import { PermissionRepository } from './permission.repository.js';
import { PermissionService } from './permission.service.js';
import { RoleController } from './role.controller.js';
import { RoleRepository } from './role.repository.js';
import { RoleService } from './role.service.js';
import { PermissionCacheStore } from './stores/permission-cache.store.js';
import { PermissionController } from './permission.controller.js';

@Module({
  providers: [
    PermissionRepository, 
    PermissionService, 
    PermissionCacheStore, 
    PermissionsGuard,
    RoleService,
    RoleRepository
  ],
  exports: [PermissionService, PermissionsGuard, RoleService],
  controllers: [
    RoleController,
    PermissionController
  ]
})
export class RbacModule {}
