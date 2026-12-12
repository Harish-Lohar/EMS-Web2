import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { getQueueToken } from '@nestjs/bull';
import { PayrollService } from './payroll.service';
import { Payroll, PayrollStatus } from './schemas/payroll.schema';
import { Employee } from '../employees/schemas/employee.schema';
import { Attendance } from '../attendance/schemas/attendance.schema';
import { Holiday } from '../holidays/schemas/holiday.schema';
import { SettingsService } from '../settings/settings.service';
import { Types } from 'mongoose';

const mockPayrollModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findOneAndUpdate: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn(),
  aggregate: jest.fn(),
  create: jest.fn(),
};

const mockEmployeeModel = {
  find: jest.fn(),
  findById: jest.fn(),
};

const mockAttendanceModel = {
  find: jest.fn(),
};

const mockHolidayModel = {
  find: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue([]) }),
};

const mockSettingsService = {
  getWorkingDays: jest.fn().mockResolvedValue([1, 2, 3, 4, 5, 6]),
  get: jest.fn().mockResolvedValue({ days: [1, 2, 3, 4, 5, 6] }),
  getAll: jest.fn().mockResolvedValue({}),
  set: jest.fn(),
};

const mockPayrollQueue = {
  add: jest.fn().mockResolvedValue({ id: 'job-123' }),
};

const employeeId = new Types.ObjectId();
const processerId = new Types.ObjectId();

const mockEmployee = {
  _id: employeeId,
  firstName: 'John',
  lastName: 'Doe',
  employeeId: 'EMS-2024-0001',
  salaryStructure: {
    basic: 50000,
    hra: 20000,
    conveyanceAllowance: 1600,
    medicalAllowance: 1250,
    specialAllowance: 5000,
    pf: 6000,
    esi: 0,
    tds: 0,
    grossSalary: 77850,
    netSalary: 71850,
  },
};

describe('PayrollService', () => {
  let service: PayrollService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PayrollService,
        { provide: getModelToken(Payroll.name), useValue: mockPayrollModel },
        { provide: getModelToken(Employee.name), useValue: mockEmployeeModel },
        { provide: getModelToken(Attendance.name), useValue: mockAttendanceModel },
        { provide: getModelToken(Holiday.name), useValue: mockHolidayModel },
        { provide: SettingsService, useValue: mockSettingsService },
        { provide: getQueueToken('payroll'), useValue: mockPayrollQueue },
      ],
    }).compile();

    service = module.get<PayrollService>(PayrollService);
    jest.clearAllMocks();
  });

  describe('generateMonthlyPayroll', () => {
    it('should enqueue payroll generation job', async () => {
      const result = await service.generateMonthlyPayroll(1, 2024, processerId.toString());

      expect(result.message).toContain('queued');
      expect((result.data as { jobId: string }).jobId).toBe('job-123');
      expect(mockPayrollQueue.add).toHaveBeenCalledWith(
        'generate-payroll',
        { month: 1, year: 2024, processedBy: processerId.toString() },
        expect.any(Object),
      );
    });
  });

  describe('processPayrollForEmployee', () => {
    it('should throw NotFoundException if employee not found', async () => {
      mockEmployeeModel.findById.mockResolvedValue(null);
      await expect(
        service.processPayrollForEmployee(employeeId.toString(), 1, 2024, processerId.toString()),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if salary not configured', async () => {
      mockEmployeeModel.findById.mockResolvedValue({ ...mockEmployee, salaryStructure: { basic: 0 } });
      await expect(
        service.processPayrollForEmployee(employeeId.toString(), 1, 2024, processerId.toString()),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if payroll is already paid', async () => {
      mockEmployeeModel.findById.mockResolvedValue(mockEmployee);
      mockPayrollModel.findOne.mockResolvedValue({ status: PayrollStatus.PAID });
      await expect(
        service.processPayrollForEmployee(employeeId.toString(), 1, 2024, processerId.toString()),
      ).rejects.toThrow(BadRequestException);
    });

    it('should process payroll successfully', async () => {
      mockEmployeeModel.findById.mockResolvedValue(mockEmployee);
      mockPayrollModel.findOne.mockResolvedValue(null);
      mockAttendanceModel.find.mockResolvedValue([
        { status: 'present', overtimeHours: 0 },
        { status: 'present', overtimeHours: 1 },
        { status: 'wfh', overtimeHours: 0 },
        { status: 'on_leave', overtimeHours: 0 },
      ]);
      const mockPayroll = {
        _id: new Types.ObjectId(),
        employeeId,
        month: 1,
        year: 2024,
        status: PayrollStatus.PROCESSED,
        netSalary: 71850,
      };
      mockPayrollModel.findOneAndUpdate.mockResolvedValue(mockPayroll);

      const result = await service.processPayrollForEmployee(
        employeeId.toString(), 1, 2024, processerId.toString(),
      );

      expect(result.status).toBe(PayrollStatus.PROCESSED);
      expect(mockPayrollModel.findOneAndUpdate).toHaveBeenCalled();
    });
  });
});
