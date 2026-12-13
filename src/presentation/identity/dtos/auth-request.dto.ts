/**
 * Layer: Presentation (Identity)
 */

import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterRequestDto {
  @IsEmail()
  public email!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  public fullName!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  public password!: string;
}

export class LoginRequestDto {
  @IsEmail()
  public email!: string;

  @IsString()
  @MinLength(1)
  public password!: string;
}
