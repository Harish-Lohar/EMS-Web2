import { Test, TestingModule } from '@nestjs/testing';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';

const mockAttendanceService = {
  checkIn: jest.fn(),
  checkOut: jest.fn(),
  getMyAttendance: jest.fn(),
  getTeamAttendance: jest.fn(),
  manualEntry: jest.fn(),
  getMonthlyReport: jest.fn(),
  getAttendanceByEmployeeId: jest.fn(),
};

const mockUser = { _id: 'user-id', employeeId: 'emp-obj-id', role: 'employee' };

describe('AttendanceController', () => {
  let controller: AttendanceController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AttendanceController],
      providers: [{ provide: AttendanceService, useValue: mockAttendanceService }],
    }).compile();

    controller = module.get<AttendanceController>(AttendanceController);
    jest.clearAllMocks();
  });

  describe('checkIn', () => {
    it('should call attendanceService.checkIn with employee id', async () => {
      mockAttendanceService.checkIn.mockResolvedValue({ message: 'Check-in recorded' });

      const result = await controller.checkIn(mockUser, { location: 'Office' });

      expect(mockAttendanceService.checkIn).toHaveBeenCalledWith('emp-obj-id', 'Office');
      expect(result.message).toBe('Check-in recorded');
    });

    it('should fall back to user._id if employeeId not set', async () => {
      mockAttendanceService.checkIn.mockResolvedValue({ message: 'Check-in recorded' });

      await controller.checkIn({ _id: 'user-id', employeeId: null }, {});

      expect(mockAttendanceService.checkIn).toHaveBeenCalledWith('user-id', undefined);
    });
  });

  describe('checkOut', () => {
    it('should call attendanceService.checkOut with employee id', async () => {
      mockAttendanceService.checkOut.mockResolvedValue({ message: 'Check-out recorded' });

      const result = await controller.checkOut(mockUser, { location: 'Home' });

      expect(mockAttendanceService.checkOut).toHaveBeenCalledWith('emp-obj-id', 'Home');
      expect(result.message).toBe('Check-out recorded');
    });
  });

  describe('getMyAttendance', () => {
    it('should return monthly attendance for current user', async () => {
      mockAttendanceService.getMyAttendance.mockResolvedValue({ data: { records: [], summary: {} } });

      await controller.getMyAttendance(mockUser, 1, 2024);

      expect(mockAttendanceService.getMyAttendance).toHaveBeenCalledWith('emp-obj-id', 1, 2024);
    });

    it('should default to current month/year if not provided', async () => {
      mockAttendanceService.getMyAttendance.mockResolvedValue({ data: {} });
      const now = new Date();

      await controller.getMyAttendance(mockUser, undefined as any, undefined as any);

      const [, month, year] = mockAttendanceService.getMyAttendance.mock.calls[0];
      expect(month).toBe(now.getMonth() + 1);
      expect(year).toBe(now.getFullYear());
    });
  });

  describe('getTeamAttendance', () => {
    it('should return team attendance for a date', async () => {
      mockAttendanceService.getTeamAttendance.mockResolvedValue({ data: [] });

      await controller.getTeamAttendance('2024-01-15', 'Engineering');

      expect(mockAttendanceService.getTeamAttendance).toHaveBeenCalledWith('2024-01-15', 'Engineering');
    });
  });

  describe('manualEntry', () => {
    it('should create a manual attendance entry', async () => {
      const dto = { employeeId: 'emp-id', date: '2024-01-15', status: 'present' as any };
      mockAttendanceService.manualEntry.mockResolvedValue({ message: 'Manual entry created' });

      await controller.manualEntry('admin-id', dto);

      expect(mockAttendanceService.manualEntry).toHaveBeenCalledWith({ ...dto, markedBy: 'admin-id' });
    });
  });

  describe('monthlyReport', () => {
    it('should return attendance report', async () => {
      mockAttendanceService.getMonthlyReport.mockResolvedValue({ data: [] });

      await controller.monthlyReport(1, 2024);

      expect(mockAttendanceService.getMonthlyReport).toHaveBeenCalledWith(1, 2024);
    });
  });

  describe('getEmployeeAttendance', () => {
    it('should return attendance for a specific employee', async () => {
      mockAttendanceService.getAttendanceByEmployeeId.mockResolvedValue({ data: {} });

      await controller.getEmployeeAttendance('emp-id', 2, 2024);

      expect(mockAttendanceService.getAttendanceByEmployeeId).toHaveBeenCalledWith('emp-id', 2, 2024);
    });
  });
});
