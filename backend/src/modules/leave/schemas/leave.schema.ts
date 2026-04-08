import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LeaveDocument = Leave & Document;

export enum LeaveType {
  CASUAL = 'casual',
  SICK = 'sick',
  EARNED = 'earned',
  MATERNITY = 'maternity',
  PATERNITY = 'paternity',
  UNPAID = 'unpaid',
  COMPENSATORY = 'compensatory',
}

export enum LeaveStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

@Schema({ timestamps: true, collection: 'leaves' })
export class Leave {
  @Prop({ type: Types.ObjectId, ref: 'Employee', required: true, index: true })
  employeeId: Types.ObjectId;

  @Prop({ enum: Object.values(LeaveType), required: true })
  leaveType: LeaveType;

  @Prop({ required: true })
  startDate: Date;

  @Prop({ required: true })
  endDate: Date;

  @Prop({ required: true, min: 0.5 })
  numberOfDays: number;

  @Prop({ required: true })
  reason: string;

  @Prop({ enum: Object.values(LeaveStatus), default: LeaveStatus.PENDING, index: true })
  status: LeaveStatus;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  approvedBy: Types.ObjectId;

  @Prop()
  approvedAt: Date;

  @Prop()
  rejectionReason: string;

  @Prop({ default: false })
  isHalfDay: boolean;

  @Prop({ enum: ['first_half', 'second_half'] })
  halfDayType: string;

  @Prop()
  attachmentUrl: string;
}

export const LeaveSchema = SchemaFactory.createForClass(Leave);
LeaveSchema.index({ employeeId: 1, status: 1 });
LeaveSchema.index({ startDate: -1 });

// Leave Balance Schema
export type LeaveBalanceDocument = LeaveBalance & Document;

@Schema({ timestamps: true, collection: 'leave_balances' })
export class LeaveBalance {
  @Prop({ type: Types.ObjectId, ref: 'Employee', required: true, index: true })
  employeeId: Types.ObjectId;

  @Prop({ required: true })
  year: number;

  @Prop({ default: 12 }) casualTotal: number;
  @Prop({ default: 0 }) casualUsed: number;
  @Prop({ default: 0 }) casualAccrued: number;

  @Prop({ default: 12 }) sickTotal: number;
  @Prop({ default: 0 }) sickUsed: number;
  @Prop({ default: 0 }) sickAccrued: number;

  @Prop({ default: 15 }) earnedTotal: number;
  @Prop({ default: 0 }) earnedUsed: number;
  @Prop({ default: 0 }) earnedAccrued: number;

  @Prop({ default: 0 }) unpaidUsed: number;
  @Prop({ default: 0 }) compensatoryTotal: number;
  @Prop({ default: 0 }) compensatoryUsed: number;
}

export const LeaveBalanceSchema = SchemaFactory.createForClass(LeaveBalance);
LeaveBalanceSchema.index({ employeeId: 1, year: 1 }, { unique: true });
