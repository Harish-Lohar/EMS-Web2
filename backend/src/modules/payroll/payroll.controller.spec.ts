import { Test, TestingModule } from '@nestjs/testing';
import { PayrollController } from './payroll.controller';
import { PayrollService } from './payroll.service';

const mockPayrollService = {
  generateMonthlyPayroll: jest.fn(),
  getPayrollList: jest.fn(),
  getPayrollSummary: jest.fn(),
  getMyPayslips: jest.fn(),
  generateSalarySlipPDF: jest.fn(),
  markAsPaid: jest.fn(),
};

const mockUser = { _id: 'user-id', employeeId: 'emp-obj-id' };

describe('PayrollController', () => {
  let controller: PayrollController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PayrollController],
      providers: [{ provide: PayrollService, useValue: mockPayrollService }],
    }).compile();

    controller = module.get<PayrollController>(PayrollController);
    jest.clearAllMocks();
  });

  describe('generate', () => {
    it('should queue payroll generation', async () => {
      mockPayrollService.generateMonthlyPayroll.mockResolvedValue({ message: 'Payroll generation for 1/2024 queued', data: { jobId: '1' } });

      const result = await controller.generate({ month: 1, year: 2024 }, 'admin-id');

      expect(mockPayrollService.generateMonthlyPayroll).toHaveBeenCalledWith(1, 2024, 'admin-id');
      expect((result.data as { jobId: string }).jobId).toBe('1');
    });
  });

  describe('findAll', () => {
    it('should return paginated payroll list', async () => {
      mockPayrollService.getPayrollList.mockResolvedValue({ data: { payrolls: [] } });

      await controller.findAll(1, 2024, undefined, 1, 10);

      expect(mockPayrollService.getPayrollList).toHaveBeenCalledWith({ month: 1, year: 2024, status: undefined, page: 1, limit: 10 });
    });
  });

  describe('summary', () => {
    it('should return payroll summary for given month/year', async () => {
      mockPayrollService.getPayrollSummary.mockResolvedValue({ data: { totalNet: 500000 } });

      await controller.summary(1, 2024);

      expect(mockPayrollService.getPayrollSummary).toHaveBeenCalledWith(1, 2024);
    });

    it('should default to current month/year if not provided', async () => {
      mockPayrollService.getPayrollSummary.mockResolvedValue({ data: {} });
      const now = new Date();

      await controller.summary(undefined as any, undefined as any);

      const [month, year] = mockPayrollService.getPayrollSummary.mock.calls[0];
      expect(month).toBe(now.getMonth() + 1);
      expect(year).toBe(now.getFullYear());
    });
  });

  describe('myPayslips', () => {
    it('should return payslips for current user', async () => {
      mockPayrollService.getMyPayslips.mockResolvedValue({ data: [] });

      await controller.myPayslips(mockUser, 2024);

      expect(mockPayrollService.getMyPayslips).toHaveBeenCalledWith('emp-obj-id', 2024);
    });
  });

  describe('markPaid', () => {
    it('should mark payroll as paid', async () => {
      mockPayrollService.markAsPaid.mockResolvedValue({ message: 'Marked as paid' });

      const result = await controller.markPaid('payroll-id', { paymentMethod: 'bank', transactionId: 'TXN001' });

      expect(mockPayrollService.markAsPaid).toHaveBeenCalledWith('payroll-id', { paymentMethod: 'bank', transactionId: 'TXN001' });
      expect(result.message).toBe('Marked as paid');
    });
  });
});
