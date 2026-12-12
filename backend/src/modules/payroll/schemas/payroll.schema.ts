import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PayrollDocument = Payroll & Document;

export enum PayrollStatus {
  DRAFT = 'draft',
  PROCESSED = 'processed',
  PAID = 'paid',
  CANCELLED = 'cancelled',
}

@Schema({ timestamps: true, collection: 'payroll' })
export class Payroll {
  @Prop({ type: Types.ObjectId, ref: 'Employee', required: true, index: true })
  employeeId: Types.ObjectId;

  @Prop({ required: true })
  month: number; // 1-12

  @Prop({ required: true })
  year: number;

  @Prop({ required: true })
  payPeriodStart: Date;

  @Prop({ required: true })
  payPeriodEnd: Date;

  // Earnings
  @Prop({ default: 0 }) basic: number;
  @Prop({ default: 0 }) hra: number;
  @Prop({ default: 0 }) conveyanceAllowance: number;
  @Prop({ default: 0 }) medicalAllowance: number;
  @Prop({ default: 0 }) specialAllowance: number;
  @Prop({ default: 0 }) overtimePay: number;
  @Prop({ default: 0 }) bonus: number;
  @Prop({ default: 0 }) grossEarnings: number;

  // Deductions
  @Prop({ default: 0 }) pf: number;
  @Prop({ default: 0 }) esi: number;
  @Prop({ default: 0 }) tds: number;
  @Prop({ default: 0 }) loanDeduction: number;
  @Prop({ default: 0 }) otherDeductions: number;
  @Prop({ default: 0 }) totalDeductions: number;

  // Net
  @Prop({ default: 0 }) netSalary: number;

  // Attendance info for the period
  @Prop({ default: 0 }) workingDays: number;
  @Prop({ default: 0 }) presentDays: number;
  @Prop({ default: 0 }) absentDays: number;
  @Prop({ default: 0 }) leaveDays: number;
  @Prop({ default: 0 }) holidayDays: number;
  @Prop({ default: 0 }) overtimeHours: number;

  @Prop({ enum: Object.values(PayrollStatus), default: PayrollStatus.DRAFT })
  status: PayrollStatus;

  @Prop()
  paymentDate: Date;

  @Prop()
  paymentMethod: string;

  @Prop()
  transactionId: string;

  @Prop()
  salarySlipUrl: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  processedBy: Types.ObjectId;
}

export const PayrollSchema = SchemaFactory.createForClass(Payroll);
PayrollSchema.index({ employeeId: 1, month: 1, year: 1 }, { unique: true });
PayrollSchema.index({ year: -1, month: -1, status: 1 });
