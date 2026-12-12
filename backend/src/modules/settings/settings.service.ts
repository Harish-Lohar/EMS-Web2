import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Settings, SettingsDocument, SettingKey } from './schemas/settings.schema';

const DEFAULT_SETTINGS: Record<string, any> = {
  [SettingKey.WORKING_DAYS]: { days: [1, 2, 3, 4, 5, 6], description: 'Mon-Sat working' },
  [SettingKey.OVERTIME_RATE]: { enabled: true, rate: 1.5, description: '1.5x hourly rate' },
  [SettingKey.WEEKLY_OFF]: { days: [0], description: 'Sunday off' },
};

@Injectable()
export class SettingsService {
  constructor(
    @InjectModel(Settings.name) private settingsModel: Model<SettingsDocument>,
  ) {}

  async get(key: string): Promise<any> {
    const doc = await this.settingsModel.findOne({ key }).lean();
    if (doc) return doc.value;
    return DEFAULT_SETTINGS[key] || null;
  }

  async getAll(): Promise<Record<string, any>> {
    const docs = await this.settingsModel.find().lean();
    const result: Record<string, any> = { ...DEFAULT_SETTINGS };
    for (const doc of docs) {
      result[doc.key] = doc.value;
    }
    return result;
  }

  async set(key: string, value: Record<string, any>, updatedBy?: string): Promise<any> {
    const doc = await this.settingsModel.findOneAndUpdate(
      { key },
      { value, updatedBy },
      { upsert: true, new: true },
    );
    return doc;
  }

  async getWorkingDays(): Promise<number[]> {
    const val = await this.get(SettingKey.WORKING_DAYS);
    return val?.days || [1, 2, 3, 4, 5, 6];
  }
}
