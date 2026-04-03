import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AttendanceDocument = Attendance & Document;

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  HALF_DAY = 'half_day',
  HOLIDAY = 'holiday',
  WEEKEND = 'weekend',
  ON_LEAVE = 'on_leave',
  WFH = 'wfh',
}

@Schema({ timestamps: true, collection: 'attendance' })
export class Attendance {
  @Prop({ type: Types.ObjectId, ref: 'Employee', required: true, index: true })
  employeeId: Types.ObjectId;

  @Prop({ required: true, index: true })
  date: Date;

  @Prop({ enum: Object.values(AttendanceStatus), default: AttendanceStatus.ABSENT })
  status: AttendanceStatus;

  @Prop() checkIn: Date;
  @Prop() checkOut: Date;

  @Prop({ default: 0 })
  workingHours: number;

  @Prop()
  checkInLocation: string;

  @Prop()
  checkOutLocation: string;

  @Prop()
  remarks: string;

  @Prop({ default: false })
  isManualEntry: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  markedBy: Types.ObjectId;

  @Prop({ default: 0 })
  overtimeHours: number;
}

export const AttendanceSchema = SchemaFactory.createForClass(Attendance);
AttendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });
AttendanceSchema.index({ date: -1, status: 1 });
