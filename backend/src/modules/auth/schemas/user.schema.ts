import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Role } from '../../../common/decorators/roles.decorator';

export type UserDocument = User & Document;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, trim: true })
  firstName: string;

  @Prop({ required: true, trim: true })
  lastName: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true })
  email: string;

  @Prop({ select: false })
  password: string;

  @Prop({ enum: Object.values(Role), default: Role.EMPLOYEE, index: true })
  role: Role;

  @Prop({ default: true, index: true })
  isActive: boolean;

  @Prop()
  googleId: string;

  @Prop()
  avatar: string;

  @Prop()
  phone: string;

  @Prop({ select: false })
  refreshToken: string;

  @Prop()
  lastLogin: Date;

  @Prop({ default: false })
  isEmailVerified: boolean;

  @Prop()
  passwordResetToken: string;

  @Prop()
  passwordResetExpires: Date;

  @Prop({ type: Types.ObjectId, ref: 'Employee' })
  employeeId: Types.ObjectId;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ role: 1, isActive: 1 });
