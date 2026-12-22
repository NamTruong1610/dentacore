import { Transform } from "class-transformer"
import { IsNotEmpty, IsOptional, IsString } from "class-validator"

export class CreateRoleDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value?.trim()))
  name: string

  @IsString()
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value?.trim()))
  description?: string
}