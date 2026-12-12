import {
  Injectable, NotFoundException, ConflictException, BadRequestException, ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { Employee, EmployeeDocument } from './schemas/employee.schema';
import { User, UserDocument } from '../auth/schemas/user.schema';
import { CreateEmployeeDto, UpdateEmployeeDto, UpdateSalaryDto, EmployeeFilterDto } from './dto/employee.dto';
import { Role } from '../../common/decorators/roles.decorator';

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class EmployeesService {
  constructor(
    @InjectModel(Employee.name) private employeeModel: Model<EmployeeDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async create(dto: CreateEmployeeDto, creatorRole: Role, requesterId?: string) {
    const existing = await this.employeeModel.findOne({ email: dto.email.toLowerCase() });
    if (existing) throw new ConflictException('Employee with this email already exists');

    // Enforce creation rules per role
    const assignedRole = dto.role ?? Role.EMPLOYEE;

    const ADMIN_ASSIGNABLE = [Role.HR, Role.MANAGER];
    const HR_ASSIGNABLE = [Role.EMPLOYEE, Role.TRAINEE, Role.INTERN];

    if (creatorRole === Role.ADMIN) {
      if (!ADMIN_ASSIGNABLE.includes(assignedRole)) {
        throw new ForbiddenException(
          `Admin can only create accounts with roles: ${ADMIN_ASSIGNABLE.join(', ')}`,
        );
      }
    } else if (creatorRole === Role.HR) {
      if (!HR_ASSIGNABLE.includes(assignedRole)) {
        throw new ForbiddenException(
          `HR can only create accounts with roles: ${HR_ASSIGNABLE.join(', ')}`,
        );
      }
    } else {
      throw new ForbiddenException('You do not have permission to create employee accounts');
    }

    const employeeId = await this.generateEmployeeId();

    // Calculate salary components
    const salaryStructure = this.calculateSalary(dto.salaryStructure);

    const employee = await this.employeeModel.create({
      ...dto,
      employeeId,
      email: dto.email.toLowerCase(),
      salaryStructure,
      userId: dto.userId ? new Types.ObjectId(dto.userId) : undefined,
      addedBy: requesterId ? new Types.ObjectId(requesterId) : undefined,
    });

    // Create user account if userId not provided
    if (!dto.userId) {
      // Use provided password or generate a temporary one
      const tempPassword = dto.initialPassword || this.generateTempPassword();
      const hashedPassword = await bcrypt.hash(tempPassword, 12);

      const user = await this.userModel.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email.toLowerCase(),
        role: assignedRole,
        employeeId: employee._id,
        password: hashedPassword,
      });
      await this.employeeModel.findByIdAndUpdate(employee._id, { userId: user._id });

      return {
        message: 'Employee created successfully',
        data: employee,
        // Only expose temp password when it was auto-generated so admin can share it
        ...(dto.initialPassword ? {} : { tempPassword }),
      };
    } else {
      // Update the existing user's employeeId so JWT user has employeeId populated
      await this.userModel.findByIdAndUpdate(dto.userId, { employeeId: employee._id });
    }

    return { message: 'Employee created successfully', data: employee };
  }

  async findAll(filter: EmployeeFilterDto, requesterRole?: Role) {
    const { department, status, search, page = 1, limit = 10 } = filter;
    const query: any = {};

    if (department) query.department = department;
    if (status) query.status = status;
    if (search) {
      const safe = escapeRegex(search);
      query.$or = [
        { firstName: new RegExp(safe, 'i') },
        { lastName: new RegExp(safe, 'i') },
        { email: new RegExp(safe, 'i') },
        { employeeId: new RegExp(safe, 'i') },
      ];
    }

    // Role-based visibility: filter employees by the role stored on their linked User account
    if (requesterRole === Role.HR) {
      // HR sees everyone except admins
      const excluded = await this.userModel.find({ role: Role.ADMIN }).select('_id').lean();
      if (excluded.length) {
        query.userId = { $nin: excluded.map((u) => u._id) };
      }
    } else if (requesterRole === Role.MANAGER) {
      // Manager sees only employees, trainees, and interns
      const allowed = await this.userModel
        .find({ role: { $in: [Role.EMPLOYEE, Role.TRAINEE, Role.INTERN] } })
        .select('_id')
        .lean();
      query.userId = { $in: allowed.map((u) => u._id) };
    }
    // Admin: no restriction — sees all

    const skip = (page - 1) * limit;
    const [employees, total] = await Promise.all([
      this.employeeModel
        .find(query)
        .populate('userId', 'email role isActive lastLogin')
        .populate('reportingManager', 'firstName lastName employeeId designation')
        .populate('addedBy', 'firstName lastName email')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 })
        .lean(),
      this.employeeModel.countDocuments(query),
    ]);

    return {
      message: 'Employees fetched',
      data: {
        employees,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
      },
    };
  }

  async findOne(id: string, requesterRole?: Role) {
    const employee = await this.employeeModel
      .findById(id)
      .populate('userId', 'email role isActive lastLogin avatar')
      .populate('reportingManager', 'firstName lastName employeeId designation')
      .populate('addedBy', 'firstName lastName email');
    if (!employee) throw new NotFoundException('Employee not found');

    // HR cannot view admin profiles; Manager can only view employee/trainee/intern profiles
    const userRole = (employee.userId as any)?.role as Role | undefined;
    if (userRole && requesterRole === Role.HR && userRole === Role.ADMIN) {
      throw new ForbiddenException('You do not have permission to view this employee');
    }
    if (userRole && requesterRole === Role.MANAGER &&
        ![Role.EMPLOYEE, Role.TRAINEE, Role.INTERN].includes(userRole)) {
      throw new ForbiddenException('You do not have permission to view this employee');
    }

    return { message: 'Employee fetched', data: employee };
  }

  async findByUserId(userId: string) {
    const employee = await this.employeeModel
      .findOne({ userId })
      .populate('reportingManager', 'firstName lastName designation');
    if (!employee) throw new NotFoundException('Employee profile not found');
    return { message: 'Employee fetched', data: employee };
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    if (dto.salaryStructure) {
      dto.salaryStructure = this.calculateSalary(dto.salaryStructure) as any;
    }
    const employee = await this.employeeModel
      .findByIdAndUpdate(id, { $set: dto }, { new: true, runValidators: true })
      .populate('userId', 'email role');
    if (!employee) throw new NotFoundException('Employee not found');
    return { message: 'Employee updated successfully', data: employee };
  }

  async updateSalary(id: string, dto: UpdateSalaryDto) {
    const salaryStructure = this.calculateSalary(dto.salaryStructure);
    const employee = await this.employeeModel.findByIdAndUpdate(
      id,
      { salaryStructure },
      { new: true },
    );
    if (!employee) throw new NotFoundException('Employee not found');
    return { message: 'Salary updated', data: employee };
  }

  async remove(id: string) {
    const employee = await this.employeeModel.findByIdAndDelete(id);
    if (!employee) throw new NotFoundException('Employee not found');
    // Clean up associated user account to prevent orphaned records
    if (employee.userId) {
      await this.userModel.findByIdAndDelete(employee.userId);
    }
    return { message: 'Employee deleted successfully' };
  }

  async getDepartments() {
    const departments = await this.employeeModel.distinct('department');
    return { message: 'Departments fetched', data: departments };
  }

  async getStats() {
    const [total, active, onLeave, resigned] = await Promise.all([
      this.employeeModel.countDocuments(),
      this.employeeModel.countDocuments({ status: 'active' }),
      this.employeeModel.countDocuments({ status: 'on_leave' }),
      this.employeeModel.countDocuments({ status: 'resigned' }),
    ]);
    const byDepartment = await this.employeeModel.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    return { message: 'Stats fetched', data: { total, active, onLeave, resigned, byDepartment } };
  }

  private generateTempPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$!';
    return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  }

  private calculateSalary(salary: any) {
    if (!salary) return salary;
    const basic = salary.basic || 0;
    const hra = salary.hra || basic * 0.4;
    const conveyance = salary.conveyanceAllowance || 1600;
    const medical = salary.medicalAllowance || 1250;
    const special = salary.specialAllowance || 0;
    const pf = salary.pf || basic * 0.12;
    const esi = salary.esi || 0;
    const tds = salary.tds || 0;

    const gross = basic + hra + conveyance + medical + special;
    const net = gross - pf - esi - tds;

    return {
      ...salary,
      hra,
      conveyanceAllowance: conveyance,
      medicalAllowance: medical,
      pf,
      grossSalary: gross,
      netSalary: net,
    };
  }

  private async generateEmployeeId(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `EMS-${year}-`;

    // Find the highest existing sequence for this year to avoid conflicts with deletions
    const last = await this.employeeModel
      .findOne({ employeeId: { $regex: `^${prefix}` } })
      .sort({ employeeId: -1 })
      .select('employeeId')
      .lean();

    let nextSeq = 1;
    if (last?.employeeId) {
      const parts = (last.employeeId as string).split('-');
      const lastSeq = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(lastSeq)) nextSeq = lastSeq + 1;
    }

    return `${prefix}${String(nextSeq).padStart(4, '0')}`;
  }
}
