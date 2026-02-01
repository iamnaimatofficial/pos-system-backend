import { PartialType } from '@nestjs/mapped-types';
import { CreateCustomerDto } from './create-customer.dto';
import {
  IsOptional,
  IsDate,
  IsNumber,
  Min,
  IsBoolean,
} from 'class-validator';

export class UpdateCustomerDto extends PartialType(CreateCustomerDto) {
  @IsOptional()
  @IsDate()
  lastPurchaseAt?: Date;

  @IsOptional()
  @IsNumber()
  @Min(0)
  loyaltyPoints?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  totalSpent?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}