import { Test, TestingModule } from '@nestjs/testing';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

const mockDashboardService = {
  getAdminDashboard: jest.fn(),
  getAttendanceReport: jest.fn(),
  getLeaveReport: jest.fn(),
  getHeadcountTrend: jest.fn(),
};

describe('DashboardController', () => {
  let controller: DashboardController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [{ provide: DashboardService, useValue: mockDashboardService }],
    }).compile();

    controller = module.get<DashboardController>(DashboardController);
    jest.clearAllMocks();
  });

  describe('getAdminDashboard', () => {
    it('should return admin dashboard data', async () => {
      const mockData = {
        message: 'Dashboard data fetched',
        data: { kpis: { totalEmployees: 100 } },
      };
      mockDashboardService.getAdminDashboard.mockResolvedValue(mockData);

      const result = await controller.getAdminDashboard();

      expect(mockDashboardService.getAdminDashboard).toHaveBeenCalled();
      expect(result.data.kpis.totalEmployees).toBe(100);
    });
  });

  describe('attendanceReport', () => {
    it('should return attendance report for given month/year', async () => {
      mockDashboardService.getAttendanceReport.mockResolvedValue([]);

      await controller.attendanceReport(3, 2024);

      expect(mockDashboardService.getAttendanceReport).toHaveBeenCalledWith(3, 2024);
    });

    it('should default to current month/year if not provided', async () => {
      mockDashboardService.getAttendanceReport.mockResolvedValue([]);
      const now = new Date();

      await controller.attendanceReport(undefined as any, undefined as any);

      const [month, year] = mockDashboardService.getAttendanceReport.mock.calls[0];
      expect(month).toBe(now.getMonth() + 1);
      expect(year).toBe(now.getFullYear());
    });
  });

  describe('leaveReport', () => {
    it('should return leave report for given year', async () => {
      mockDashboardService.getLeaveReport.mockResolvedValue([]);

      await controller.leaveReport(2024);

      expect(mockDashboardService.getLeaveReport).toHaveBeenCalledWith(2024);
    });

    it('should default to current year if not provided', async () => {
      mockDashboardService.getLeaveReport.mockResolvedValue([]);

      await controller.leaveReport(undefined as any);

      expect(mockDashboardService.getLeaveReport).toHaveBeenCalledWith(new Date().getFullYear());
    });
  });

  describe('headcount', () => {
    it('should return headcount trend', async () => {
      const mockTrend = [{ _id: { year: 2024, month: 1 }, joined: 5 }];
      mockDashboardService.getHeadcountTrend.mockResolvedValue(mockTrend);

      const result = await controller.headcount();

      expect(mockDashboardService.getHeadcountTrend).toHaveBeenCalled();
      expect(result).toEqual(mockTrend);
    });
  });
});
