import { IsString, IsOptional, MinLength, MaxLength, Matches } from 'class-validator';

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  @MinLength(2)
  fullName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  @Matches(/^[0-9+\-\s()]{7,20}$/, { message: 'Số điện thoại không hợp lệ' })
  phoneNumber?: string;

  @IsString()
  @IsOptional()
  address?: string;
}
