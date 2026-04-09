import { IsArray, ArrayMinSize, IsInt, IsNotEmpty, IsPhoneNumber, IsString, Min, ValidateNested, IsEnum, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { OrderStatus } from '../../../enums';

export class OrderItemDto {
  @IsInt()
  @Min(1)
  productId: number;

  @IsInt()
  @Min(1)
  quantity: number;
}

export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Đơn hàng phải có ít nhất 1 sản phẩm' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @IsNotEmpty()
  @IsString()
  receiverName: string;

  @IsPhoneNumber('VN', { message: 'Số điện thoại không hợp lệ' })
  receiverPhone: string;

  @IsNotEmpty()
  @IsString()
  receiverAddress: string;
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus, { message: 'Trạng thái không hợp lệ' })
  status: OrderStatus;
}

export class FindOrdersDto {
  @IsOptional()
  lastId?: string;

  @IsOptional()
  take?: string;

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;
}
