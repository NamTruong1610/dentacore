import { ArrayNotEmpty, ArrayUnique, IsArray, IsUUID } from "class-validator";

export class DeleteRolesDto {
  @IsArray()
  @ArrayUnique()
  @ArrayNotEmpty()
  @IsUUID('all', { each: true })
  roleIds: string[]
}