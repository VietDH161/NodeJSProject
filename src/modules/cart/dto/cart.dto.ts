import { IsInt, IsNotEmpty, IsPhoneNumber, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class AddCartItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number;
}

export class UpdateCartItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  quantity: number;
}

export class CheckoutDto {
  @IsNotEmpty()
  @IsString()
  receiverName: string;

  @IsPhoneNumber('VN', { message: 'Số điện thoại không hợp lệ' })
  receiverPhone: string;

  @IsNotEmpty()
  @IsString()
  receiverAddress: string;
}
