import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LeaveType, LeaveTypeDocument } from './schemas/leave-type.schema';
import { CreateLeaveTypeDto } from './dto/create-leave-type.dto';

@Injectable()
export class LeaveTypesService {
  constructor(
    @InjectModel(LeaveType.name) private leaveTypeModel: Model<LeaveTypeDocument>,
  ) {}

  async create(dto: CreateLeaveTypeDto, createdBy: string): Promise<LeaveTypeDocument> {
    const existing = await this.leaveTypeModel.findOne({ name: dto.name });
    if (existing) throw new ConflictException('Leave type with this name already exists');

    const leaveType = new this.leaveTypeModel({ ...dto, createdBy: new Types.ObjectId(createdBy) });
    return leaveType.save();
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

  async update(id: string, dto: Partial<CreateLeaveTypeDto>): Promise<LeaveTypeDocument> {
    const lt = await this.leaveTypeModel
      .findByIdAndUpdate(id, { $set: dto }, { new: true })
      .lean();
    if (!lt) throw new NotFoundException('Leave type not found');
    return lt as any;
  }

  async remove(id: string): Promise<void> {
    const result = await this.leaveTypeModel.findByIdAndUpdate(id, { isActive: false });
    if (!result) throw new NotFoundException('Leave type not found');
  }
}
