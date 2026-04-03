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
exports.AttendanceService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const schedule_1 = require("@nestjs/schedule");
const dayjs = require("dayjs");
const attendance_schema_1 = require("./schemas/attendance.schema");
const employee_schema_1 = require("../employees/schemas/employee.schema");
const holiday_schema_1 = require("../holidays/schemas/holiday.schema");
let AttendanceService = class AttendanceService {
    constructor(attendanceModel, employeeModel, holidayModel) {
        this.attendanceModel = attendanceModel;
        this.employeeModel = employeeModel;
        this.holidayModel = holidayModel;
    }
    async checkIn(employeeId, location) {
        const today = dayjs().startOf('day').toDate();
        const existing = await this.attendanceModel.findOne({
            employeeId: new mongoose_2.Types.ObjectId(employeeId),
            date: today,
        });
        if (existing?.checkIn) {
            throw new common_1.BadRequestException('Already checked in today');
        }
        const record = await this.attendanceModel.findOneAndUpdate({ employeeId: new mongoose_2.Types.ObjectId(employeeId), date: today }, {
            $set: {
                checkIn: new Date(),
                status: attendance_schema_1.AttendanceStatus.PRESENT,
                checkInLocation: location,
            },
        }, { upsert: true, new: true });
        return { message: 'Check-in recorded', data: record };
    }
    async checkOut(employeeId, location) {
        const today = dayjs().startOf('day').toDate();
        const record = await this.attendanceModel.findOne({
            employeeId: new mongoose_2.Types.ObjectId(employeeId),
            date: today,
        });
        if (!record)
            throw new common_1.BadRequestException('No check-in record found for today');
        if (!record.checkIn)
            throw new common_1.BadRequestException('Please check-in first');
        if (record.checkOut)
            throw new common_1.BadRequestException('Already checked out today');
        const checkOut = new Date();
        const workingHours = (checkOut.getTime() - record.checkIn.getTime()) / (1000 * 60 * 60);
        const overtimeHours = Math.max(0, workingHours - 8);
        const updated = await this.attendanceModel.findByIdAndUpdate(record._id, {
            checkOut,
            workingHours: parseFloat(workingHours.toFixed(2)),
            overtimeHours: parseFloat(overtimeHours.toFixed(2)),
            checkOutLocation: location,
            status: workingHours < 4 ? attendance_schema_1.AttendanceStatus.HALF_DAY : attendance_schema_1.AttendanceStatus.PRESENT,
        }, { new: true });
        return { message: 'Check-out recorded', data: updated };
    }
    async getMyAttendance(employeeId, month, year) {
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 0);
        const records = await this.attendanceModel
            .find({
            employeeId: new mongoose_2.Types.ObjectId(employeeId),
            date: { $gte: start, $lte: end },
        })
            .sort({ date: 1 });
        const summary = {
            present: records.filter((r) => r.status === attendance_schema_1.AttendanceStatus.PRESENT).length,
            absent: records.filter((r) => r.status === attendance_schema_1.AttendanceStatus.ABSENT).length,
            halfDay: records.filter((r) => r.status === attendance_schema_1.AttendanceStatus.HALF_DAY).length,
            onLeave: records.filter((r) => r.status === attendance_schema_1.AttendanceStatus.ON_LEAVE).length,
            wfh: records.filter((r) => r.status === attendance_schema_1.AttendanceStatus.WFH).length,
            totalHours: records.reduce((sum, r) => sum + (r.workingHours || 0), 0).toFixed(2),
            overtimeHours: records.reduce((sum, r) => sum + (r.overtimeHours || 0), 0).toFixed(2),
        };
        return { message: 'Attendance fetched', data: { records, summary } };
    }
    async getTeamAttendance(date, department) {
        const targetDate = dayjs(date).startOf('day').toDate();
        const employeeQuery = { status: 'active' };
        if (department)
            employeeQuery.department = department;
        const employees = await this.employeeModel.find(employeeQuery).select('_id firstName lastName employeeId');
        const employeeIds = employees.map((e) => e._id);
        const records = await this.attendanceModel.find({
            employeeId: { $in: employeeIds },
            date: targetDate,
        }).populate('employeeId', 'firstName lastName employeeId department');
        return { message: 'Team attendance fetched', data: records };
    }
    async manualEntry(dto) {
        const date = dayjs(dto.date).startOf('day').toDate();
        const record = await this.attendanceModel.findOneAndUpdate({ employeeId: new mongoose_2.Types.ObjectId(dto.employeeId), date }, {
            $set: {
                status: dto.status,
                checkIn: dto.checkIn ? new Date(dto.checkIn) : undefined,
                checkOut: dto.checkOut ? new Date(dto.checkOut) : undefined,
                remarks: dto.remarks,
                isManualEntry: true,
                markedBy: new mongoose_2.Types.ObjectId(dto.markedBy),
            },
        }, { upsert: true, new: true });
        return { message: 'Attendance marked manually', data: record };
    }
    async autoMarkAbsent() {
        const today = dayjs().startOf('day').toDate();
        const isHoliday = await this.holidayModel.findOne({
            date: today,
            isActive: true,
        });
        if (isHoliday)
            return;
        const activeEmployees = await this.employeeModel.find({ status: 'active' }).select('_id');
        const employeeIds = activeEmployees.map((e) => e._id);
        const checkedIn = await this.attendanceModel.distinct('employeeId', { date: today });
        const absentIds = employeeIds.filter((id) => !checkedIn.some((c) => c.toString() === id.toString()));
        if (absentIds.length > 0) {
            await this.attendanceModel.insertMany(absentIds.map((employeeId) => ({
                employeeId,
                date: today,
                status: attendance_schema_1.AttendanceStatus.ABSENT,
                isManualEntry: false,
            })), { ordered: false });
        }
    }
    async getMonthlyReport(month, year) {
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 0);
        return this.attendanceModel.aggregate([
            { $match: { date: { $gte: start, $lte: end } } },
            {
                $group: {
                    _id: '$employeeId',
                    present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
                    absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
                    halfDay: { $sum: { $cond: [{ $eq: ['$status', 'half_day'] }, 1, 0] } },
                    onLeave: { $sum: { $cond: [{ $eq: ['$status', 'on_leave'] }, 1, 0] } },
                    totalHours: { $sum: '$workingHours' },
                    overtimeHours: { $sum: '$overtimeHours' },
                },
            },
            {
                $lookup: {
                    from: 'employees',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'employee',
                },
            },
            { $unwind: '$employee' },
            {
                $project: {
                    employeeId: '$employee.employeeId',
                    name: { $concat: ['$employee.firstName', ' ', '$employee.lastName'] },
                    department: '$employee.department',
                    present: 1,
                    absent: 1,
                    halfDay: 1,
                    onLeave: 1,
                    totalHours: 1,
                    overtimeHours: 1,
                },
            },
        ]);
    }
};
exports.AttendanceService = AttendanceService;
__decorate([
    (0, schedule_1.Cron)('59 23 * * 1-5'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AttendanceService.prototype, "autoMarkAbsent", null);
exports.AttendanceService = AttendanceService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(attendance_schema_1.Attendance.name)),
    __param(1, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __param(2, (0, mongoose_1.InjectModel)(holiday_schema_1.Holiday.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model])
], AttendanceService);
//# sourceMappingURL=attendance.service.js.map