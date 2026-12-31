import { Controller, Get, HttpCode, HttpStatus } from "@nestjs/common"
import { RequirePermission } from "./decorators/permission.decorator.js"
import { PermissionService } from "./permission.service.js"

@Controller('admin')
export class PermissionController {
  constructor(
    private readonly permissionService: PermissionService
  ) {}

  @RequirePermission('READ', 'PERMISSION')
  @Get('permissions')
  @HttpCode(HttpStatus.OK)
  async getPermissions() {
    return this.permissionService.getPermissions()
  }

}
