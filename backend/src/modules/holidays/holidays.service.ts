import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Holiday, HolidayDocument } from './schemas/holiday.schema';

@Injectable()
export class HolidaysService {
  constructor(
    @InjectModel(Holiday.name) private holidayModel: Model<HolidayDocument>,
  ) {}

  async create(dto: { name: string; date: string; type?: string; description?: string }) {
    const holiday = await this.holidayModel.create(dto);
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

  async update(id: string, dto: Partial<{ name: string; date: string; type: string; description: string }>) {
    const holiday = await this.holidayModel.findByIdAndUpdate(id, dto, { new: true });
    if (!holiday) throw new NotFoundException('Holiday not found');
    return { message: 'Holiday updated', data: holiday };
  }

  async remove(id: string) {
    await this.holidayModel.findByIdAndDelete(id);
    return { message: 'Holiday deleted' };
  }
}
