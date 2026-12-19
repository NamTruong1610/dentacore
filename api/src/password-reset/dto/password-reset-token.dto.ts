import { Transform } from "class-transformer";
import { IsNotEmpty, IsString } from "class-validator";

export class PasswordResetTokenDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  resetToken: string
}