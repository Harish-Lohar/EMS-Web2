import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as dayjs from 'dayjs';
import { Attendance, AttendanceDocument, AttendanceStatus } from './schemas/attendance.schema';
import { Employee, EmployeeDocument } from '../employees/schemas/employee.schema';
import { Holiday, HolidayDocument } from '../holidays/schemas/holiday.schema';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel(Attendance.name) private attendanceModel: Model<AttendanceDocument>,
    @InjectModel(Employee.name) private employeeModel: Model<EmployeeDocument>,
    @InjectModel(Holiday.name) private holidayModel: Model<HolidayDocument>,
  ) {}

  async checkIn(employeeId: string, location?: string) {
    const today = dayjs().startOf('day').toDate();
    const existing = await this.attendanceModel.findOne({
      employeeId: new Types.ObjectId(employeeId),
      date: today,
    });

    if (existing?.checkIn) {
      throw new BadRequestException('Already checked in today');
    }

    const record = await this.attendanceModel.findOneAndUpdate(
      { employeeId: new Types.ObjectId(employeeId), date: today },
      {
        $set: {
          checkIn: new Date(),
          status: AttendanceStatus.PRESENT,
          checkInLocation: location,
        },
      },
      { upsert: true, new: true },
    );

    return { message: 'Check-in recorded', data: record };
  }

  async checkOut(employeeId: string, location?: string) {
    const today = dayjs().startOf('day').toDate();
    const record = await this.attendanceModel.findOne({
      employeeId: new Types.ObjectId(employeeId),
      date: today,
    });

    if (!record) throw new BadRequestException('No check-in record found for today');
    if (!record.checkIn) throw new BadRequestException('Please check-in first');
    if (record.checkOut) throw new BadRequestException('Already checked out today');

    const checkOut = new Date();
    const workingHours =
      (checkOut.getTime() - record.checkIn.getTime()) / (1000 * 60 * 60);
    const overtimeHours = Math.max(0, workingHours - 8);

    const updated = await this.attendanceModel.findByIdAndUpdate(
      record._id,
      {
        checkOut,
        workingHours: parseFloat(workingHours.toFixed(2)),
        overtimeHours: parseFloat(overtimeHours.toFixed(2)),
        checkOutLocation: location,
        status: workingHours < 4 ? AttendanceStatus.HALF_DAY : AttendanceStatus.PRESENT,
      },
      { new: true },
    );

    return { message: 'Check-out recorded', data: updated };
  }

  async getMyAttendance(employeeId: string, month: number, year: number) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);

    const records = await this.attendanceModel
      .find({
        employeeId: new Types.ObjectId(employeeId),
        date: { $gte: start, $lte: end },
      })
      .sort({ date: 1 });

    const summary = {
      present: records.filter((r) => r.status === AttendanceStatus.PRESENT).length,
      absent: records.filter((r) => r.status === AttendanceStatus.ABSENT).length,
      halfDay: records.filter((r) => r.status === AttendanceStatus.HALF_DAY).length,
      onLeave: records.filter((r) => r.status === AttendanceStatus.ON_LEAVE).length,
      wfh: records.filter((r) => r.status === AttendanceStatus.WFH).length,
      totalHours: records.reduce((sum, r) => sum + (r.workingHours || 0), 0).toFixed(2),
      overtimeHours: records.reduce((sum, r) => sum + (r.overtimeHours || 0), 0).toFixed(2),
    };

    return { message: 'Attendance fetched', data: { records, summary } };
  }

  async getTeamAttendance(date: string, department?: string) {
    const targetDate = dayjs(date).startOf('day').toDate();
    const employeeQuery: any = { status: 'active' };
    if (department) employeeQuery.department = department;

    const employees = await this.employeeModel.find(employeeQuery).select('_id firstName lastName employeeId');
    const employeeIds = employees.map((e) => e._id);

    const records = await this.attendanceModel.find({
      employeeId: { $in: employeeIds },
      date: targetDate,
    }).populate('employeeId', 'firstName lastName employeeId department');

    return { message: 'Team attendance fetched', data: records };
  }

  async manualEntry(dto: {
    employeeId: string;
    date: string;
    status: AttendanceStatus;
    checkIn?: string;
    checkOut?: string;
    remarks?: string;
    markedBy: string;
  }) {
    const date = dayjs(dto.date).startOf('day').toDate();
    const record = await this.attendanceModel.findOneAndUpdate(
      { employeeId: new Types.ObjectId(dto.employeeId), date },
      {
        $set: {
          status: dto.status,
          checkIn: dto.checkIn ? new Date(dto.checkIn) : undefined,
          checkOut: dto.checkOut ? new Date(dto.checkOut) : undefined,
          remarks: dto.remarks,
          isManualEntry: true,
          markedBy: new Types.ObjectId(dto.markedBy),
        },
      },
      { upsert: true, new: true },
    );
    return { message: 'Attendance marked manually', data: record };
  }

  // BullMQ cron: auto-mark absent every day at 11:59 PM
  @Cron('59 23 * * 1-5') // Weekdays only
  async autoMarkAbsent() {
    const today = dayjs().startOf('day').toDate();

    const isHoliday = await this.holidayModel.findOne({
      date: today,
      isActive: true,
    });
    if (isHoliday) return;

    const activeEmployees = await this.employeeModel.find({ status: 'active' }).select('_id');
    const employeeIds = activeEmployees.map((e) => e._id);

    const checkedIn = await this.attendanceModel.distinct('employeeId', { date: today });
    const absentIds = employeeIds.filter(
      (id) => !checkedIn.some((c) => c.toString() === id.toString()),
    );

    if (absentIds.length > 0) {
      await this.attendanceModel.insertMany(
        absentIds.map((employeeId) => ({
          employeeId,
          date: today,
          status: AttendanceStatus.ABSENT,
          isManualEntry: false,
        })),
        { ordered: false },
      );
    }
  }

  async getMonthlyReport(month: number, year: number) {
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
}
