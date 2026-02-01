import { Expose, Transform } from 'class-transformer';

export class CustomerResponseDto {
  @Expose()
  id: string;

  @Expose()
  firstName: string;

  @Expose()
  lastName: string;

  @Expose()
  @Transform(({ value }) => value || null)
  email?: string;

  @Expose()
  phone: string;

  @Expose()
  @Transform(({ value }) => value || null)
  address?: string;

  @Expose()
  loyaltyPoints: number;

  @Expose()
  totalSpent: number;

  @Expose()
  @Transform(({ value }) => value || null)
  lastPurchaseAt?: Date;

  @Expose()
  isActive: boolean;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  @Expose()
  @Transform(({ obj }) => `${obj.firstName} ${obj.lastName}`)
  fullName: string;
}