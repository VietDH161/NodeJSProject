import { IsEnum } from 'class-validator';
import { Role } from '../../../enums';

export class UpdateRoleDto {
  @IsEnum(Role, { message: 'Role không hợp lệ. Chỉ chấp nhận: ADMIN, STAFF, CUSTOMER' })
  role: Role;
}
