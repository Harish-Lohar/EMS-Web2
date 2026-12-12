import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type NotificationDocument = Notification & Document;

export enum NotificationType {
  HOLIDAY_ADDED = 'HOLIDAY_ADDED',
  HOLIDAY_UPDATED = 'HOLIDAY_UPDATED',
  HOLIDAY_REMOVED = 'HOLIDAY_REMOVED',
  LEAVE_TYPE_ADDED = 'LEAVE_TYPE_ADDED',
  LEAVE_TYPE_UPDATED = 'LEAVE_TYPE_UPDATED',
  LEAVE_TYPE_REMOVED = 'LEAVE_TYPE_REMOVED',
  LEAVE_APPLIED = 'LEAVE_APPLIED',
  LEAVE_APPROVED = 'LEAVE_APPROVED',
  LEAVE_REJECTED = 'LEAVE_REJECTED',
  LEAVE_CANCELLED = 'LEAVE_CANCELLED',
  GENERAL = 'GENERAL',
}

@Schema({ timestamps: true, collection: 'notifications' })
export class Notification {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User', index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  message: string;

  @Prop({ enum: NotificationType, default: NotificationType.GENERAL, index: true })
  type: NotificationType;

  @Prop({ default: false, index: true })
  isRead: boolean;

  @Prop()
  link: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
NotificationSchema.index({ userId: 1, isRead: 1 });
NotificationSchema.index({ createdAt: -1 });
