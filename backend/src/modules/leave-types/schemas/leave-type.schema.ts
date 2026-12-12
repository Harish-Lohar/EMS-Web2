import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Role } from '../../../common/decorators/roles.decorator';

export type LeaveTypeDocument = LeaveType & Document;

@Schema({ timestamps: true, collection: 'leave_types' })
export class LeaveType {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true })
  description: string;

  @Prop({ required: true, min: 0 })
  maxDaysPerYear: number;

  @Prop({ default: false })
  carryForward: boolean;

  @Prop({ default: 0 })
  carryForwardLimit: number;

  @Prop({ default: 0, comment: 'Months after which carried forward balance expires (0 = no expiry)' })
  carryForwardExpiryMonths: number;

  @Prop({ default: 'yearly', enum: ['yearly', 'monthly'], comment: 'yearly = lump sum at year start, monthly = accrue per month' })
  accrualType: string;

  @Prop({ default: 0, comment: 'Days credited per month (only for monthly accrual)' })
  monthlyAccrualDays: number;

  @Prop({ default: 0, comment: 'Days after which doctor certificate is required (0 = never)' })
  requiresDoctorCertificateAfter: number;

  @Prop({ default: false, comment: 'If true and balance=0, applying converts to LOP automatically' })
  convertToLOPWhenEmpty: boolean;

  @Prop({ default: true })
  isPaid: boolean;

  @Prop({ type: [String], enum: Role, default: [Role.EMPLOYEE, Role.INTERN, Role.MANAGER] })
  applicableRoles: Role[];

  @Prop({ default: true })
  requiresApproval: boolean;

  @Prop({ default: false })
  allowHalfDay: boolean;

  @Prop({ default: 0 })
  minNoticeDays: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: '#4CAF50' })
  colorCode: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;
}

export const LeaveTypeSchema = SchemaFactory.createForClass(LeaveType);

LeaveTypeSchema.index({ name: 1 }, { unique: true });
LeaveTypeSchema.index({ isActive: 1 });
