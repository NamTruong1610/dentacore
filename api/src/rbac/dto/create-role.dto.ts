import { Transform } from "class-transformer"
import { ArrayUnique, IsArray, IsNotEmpty, IsOptional, IsString, IsUUID } from "class-validator"

export class CreateRoleDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value?.trim()))
  name: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value?.trim()))
  description?: string

  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  permissionIds: string[]
}