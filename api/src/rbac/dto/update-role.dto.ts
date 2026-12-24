import { OmitType } from "@nestjs/mapped-types"
import { CreateRoleDto } from "./create-role.dto.js"

export class UpdateRoleDto extends OmitType(CreateRoleDto, ['permissionIds'] as const){
  
}