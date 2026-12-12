import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { DashboardService } from './dashboard.service';
import { Employee } from '../employees/schemas/employee.schema';
import { Attendance } from '../attendance/schemas/attendance.schema';
import { LeaveRequest } from '../leave/schemas/leave-request.schema';
import { Payroll } from '../payroll/schemas/payroll.schema';

const mockEmployeeModel = {
  countDocuments: jest.fn(),
  find: jest.fn(),
  aggregate: jest.fn(),
};

const mockAttendanceModel = {
  countDocuments: jest.fn(),
  aggregate: jest.fn(),
};

const mockLeaveModel = {
  countDocuments: jest.fn(),
  aggregate: jest.fn(),
};

const mockPayrollModel = {
  aggregate: jest.fn(),
};

describe('DashboardService', () => {
  let service: DashboardService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: getModelToken(Employee.name), useValue: mockEmployeeModel },
        { provide: getModelToken(Attendance.name), useValue: mockAttendanceModel },
        { provide: getModelToken(LeaveRequest.name), useValue: mockLeaveModel },
        { provide: getModelToken(Payroll.name), useValue: mockPayrollModel },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
    jest.clearAllMocks();
  });

  describe('getAdminDashboard', () => {
    it('should return admin dashboard KPIs', async () => {
      mockEmployeeModel.countDocuments
        .mockResolvedValueOnce(100)  // totalEmployees
        .mockResolvedValueOnce(85);  // activeEmployees
      mockAttendanceModel.countDocuments.mockResolvedValue(70); // todayPresent
      mockLeaveModel.countDocuments.mockResolvedValue(5);       // pendingLeaves
      mockPayrollModel.aggregate.mockResolvedValue([{ totalNet: 5000000, count: 85 }]);
      mockEmployeeModel.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue([]),
      });
      mockEmployeeModel.aggregate
        .mockResolvedValueOnce([{ _id: 'Engineering', count: 30 }])  // departmentStats
        .mockResolvedValueOnce([{ _id: { year: 2024, month: 1 }, count: 10 }]); // headcount

      const result = await service.getAdminDashboard();

      expect(result.message).toBe('Dashboard data fetched');
      expect(result.data.kpis.totalEmployees).toBe(100);
      expect(result.data.kpis.activeEmployees).toBe(85);
      expect(result.data.kpis.todayPresent).toBe(70);
      expect(result.data.kpis.pendingLeaves).toBe(5);
      expect(result.data.kpis.monthlyPayroll).toBe(5000000);
    });

    it('should compute attendance rate as percentage', async () => {
      mockEmployeeModel.countDocuments
        .mockResolvedValueOnce(100)
        .mockResolvedValueOnce(80);
      mockAttendanceModel.countDocuments.mockResolvedValue(40); // 50% attendance
      mockLeaveModel.countDocuments.mockResolvedValue(0);
      mockPayrollModel.aggregate.mockResolvedValue([]);
      mockEmployeeModel.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue([]),
      });
      mockEmployeeModel.aggregate.mockResolvedValue([]).mockResolvedValueOnce([]);

      const result = await service.getAdminDashboard();

      expect(result.data.kpis.attendanceRate).toBe('50.0%');
    });

    it('should handle no payroll data gracefully', async () => {
      mockEmployeeModel.countDocuments.mockResolvedValue(0);
      mockAttendanceModel.countDocuments.mockResolvedValue(0);
      mockLeaveModel.countDocuments.mockResolvedValue(0);
      mockPayrollModel.aggregate.mockResolvedValue([]); // empty payroll
      mockEmployeeModel.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue([]),
      });
      mockEmployeeModel.aggregate.mockResolvedValue([]);

      const result = await service.getAdminDashboard();

      expect(result.data.kpis.monthlyPayroll).toBe(0);
      expect(result.data.kpis.processedPayrolls).toBe(0);
    });
  });

  describe('getLeaveReport', () => {
    it('should return aggregated leave report for a year', async () => {
      const mockAggregation = [
        { _id: { leaveType: 'casual', status: 'approved' }, count: 20, totalDays: 40 },
      ];
      mockLeaveModel.aggregate.mockResolvedValue(mockAggregation);

      const result = await service.getLeaveReport(2024);

      expect(mockLeaveModel.aggregate).toHaveBeenCalled();
      expect(result).toEqual(mockAggregation);
    });
  });

  describe('getHeadcountTrend', () => {
    it('should return monthly headcount trend', async () => {
      const mockTrend = [
        { _id: { year: 2024, month: 1 }, joined: 5 },
        { _id: { year: 2024, month: 2 }, joined: 3 },
      ];
      mockEmployeeModel.aggregate.mockResolvedValue(mockTrend);

      const result = await service.getHeadcountTrend();

      expect(result).toEqual(mockTrend);
    });
  });
});
