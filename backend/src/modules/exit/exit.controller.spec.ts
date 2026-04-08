import { Test, TestingModule } from '@nestjs/testing';
import { ExitController } from './exit.controller';
import { ExitService } from './exit.service';
import { ExitStatus, ExitType } from './schemas/exit.schema';

const mockExitService = {
  initiateExit: jest.fn(),
  approveExit: jest.fn(),
  updateClearance: jest.fn(),
  processFinalSettlement: jest.fn(),
  completeExit: jest.fn(),
  generateExperienceLetter: jest.fn(),
  getExitList: jest.fn(),
  getExitById: jest.fn(),
};

describe('ExitController', () => {
  let controller: ExitController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExitController],
      providers: [{ provide: ExitService, useValue: mockExitService }],
    }).compile();

    controller = module.get<ExitController>(ExitController);
    jest.clearAllMocks();
  });

  describe('initiate', () => {
    it('should initiate an exit request', async () => {
      const body = { employeeId: 'emp-id', exitType: ExitType.RESIGNATION, resignationDate: '2024-06-01', reason: 'Moving on' };
      mockExitService.initiateExit.mockResolvedValue({ message: 'Exit request initiated' });

      const result = await controller.initiate(body);

      expect(mockExitService.initiateExit).toHaveBeenCalledWith(body);
      expect(result.message).toBe('Exit request initiated');
    });
  });

  describe('approve', () => {
    it('should approve an exit', async () => {
      mockExitService.approveExit.mockResolvedValue({ message: 'Exit approved' });

      const result = await controller.approve('exit-id', 'approver-id');

      expect(mockExitService.approveExit).toHaveBeenCalledWith('exit-id', 'approver-id');
      expect(result.message).toBe('Exit approved');
    });
  });

  describe('updateClearance', () => {
    it('should update a clearance field', async () => {
      mockExitService.updateClearance.mockResolvedValue({ message: 'Clearance updated' });

      await controller.updateClearance('exit-id', { field: 'assetReturn', value: true });

      expect(mockExitService.updateClearance).toHaveBeenCalledWith('exit-id', 'assetReturn', true);
    });
  });

  describe('settlement', () => {
    it('should process final settlement', async () => {
      const body = { pendingSalary: 50000, leaveEncashment: 10000, gratuity: 5000, deductions: 0 };
      mockExitService.processFinalSettlement.mockResolvedValue({ message: 'Settlement processed' });

      await controller.settlement('exit-id', body);

      expect(mockExitService.processFinalSettlement).toHaveBeenCalledWith('exit-id', body);
    });
  });

  describe('complete', () => {
    it('should mark exit as complete', async () => {
      mockExitService.completeExit.mockResolvedValue({ message: 'Exit completed' });

      const result = await controller.complete('exit-id');

      expect(mockExitService.completeExit).toHaveBeenCalledWith('exit-id');
      expect(result.message).toBe('Exit completed');
    });
  });

  describe('findAll', () => {
    it('should return exit requests with filters', async () => {
      mockExitService.getExitList.mockResolvedValue({ data: [] });

      await controller.findAll(ExitStatus.INITIATED, 1, 10);

      expect(mockExitService.getExitList).toHaveBeenCalledWith({ status: ExitStatus.INITIATED, page: 1, limit: 10 });
    });
  });

  describe('findOne', () => {
    it('should return a single exit record', async () => {
      mockExitService.getExitById.mockResolvedValue({ data: { _id: 'exit-id' } });

      await controller.findOne('exit-id');

      expect(mockExitService.getExitById).toHaveBeenCalledWith('exit-id');
    });
  });
});
