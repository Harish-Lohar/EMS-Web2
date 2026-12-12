import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as dayjs from 'dayjs';
import { Employee, EmployeeDocument } from '../employees/schemas/employee.schema';
import { Attendance, AttendanceDocument } from '../attendance/schemas/attendance.schema';
import { LeaveRequest, LeaveRequestDocument } from '../leave/schemas/leave-request.schema';
import { Payroll, PayrollDocument, PayrollStatus } from '../payroll/schemas/payroll.schema';
import { LeaveStatus } from '../../common/enums/leave-status.enum';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Employee.name) private employeeModel: Model<EmployeeDocument>,
    @InjectModel(Attendance.name) private attendanceModel: Model<AttendanceDocument>,
    @InjectModel(LeaveRequest.name) private leaveModel: Model<LeaveRequestDocument>,
    @InjectModel(Payroll.name) private payrollModel: Model<PayrollDocument>,
  ) {}

  async getAdminDashboard() {
    const today = dayjs().startOf('day').toDate();
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    const [
      totalEmployees, activeEmployees, todayPresent, pendingLeaves,
      currentMonthPayroll, recentJoinees, departmentStats, monthlyHeadcount,
    ] = await Promise.all([
      this.employeeModel.countDocuments(),
      this.employeeModel.countDocuments({ status: 'active' }),
      this.attendanceModel.countDocuments({ date: today, status: { $in: ['present', 'wfh'] } }),
      this.leaveModel.countDocuments({ status: { $in: [LeaveStatus.PENDING_MANAGER_APPROVAL, LeaveStatus.PENDING_HR_APPROVAL, LeaveStatus.PENDING_ADMIN_APPROVAL] } }),
      this.payrollModel.aggregate([
        { $match: { month: currentMonth, year: currentYear } },
        { $group: { _id: null, totalNet: { $sum: '$netSalary' }, count: { $sum: 1 } } },
      ]),
      this.employeeModel.find({ status: 'active' })
        .sort({ dateOfJoining: -1 }).limit(5)
        .select('firstName lastName employeeId department designation dateOfJoining avatar'),
      this.employeeModel.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      this.employeeModel.aggregate([
        {
          $group: {
            _id: { year: { $year: '$dateOfJoining' }, month: { $month: '$dateOfJoining' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': -1, '_id.month': -1 } },
        { $limit: 12 },
      ]),
    ]);

    const attendanceRate = activeEmployees > 0
      ? ((todayPresent / activeEmployees) * 100).toFixed(1)
      : 0;

    return {
      message: 'Dashboard data fetched',
      data: {
        kpis: {
          totalEmployees,
          activeEmployees,
          todayPresent,
          todayAbsent: activeEmployees - todayPresent,
          attendanceRate: `${attendanceRate}%`,
          pendingLeaves,
          monthlyPayroll: currentMonthPayroll[0]?.totalNet || 0,
          processedPayrolls: currentMonthPayroll[0]?.count || 0,
        },
        recentJoinees,
        departmentStats,
        monthlyHeadcount: monthlyHeadcount.reverse(),
      },
    };
  }

  async getAttendanceReport(month: number, year: number) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);

    return this.attendanceModel.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { employeeId: '$employeeId', status: '$status' },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: '$_id.employeeId',
          statusCounts: {
            $push: { status: '$_id.status', count: '$count' },
          },
        },
      },
      {
        $lookup: { from: 'employees', localField: '_id', foreignField: '_id', as: 'employee' },
      },
      { $unwind: '$employee' },
      {
        $project: {
          employeeId: '$employee.employeeId',
          name: { $concat: ['$employee.firstName', ' ', '$employee.lastName'] },
          department: '$employee.department',
          statusCounts: 1,
        },
      },
    ]);
  }

  async getLeaveReport(year: number) {
    return this.leaveModel.aggregate([
      {
        $match: {
          startDate: { $gte: new Date(year, 0, 1), $lte: new Date(year, 11, 31) },
        },
      },
      {
        $lookup: { from: 'leave_types', localField: 'leaveTypeId', foreignField: '_id', as: 'leaveTypeDoc' },
      },
      { $unwind: { path: '$leaveTypeDoc', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { leaveType: '$leaveTypeDoc.name', status: '$status' },
          count: { $sum: 1 },
          totalDays: { $sum: '$totalDays' },
        },
      },
    ]);
  }

  async getHeadcountTrend() {
    return this.employeeModel.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$dateOfJoining' },
            month: { $month: '$dateOfJoining' },
          },
          joined: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);
  }
}
