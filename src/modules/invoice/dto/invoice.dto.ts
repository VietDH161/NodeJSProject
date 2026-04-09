import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateInvoiceDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  orderId: number;

  @IsNotEmpty()
  @IsString()
  billingAddress: string;

  @IsOptional()
  @IsString()
  taxCode?: string;

  @IsOptional()
  @IsString()
  companyName?: string;
}
