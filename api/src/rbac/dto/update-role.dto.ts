import { CreateRoleDto } from "./create-role.dto.js"
import { OmitType, PartialType } from "@nestjs/mapped-types"

export class UpdateRoleDto extends OmitType(CreateRoleDto, ['permissionIds'] as const){
  
}