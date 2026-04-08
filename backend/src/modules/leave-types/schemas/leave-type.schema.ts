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
