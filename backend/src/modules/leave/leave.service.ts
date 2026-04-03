import {
  Injectable, NotFoundException, BadRequestException, ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as dayjs from 'dayjs';
import { Leave, LeaveDocument, LeaveBalance, LeaveBalanceDocument, LeaveStatus, LeaveType } from './schemas/leave.schema';
import { Employee, EmployeeDocument } from '../employees/schemas/employee.schema';

@Injectable()
export class LeaveService {
  constructor(
    @InjectModel(Leave.name) private leaveModel: Model<LeaveDocument>,
    @InjectModel(LeaveBalance.name) private balanceModel: Model<LeaveBalanceDocument>,
    @InjectModel(Employee.name) private employeeModel: Model<EmployeeDocument>,
  ) {}

  async applyLeave(dto: {
    employeeId: string;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    isHalfDay?: boolean;
    halfDayType?: string;
    attachmentUrl?: string;
  }) {
    // Resolve to the Employee document's _id (dto.employeeId may be a userId)
    let resolvedEmployeeId = dto.employeeId;
    if (Types.ObjectId.isValid(dto.employeeId)) {
      const empByUserId = await this.employeeModel
        .findOne({ userId: new Types.ObjectId(dto.employeeId) }).select('_id');
      if (empByUserId) {
        resolvedEmployeeId = empByUserId._id.toString();
      } else {
        const empById = await this.employeeModel.findById(dto.employeeId).select('_id');
        if (!empById) throw new BadRequestException('No employee record found for this user. Please contact HR.');
        resolvedEmployeeId = empById._id.toString();
      }
    }

    const start = dayjs(dto.startDate);
    const end = dayjs(dto.endDate);
    const today = dayjs().startOf('day');
    if (start.isBefore(today)) throw new BadRequestException('Start date cannot be in the past');
    if (end.isBefore(start)) throw new BadRequestException('End date must be after start date');

    const numberOfDays = dto.isHalfDay ? 0.5 : end.diff(start, 'day') + 1;

    // Check balance
    const year = start.year();
    const balance = await this.getOrCreateBalance(resolvedEmployeeId, year);
    await this.validateLeaveBalance(balance, dto.leaveType, numberOfDays);

    // Check for overlapping leaves
    const overlap = await this.leaveModel.findOne({
      employeeId: new Types.ObjectId(resolvedEmployeeId),
      status: { $in: [LeaveStatus.PENDING, LeaveStatus.APPROVED] },
      $or: [
        { startDate: { $lte: new Date(dto.endDate) }, endDate: { $gte: new Date(dto.startDate) } },
      ],
    });
    if (overlap) throw new BadRequestException('Overlapping leave request exists');

    const leave = await this.leaveModel.create({
      ...dto,
      employeeId: new Types.ObjectId(resolvedEmployeeId),
      numberOfDays,
    });

    return { message: 'Leave applied successfully', data: leave };
  }

  async approveLeave(leaveId: string, approvedBy: string, action: 'approve' | 'reject', rejectionReason?: string) {
    const leave = await this.leaveModel.findById(leaveId);
    if (!leave) throw new NotFoundException('Leave request not found');
    if (leave.status !== LeaveStatus.PENDING) {
      throw new BadRequestException('Leave is not in pending state');
    }

    const status = action === 'approve' ? LeaveStatus.APPROVED : LeaveStatus.REJECTED;

    if (action === 'approve') {
      // Deduct leave balance
      await this.deductLeaveBalance(
        leave.employeeId.toString(),
        leave.leaveType,
        leave.numberOfDays,
        leave.startDate.getFullYear(),
      );
    }

    const updated = await this.leaveModel.findByIdAndUpdate(
      leaveId,
      {
        status,
        approvedBy: new Types.ObjectId(approvedBy),
        approvedAt: new Date(),
        rejectionReason: action === 'reject' ? rejectionReason : undefined,
      },
      { new: true },
    ).populate('employeeId', 'firstName lastName employeeId');

    return { message: `Leave ${action}d successfully`, data: updated };
  }

  async cancelLeave(leaveId: string, employeeId: string) {
    const resolvedId = await this.resolveEmployeeId(employeeId);
    const leave = await this.leaveModel.findOne({
      _id: leaveId,
      employeeId: new Types.ObjectId(resolvedId),
    });
    if (!leave) throw new NotFoundException('Leave not found');
    if (leave.status === LeaveStatus.CANCELLED) throw new BadRequestException('Leave already cancelled');
    if (leave.status === LeaveStatus.APPROVED) {
      // Restore balance
      await this.deductLeaveBalance(resolvedId, leave.leaveType, -leave.numberOfDays, leave.startDate.getFullYear());
    }
    const updated = await this.leaveModel.findByIdAndUpdate(leaveId, { status: LeaveStatus.CANCELLED }, { new: true });
    return { message: 'Leave cancelled', data: updated };
  }

  async getMyLeaves(employeeId: string, page = 1, limit = 10) {
    const resolvedId = await this.resolveEmployeeId(employeeId);
    const skip = (page - 1) * limit;
    const [leaves, total] = await Promise.all([
      this.leaveModel.find({ employeeId: new Types.ObjectId(resolvedId) })
        .sort({ createdAt: -1 }).skip(skip).limit(limit)
        .populate('approvedBy', 'firstName lastName'),
      this.leaveModel.countDocuments({ employeeId: new Types.ObjectId(resolvedId) }),
    ]);
    return { message: 'Leaves fetched', data: { leaves, pagination: { total, page, limit } } };
  }

  async getLeaveBalance(employeeId: string, year?: number) {
    const resolvedId = await this.resolveEmployeeId(employeeId);
    const targetYear = year || new Date().getFullYear();
    const balance = await this.getOrCreateBalance(resolvedId, targetYear);
    return { message: 'Balance fetched', data: balance };
  }

  async getPendingLeaves(managerId?: string) {
    const query: any = { status: LeaveStatus.PENDING };
    const leaves = await this.leaveModel.find(query)
      .populate('employeeId', 'firstName lastName employeeId department designation')
      .sort({ createdAt: 1 });
    return { message: 'Pending leaves fetched', data: leaves };
  }

  async getAllLeaves(filters: { status?: LeaveStatus; month?: number; year?: number; page?: number; limit?: number; employeeId?: string }) {
    const { status, month, year, page = 1, limit = 20, employeeId } = filters;
    const query: any = {};
    if (status) query.status = status;
    if (employeeId) query.employeeId = new Types.ObjectId(employeeId);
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

  // Cron: Reset leave balances every year
  async resetLeaveBalancesForYear(year: number) {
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

  private async resolveEmployeeId(userOrEmployeeId: string): Promise<string> {
    if (!userOrEmployeeId) return userOrEmployeeId;
    // Validate it's a valid ObjectId first
    if (!Types.ObjectId.isValid(userOrEmployeeId)) return userOrEmployeeId;
    // Try userId lookup first (user registered via auth → employee created by HR)
    try {
      const empByUserId = await this.employeeModel
        .findOne({ userId: new Types.ObjectId(userOrEmployeeId) }).select('_id');
      if (empByUserId) return empByUserId._id.toString();
    } catch (_) {}
    // Try direct employee _id
    try {
      const empById = await this.employeeModel.findById(userOrEmployeeId).select('_id');
      if (empById) return empById._id.toString();
    } catch (_) {}
    return userOrEmployeeId; // fallback — will fail naturally on db query
  }

  private async getOrCreateBalance(employeeId: string, year: number) {
    let balance = await this.balanceModel.findOne({ employeeId: new Types.ObjectId(employeeId), year });
    if (!balance) {
      balance = await this.balanceModel.create({
        employeeId: new Types.ObjectId(employeeId),
        year,
        casualTotal: 12, sickTotal: 12, earnedTotal: 15,
      });
    }
    return balance;
  }

  private async validateLeaveBalance(balance: any, type: LeaveType, days: number) {
    const balanceMap: Record<string, { total: string; used: string }> = {
      [LeaveType.CASUAL]: { total: 'casualTotal', used: 'casualUsed' },
      [LeaveType.SICK]: { total: 'sickTotal', used: 'sickUsed' },
      [LeaveType.EARNED]: { total: 'earnedTotal', used: 'earnedUsed' },
      [LeaveType.COMPENSATORY]: { total: 'compensatoryTotal', used: 'compensatoryUsed' },
    };
    const mapping = balanceMap[type];
    if (mapping) {
      const available = balance[mapping.total] - balance[mapping.used];
      if (available < days) throw new BadRequestException(`Insufficient ${type} leave balance. Available: ${available} days`);
    }
  }

  private async deductLeaveBalance(employeeId: string, type: LeaveType, days: number, year: number) {
    const usedMap: Record<string, string> = {
      [LeaveType.CASUAL]: 'casualUsed',
      [LeaveType.SICK]: 'sickUsed',
      [LeaveType.EARNED]: 'earnedUsed',
      [LeaveType.UNPAID]: 'unpaidUsed',
      [LeaveType.COMPENSATORY]: 'compensatoryUsed',
    };
    const field = usedMap[type];
    if (field) {
      await this.balanceModel.findOneAndUpdate(
        { employeeId: new Types.ObjectId(employeeId), year },
        { $inc: { [field]: days } },
        { upsert: true },
      );
    }
  }
}
