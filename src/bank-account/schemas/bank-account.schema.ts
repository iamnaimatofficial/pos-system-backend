import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type BankAccountDocument = HydratedDocument<BankAccount>;

@Schema({
  timestamps: true,
  versionKey: false,
})
export class BankAccount {
  @Prop({
    type: String,
    required: true,
    index: true,
    uppercase: true,
    trim: true,
  })
  bank: string;

  @Prop({
    required: true,
    trim: true,
  })
  accountName: string;
  // Internal label like "Main Operating Account"

  @Prop({
    required: true,
    trim: true,
    immutable: true,
  })
  accountNumber: string;

  @Prop({
    trim: true,
    uppercase: true,
  })
  iban?: string;

  @Prop({
    trim: true,
    uppercase: true,
  })
  branchCode?: string;

  @Prop({
    required: true,
    uppercase: true,
    trim: true,
    length: 3,
    default: 'PKR',
  })
  currency: string;
  // ISO 4217 like PKR, USD

  @Prop({
    default: 0,
  })
  openingBalance: number;

  @Prop({
    default: 0,
  })
  currentBalance: number;
  // Snapshot only — never trust this for accounting logic

  @Prop({
    default: true,
    index: true,
  })
  isActive: boolean;

  @Prop({
    default: false,
  })
  isDefault: boolean;
  // Useful when selecting default payout account

  @Prop({
    default: null,
  })
  closedAt?: Date;
}

export const BankAccountSchema = SchemaFactory.createForClass(BankAccount);
