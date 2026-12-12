import { Test, TestingModule } from '@nestjs/testing';
import { HolidaysController } from './holidays.controller';
import { HolidaysService } from './holidays.service';

const mockHolidaysService = {
  create: jest.fn(),
  findAll: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

const mockUser = { _id: 'user-id', role: 'admin' };

describe('HolidaysController', () => {
  let controller: HolidaysController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HolidaysController],
      providers: [{ provide: HolidaysService, useValue: mockHolidaysService }],
    }).compile();

    controller = module.get<HolidaysController>(HolidaysController);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a holiday', async () => {
      const dto = { name: 'New Year', date: '2024-01-01', type: 'national' };
      mockHolidaysService.create.mockResolvedValue({ message: 'Holiday created', data: dto });

      const result = await controller.create(dto as any, mockUser);

      expect(mockHolidaysService.create).toHaveBeenCalledWith(dto, mockUser._id);
      expect(result.message).toBe('Holiday created');
    });
  });

  describe('findAll', () => {
    it('should return holidays for the given year', async () => {
      mockHolidaysService.findAll.mockResolvedValue({ data: [] });

      await controller.findAll(2024);

      expect(mockHolidaysService.findAll).toHaveBeenCalledWith(2024);
    });
  });

  describe('update', () => {
    it('should update a holiday', async () => {
      const dto = { name: 'Updated Name' };
      mockHolidaysService.update.mockResolvedValue({ message: 'Holiday updated' });

      const result = await controller.update('holiday-id', dto as any, mockUser);

      expect(mockHolidaysService.update).toHaveBeenCalledWith('holiday-id', dto, mockUser._id);
      expect(result.message).toBe('Holiday updated');
    });
  });

  describe('remove', () => {
    it('should delete a holiday', async () => {
      mockHolidaysService.remove.mockResolvedValue({ message: 'Holiday deleted' });

      const result = await controller.delete('holiday-id', mockUser);

      expect(mockHolidaysService.remove).toHaveBeenCalledWith('holiday-id', mockUser._id);
      expect(result.message).toBe('Holiday deleted');
    });
  });
});
