// src/auth/dto/login.dto.ts
import { IsNotEmpty, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  identifier: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}

// src/auth/dto/refresh-token.dto.ts
