import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LeaveRequest, LeaveRequestDocument } from './schemas/leave-request.schema';
import { LeaveType, LeaveTypeDocument } from '../leave-types/schemas/leave-type.schema';
import { User, UserDocument } from '../auth/schemas/user.schema';
import { Holiday, HolidayDocument } from '../holidays/schemas/holiday.schema';
import { ApplyLeaveDto } from './dto/apply-leave.dto';
import { ManagerActionDto, ManagerModificationDto, CancelLeaveDto } from './dto/manager-action.dto';
import { HrActionDto, HrConvertToUnpaidDto, HrModifyLeaveTypeDto, AdminOverrideDto } from './dto/hr-action.dto';
import { LeaveStatus } from '../../common/enums/leave-status.enum';
import { LeaveBalanceService } from '../leave-balance/leave-balance.service';

// Mock notification and audit services
class NotificationsService {
  async create() {}
}

class AuditService {
  async log() {}
}

enum UserRole {
  ADMIN = 'ADMIN',
  HR_MANAGER = 'HR_MANAGER',
  MANAGER = 'MANAGER',
  EMPLOYEE = 'EMPLOYEE',
  INTERN = 'INTERN',
}

@Injectable()
export class LeaveService {
  private notificationsService = new NotificationsService();
  private auditService = new AuditService();

  constructor(
    @InjectModel(LeaveRequest.name) private leaveModel: Model<LeaveRequestDocument>,
    @InjectModel(LeaveType.name) private leaveTypeModel: Model<LeaveTypeDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Holiday.name) private holidayModel: Model<HolidayDocument>,
    private readonly leaveBalanceService: LeaveBalanceService,
  ) {}

  private calculateWorkingDays(start: Date, end: Date): number {
    let count = 0;
    const current = new Date(start);
    while (current <= end) {
      const dayOfWeek = current.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        count++;
      }
      current.setDate(current.getDate() + 1);
    }
    return count;
  }

  async applyLeave(userId: string, dto: ApplyLeaveDto, ipAddress?: string) {
    const user = await this.userModel.findById(userId).lean();
    if (!user) throw new NotFoundException('User not found');

    const leaveType = await this.leaveTypeModel.findById(dto.leaveTypeId);
    if (!leaveType || !leaveType.isActive) {
      throw new NotFoundException('Leave type not found or inactive');
    }

    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (startDate > endDate) {
      throw new BadRequestException('Start date must be before or equal to end date');
    }

    const totalDays = dto.halfDay ? 0.5 : this.calculateWorkingDays(startDate, endDate);

    // Check date overlap with existing active requests
    const overlapping = await this.leaveModel.findOne({
      employeeId: new Types.ObjectId(userId),
      status: {
        $in: [
          LeaveStatus.PENDING_MANAGER_APPROVAL,
          LeaveStatus.PENDING_HR_APPROVAL,
          LeaveStatus.APPROVED,
          LeaveStatus.APPROVED_WITH_MODIFICATION,
        ],
      },
      $or: [
        { startDate: { $lte: endDate }, endDate: { $gte: startDate } },
      ],
    });
    if (overlapping) {
      throw new BadRequestException('You already have a leave request for overlapping dates');
    }

    // Check balance
    const year = startDate.getFullYear();
    const balance = await this.leaveBalanceService.getBalance(userId, dto.leaveTypeId, year);
    if (leaveType.isPaid && balance && balance.remainingDays < totalDays) {
      throw new BadRequestException(
        `Insufficient leave balance. Available: ${balance.remainingDays} days, Requested: ${totalDays} days`,
      );
    }

    // Determine initial status based on applicant's role
    let status: LeaveStatus;
    if (dto.isEmergency) {
      status = LeaveStatus.PENDING_HR_APPROVAL;
    } else if (user.role === 'admin') {
      status = LeaveStatus.APPROVED;
    } else if (user.role === 'hr') {
      status = LeaveStatus.APPROVED;
    } else if (user.role === 'manager') {
      status = LeaveStatus.PENDING_HR_APPROVAL;
    } else if (user.role === 'intern') {
      status = LeaveStatus.PENDING_HR_APPROVAL;
    } else {
      // employee, trainee
      status = LeaveStatus.PENDING_MANAGER_APPROVAL;
    }

    const leaveRequest = new this.leaveModel({
      employeeId: new Types.ObjectId(userId),
      leaveTypeId: new Types.ObjectId(dto.leaveTypeId),
      startDate,
      endDate,
      totalDays,
      halfDay: dto.halfDay || false,
      halfDayType: dto.halfDayType || null,
      reason: dto.reason,
      isEmergency: dto.isEmergency || false,
      attachment: dto.attachment || null,
      status,
      createdBy: new Types.ObjectId(userId),
    });

    await leaveRequest.save();

    // Deduct pending days from balance
    await this.leaveBalanceService.deductDays(userId, dto.leaveTypeId, totalDays, year);

    return leaveRequest;
  }

  async getMyLeaves(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.leaveModel
        .find({ employeeId: new Types.ObjectId(userId) })
        .populate('leaveTypeId', 'name colorCode')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.leaveModel.countDocuments({ employeeId: new Types.ObjectId(userId) }),
    ]);

    return {
      data,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  async getLeaveBalance(userId: string, year = new Date().getFullYear()) {
    const balances = await this.leaveBalanceService.getAllBalances(userId, year);
    return balances;
  }

  async getPendingLeaves(managerId?: string) {
    const query: any = {
      status: {
        $in: [
          LeaveStatus.PENDING_MANAGER_APPROVAL,
          LeaveStatus.PENDING_HR_APPROVAL,
          LeaveStatus.PENDING_ADMIN_APPROVAL,
          LeaveStatus.MODIFICATION_REQUESTED,
        ],
      },
    };

    if (managerId) {
      // For managers, only show pending requests from their direct reports
      const teamMembers = await this.userModel
        .find({ managerId: new Types.ObjectId(managerId), isActive: true })
        .select('_id')
        .lean();
      query.employeeId = { $in: teamMembers.map((m: any) => m._id) };
    }

    return this.leaveModel
      .find(query)
      .populate('employeeId', 'firstName lastName email')
      .populate('leaveTypeId', 'name')
      .sort({ createdAt: -1 })
      .lean();
  }

  async getAllLeaves(filters: any) {
    const { status, month, year, page = 1, limit = 10, employeeId } = filters;
    const query: any = {};

    if (status) query.status = status;
    if (employeeId) query.employeeId = new Types.ObjectId(employeeId);

    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      query.startDate = { $gte: start, $lte: end };
    }

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.leaveModel
        .find(query)
        .populate('employeeId', 'firstName lastName email')
        .populate('leaveTypeId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.leaveModel.countDocuments(query),
    ]);

    return {
      data,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  async approveLeave(leaveId: string, approverUserId: string, action: string, rejectionReason?: string) {
    const leave = await this.leaveModel.findById(leaveId);
    if (!leave) throw new NotFoundException('Leave request not found');

    if (action === 'approve') {
      leave.status = LeaveStatus.APPROVED;
      leave.approvedByHR = new Types.ObjectId(approverUserId);
      leave.hrActionAt = new Date();
    } else if (action === 'reject') {
      leave.status = LeaveStatus.REJECTED_BY_HR;
      leave.hrComment = rejectionReason;
      leave.approvedByHR = new Types.ObjectId(approverUserId);

      // Restore balance
      const year = new Date(leave.startDate).getFullYear();
      await this.leaveBalanceService.restoreDays(
        leave.employeeId.toString(),
        leave.leaveTypeId.toString(),
        leave.totalDays,
        year,
      );
    }

    await leave.save();
    return leave;
  }

  async cancelLeave(leaveId: string, userId: string) {
    const leave = await this.leaveModel.findById(leaveId);
    if (!leave) throw new NotFoundException('Leave request not found');

    if (leave.employeeId.toString() !== userId && leave.createdBy.toString() !== userId) {
      throw new ForbiddenException('You can only cancel your own leave requests');
    }

    if ([LeaveStatus.APPROVED, LeaveStatus.APPROVED_WITH_MODIFICATION].includes(leave.status)) {
      leave.status = LeaveStatus.CANCELLED;
      const year = new Date(leave.startDate).getFullYear();
      await this.leaveBalanceService.restoreDays(
        leave.employeeId.toString(),
        leave.leaveTypeId.toString(),
        leave.totalDays,
        year,
      );
    } else {
      leave.status = LeaveStatus.CANCELLED;
    }

    await leave.save();
    return leave;
  }
}
