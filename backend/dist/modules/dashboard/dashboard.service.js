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
exports.DashboardService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const dayjs = require("dayjs");
const employee_schema_1 = require("../employees/schemas/employee.schema");
const attendance_schema_1 = require("../attendance/schemas/attendance.schema");
const leave_schema_1 = require("../leave/schemas/leave.schema");
const payroll_schema_1 = require("../payroll/schemas/payroll.schema");
let DashboardService = class DashboardService {
    constructor(employeeModel, attendanceModel, leaveModel, payrollModel) {
        this.employeeModel = employeeModel;
        this.attendanceModel = attendanceModel;
        this.leaveModel = leaveModel;
        this.payrollModel = payrollModel;
    }
    async getAdminDashboard() {
        const today = dayjs().startOf('day').toDate();
        const currentMonth = new Date().getMonth() + 1;
        const currentYear = new Date().getFullYear();
        const [totalEmployees, activeEmployees, todayPresent, pendingLeaves, currentMonthPayroll, recentJoinees, departmentStats, monthlyHeadcount,] = await Promise.all([
            this.employeeModel.countDocuments(),
            this.employeeModel.countDocuments({ status: 'active' }),
            this.attendanceModel.countDocuments({ date: today, status: { $in: ['present', 'wfh'] } }),
            this.leaveModel.countDocuments({ status: leave_schema_1.LeaveStatus.PENDING }),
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
    async getAttendanceReport(month, year) {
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
    async getLeaveReport(year) {
        return this.leaveModel.aggregate([
            {
                $match: {
                    startDate: { $gte: new Date(year, 0, 1), $lte: new Date(year, 11, 31) },
                },
            },
            {
                $group: {
                    _id: { leaveType: '$leaveType', status: '$status' },
                    count: { $sum: 1 },
                    totalDays: { $sum: '$numberOfDays' },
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
};
exports.DashboardService = DashboardService;
exports.DashboardService = DashboardService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __param(1, (0, mongoose_1.InjectModel)(attendance_schema_1.Attendance.name)),
    __param(2, (0, mongoose_1.InjectModel)(leave_schema_1.Leave.name)),
    __param(3, (0, mongoose_1.InjectModel)(payroll_schema_1.Payroll.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model])
], DashboardService);
//# sourceMappingURL=dashboard.service.js.map