import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { ExitService } from './exit.service';
import { Exit, ExitStatus, ExitType } from './schemas/exit.schema';
import { Employee, EmploymentStatus } from '../employees/schemas/employee.schema';
import { Types } from 'mongoose';

const mockExitModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
};

const mockEmployeeModel = {
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
};

const employeeObjectId = new Types.ObjectId();
const exitObjectId = new Types.ObjectId();
const approverObjectId = new Types.ObjectId();

const mockEmployee = {
  _id: employeeObjectId,
  firstName: 'John',
  lastName: 'Doe',
  employeeId: 'EMS-2024-0001',
  status: 'active',
};

describe('ExitService', () => {
  let service: ExitService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExitService,
        { provide: getModelToken(Exit.name), useValue: mockExitModel },
        { provide: getModelToken(Employee.name), useValue: mockEmployeeModel },
      ],
    }).compile();

    service = module.get<ExitService>(ExitService);
    jest.clearAllMocks();
  });

  describe('initiateExit', () => {
    const dto = {
      employeeId: employeeObjectId.toString(),
      exitType: ExitType.RESIGNATION,
      resignationDate: new Date().toISOString().split('T')[0],
      reason: 'Personal reasons',
      noticePeriodDays: 30,
    };

    it('should throw NotFoundException if employee not found', async () => {
      mockEmployeeModel.findById.mockResolvedValue(null);
      await expect(service.initiateExit(dto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if exit already initiated', async () => {
      mockEmployeeModel.findById.mockResolvedValue(mockEmployee);
      mockExitModel.findOne.mockResolvedValue({ _id: 'existing-exit', status: ExitStatus.INITIATED });
      await expect(service.initiateExit(dto)).rejects.toThrow(BadRequestException);
    });

    it('should initiate exit successfully', async () => {
      mockEmployeeModel.findById.mockResolvedValue(mockEmployee);
      mockExitModel.findOne.mockResolvedValue(null);
      const mockExit = {
        _id: exitObjectId,
        employeeId: employeeObjectId,
        exitType: ExitType.RESIGNATION,
        status: ExitStatus.INITIATED,
        noticePeriodDays: 30,
      };
      mockExitModel.create.mockResolvedValue(mockExit);
      mockEmployeeModel.findByIdAndUpdate.mockResolvedValue({});

      const result = await service.initiateExit(dto);

      expect(result.message).toBe('Exit request initiated');
      expect(result.data.status).toBe(ExitStatus.INITIATED);
      expect(mockEmployeeModel.findByIdAndUpdate).toHaveBeenCalledWith(
        dto.employeeId,
        { status: EmploymentStatus.RESIGNED },
      );
    });
  });

  describe('approveExit', () => {
    it('should throw NotFoundException if exit not found', async () => {
      mockExitModel.findByIdAndUpdate.mockResolvedValue(null);
      await expect(service.approveExit('exit-id', approverObjectId.toString())).rejects.toThrow(NotFoundException);
    });

    it('should approve exit', async () => {
      const mockExit = { _id: exitObjectId, status: ExitStatus.NOTICE_PERIOD };
      mockExitModel.findByIdAndUpdate.mockResolvedValue(mockExit);

      const result = await service.approveExit(exitObjectId.toString(), approverObjectId.toString());

      expect(result.message).toBe('Exit approved');
    });
  });

  describe('updateClearance', () => {
    it('should throw NotFoundException if exit not found', async () => {
      mockExitModel.findByIdAndUpdate.mockResolvedValue(null);
      await expect(
        service.updateClearance('exit-id', 'assetReturn', true),
      ).rejects.toThrow(NotFoundException);
    });

    it('should update clearance field', async () => {
      const mockExit = {
        _id: exitObjectId,
        status: ExitStatus.NOTICE_PERIOD,
        clearance: {
          assetReturn: true,
          accessRevoked: false,
          libraryReturn: false,
          hrClearance: false,
          financeClearance: false,
          itClearance: false,
        },
      };
      mockExitModel.findByIdAndUpdate.mockResolvedValue(mockExit);

      const result = await service.updateClearance(exitObjectId.toString(), 'assetReturn', true);

      expect(result.message).toBeDefined();
    });
  });
});
