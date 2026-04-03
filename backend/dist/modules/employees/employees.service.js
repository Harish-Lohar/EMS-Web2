"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmployeesService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const bcrypt = require("bcrypt");
const employee_schema_1 = require("./schemas/employee.schema");
const user_schema_1 = require("../auth/schemas/user.schema");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
let EmployeesService = class EmployeesService {
    constructor(employeeModel, userModel) {
        this.employeeModel = employeeModel;
        this.userModel = userModel;
    }
    async create(dto, creatorRole, requesterId) {
        const existing = await this.employeeModel.findOne({ email: dto.email.toLowerCase() });
        if (existing)
            throw new common_1.ConflictException('Employee with this email already exists');
        const assignedRole = dto.role ?? roles_decorator_1.Role.EMPLOYEE;
        const ADMIN_ASSIGNABLE = [roles_decorator_1.Role.HR, roles_decorator_1.Role.MANAGER];
        const HR_ASSIGNABLE = [roles_decorator_1.Role.EMPLOYEE, roles_decorator_1.Role.TRAINEE, roles_decorator_1.Role.INTERN];
        if (creatorRole === roles_decorator_1.Role.ADMIN) {
            if (!ADMIN_ASSIGNABLE.includes(assignedRole)) {
                throw new common_1.ForbiddenException(`Admin can only create accounts with roles: ${ADMIN_ASSIGNABLE.join(', ')}`);
            }
        }
        else if (creatorRole === roles_decorator_1.Role.HR) {
            if (!HR_ASSIGNABLE.includes(assignedRole)) {
                throw new common_1.ForbiddenException(`HR can only create accounts with roles: ${HR_ASSIGNABLE.join(', ')}`);
            }
        }
        else {
            throw new common_1.ForbiddenException('You do not have permission to create employee accounts');
        }
        const employeeId = await this.generateEmployeeId();
        const salaryStructure = this.calculateSalary(dto.salaryStructure);
        const employee = await this.employeeModel.create({
            ...dto,
            employeeId,
            email: dto.email.toLowerCase(),
            salaryStructure,
            userId: dto.userId ? new mongoose_2.Types.ObjectId(dto.userId) : undefined,
            addedBy: requesterId ? new mongoose_2.Types.ObjectId(requesterId) : undefined,
        });
        if (!dto.userId) {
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
                ...(dto.initialPassword ? {} : { tempPassword }),
            };
        }
        else {
            await this.userModel.findByIdAndUpdate(dto.userId, { employeeId: employee._id });
        }
        return { message: 'Employee created successfully', data: employee };
    }
    async findAll(filter, requesterRole) {
        const { department, status, search, page = 1, limit = 10 } = filter;
        const query = {};
        if (department)
            query.department = department;
        if (status)
            query.status = status;
        if (search) {
            query.$or = [
                { firstName: new RegExp(search, 'i') },
                { lastName: new RegExp(search, 'i') },
                { email: new RegExp(search, 'i') },
                { employeeId: new RegExp(search, 'i') },
            ];
        }
        if (requesterRole === roles_decorator_1.Role.HR) {
            const excluded = await this.userModel.find({ role: roles_decorator_1.Role.ADMIN }).select('_id').lean();
            if (excluded.length) {
                query.userId = { $nin: excluded.map((u) => u._id) };
            }
        }
        else if (requesterRole === roles_decorator_1.Role.MANAGER) {
            const allowed = await this.userModel
                .find({ role: { $in: [roles_decorator_1.Role.EMPLOYEE, roles_decorator_1.Role.TRAINEE, roles_decorator_1.Role.INTERN] } })
                .select('_id')
                .lean();
            query.userId = { $in: allowed.map((u) => u._id) };
        }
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
    async findOne(id, requesterRole) {
        const employee = await this.employeeModel
            .findById(id)
            .populate('userId', 'email role isActive lastLogin avatar')
            .populate('reportingManager', 'firstName lastName employeeId designation')
            .populate('addedBy', 'firstName lastName email');
        if (!employee)
            throw new common_1.NotFoundException('Employee not found');
        const userRole = employee.userId?.role;
        if (userRole && requesterRole === roles_decorator_1.Role.HR && userRole === roles_decorator_1.Role.ADMIN) {
            throw new common_1.ForbiddenException('You do not have permission to view this employee');
        }
        if (userRole && requesterRole === roles_decorator_1.Role.MANAGER &&
            ![roles_decorator_1.Role.EMPLOYEE, roles_decorator_1.Role.TRAINEE, roles_decorator_1.Role.INTERN].includes(userRole)) {
            throw new common_1.ForbiddenException('You do not have permission to view this employee');
        }
        return { message: 'Employee fetched', data: employee };
    }
    async findByUserId(userId) {
        const employee = await this.employeeModel
            .findOne({ userId })
            .populate('reportingManager', 'firstName lastName designation');
        if (!employee)
            throw new common_1.NotFoundException('Employee profile not found');
        return { message: 'Employee fetched', data: employee };
    }
    async update(id, dto) {
        if (dto.salaryStructure) {
            dto.salaryStructure = this.calculateSalary(dto.salaryStructure);
        }
        const employee = await this.employeeModel
            .findByIdAndUpdate(id, { $set: dto }, { new: true, runValidators: true })
            .populate('userId', 'email role');
        if (!employee)
            throw new common_1.NotFoundException('Employee not found');
        return { message: 'Employee updated successfully', data: employee };
    }
    async updateSalary(id, dto) {
        const salaryStructure = this.calculateSalary(dto.salaryStructure);
        const employee = await this.employeeModel.findByIdAndUpdate(id, { salaryStructure }, { new: true });
        if (!employee)
            throw new common_1.NotFoundException('Employee not found');
        return { message: 'Salary updated', data: employee };
    }
    async remove(id) {
        const employee = await this.employeeModel.findByIdAndDelete(id);
        if (!employee)
            throw new common_1.NotFoundException('Employee not found');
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
    generateTempPassword() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$!';
        return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    }
    calculateSalary(salary) {
        if (!salary)
            return salary;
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
    async generateEmployeeId() {
        const year = new Date().getFullYear();
        const prefix = `EMS-${year}-`;
        const last = await this.employeeModel
            .findOne({ employeeId: { $regex: `^${prefix}` } })
            .sort({ employeeId: -1 })
            .select('employeeId')
            .lean();
        let nextSeq = 1;
        if (last?.employeeId) {
            const parts = last.employeeId.split('-');
            const lastSeq = parseInt(parts[parts.length - 1], 10);
            if (!isNaN(lastSeq))
                nextSeq = lastSeq + 1;
        }
        return `${prefix}${String(nextSeq).padStart(4, '0')}`;
    }
};
exports.EmployeesService = EmployeesService;
exports.EmployeesService = EmployeesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __param(1, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model])
], EmployeesService);
//# sourceMappingURL=employees.service.js.map