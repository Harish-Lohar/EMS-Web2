import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type SettingsDocument = Settings & Document;

@Schema({ timestamps: true, collection: 'settings' })
export class Settings {
  @Prop({ required: true, unique: true })
  key: string;

  @Prop({ type: Object, required: true })
  value: Record<string, any>;

  @Prop()
  updatedBy: string;
}

export const SettingsSchema = SchemaFactory.createForClass(Settings);

export enum SettingKey {
  WORKING_DAYS = 'workingDays',
  OVERTIME_RATE = 'overtimeRate',
  WEEKLY_OFF = 'weeklyOff',
}
