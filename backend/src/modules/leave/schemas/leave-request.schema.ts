import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { LeaveStatus } from '../../../common/enums/leave-status.enum';

export type LeaveRequestDocument = LeaveRequest & Document;

@Schema({ timestamps: true, collection: 'leave_requests' })
export class LeaveRequest {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  employeeId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'LeaveType', required: true })
  leaveTypeId: Types.ObjectId;

  @Prop({ required: true })
  startDate: Date;

  @Prop({ required: true })
  endDate: Date;

  @Prop({ required: true, min: 0.5 })
  totalDays: number;

  @Prop({ default: false })
  halfDay: boolean;

  @Prop({ enum: ['FIRST_HALF', 'SECOND_HALF', null], default: null })
  halfDayType: string;

  @Prop({ required: true, trim: true, minlength: 10 })
  reason: string;

  @Prop({ default: false })
  isEmergency: boolean;

  @Prop({ default: null })
  attachment: string;

  @Prop({
    type: String,
    enum: LeaveStatus,
    default: LeaveStatus.PENDING_MANAGER_APPROVAL,
  })
  status: LeaveStatus;

  @Prop({ default: null })
  managerComment: string;

  @Prop({ default: null })
  hrComment: string;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  approvedByManager: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  approvedByHR: Types.ObjectId;

  @Prop({ default: null })
  managerActionAt: Date;

  @Prop({ default: null })
  hrActionAt: Date;

  @Prop({ default: false })
  isCancellationRequested: boolean;

  @Prop({ default: null })
  cancellationReason: string;

  @Prop({ default: false })
  isCancellationApprovedByManager: boolean;

  @Prop({ default: true, comment: 'True if paid from balance, false if LOP' })
  isPaid: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId;
}

export const LeaveRequestSchema = SchemaFactory.createForClass(LeaveRequest);

LeaveRequestSchema.index({ employeeId: 1 });
LeaveRequestSchema.index({ status: 1 });
LeaveRequestSchema.index({ startDate: 1, endDate: 1 });
LeaveRequestSchema.index({ leaveTypeId: 1 });
LeaveRequestSchema.index({ employeeId: 1, startDate: 1, endDate: 1 });
