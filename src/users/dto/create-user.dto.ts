import {
  IsString,
  IsEmail,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsArray,
  MinLength,
  MaxLength,
  IsMongoId,
  ValidateNested,
  IsDate,
  IsPhoneNumber,
  IsNumber,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  CASHIER = 'cashier',
  SUPERVISOR = 'supervisor',
}

class UserSettingsDto {
  @IsOptional()
  @IsString()
  @MaxLength(10)
  language?: string = 'en';

  @IsOptional()
  @IsEnum(['light', 'dark'])
  theme?: 'light' | 'dark' = 'light';
}

class UserSessionDto {
  @IsString()
  jti: string;

  @IsString()
  refreshTokenHash: string;

  @IsDate()
  @Type(() => Date)
  expiresAt: Date;

  @IsDate()
  @Type(() => Date)
  createdAt: Date;

  @IsOptional()
  @IsString()
  ip?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;

  @IsOptional()
  @IsBoolean()
  revoked?: boolean;
}

export class CreateUserDto {
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Transform(({ value }) => value.trim())
  username: string;

  @IsEmail()
  @Transform(({ value }) => value.toLowerCase().trim())
  email: string;

  /**
   * Plain password
   * Hash this in service layer (bcrypt / argon2)
   */
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password: string;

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
  @IsString()
  @IsPhoneNumber()
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  employeeId?: string;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole = UserRole.CASHIER;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[] = [];

  @IsOptional()
  @IsMongoId()
  branchId?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @IsOptional()
  @ValidateNested()
  @Type(() => UserSettingsDto)
  settings?: UserSettingsDto;

  @IsNumber()
  @IsOptional()
  failedAttempts?: number = 0;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UserSessionDto)
  sessions?: UserSessionDto[];
}
