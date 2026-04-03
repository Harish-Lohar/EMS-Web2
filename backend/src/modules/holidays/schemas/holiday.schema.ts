import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type HolidayDocument = Holiday & Document;

@Schema({ timestamps: true, collection: 'holidays' })
export class Holiday {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, index: true })
  date: Date;

  @Prop({ enum: ['national', 'regional', 'optional'], default: 'national' })
  type: string;

  @Prop()
  description: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const HolidaySchema = SchemaFactory.createForClass(Holiday);
HolidaySchema.index({ date: 1 });
