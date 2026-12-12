import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LeaveBalanceDocument = LeaveBalance & Document;

@Schema({ timestamps: true, collection: 'leave_balance' })
export class LeaveBalance {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  employeeId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'LeaveType', required: true })
  leaveTypeId: Types.ObjectId;

  @Prop({ required: true })
  year: number;

  @Prop({ default: 0, min: 0 })
  totalDays: number;

  @Prop({ default: 0, min: 0 })
  usedDays: number;

  @Prop({ default: 0, min: 0 })
  pendingDays: number;

  @Prop({ default: 0, min: 0 })
  remainingDays: number;

  @Prop({ default: 0, min: 0 })
  carryForwardDays: number;

  @Prop({ default: 0, comment: 'Month number (1-12) of last accrual' })
  lastAccrualMonth: number;

  @Prop({ type: Date, default: null, comment: 'Date when this balance expires (null = no expiry)' })
  expiryDate: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId;
}

export const LeaveBalanceSchema = SchemaFactory.createForClass(LeaveBalance);

LeaveBalanceSchema.index({ employeeId: 1, year: 1 });
LeaveBalanceSchema.index({ employeeId: 1, leaveTypeId: 1, year: 1 }, { unique: true });
