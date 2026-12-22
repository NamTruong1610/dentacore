import { Transform } from "class-transformer"
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from "class-validator"

export class CreateRoleDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value?.trim().toLowerCase()))
  name: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value?.trim().toLowerCase()))
  description?: string

  @IsBoolean()
  @IsNotEmpty()
  isSystem: boolean
}