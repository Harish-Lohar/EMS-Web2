import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LeaveType, LeaveTypeDocument } from './schemas/leave-type.schema';
import { CreateLeaveTypeDto } from './dto/create-leave-type.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/schemas/notification.schema';
import { User, UserDocument } from '../auth/schemas/user.schema';

@Injectable()
export class LeaveTypesService {
  constructor(
    @InjectModel(LeaveType.name) private leaveTypeModel: Model<LeaveTypeDocument>,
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
        link: '/leave',
        createdBy: data.createdBy,
      });
    }
  }

  async create(dto: CreateLeaveTypeDto, createdBy: string): Promise<LeaveTypeDocument> {
    const existing = await this.leaveTypeModel.findOne({ name: dto.name });
    if (existing) throw new ConflictException('Leave type with this name already exists');

    const leaveType = new this.leaveTypeModel({ ...dto, createdBy: new Types.ObjectId(createdBy) });
    await leaveType.save();

    await this.notifyAllUsers({
      title: 'New Leave Type Added',
      message: `"${dto.name}" leave type has been added with ${dto.maxDaysPerYear || 0} days per year.`,
      type: NotificationType.LEAVE_TYPE_ADDED,
      createdBy,
    });

    return leaveType;
  }

  async findAll(includeInactive = false) {
    const filter = includeInactive ? {} : { isActive: true };
    return this.leaveTypeModel.find(filter).sort({ name: 1 }).lean();
  }

  async findById(id: string): Promise<LeaveTypeDocument> {
    const lt = await this.leaveTypeModel.findById(id).lean();
    if (!lt) throw new NotFoundException('Leave type not found');
    return lt as any;
  }

  async update(id: string, dto: Partial<CreateLeaveTypeDto>, updatedBy?: string): Promise<LeaveTypeDocument> {
    const lt = await this.leaveTypeModel
      .findByIdAndUpdate(id, { $set: dto }, { new: true })
      .lean();
    if (!lt) throw new NotFoundException('Leave type not found');

    await this.notifyAllUsers({
      title: 'Leave Type Updated',
      message: `"${lt.name}" leave type has been updated.`,
      type: NotificationType.LEAVE_TYPE_UPDATED,
      createdBy: updatedBy,
    });

    return lt as any;
  }

  async remove(id: string, deletedBy?: string): Promise<void> {
    const lt = await this.leaveTypeModel.findById(id);
    const name = lt?.name || 'A leave type';

    const result = await this.leaveTypeModel.findByIdAndUpdate(id, { isActive: false });
    if (!result) throw new NotFoundException('Leave type not found');

    await this.notifyAllUsers({
      title: 'Leave Type Removed',
      message: `"${name}" leave type has been deactivated.`,
      type: NotificationType.LEAVE_TYPE_REMOVED,
      createdBy: deletedBy,
    });
  }
}
