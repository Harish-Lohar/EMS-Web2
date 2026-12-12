import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Holiday, HolidayDocument } from './schemas/holiday.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/schemas/notification.schema';
import { User, UserDocument } from '../auth/schemas/user.schema';

@Injectable()
export class HolidaysService {
  constructor(
    @InjectModel(Holiday.name) private holidayModel: Model<HolidayDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async notifyAllUsers(data: {
    title: string;
    message: string;
    type: NotificationType;
    createdBy?: string;
  }) {
    const users = await this.userModel.find({ isActive: true }).select('_id').lean();
    const userIds = users.map((u) => u._id.toString());
    if (userIds.length > 0) {
      await this.notificationsService.createBulk({
        userIds,
        title: data.title,
        message: data.message,
        type: data.type,
        link: '/holidays',
        createdBy: data.createdBy,
      });
    }
  }

  async create(dto: { name: string; date: string; type?: string; description?: string }, createdBy?: string) {
    const holiday = await this.holidayModel.create(dto);

    await this.notifyAllUsers({
      title: 'New Holiday Added',
      message: `${dto.name} on ${new Date(dto.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} has been added to the holiday calendar.`,
      type: NotificationType.HOLIDAY_ADDED,
      createdBy,
    });

    return { message: 'Holiday created', data: holiday };
  }

  async findAll(year?: number) {
    const y = year || new Date().getFullYear();
    const holidays = await this.holidayModel.find({
      date: { $gte: new Date(y, 0, 1), $lte: new Date(y, 11, 31) },
      isActive: true,
    }).sort({ date: 1 });
    return { message: 'Holidays fetched', data: holidays };
  }

  async update(id: string, dto: Partial<{ name: string; date: string; type: string; description: string }>, updatedBy?: string) {
    const holiday = await this.holidayModel.findByIdAndUpdate(id, dto, { new: true });
    if (!holiday) throw new NotFoundException('Holiday not found');

    const dateStr = dto.date
      ? new Date(dto.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
      : new Date(holiday.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

    await this.notifyAllUsers({
      title: 'Holiday Updated',
      message: `"${holiday.name}" on ${dateStr} has been updated.`,
      type: NotificationType.HOLIDAY_UPDATED,
      createdBy: updatedBy,
    });

    return { message: 'Holiday updated', data: holiday };
  }

  async remove(id: string, deletedBy?: string) {
    const holiday = await this.holidayModel.findById(id);
    const name = holiday?.name || 'A holiday';

    await this.holidayModel.findByIdAndDelete(id);

    await this.notifyAllUsers({
      title: 'Holiday Removed',
      message: `"${name}" has been removed from the holiday calendar.`,
      type: NotificationType.HOLIDAY_REMOVED,
      createdBy: deletedBy,
    });

    return { message: 'Holiday deleted' };
  }
}
