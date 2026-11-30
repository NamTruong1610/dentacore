import { Transform } from "class-transformer";
import { IsEmail, IsNotEmpty } from "class-validator";

export class ChangeEmailDto {
  @IsEmail()
  @IsNotEmpty()
  @Transform(({ value }) => value.toLowerCase().trim())
  newEmail: string

  @IsEmail()
  @IsNotEmpty()
  @Transform(({ value }) => value.toLowerCase().trim())
  oldEmail: string
}