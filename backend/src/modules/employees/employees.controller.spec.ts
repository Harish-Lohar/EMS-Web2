import { Test, TestingModule } from '@nestjs/testing';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';
import { Role } from '../../common/decorators/roles.decorator';

const mockEmployeesService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  findByUserId: jest.fn(),
  update: jest.fn(),
  updateSalary: jest.fn(),
  remove: jest.fn(),
  getDepartments: jest.fn(),
  getStats: jest.fn(),
};

const mockEmployee = {
  _id: 'emp-id',
  employeeId: 'EMS-2024-0001',
  firstName: 'John',
  lastName: 'Doe',
  department: 'Engineering',
};

describe('EmployeesController', () => {
  let controller: EmployeesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmployeesController],
      providers: [{ provide: EmployeesService, useValue: mockEmployeesService }],
    }).compile();

    controller = module.get<EmployeesController>(EmployeesController);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should delegate to employeesService.create', async () => {
      const dto = { firstName: 'Jane', email: 'jane@e.com' };
      mockEmployeesService.create.mockResolvedValue({ message: 'Employee created successfully', data: mockEmployee });

      const result = await controller.create(dto as any, Role.ADMIN, 'requester-id');

      expect(mockEmployeesService.create).toHaveBeenCalledWith(dto, Role.ADMIN, 'requester-id');
      expect(result.message).toBe('Employee created successfully');
    });
  });

  describe('findAll', () => {
    it('should return paginated employee list', async () => {
      const filter = { department: 'Engineering', page: 1, limit: 10 };
      const response = { message: 'Employees fetched', data: { employees: [mockEmployee], pagination: {} } };
      mockEmployeesService.findAll.mockResolvedValue(response);

      const result = await controller.findAll(filter as any, Role.ADMIN);

      expect(mockEmployeesService.findAll).toHaveBeenCalledWith(filter, Role.ADMIN);
      expect(result.data.employees).toHaveLength(1);
    });
  });

  describe('getDepartments', () => {
    it('should return department list', async () => {
      mockEmployeesService.getDepartments.mockResolvedValue({ data: ['Engineering', 'HR'] });

      const result = await controller.getDepartments();

      expect(result.data).toEqual(['Engineering', 'HR']);
    });
  });

  describe('getStats', () => {
    it('should return employee stats', async () => {
      mockEmployeesService.getStats.mockResolvedValue({ data: { total: 100, active: 80 } });

      const result = await controller.getStats();

      expect(result.data.total).toBe(100);
    });
  });

  describe('getMyProfile', () => {
    it('should return own employee profile', async () => {
      mockEmployeesService.findByUserId.mockResolvedValue({ data: mockEmployee });

      await controller.getMyProfile('user-id');

      expect(mockEmployeesService.findByUserId).toHaveBeenCalledWith('user-id');
    });
  });

  describe('findOne', () => {
    it('should return a single employee', async () => {
      mockEmployeesService.findOne.mockResolvedValue({ data: mockEmployee });

      await controller.findOne('emp-id', Role.ADMIN);

      expect(mockEmployeesService.findOne).toHaveBeenCalledWith('emp-id', Role.ADMIN);
    });
  });

  describe('update', () => {
    it('should update employee', async () => {
      const dto = { department: 'Finance' };
      mockEmployeesService.update.mockResolvedValue({ message: 'Employee updated successfully', data: { ...mockEmployee, ...dto } });

      const result = await controller.update('emp-id', dto as any);

      expect(mockEmployeesService.update).toHaveBeenCalledWith('emp-id', dto);
      expect(result.message).toBe('Employee updated successfully');
    });
  });

  describe('updateSalary', () => {
    it('should update salary structure', async () => {
      const dto = { salaryStructure: { basic: 60000 } };
      mockEmployeesService.updateSalary.mockResolvedValue({ message: 'Salary updated' });

      await controller.updateSalary('emp-id', dto as any);

      expect(mockEmployeesService.updateSalary).toHaveBeenCalledWith('emp-id', dto);
    });
  });

  describe('remove', () => {
    it('should delete employee', async () => {
      mockEmployeesService.remove.mockResolvedValue({ message: 'Employee deleted successfully' });

      const result = await controller.remove('emp-id');

      expect(mockEmployeesService.remove).toHaveBeenCalledWith('emp-id');
      expect(result.message).toBe('Employee deleted successfully');
    });
  });
});
