import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { AttendanceService } from './attendance.service';
import { Attendance, AttendanceStatus } from './schemas/attendance.schema';
import { Employee } from '../employees/schemas/employee.schema';
import { Holiday } from '../holidays/schemas/holiday.schema';
import { LeaveType } from '../leave-types/schemas/leave-type.schema';
import { LeaveBalance } from '../leave-balance/schemas/leave-balance.schema';
import { Types } from 'mongoose';

const mockAttendanceModel = {
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn(),
  aggregate: jest.fn(),
  create: jest.fn(),
};

const mockEmployeeModel = {
  find: jest.fn(),
};

const mockHolidayModel = {
  find: jest.fn(),
};

const mockLeaveTypeModel = {
  find: jest.fn(),
};

const mockLeaveBalanceModel = {
  find: jest.fn(),
};

const employeeObjectId = new Types.ObjectId();

describe('AttendanceService', () => {
  let service: AttendanceService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttendanceService,
        { provide: getModelToken(Attendance.name), useValue: mockAttendanceModel },
        { provide: getModelToken(Employee.name), useValue: mockEmployeeModel },
        { provide: getModelToken(Holiday.name), useValue: mockHolidayModel },
        { provide: getModelToken(LeaveType.name), useValue: mockLeaveTypeModel },
        { provide: getModelToken(LeaveBalance.name), useValue: mockLeaveBalanceModel },
      ],
    }).compile();

    service = module.get<AttendanceService>(AttendanceService);
    jest.clearAllMocks();
  });

  describe('checkIn', () => {
    it('should throw BadRequestException if already checked in today', async () => {
      mockAttendanceModel.findOne.mockResolvedValue({ checkIn: new Date() });
      await expect(service.checkIn(employeeObjectId.toString())).rejects.toThrow(BadRequestException);
    });

    it('should record check-in successfully', async () => {
      mockAttendanceModel.findOne.mockResolvedValue(null);
      const mockRecord = {
        _id: 'att-id',
        employeeId: employeeObjectId,
        date: new Date(),
        checkIn: new Date(),
        status: AttendanceStatus.PRESENT,
      };
      mockAttendanceModel.findOneAndUpdate.mockResolvedValue(mockRecord);

      const result = await service.checkIn(employeeObjectId.toString(), 'Office');

      expect(result.message).toBe('Check-in recorded');
      expect(result.data).toEqual(mockRecord);
    });
  });

  describe('checkOut', () => {
    it('should throw BadRequestException if no check-in record exists', async () => {
      mockAttendanceModel.findOne.mockResolvedValue(null);
      await expect(service.checkOut(employeeObjectId.toString())).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if not checked in', async () => {
      mockAttendanceModel.findOne.mockResolvedValue({ checkIn: null });
      await expect(service.checkOut(employeeObjectId.toString())).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if already checked out', async () => {
      mockAttendanceModel.findOne.mockResolvedValue({ checkIn: new Date(), checkOut: new Date() });
      await expect(service.checkOut(employeeObjectId.toString())).rejects.toThrow(BadRequestException);
    });

    it('should record check-out successfully', async () => {
      const checkInTime = new Date(Date.now() - 9 * 60 * 60 * 1000); // 9 hours ago
      const mockRecord = { _id: 'att-id', checkIn: checkInTime, checkOut: null };
      mockAttendanceModel.findOne.mockResolvedValue(mockRecord);
      const updatedRecord = { ...mockRecord, checkOut: new Date(), workingHours: 9 };
      mockAttendanceModel.findByIdAndUpdate.mockResolvedValue(updatedRecord);

      const result = await service.checkOut(employeeObjectId.toString(), 'Home');

      expect(result.message).toBe('Check-out recorded');
      expect(mockAttendanceModel.findByIdAndUpdate).toHaveBeenCalled();
    });
  });

  describe('getMyAttendance', () => {
    it('should return attendance records with summary', async () => {
      const mockRecords = [
        { status: AttendanceStatus.PRESENT, workingHours: 9, overtimeHours: 1 },
        { status: AttendanceStatus.ABSENT, workingHours: 0, overtimeHours: 0 },
        { status: AttendanceStatus.HALF_DAY, workingHours: 4, overtimeHours: 0 },
      ];
      mockAttendanceModel.find.mockReturnValue({ sort: jest.fn().mockResolvedValue(mockRecords) });

      const result = await service.getMyAttendance(employeeObjectId.toString(), 1, 2024);

      expect(result.data.records).toHaveLength(3);
      expect(result.data.summary.present).toBe(1);
      expect(result.data.summary.absent).toBe(1);
      expect(result.data.summary.halfDay).toBe(1);
    });
  });
});
