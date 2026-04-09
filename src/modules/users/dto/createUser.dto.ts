import { IsString, IsOptional, MinLength, IsEmail, IsEnum, IsPhoneNumber } from 'class-validator';
import { Role } from '../../../enums';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsOptional()
  @MinLength(2)
  fullName?: string;

  @IsPhoneNumber('VN')
  @IsOptional()
  phoneNumber?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsEnum(Role)
  @IsOptional()
  role?: Role;
}
