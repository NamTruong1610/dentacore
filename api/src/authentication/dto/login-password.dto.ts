import { Transform } from "class-transformer";
import { IsBoolean, IsNotEmpty, IsString } from "class-validator";

export class LoginPasswordDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  employeeNumber: string

  @IsNotEmpty()
  @IsString()
  password: string

  @IsBoolean()
  @IsNotEmpty()
  rememberMe: boolean
}