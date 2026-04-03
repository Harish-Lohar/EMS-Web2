import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type EmsDocumentDocument = EmsDocument & Document;

export enum DocumentType {
  AADHAR = 'aadhar',
  PAN = 'pan',
  PASSPORT = 'passport',
  OFFER_LETTER = 'offer_letter',
  APPOINTMENT_LETTER = 'appointment_letter',
  SALARY_SLIP = 'salary_slip',
  EXPERIENCE_LETTER = 'experience_letter',
  RELIEVING_LETTER = 'relieving_letter',
  EDUCATION_CERTIFICATE = 'education_certificate',
  OTHER = 'other',
}

@Schema({ timestamps: true, collection: 'documents' })
export class EmsDocument {
  @Prop({ type: Types.ObjectId, ref: 'Employee', required: true, index: true })
  employeeId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ enum: Object.values(DocumentType), required: true, index: true })
  type: DocumentType;

  @Prop({ required: true })
  fileUrl: string;

  @Prop()
  publicId: string;

  @Prop()
  mimeType: string;

  @Prop({ default: 0 })
  fileSize: number;

  @Prop()
  description: string;

  @Prop({ default: false })
  isVerified: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  verifiedBy: Types.ObjectId;

  @Prop()
  verifiedAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  uploadedBy: Types.ObjectId;

  @Prop({ default: true })
  isActive: boolean;
}

export const EmsDocumentSchema = SchemaFactory.createForClass(EmsDocument);
EmsDocumentSchema.index({ employeeId: 1, type: 1 });
