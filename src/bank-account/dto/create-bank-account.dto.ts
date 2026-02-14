import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUppercase,
  Length,
  Matches,
  IsNumber,
  Min,
} from 'class-validator';

export class CreateBankAccountDto {
  @IsString()
  @IsNotEmpty()
  @IsUppercase()
  bank: string;

  @IsString()
  @IsNotEmpty()
  accountName: string;

  @IsString()
  @IsNotEmpty()
  accountNumber: string;

  @IsOptional()
  @IsString()
  @IsUppercase()
  @Matches(/^[A-Z0-9]{8,34}$/)
  iban?: string;

  @IsOptional()
  @IsString()
  @IsUppercase()
  branchCode?: string;

  @IsString()
  @IsUppercase()
  @Length(3, 3)
  currency: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  openingBalance?: number;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
