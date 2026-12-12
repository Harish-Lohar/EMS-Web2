import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { HolidaysService } from './holidays.service';
import { Holiday } from './schemas/holiday.schema';
import { User } from '../auth/schemas/user.schema';
import { NotificationsService } from '../notifications/notifications.service';

const mockHolidayModel = {
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
  create: jest.fn(),
};

const mockUserModel = {
  find: jest.fn().mockReturnValue({ select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue([]) }) }),
};

const mockNotificationsService = {
  createBulk: jest.fn().mockResolvedValue({}),
};

const mockHoliday = {
  _id: 'holiday-id',
  name: 'New Year',
  date: new Date('2024-01-01'),
  type: 'national',
  isActive: true,
};

describe('HolidaysService', () => {
  let service: HolidaysService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HolidaysService,
        { provide: getModelToken(Holiday.name), useValue: mockHolidayModel },
        { provide: getModelToken(User.name), useValue: mockUserModel },
        { provide: NotificationsService, useValue: mockNotificationsService },
      ],
    }).compile();

    service = module.get<HolidaysService>(HolidaysService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a holiday', async () => {
      mockHolidayModel.create.mockResolvedValue(mockHoliday);

      const result = await service.create({
        name: 'New Year',
        date: '2024-01-01',
        type: 'national',
      });

      expect(result.message).toBe('Holiday created');
      expect(result.data).toEqual(mockHoliday);
      expect(mockHolidayModel.create).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return holidays for a given year', async () => {
      const holidays = [mockHoliday];
      mockHolidayModel.find.mockReturnValue({ sort: jest.fn().mockResolvedValue(holidays) });

      const result = await service.findAll(2024);

      expect(result.message).toBe('Holidays fetched');
      expect(result.data).toEqual(holidays);
    });

    it('should default to current year if no year provided', async () => {
      mockHolidayModel.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });

      const result = await service.findAll();

      expect(result.data).toEqual([]);
      expect(mockHolidayModel.find).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should throw NotFoundException if holiday not found', async () => {
      mockHolidayModel.findByIdAndUpdate.mockResolvedValue(null);
      await expect(service.update('nonexistent-id', { name: 'Updated' })).rejects.toThrow(NotFoundException);
    });

    it('should update a holiday', async () => {
      const updated = { ...mockHoliday, name: 'Updated Name' };
      mockHolidayModel.findByIdAndUpdate.mockResolvedValue(updated);

      const result = await service.update('holiday-id', { name: 'Updated Name' });

      expect(result.message).toBe('Holiday updated');
      expect(result.data.name).toBe('Updated Name');
    });
  });

  describe('remove', () => {
    it('should delete a holiday and return success message', async () => {
      mockHolidayModel.findByIdAndDelete.mockResolvedValue(mockHoliday);

      const result = await service.remove('holiday-id');

      expect(result.message).toBe('Holiday deleted');
      expect(mockHolidayModel.findByIdAndDelete).toHaveBeenCalledWith('holiday-id');
    });
  });
});
