import { Injectable, Logger } from '@nestjs/common';
import { PermissionRepository } from './permission.repository.js';
import { PermissionCacheStore } from './stores/permission-cache.store.js';

@Injectable()
export class PermissionService {
  constructor(
    private readonly permissionRepo: PermissionRepository,
    private readonly permissionStore: PermissionCacheStore,
  ) {}

  private readonly logger = new Logger(PermissionService.name);

  private async writeCache(employeeId: string, permKeys: string[]) {
    try {
      await this.permissionStore.create(employeeId, permKeys)
    } catch (error) {
      this.logger.warn('Permission cache write failed', error)
    }
  }

  async getPermissionsByEmployeeId(employeeId: string) {
    let cacheAvailable = true
    let permissionSet: Set<string> | null = null
    try {
      permissionSet = await this.permissionStore.get(employeeId)
    } catch (error) {
      cacheAvailable = false
      this.logger.warn('Permission cache read failed; using the database', error)
    }

    if (permissionSet) return permissionSet

    const permissionRecords = await this.permissionRepo.getPermissionsByEmployeeId(employeeId)
    const permKeys: string[] = []

    for (const perm of permissionRecords) {
      if (perm) permKeys.push(`${perm.action}:${perm.target}`)
    }

    if (cacheAvailable) await this.writeCache(employeeId, permKeys)

    return new Set<string>(permKeys)
  }

  async getPermissions() {
    const permissionRecords = await this.permissionRepo.findAllPermissions()
    return {permissions: permissionRecords}
  }

}
