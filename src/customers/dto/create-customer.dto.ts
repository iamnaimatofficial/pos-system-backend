import {
  IsString,
  IsEmail,
  IsPhoneNumber,
  IsOptional,
  IsBoolean,
  MinLength,
  MaxLength,
  Matches,
  IsNumber,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateCustomerDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Transform(({ value }) => value.trim())
  firstName: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Transform(({ value }) => value.trim())
  lastName: string;

  @IsOptional()
  @IsEmail()
  @Transform(({ value }) => (value ? value.toLowerCase().trim() : value))
  email?: string;

  @IsString()
  @Matches(/^[\+]?[1-9][0-9]{7,14}$/, {
    message: 'Phone number must be a valid international format',
  })
  @Transform(({ value }) => value.trim())
  phone: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) => (value ? value.trim() : value))
  address?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  loyaltyPoints?: number = 0;

  @IsOptional()
  @IsNumber()
  @Min(0)
  totalSpent?: number = 0;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}