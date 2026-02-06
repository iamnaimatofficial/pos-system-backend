import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types, Schema as MongooseSchema } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: true,
  versionKey: false,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class User {
  _id?: Types.ObjectId;

  @Prop({
    required: true,
    unique: true,
    trim: true,
    index: true,
    minlength: 3,
    maxlength: 50,
  })
  username: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^\S+@\S+\.\S+$/,
    index: true,
  })
  email: string;

  @Prop({
    required: true,
    select: false,
  })
  passwordHash: string;

  @Prop({
    required: true,
    trim: true,
  })
  firstName: string;

  @Prop({
    required: true,
    trim: true,
  })
  lastName: string;

  @Prop({ trim: true, index: true })
  phone?: string;

  @Prop({
    unique: true,
    sparse: true,
    index: true,
  })
  employeeId?: string;

  @Prop({
    type: String,
    enum: ['admin', 'manager', 'cashier', 'supervisor', 'owner'],
    default: 'cashier',
    index: true,
  })
  role: 'admin' | 'manager' | 'cashier' | 'supervisor' | 'owner';

  @Prop({
    type: [String],
    default: [],
  })
  permissions: string[];

  @Prop({
    type: Types.ObjectId,
    ref: 'Branch',
    index: true,
  })
  branchId?: Types.ObjectId;

  @Prop({
    default: true,
    index: true,
  })
  isActive: boolean;

  @Prop()
  lastLoginAt?: Date;

  @Prop({ default: 0, select: false })
  failedLoginAttempts: number;

  // Optional: an array of session objects
  @Prop({ type: Array, default: [] })
  sessions: Array<{
    jti: string;
    expiresAt: Date;
    createdAt: Date;
    ip?: string;
    userAgent?: string;
    revoked?: boolean;
  }>;

  @Prop({
    type: {
      language: { type: String, default: 'en' },
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    },
    _id: false,
  })
  settings: {
    language: string;
    theme: 'light' | 'dark';
  };

  @Prop({
    type: Map,
    of: MongooseSchema.Types.Mixed,
  })
  metadata?: Map<string, any>;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});
