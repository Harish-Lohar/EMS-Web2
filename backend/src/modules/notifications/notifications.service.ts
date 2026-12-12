import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Notification,
  NotificationDocument,
  NotificationType,
} from './schemas/notification.schema';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private notificationModel: Model<NotificationDocument>,
  ) {}

  async create(data: {
    userId: string | Types.ObjectId;
    title: string;
    message: string;
    type?: NotificationType;
    link?: string;
    createdBy?: string;
  }) {
    const notification = await this.notificationModel.create({
      userId: new Types.ObjectId(data.userId),
      title: data.title,
      message: data.message,
      type: data.type || NotificationType.GENERAL,
      link: data.link || null,
      createdBy: data.createdBy ? new Types.ObjectId(data.createdBy) : null,
    });
    return notification;
  }

  async createBulk(data: {
    userIds: string[];
    title: string;
    message: string;
    type?: NotificationType;
    link?: string;
    createdBy?: string;
  }) {
    const notifications = data.userIds.map((userId) => ({
      userId: new Types.ObjectId(userId),
      title: data.title,
      message: data.message,
      type: data.type || NotificationType.GENERAL,
      link: data.link || null,
      createdBy: data.createdBy ? new Types.ObjectId(data.createdBy) : null,
    }));
    return this.notificationModel.insertMany(notifications);
  }

  async findByUser(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total, unreadCount] = await Promise.all([
      this.notificationModel
        .find({ userId: new Types.ObjectId(userId) })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.notificationModel.countDocuments({
        userId: new Types.ObjectId(userId),
      }),
      this.notificationModel.countDocuments({
        userId: new Types.ObjectId(userId),
        isRead: false,
      }),
    ]);

    return {
      notifications: data,
      unreadCount,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  async markRead(id: string, userId: string) {
    return this.notificationModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { isRead: true },
      { new: true },
    );
  }

  async markAllRead(userId: string) {
    return this.notificationModel.updateMany(
      { userId: new Types.ObjectId(userId), isRead: false },
      { isRead: true },
    );
  }

  async getUnreadCount(userId: string) {
    const count = await this.notificationModel.countDocuments({
      userId: new Types.ObjectId(userId),
      isRead: false,
    });
    return { unreadCount: count };
  }

  async delete(id: string, userId: string) {
    return this.notificationModel.findOneAndDelete({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
  }
}
