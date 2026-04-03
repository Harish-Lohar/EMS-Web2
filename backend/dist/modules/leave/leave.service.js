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
exports.LeaveService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const dayjs = require("dayjs");
const leave_schema_1 = require("./schemas/leave.schema");
const employee_schema_1 = require("../employees/schemas/employee.schema");
let LeaveService = class LeaveService {
    constructor(leaveModel, balanceModel, employeeModel) {
        this.leaveModel = leaveModel;
        this.balanceModel = balanceModel;
        this.employeeModel = employeeModel;
    }
    async applyLeave(dto) {
        let resolvedEmployeeId = dto.employeeId;
        if (mongoose_2.Types.ObjectId.isValid(dto.employeeId)) {
            const empByUserId = await this.employeeModel
                .findOne({ userId: new mongoose_2.Types.ObjectId(dto.employeeId) }).select('_id');
            if (empByUserId) {
                resolvedEmployeeId = empByUserId._id.toString();
            }
            else {
                const empById = await this.employeeModel.findById(dto.employeeId).select('_id');
                if (!empById)
                    throw new common_1.BadRequestException('No employee record found for this user. Please contact HR.');
                resolvedEmployeeId = empById._id.toString();
            }
        }
        const start = dayjs(dto.startDate);
        const end = dayjs(dto.endDate);
        const today = dayjs().startOf('day');
        if (start.isBefore(today))
            throw new common_1.BadRequestException('Start date cannot be in the past');
        if (end.isBefore(start))
            throw new common_1.BadRequestException('End date must be after start date');
        const numberOfDays = dto.isHalfDay ? 0.5 : end.diff(start, 'day') + 1;
        const year = start.year();
        const balance = await this.getOrCreateBalance(resolvedEmployeeId, year);
        await this.validateLeaveBalance(balance, dto.leaveType, numberOfDays);
        const overlap = await this.leaveModel.findOne({
            employeeId: new mongoose_2.Types.ObjectId(resolvedEmployeeId),
            status: { $in: [leave_schema_1.LeaveStatus.PENDING, leave_schema_1.LeaveStatus.APPROVED] },
            $or: [
                { startDate: { $lte: new Date(dto.endDate) }, endDate: { $gte: new Date(dto.startDate) } },
            ],
        });
        if (overlap)
            throw new common_1.BadRequestException('Overlapping leave request exists');
        const leave = await this.leaveModel.create({
            ...dto,
            employeeId: new mongoose_2.Types.ObjectId(resolvedEmployeeId),
            numberOfDays,
        });
        return { message: 'Leave applied successfully', data: leave };
    }
    async approveLeave(leaveId, approvedBy, action, rejectionReason) {
        const leave = await this.leaveModel.findById(leaveId);
        if (!leave)
            throw new common_1.NotFoundException('Leave request not found');
        if (leave.status !== leave_schema_1.LeaveStatus.PENDING) {
            throw new common_1.BadRequestException('Leave is not in pending state');
        }
        const status = action === 'approve' ? leave_schema_1.LeaveStatus.APPROVED : leave_schema_1.LeaveStatus.REJECTED;
        if (action === 'approve') {
            await this.deductLeaveBalance(leave.employeeId.toString(), leave.leaveType, leave.numberOfDays, leave.startDate.getFullYear());
        }
        const updated = await this.leaveModel.findByIdAndUpdate(leaveId, {
            status,
            approvedBy: new mongoose_2.Types.ObjectId(approvedBy),
            approvedAt: new Date(),
            rejectionReason: action === 'reject' ? rejectionReason : undefined,
        }, { new: true }).populate('employeeId', 'firstName lastName employeeId');
        return { message: `Leave ${action}d successfully`, data: updated };
    }
    async cancelLeave(leaveId, employeeId) {
        const resolvedId = await this.resolveEmployeeId(employeeId);
        const leave = await this.leaveModel.findOne({
            _id: leaveId,
            employeeId: new mongoose_2.Types.ObjectId(resolvedId),
        });
        if (!leave)
            throw new common_1.NotFoundException('Leave not found');
        if (leave.status === leave_schema_1.LeaveStatus.CANCELLED)
            throw new common_1.BadRequestException('Leave already cancelled');
        if (leave.status === leave_schema_1.LeaveStatus.APPROVED) {
            await this.deductLeaveBalance(resolvedId, leave.leaveType, -leave.numberOfDays, leave.startDate.getFullYear());
        }
        const updated = await this.leaveModel.findByIdAndUpdate(leaveId, { status: leave_schema_1.LeaveStatus.CANCELLED }, { new: true });
        return { message: 'Leave cancelled', data: updated };
    }
    async getMyLeaves(employeeId, page = 1, limit = 10) {
        const resolvedId = await this.resolveEmployeeId(employeeId);
        const skip = (page - 1) * limit;
        const [leaves, total] = await Promise.all([
            this.leaveModel.find({ employeeId: new mongoose_2.Types.ObjectId(resolvedId) })
                .sort({ createdAt: -1 }).skip(skip).limit(limit)
                .populate('approvedBy', 'firstName lastName'),
            this.leaveModel.countDocuments({ employeeId: new mongoose_2.Types.ObjectId(resolvedId) }),
        ]);
        return { message: 'Leaves fetched', data: { leaves, pagination: { total, page, limit } } };
    }
    async getLeaveBalance(employeeId, year) {
        const resolvedId = await this.resolveEmployeeId(employeeId);
        const targetYear = year || new Date().getFullYear();
        const balance = await this.getOrCreateBalance(resolvedId, targetYear);
        return { message: 'Balance fetched', data: balance };
    }
    async getPendingLeaves(managerId) {
        const query = { status: leave_schema_1.LeaveStatus.PENDING };
        const leaves = await this.leaveModel.find(query)
            .populate('employeeId', 'firstName lastName employeeId department designation')
            .sort({ createdAt: 1 });
        return { message: 'Pending leaves fetched', data: leaves };
    }
    async getAllLeaves(filters) {
        const { status, month, year, page = 1, limit = 20, employeeId } = filters;
        const query = {};
        if (status)
            query.status = status;
        if (employeeId)
            query.employeeId = new mongoose_2.Types.ObjectId(employeeId);
        if (year) {
            const start = new Date(year, (month || 1) - 1, 1);
            const end = month ? new Date(year, month, 0) : new Date(year, 11, 31);
            query.startDate = { $gte: start, $lte: end };
        }
        const skip = (page - 1) * limit;
        const [leaves, total] = await Promise.all([
            this.leaveModel.find(query).populate('employeeId', 'firstName lastName employeeId department')
                .populate('approvedBy', 'firstName lastName')
                .sort({ createdAt: -1 }).skip(skip).limit(limit),
            this.leaveModel.countDocuments(query),
        ]);
        return { message: 'Leaves fetched', data: { leaves, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } } };
    }
    async resetLeaveBalancesForYear(year) {
        const employees = await this.employeeModel.find({ status: 'active' }).select('_id');
        const ops = employees.map((e) => ({
            updateOne: {
                filter: { employeeId: e._id, year },
                update: {
                    $setOnInsert: {
                        employeeId: e._id, year,
                        casualTotal: 12, casualUsed: 0,
                        sickTotal: 12, sickUsed: 0,
                        earnedTotal: 15, earnedUsed: 0,
                        unpaidUsed: 0, compensatoryTotal: 0, compensatoryUsed: 0,
                    },
                },
                upsert: true,
            },
        }));
        await this.balanceModel.bulkWrite(ops);
    }
    async resolveEmployeeId(userOrEmployeeId) {
        if (!userOrEmployeeId)
            return userOrEmployeeId;
        if (!mongoose_2.Types.ObjectId.isValid(userOrEmployeeId))
            return userOrEmployeeId;
        try {
            const empByUserId = await this.employeeModel
                .findOne({ userId: new mongoose_2.Types.ObjectId(userOrEmployeeId) }).select('_id');
            if (empByUserId)
                return empByUserId._id.toString();
        }
        catch (_) { }
        try {
            const empById = await this.employeeModel.findById(userOrEmployeeId).select('_id');
            if (empById)
                return empById._id.toString();
        }
        catch (_) { }
        return userOrEmployeeId;
    }
    async getOrCreateBalance(employeeId, year) {
        let balance = await this.balanceModel.findOne({ employeeId: new mongoose_2.Types.ObjectId(employeeId), year });
        if (!balance) {
            balance = await this.balanceModel.create({
                employeeId: new mongoose_2.Types.ObjectId(employeeId),
                year,
                casualTotal: 12, sickTotal: 12, earnedTotal: 15,
            });
        }
        return balance;
    }
    async validateLeaveBalance(balance, type, days) {
        const balanceMap = {
            [leave_schema_1.LeaveType.CASUAL]: { total: 'casualTotal', used: 'casualUsed' },
            [leave_schema_1.LeaveType.SICK]: { total: 'sickTotal', used: 'sickUsed' },
            [leave_schema_1.LeaveType.EARNED]: { total: 'earnedTotal', used: 'earnedUsed' },
            [leave_schema_1.LeaveType.COMPENSATORY]: { total: 'compensatoryTotal', used: 'compensatoryUsed' },
        };
        const mapping = balanceMap[type];
        if (mapping) {
            const available = balance[mapping.total] - balance[mapping.used];
            if (available < days)
                throw new common_1.BadRequestException(`Insufficient ${type} leave balance. Available: ${available} days`);
        }
    }
    async deductLeaveBalance(employeeId, type, days, year) {
        const usedMap = {
            [leave_schema_1.LeaveType.CASUAL]: 'casualUsed',
            [leave_schema_1.LeaveType.SICK]: 'sickUsed',
            [leave_schema_1.LeaveType.EARNED]: 'earnedUsed',
            [leave_schema_1.LeaveType.UNPAID]: 'unpaidUsed',
            [leave_schema_1.LeaveType.COMPENSATORY]: 'compensatoryUsed',
        };
        const field = usedMap[type];
        if (field) {
            await this.balanceModel.findOneAndUpdate({ employeeId: new mongoose_2.Types.ObjectId(employeeId), year }, { $inc: { [field]: days } }, { upsert: true });
        }
    }
};
exports.LeaveService = LeaveService;
exports.LeaveService = LeaveService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(leave_schema_1.Leave.name)),
    __param(1, (0, mongoose_1.InjectModel)(leave_schema_1.LeaveBalance.name)),
    __param(2, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model])
], LeaveService);
//# sourceMappingURL=leave.service.js.map