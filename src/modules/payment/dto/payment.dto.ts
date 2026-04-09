import { IsEnum, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '../../../enums';

export class CreatePaymentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  orderId: number;

  @IsEnum(PaymentMethod, { message: 'Phương thức thanh toán không hợp lệ. Chỉ chấp nhận: VNPAY, COD' })
  method: PaymentMethod;
}
