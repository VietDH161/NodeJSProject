import { IsEnum, IsOptional, IsString, MinLength, ValidateIf } from 'class-validator';
import { LogOpt } from '../../../enums';

export class SwitchLoginMethodDto {
  @IsEnum(LogOpt, { message: 'Phương thức không hợp lệ. Chỉ chấp nhận: EMAIL, GOOGLE, FACEBOOK' })
  newMethod: LogOpt;

  @ValidateIf((o) => o.newMethod === LogOpt.EMAIL)
  @IsString()
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
  newPassword?: string;

  @ValidateIf((o) => o.newMethod === LogOpt.GOOGLE || o.newMethod === LogOpt.FACEBOOK)
  @IsString()
  idToken?: string;
}
