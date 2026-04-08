import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { EmployeesService } from './employees.service';
import { Employee } from './schemas/employee.schema';
import { User } from '../auth/schemas/user.schema';
import { Role } from '../../common/decorators/roles.decorator';

const mockEmployeeModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn(),
  distinct: jest.fn(),
  aggregate: jest.fn(),
  create: jest.fn(),
};

const mockUserModel = {
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
  create: jest.fn(),
};

const mockEmployee = {
  _id: 'emp-id',
  employeeId: 'EMS-2024-0001',
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  department: 'Engineering',
  designation: 'Software Engineer',
  dateOfJoining: new Date('2024-01-01'),
  salaryStructure: { basic: 50000 },
  userId: 'user-id',
  status: 'active',
};

describe('EmployeesService', () => {
  let service: EmployeesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeesService,
        { provide: getModelToken(Employee.name), useValue: mockEmployeeModel },
        { provide: getModelToken(User.name), useValue: mockUserModel },
      ],
    }).compile();

    service = module.get<EmployeesService>(EmployeesService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createDto = {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      department: 'HR',
      designation: 'HR Manager',
      dateOfJoining: new Date().toISOString(),
      salaryStructure: { basic: 60000 },
      role: Role.HR,
    };

    it('should throw ConflictException if email already exists', async () => {
      mockEmployeeModel.findOne.mockResolvedValue({ email: 'jane.smith@example.com' });
      await expect(service.create(createDto as any, Role.ADMIN)).rejects.toThrow(ConflictException);
    });

    it('should throw ForbiddenException if ADMIN tries to create EMPLOYEE role', async () => {
      mockEmployeeModel.findOne.mockResolvedValue(null);
      await expect(
        service.create({ ...createDto, role: Role.EMPLOYEE } as any, Role.ADMIN),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException if HR tries to create HR role', async () => {
      mockEmployeeModel.findOne.mockResolvedValue(null);
      await expect(
        service.create({ ...createDto, role: Role.HR } as any, Role.HR),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException if MANAGER tries to create', async () => {
      mockEmployeeModel.findOne.mockResolvedValue(null);
      await expect(service.create(createDto as any, Role.MANAGER)).rejects.toThrow(ForbiddenException);
    });

    it('should create employee successfully as ADMIN with HR role', async () => {
      const chainableMock = { sort: jest.fn().mockReturnThis(), select: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(null) };
      mockEmployeeModel.findOne
        .mockResolvedValueOnce(null)    // email check
        .mockReturnValueOnce(chainableMock); // generateEmployeeId
      const createdEmployee = { ...mockEmployee, _id: 'new-emp-id' };
      mockEmployeeModel.create.mockResolvedValue(createdEmployee);
      mockUserModel.create.mockResolvedValue({ _id: 'new-user-id' });
      mockEmployeeModel.findByIdAndUpdate.mockResolvedValue(createdEmployee);

      const result = await service.create(createDto as any, Role.ADMIN, 'requester-id');

      expect(result.message).toBe('Employee created successfully');
      expect(mockEmployeeModel.create).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException if employee not found', async () => {
      mockEmployeeModel.findById.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        then: jest.fn(),
      });
      // Simulate null response
      mockEmployeeModel.findById.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        populate2: jest.fn().mockReturnThis(),
      });
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
      };
      mockQuery.populate.mockReturnValueOnce(mockQuery).mockReturnValueOnce(mockQuery).mockResolvedValueOnce(null);
      mockEmployeeModel.findById.mockReturnValue(mockQuery);

      await expect(service.findOne('nonexistent-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException if employee not found', async () => {
      mockEmployeeModel.findByIdAndDelete.mockResolvedValue(null);
      await expect(service.remove('nonexistent-id')).rejects.toThrow(NotFoundException);
    });

    it('should remove employee and linked user account', async () => {
      mockEmployeeModel.findByIdAndDelete.mockResolvedValue({ ...mockEmployee, userId: 'user-id' });
      mockUserModel.findByIdAndDelete.mockResolvedValue({});

      const result = await service.remove('emp-id');

      expect(result.message).toBe('Employee deleted successfully');
      expect(mockUserModel.findByIdAndDelete).toHaveBeenCalledWith('user-id');
    });

    it('should remove employee without linked user', async () => {
      mockEmployeeModel.findByIdAndDelete.mockResolvedValue({ ...mockEmployee, userId: null });
      const result = await service.remove('emp-id');
      expect(result.message).toBe('Employee deleted successfully');
      expect(mockUserModel.findByIdAndDelete).not.toHaveBeenCalled();
    });
  });

  describe('getDepartments', () => {
    it('should return list of distinct departments', async () => {
      mockEmployeeModel.distinct.mockResolvedValue(['Engineering', 'HR', 'Finance']);
      const result = await service.getDepartments();
      expect(result.data).toEqual(['Engineering', 'HR', 'Finance']);
    });
  });

  describe('getStats', () => {
    it('should return employee statistics', async () => {
      mockEmployeeModel.countDocuments
        .mockResolvedValueOnce(100)
        .mockResolvedValueOnce(80)
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(5);
      mockEmployeeModel.aggregate.mockResolvedValue([{ _id: 'Engineering', count: 40 }]);

      const result = await service.getStats();

      expect(result.data.total).toBe(100);
      expect(result.data.active).toBe(80);
      expect(result.data.onLeave).toBe(10);
      expect(result.data.resigned).toBe(5);
    });
  });
});
