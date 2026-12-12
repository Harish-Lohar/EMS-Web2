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
import { Employee, EmployeeDocument } from '../employees/schemas/employee.schema';
import { Attendance, AttendanceDocument, AttendanceStatus } from '../attendance/schemas/attendance.schema';
import { ApplyLeaveDto } from './dto/apply-leave.dto';
import { ManagerActionDto, ManagerModificationDto, CancelLeaveDto } from './dto/manager-action.dto';
import { HrActionDto, HrConvertToUnpaidDto, HrModifyLeaveTypeDto, AdminOverrideDto } from './dto/hr-action.dto';
import { LeaveStatus } from '../../common/enums/leave-status.enum';
import { LeaveBalanceService } from '../leave-balance/leave-balance.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/schemas/notification.schema';

enum UserRole {
  ADMIN = 'ADMIN',
  HR_MANAGER = 'HR_MANAGER',
  MANAGER = 'MANAGER',
  EMPLOYEE = 'EMPLOYEE',
  INTERN = 'INTERN',
}

@Injectable()
export class LeaveService {
  constructor(
    @InjectModel(LeaveRequest.name) private leaveModel: Model<LeaveRequestDocument>,
    @InjectModel(LeaveType.name) private leaveTypeModel: Model<LeaveTypeDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Holiday.name) private holidayModel: Model<HolidayDocument>,
    @InjectModel(Employee.name) private employeeModel: Model<EmployeeDocument>,
    @InjectModel(Attendance.name) private attendanceModel: Model<AttendanceDocument>,
    private readonly leaveBalanceService: LeaveBalanceService,
    private readonly notificationsService: NotificationsService,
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

  private async markAttendanceForApprovedLeave(leave: any): Promise<void> {
    // Find the Employee record for this user
    const employee = await this.employeeModel.findOne({ userId: leave.employeeId }).lean();
    if (!employee) return;

    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    const current = new Date(start);

    while (current <= end) {
      const dayOfWeek = current.getDay();
      // Only mark weekdays (skip weekends)
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        await this.attendanceModel.findOneAndUpdate(
          {
            employeeId: employee._id,
            date: new Date(current.getFullYear(), current.getMonth(), current.getDate()),
          },
          {
            $set: {
              status: AttendanceStatus.ON_LEAVE,
              date: new Date(current.getFullYear(), current.getMonth(), current.getDate()),
            },
          },
          { upsert: true },
        );
      }
      current.setDate(current.getDate() + 1);
    }
  }

  private async removeAttendanceForCancelledLeave(leave: any): Promise<void> {
    const employee = await this.employeeModel.findOne({ userId: leave.employeeId }).lean();
    if (!employee) return;

    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    const current = new Date(start);

    while (current <= end) {
      const dayOfWeek = current.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        await this.attendanceModel.deleteOne({
          employeeId: employee._id,
          date: new Date(current.getFullYear(), current.getMonth(), current.getDate()),
          status: AttendanceStatus.ON_LEAVE,
        });
      }
      current.setDate(current.getDate() + 1);
    }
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

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (startDate < today) {
      throw new BadRequestException('Cannot apply leave for past dates');
    }

    if (startDate > endDate) {
      throw new BadRequestException('Start date must be before or equal to end date');
    }

    const totalDays = dto.halfDay ? 0.5 : this.calculateWorkingDays(startDate, endDate);

    if (totalDays === 0) {
      throw new BadRequestException('Selected dates contain no working days (weekends or holidays)');
    }

    // Doctor certificate check for sick leave
    if (leaveType.requiresDoctorCertificateAfter > 0 && totalDays > leaveType.requiresDoctorCertificateAfter) {
      if (!dto.attachment) {
        throw new BadRequestException(
          `Doctor certificate required for ${leaveType.name} of ${totalDays} days (required after ${leaveType.requiresDoctorCertificateAfter} days)`,
        );
      }
    }

    // Check date overlap with existing active requests
    const overlapping = await this.leaveModel.findOne({
      employeeId: new Types.ObjectId(userId),
      status: {
        $in: [
          LeaveStatus.PENDING_MANAGER_APPROVAL,
          LeaveStatus.PENDING_HR_APPROVAL,
          LeaveStatus.APPROVED,
          LeaveStatus.APPROVED_WITH_MODIFICATION,
          LeaveStatus.UNPAID_LEAVE,
        ],
      },
      $or: [
        { startDate: { $lte: endDate }, endDate: { $gte: startDate } },
      ],
    });
    if (overlapping) {
      throw new BadRequestException('You already have a leave request for overlapping dates');
    }

    // Check balance and determine if paid or LOP
    const year = startDate.getFullYear();
    const balance = await this.leaveBalanceService.getBalance(userId, dto.leaveTypeId, year);
    const availableBalance = balance ? balance.remainingDays : 0;
    const isPaidLeave = leaveType.isPaid && availableBalance >= totalDays;

    // Determine initial status based on applicant's role and balance
    let status: LeaveStatus;

    // If no balance, leave is unpaid (LOP)
    if (!isPaidLeave && leaveType.convertToLOPWhenEmpty) {
      status = LeaveStatus.UNPAID_LEAVE;
    } else if (dto.isEmergency) {
      status = LeaveStatus.PENDING_HR_APPROVAL;
    } else if (user.role === 'admin') {
      status = LeaveStatus.APPROVED;
    } else if (user.role === 'hr') {
      status = LeaveStatus.PENDING_ADMIN_APPROVAL;
    } else if (user.role === 'manager') {
      status = LeaveStatus.PENDING_HR_APPROVAL;
    } else {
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
      isPaid: isPaidLeave,
      createdBy: new Types.ObjectId(userId),
    });

    await leaveRequest.save();

    // Only deduct from balance if paid leave
    if (isPaidLeave) {
      await this.leaveBalanceService.deductDays(userId, dto.leaveTypeId, totalDays, year);
    }

    // Create notifications
    const leaveTypeName = leaveType.name;
    const dateRange = `${startDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${endDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;

    const managers = await this.userModel.find({
      role: { $in: ['manager', 'hr', 'admin'] },
      isActive: true,
    }).select('_id').lean();

    for (const mgr of managers) {
      await this.notificationsService.create({
        userId: mgr._id.toString(),
        title: 'New Leave Request',
        message: `${user.firstName} ${user.lastName} has applied for ${leaveTypeName} (${dateRange}) — ${totalDays} day${totalDays !== 1 ? 's' : ''}.`,
        type: NotificationType.LEAVE_APPLIED,
        link: '/leave',
        createdBy: userId,
      });
    }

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

    const approverIds = new Set<string>();
    for (const l of data) {
      if (l.approvedByManager) approverIds.add(l.approvedByManager.toString());
      if (l.approvedByHR) approverIds.add(l.approvedByHR.toString());
    }

    let approverMap: Record<string, any> = {};
    if (approverIds.size > 0) {
      const employees = await this.employeeModel
        .find({ _id: { $in: [...approverIds].map((id) => new Types.ObjectId(id)) } })
        .select('firstName lastName email')
        .lean();
      for (const emp of employees) {
        approverMap[emp._id.toString()] = { firstName: emp.firstName, lastName: emp.lastName, email: emp.email };
      }
    }

    const mapped = data.map((l: any) => ({
      ...l,
      leaveType: l.leaveTypeId?.name || null,
      numberOfDays: l.totalDays,
      approvedByManager: l.approvedByManager ? approverMap[l.approvedByManager.toString()] || l.approvedByManager : null,
      approvedByHR: l.approvedByHR ? approverMap[l.approvedByHR.toString()] || l.approvedByHR : null,
      approvedBy: l.approvedByHR
        ? (approverMap[l.approvedByHR.toString()] || null)
        : l.approvedByManager
          ? (approverMap[l.approvedByManager.toString()] || null)
          : null,
      approvedAt: l.hrActionAt || l.managerActionAt || null,
    }));

    return {
      leaves: mapped,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  async getLeaveBalance(userId: string, year = new Date().getFullYear()) {
    const balances = await this.leaveBalanceService.getAllBalances(userId, year);

    const map: Record<string, any> = {};
    for (const b of balances) {
      const typeName = (b.leaveTypeId as any)?.name || '';
      if (typeName.includes('Casual')) { map.casualTotal = b.totalDays; map.casualUsed = b.usedDays; map.casualRemaining = b.remainingDays; }
      else if (typeName.includes('Sick')) { map.sickTotal = b.totalDays; map.sickUsed = b.usedDays; map.sickRemaining = b.remainingDays; }
      else if (typeName.includes('Earned')) { map.earnedTotal = b.totalDays; map.earnedUsed = b.usedDays; map.earnedRemaining = b.remainingDays; }
      else if (typeName.includes('Unpaid')) { map.unpaidTotal = b.totalDays; map.unpaidUsed = b.usedDays; }
      else if (typeName.includes('Compensatory')) { map.compOffTotal = b.totalDays; map.compOffUsed = b.usedDays; }
      else if (typeName.includes('Maternity')) { map.maternityTotal = b.totalDays; map.maternityUsed = b.usedDays; }
      else if (typeName.includes('Paternity')) { map.paternityTotal = b.totalDays; map.paternityUsed = b.usedDays; }
      else if (typeName.includes('Bereavement')) { map.bereavementTotal = b.totalDays; map.bereavementUsed = b.usedDays; }
    }

    map.unpaidUsed = map.unpaidUsed || 0;
    return map;
  }

  async getPendingLeaves(userId: string, userRole: string) {
    let statusFilter: string[];

    if (userRole === 'manager') {
      // Manager sees only PENDING_MANAGER_APPROVAL from their team
      statusFilter = [LeaveStatus.PENDING_MANAGER_APPROVAL];
    } else if (userRole === 'hr') {
      // HR sees PENDING_HR_APPROVAL
      statusFilter = [LeaveStatus.PENDING_HR_APPROVAL];
    } else if (userRole === 'admin') {
      // Admin sees PENDING_ADMIN_APPROVAL
      statusFilter = [LeaveStatus.PENDING_ADMIN_APPROVAL];
    } else {
      statusFilter = [];
    }

    const query: any = { status: { $in: statusFilter } };

    // For managers, only show requests from their direct reports
    if (userRole === 'manager') {
      // Find the manager's Employee record
      const managerEmployee = await this.employeeModel.findOne({ userId: new Types.ObjectId(userId) }).lean();
      if (managerEmployee) {
        // Find all employees who report to this manager
        const teamEmployees = await this.employeeModel
          .find({ reportingManager: managerEmployee._id })
          .select('userId')
          .lean();
        const teamUserIds = teamEmployees.map((e: any) => e.userId).filter(Boolean);
        query.employeeId = { $in: teamUserIds };
      } else {
        // Manager has no employee record → show nothing
        query.employeeId = { $in: [] };
      }
    }

    return this.leaveModel
      .find(query)
      .populate('employeeId', 'firstName lastName email role')
      .populate('leaveTypeId', 'name')
      .sort({ createdAt: -1 })
      .lean();
  }

  async getAllLeaves(filters: any) {
    const { status, month, year, page = 1, limit = 10, employeeId } = filters;
    const query: any = {};

    if (status) query.status = status;
    if (employeeId) {
      // employeeId from frontend may be the Employee._id, but leave_requests stores User._id
      // Resolve Employee._id → User._id if needed
      let resolvedUserId = employeeId;
      const empDoc = await this.employeeModel.findById(employeeId).select('userId').lean();
      if (empDoc?.userId) {
        resolvedUserId = empDoc.userId.toString();
      }
      query.employeeId = new Types.ObjectId(resolvedUserId);
    }

    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      query.startDate = { $gte: start, $lte: end };
    } else if (year) {
      const parsedYear = parseInt(year, 10);
      if (!isNaN(parsedYear)) {
        const start = new Date(parsedYear, 0, 1);
        const end = new Date(parsedYear, 11, 31, 23, 59, 59);
        query.startDate = { $gte: start, $lte: end };
      }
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

    // Enrich with department from Employee records
    const userIds = [...new Set(data.map((l: any) => l.employeeId?._id?.toString()).filter(Boolean))];
    let departmentMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const employees = await this.employeeModel
        .find({ userId: { $in: userIds.map(id => new Types.ObjectId(id)) } })
        .select('userId department')
        .lean();
      for (const emp of employees) {
        departmentMap[emp.userId.toString()] = emp.department;
      }
    }

    const approverIds = new Set<string>();
    for (const l of data) {
      if (l.approvedByManager) approverIds.add(l.approvedByManager.toString());
      if (l.approvedByHR) approverIds.add(l.approvedByHR.toString());
    }

    let approverMap: Record<string, any> = {};
    if (approverIds.size > 0) {
      const employees = await this.employeeModel
        .find({ _id: { $in: [...approverIds].map((id) => new Types.ObjectId(id)) } })
        .select('firstName lastName email userId')
        .lean();
      for (const emp of employees) {
        approverMap[emp._id.toString()] = { firstName: emp.firstName, lastName: emp.lastName, email: emp.email };
      }
    }

    const mapped = data.map((l: any) => ({
      ...l,
      department: departmentMap[l.employeeId?._id?.toString()] || null,
      leaveType: l.leaveTypeId?.name || null,
      numberOfDays: l.totalDays,
      approvedByManager: l.approvedByManager ? approverMap[l.approvedByManager.toString()] || l.approvedByManager : null,
      approvedByHR: l.approvedByHR ? approverMap[l.approvedByHR.toString()] || l.approvedByHR : null,
      approvedBy: l.approvedByHR
        ? (approverMap[l.approvedByHR.toString()] || null)
        : l.approvedByManager
          ? (approverMap[l.approvedByManager.toString()] || null)
          : null,
      approvedAt: l.hrActionAt || l.managerActionAt || null,
    }));

    return {
      leaves: mapped,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  }

  async approveLeave(leaveId: string, approverUserId: string, action: string, rejectionReason?: string) {
    const leave = await this.leaveModel.findById(leaveId);
    if (!leave) throw new NotFoundException('Leave request not found');

    const approver = await this.userModel.findById(approverUserId).lean();
    if (!approver) throw new NotFoundException('Approver not found');

    const applicant = await this.userModel.findById(leave.employeeId).lean();
    if (!applicant) throw new NotFoundException('Applicant not found');

    if (action === 'approve') {
      // Two-step approval matrix:
      //   Manager approves PENDING_MANAGER_APPROVAL → PENDING_HR_APPROVAL
      //   HR approves PENDING_HR_APPROVAL → APPROVED (for employees) or PENDING_ADMIN_APPROVAL (for managers)
      //   Admin approves PENDING_ADMIN_APPROVAL → APPROVED

      if (leave.status === LeaveStatus.PENDING_MANAGER_APPROVAL) {
        // Manager first approval → send to HR
        if (approver.role !== 'manager' && approver.role !== 'admin') {
          throw new ForbiddenException('Only a manager can approve at this stage');
        }
        leave.status = LeaveStatus.PENDING_HR_APPROVAL;
        leave.approvedByManager = new Types.ObjectId(approverUserId);
        leave.managerActionAt = new Date();
        leave.managerComment = 'Approved by manager';

        // Notify HR
        const hrUsers = await this.userModel.find({ role: 'hr', isActive: true }).select('_id').lean();
        for (const hr of hrUsers) {
          await this.notificationsService.create({
            userId: hr._id.toString(),
            title: 'Leave Requires HR Approval',
            message: `${applicant.firstName} ${applicant.lastName}'s leave has been approved by manager and needs your approval.`,
            type: NotificationType.LEAVE_APPLIED,
            link: '/leave',
            createdBy: approverUserId,
          });
        }
      } else if (leave.status === LeaveStatus.PENDING_HR_APPROVAL) {
        // HR approval → check if applicant is manager (needs admin) or employee (approved)
        if (approver.role !== 'hr' && approver.role !== 'admin') {
          throw new ForbiddenException('Only HR or Admin can approve at this stage');
        }
        leave.approvedByHR = new Types.ObjectId(approverUserId);
        leave.hrActionAt = new Date();

        if (applicant.role === 'manager') {
          // Manager's leave needs admin approval
          leave.status = LeaveStatus.PENDING_ADMIN_APPROVAL;
          leave.hrComment = 'Approved by HR, pending admin approval';

          // Notify Admin
          const adminUsers = await this.userModel.find({ role: 'admin', isActive: true }).select('_id').lean();
          for (const admin of adminUsers) {
            await this.notificationsService.create({
              userId: admin._id.toString(),
              title: 'Leave Requires Admin Approval',
              message: `${applicant.firstName} ${applicant.lastName}'s leave has been approved by HR and needs your approval.`,
              type: NotificationType.LEAVE_APPLIED,
              link: '/leave',
              createdBy: approverUserId,
            });
          }
        } else {
          // Employee/Trainee/Intern → fully approved
          leave.status = LeaveStatus.APPROVED;
          leave.hrComment = 'Approved by HR';

          // Confirm balance: move pending → used for paid leaves
          if (leave.isPaid) {
            const year = new Date(leave.startDate).getFullYear();
            await this.leaveBalanceService.confirmDays(
              leave.employeeId.toString(),
              leave.leaveTypeId.toString(),
              leave.totalDays,
              year,
            );
          }

          // Update attendance to on_leave for approved dates
          await this.markAttendanceForApprovedLeave(leave);

          await this.notificationsService.create({
            userId: leave.employeeId.toString(),
            title: 'Leave Approved',
            message: `Your leave request has been approved by HR.`,
            type: NotificationType.LEAVE_APPROVED,
            link: '/leave',
            createdBy: approverUserId,
          });
        }
      } else if (leave.status === LeaveStatus.PENDING_ADMIN_APPROVAL) {
        // Admin final approval
        if (approver.role !== 'admin') {
          throw new ForbiddenException('Only admin can approve at this stage');
        }
        leave.status = LeaveStatus.APPROVED;
        leave.approvedByHR = new Types.ObjectId(approverUserId);
        leave.hrActionAt = new Date();
        leave.hrComment = 'Approved by admin';

        // Confirm balance: move pending → used for paid leaves
        if (leave.isPaid) {
          const year = new Date(leave.startDate).getFullYear();
          await this.leaveBalanceService.confirmDays(
            leave.employeeId.toString(),
            leave.leaveTypeId.toString(),
            leave.totalDays,
            year,
          );
        }

        // Update attendance to on_leave for approved dates
        await this.markAttendanceForApprovedLeave(leave);

        await this.notificationsService.create({
          userId: leave.employeeId.toString(),
          title: 'Leave Approved',
          message: `Your leave request has been approved by admin.`,
          type: NotificationType.LEAVE_APPROVED,
          link: '/leave',
          createdBy: approverUserId,
        });
      } else {
        throw new BadRequestException(`Cannot approve leave in ${leave.status} status`);
      }
    } else if (action === 'reject') {
      // Any approver can reject at their stage
      if (leave.status === LeaveStatus.PENDING_MANAGER_APPROVAL) {
        if (approver.role !== 'manager' && approver.role !== 'admin') {
          throw new ForbiddenException('Only a manager can reject at this stage');
        }
        leave.status = LeaveStatus.REJECTED_BY_MANAGER;
        leave.managerComment = rejectionReason || 'Rejected by manager';
        leave.approvedByManager = new Types.ObjectId(approverUserId);
        leave.managerActionAt = new Date();
      } else if (leave.status === LeaveStatus.PENDING_HR_APPROVAL) {
        if (approver.role !== 'hr' && approver.role !== 'admin') {
          throw new ForbiddenException('Only HR or Admin can reject at this stage');
        }
        leave.status = LeaveStatus.REJECTED_BY_HR;
        leave.hrComment = rejectionReason || 'Rejected by HR';
        leave.approvedByHR = new Types.ObjectId(approverUserId);
        leave.hrActionAt = new Date();
      } else if (leave.status === LeaveStatus.PENDING_ADMIN_APPROVAL) {
        if (approver.role !== 'admin') {
          throw new ForbiddenException('Only admin can reject at this stage');
        }
        leave.status = LeaveStatus.REJECTED_BY_ADMIN;
        leave.hrComment = rejectionReason || 'Rejected by admin';
        leave.approvedByHR = new Types.ObjectId(approverUserId);
        leave.hrActionAt = new Date();
      } else {
        throw new BadRequestException(`Cannot reject leave in ${leave.status} status`);
      }

      // Restore balance on rejection (only for paid leaves)
      if (leave.isPaid) {
        const year = new Date(leave.startDate).getFullYear();
        await this.leaveBalanceService.restoreDays(
          leave.employeeId.toString(),
          leave.leaveTypeId.toString(),
          leave.totalDays,
          year,
        );
      }

      await this.notificationsService.create({
        userId: leave.employeeId.toString(),
        title: 'Leave Rejected',
        message: `Your leave request has been rejected.${rejectionReason ? ` Reason: ${rejectionReason}` : ''}`,
        type: NotificationType.LEAVE_REJECTED,
        link: '/leave',
        createdBy: approverUserId,
      });
    }

    await leave.save();
    return leave;
  }

  async cancelLeave(leaveId: string, userId: string) {
    const leave = await this.leaveModel.findById(leaveId);
    if (!leave) throw new NotFoundException('Leave request not found');

    if (leave.employeeId.toString() !== userId.toString() && leave.createdBy?.toString() !== userId.toString()) {
      throw new ForbiddenException('You can only cancel your own leave requests');
    }

    if ([LeaveStatus.APPROVED, LeaveStatus.APPROVED_WITH_MODIFICATION].includes(leave.status)) {
      leave.status = LeaveStatus.CANCELLED;
      // Only restore balance for paid leaves
      if (leave.isPaid) {
        const year = new Date(leave.startDate).getFullYear();
        await this.leaveBalanceService.restoreDays(
          leave.employeeId.toString(),
          leave.leaveTypeId.toString(),
          leave.totalDays,
          year,
        );
      }
      // Remove on_leave attendance records for cancelled dates
      await this.removeAttendanceForCancelledLeave(leave);
    } else {
      leave.status = LeaveStatus.CANCELLED;
    }

    await leave.save();

    await this.notificationsService.create({
      userId: leave.employeeId.toString(),
      title: 'Leave Cancelled',
      message: `Your leave request has been cancelled.`,
      type: NotificationType.LEAVE_CANCELLED,
      link: '/leave',
      createdBy: userId,
    });

    return leave;
  }
}
