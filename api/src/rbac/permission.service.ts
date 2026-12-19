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

  private async readCache(employeeId: string) {
    try {
      return await this.permissionStore.get(employeeId)
    } catch (error) {
      this.logger.warn('Permission cache read failed; using the database', error)
      return null
    }
  }

  private async writeCache(employeeId: string, permKeys: string[]) {
    try {
      await this.permissionStore.create(employeeId, permKeys)
    } catch (error) {
      this.logger.warn('Permission cache write failed', error)
    }
  }

  async getPermissionsByEmployeeId(employeeId: string) {

    const permissionSet = await this.readCache(employeeId)
    if (permissionSet) return permissionSet

    const permissionRecords = await this.permissionRepo.getPermissionsByEmployeeId(employeeId)

    const permKeys: string[] = []

    for (const perm of permissionRecords) {
      if (perm) permKeys.push(`${perm.action}:${perm.target}`)
    }

    await this.writeCache(employeeId, permKeys)

    return new Set<string>(permKeys)
  }
}
