import { ArrayUnique, IsArray, IsUUID } from "class-validator";

export class DeleteRolesDto {
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  roleIds: string[]
}