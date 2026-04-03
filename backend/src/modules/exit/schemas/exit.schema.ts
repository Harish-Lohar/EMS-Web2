import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ExitDocument = Exit & Document;

export enum ExitStatus {
  INITIATED = 'initiated',
  NOTICE_PERIOD = 'notice_period',
  CLEARANCE_PENDING = 'clearance_pending',
  SETTLEMENT_PENDING = 'settlement_pending',
  COMPLETED = 'completed',
  WITHDRAWN = 'withdrawn',
}

export enum ExitType {
  RESIGNATION = 'resignation',
  TERMINATION = 'termination',
  RETIREMENT = 'retirement',
  END_OF_CONTRACT = 'end_of_contract',
}

@Schema({ timestamps: true, collection: 'exits' })
export class Exit {
  @Prop({ type: Types.ObjectId, ref: 'Employee', required: true, index: true })
  employeeId: Types.ObjectId;

  @Prop({ enum: Object.values(ExitType), required: true })
  exitType: ExitType;

  @Prop({ required: true })
  resignationDate: Date;

  @Prop({ required: true })
  lastWorkingDate: Date;

  @Prop({ default: 30 })
  noticePeriodDays: number;

  @Prop()
  reason: string;

  @Prop({ enum: Object.values(ExitStatus), default: ExitStatus.INITIATED, index: true })
  status: ExitStatus;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  approvedBy: Types.ObjectId;

  @Prop()
  approvedAt: Date;

  // Clearance checklist
  @Prop({
    type: {
      assetReturn: { type: Boolean, default: false },
      accessRevoked: { type: Boolean, default: false },
      libraryReturn: { type: Boolean, default: false },
      hrClearance: { type: Boolean, default: false },
      financeClearance: { type: Boolean, default: false },
      itClearance: { type: Boolean, default: false },
    },
  })
  clearance: {
    assetReturn: boolean;
    accessRevoked: boolean;
    libraryReturn: boolean;
    hrClearance: boolean;
    financeClearance: boolean;
    itClearance: boolean;
  };

  // Final settlement
  @Prop({ default: 0 }) pendingSalary: number;
  @Prop({ default: 0 }) leaveEncashment: number;
  @Prop({ default: 0 }) gratuity: number;
  @Prop({ default: 0 }) deductions: number;
  @Prop({ default: 0 }) netSettlementAmount: number;

  @Prop()
  experienceLetterUrl: string;

  @Prop()
  relievingLetterUrl: string;

  @Prop()
  exitInterviewNotes: string;
}

export const ExitSchema = SchemaFactory.createForClass(Exit);
ExitSchema.index({ employeeId: 1, status: 1 });
// Enforce only one active exit per employee (allow completed/withdrawn to repeat)
ExitSchema.index(
  { employeeId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['initiated', 'notice_period', 'clearance_pending', 'settlement_pending'] },
    },
  },
);
