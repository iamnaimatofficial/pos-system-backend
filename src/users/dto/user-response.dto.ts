import { Expose, Type } from 'class-transformer';

class UserSettingsResponseDto {
  @Expose()
  language: string;

  @Expose()
  theme: 'light' | 'dark';
}

export class UserResponseDto {
  @Expose()
  id: string;

  @Expose()
  username: string;

  @Expose()
  email: string;

  @Expose()
  firstName: string;

  @Expose()
  lastName: string;

  @Expose()
  fullName: string;

  @Expose()
  phone?: string;

  @Expose()
  employeeId?: string;

  @Expose()
  role: string;

  @Expose()
  permissions: string[];

  @Expose()
  branchId?: string;

  @Expose()
  isActive: boolean;

  @Expose()
  lastLoginAt?: Date;

  @Expose()
  @Type(() => UserSettingsResponseDto)
  settings: UserSettingsResponseDto;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  @Expose()
  sessions: Date;
}
