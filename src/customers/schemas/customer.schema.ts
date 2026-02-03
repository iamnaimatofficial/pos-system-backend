import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CustomerDocument = HydratedDocument<Customer>;

@Schema({
  timestamps: true,
  versionKey: false,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Customer {
  @Prop({
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 100,
  })
  firstName: string;

  @Prop({
    required: true,
    trim: true,
    maxlength: 100,
  })
  lastName: string;

  @Prop({
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
    match: /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
  })
  email?: string;

  @Prop({
    required: true,
    unique: true,
    trim: true,
    index: true,
  })
  phone: string;

  @Prop({
    trim: true,
    default: null,
  })
  address?: string;

  @Prop({
    default: 0,
    min: 0,
  })
  loyaltyPoints: number;

  @Prop({
    default: 0,
    min: 0,
  })
  totalSpent: number;

  @Prop({
    default: null,
  })
  lastPurchaseAt?: Date;

  @Prop({
    default: true,
    index: true,
  })
  isActive: boolean;
}

export const CustomerSchema = SchemaFactory.createForClass(Customer);
