import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import * as dayjs from 'dayjs';
import * as PDFDocument from 'pdfkit';
import { Payroll, PayrollDocument, PayrollStatus } from './schemas/payroll.schema';
import { Employee, EmployeeDocument } from '../employees/schemas/employee.schema';
import { Attendance, AttendanceDocument } from '../attendance/schemas/attendance.schema';

@Injectable()
export class PayrollService {
  constructor(
    @InjectModel(Payroll.name) private payrollModel: Model<PayrollDocument>,
    @InjectModel(Employee.name) private employeeModel: Model<EmployeeDocument>,
    @InjectModel(Attendance.name) private attendanceModel: Model<AttendanceDocument>,
    @InjectQueue('payroll') private payrollQueue: Queue,
  ) {}

  async generateMonthlyPayroll(month: number, year: number, processedBy: string) {
    // Queue the job for background processing
    const job = await this.payrollQueue.add('generate-payroll', {
      month, year, processedBy,
    }, { attempts: 3, backoff: 5000 });

    return { message: `Payroll generation for ${month}/${year} queued`, data: { jobId: job.id } };
  }

  async processPayrollForEmployee(employeeId: string, month: number, year: number, processedBy: string) {
    const employee = await this.employeeModel.findById(employeeId);
    if (!employee) throw new NotFoundException('Employee not found');
    if (!employee.salaryStructure?.basic) throw new BadRequestException('Salary structure not configured');

    const existing = await this.payrollModel.findOne({
      employeeId: new Types.ObjectId(employeeId), month, year,
    });
    if (existing && existing.status !== PayrollStatus.DRAFT) {
      throw new BadRequestException('Payroll already processed for this period');
    }

    // Get attendance for the month
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);
    const workingDaysInMonth = this.getWorkingDays(start, end);

    const attendanceRecords = await this.attendanceModel.find({
      employeeId: new Types.ObjectId(employeeId),
      date: { $gte: start, $lte: end },
    });

    const presentDays = attendanceRecords.filter((a) => ['present', 'wfh'].includes(a.status)).length;
    const halfDays = attendanceRecords.filter((a) => a.status === 'half_day').length;
    const leaveDays = attendanceRecords.filter((a) => a.status === 'on_leave').length;
    const absentDays = workingDaysInMonth - presentDays - halfDays * 0.5 - leaveDays;
    const overtimeHours = attendanceRecords.reduce((s, a) => s + (a.overtimeHours || 0), 0);

    const salary = employee.salaryStructure;
    const effectiveDays = presentDays + halfDays * 0.5 + leaveDays;
    const perDaySalary = salary.grossSalary / workingDaysInMonth;
    const lopDeduction = Math.max(0, absentDays) * perDaySalary;
    const overtimePay = overtimeHours * (salary.basic / (workingDaysInMonth * 8)) * 1.5;

    const grossEarnings = salary.grossSalary + overtimePay - lopDeduction;
    const totalDeductions = (salary.pf || 0) + (salary.esi || 0) + (salary.tds || 0);
    const netSalary = grossEarnings - totalDeductions;

    const payroll = await this.payrollModel.findOneAndUpdate(
      { employeeId: new Types.ObjectId(employeeId), month, year },
      {
        $set: {
          payPeriodStart: start,
          payPeriodEnd: end,
          basic: salary.basic,
          hra: salary.hra,
          conveyanceAllowance: salary.conveyanceAllowance,
          medicalAllowance: salary.medicalAllowance,
          specialAllowance: salary.specialAllowance,
          overtimePay,
          grossEarnings,
          pf: salary.pf,
          esi: salary.esi,
          tds: salary.tds,
          totalDeductions,
          netSalary,
          workingDays: workingDaysInMonth,
          presentDays,
          absentDays: Math.max(0, absentDays),
          leaveDays,
          overtimeHours,
          status: PayrollStatus.PROCESSED,
          processedBy: new Types.ObjectId(processedBy),
        },
      },
      { upsert: true, new: true },
    );

    return payroll;
  }

  async getPayrollList(filters: { month?: number; year?: number; status?: PayrollStatus; page?: number; limit?: number }) {
    const { month, year, status, page = 1, limit = 20 } = filters;
    const query: any = {};
    if (month) query.month = month;
    if (year) query.year = year;
    if (status) query.status = status;

    const skip = (page - 1) * limit;
    const [payrolls, total] = await Promise.all([
      this.payrollModel.find(query)
        .populate('employeeId', 'firstName lastName employeeId department designation')
        .sort({ year: -1, month: -1 })
        .skip(skip).limit(limit),
      this.payrollModel.countDocuments(query),
    ]);

    return { message: 'Payroll fetched', data: { payrolls, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } } };
  }

  async getMyPayslips(employeeId: string, year?: number) {
    const query: any = { employeeId: new Types.ObjectId(employeeId), status: PayrollStatus.PROCESSED };
    if (year) query.year = year;
    const payslips = await this.payrollModel.find(query).sort({ year: -1, month: -1 });
    return { message: 'Payslips fetched', data: payslips };
  }

  async generateSalarySlipPDF(payrollId: string): Promise<Buffer> {
    const payroll = await this.payrollModel
      .findById(payrollId)
      .populate('employeeId');
    if (!payroll) throw new NotFoundException('Payroll record not found');

    const employee = payroll.employeeId as any;
    const monthName = dayjs(`${payroll.year}-${payroll.month}-01`).format('MMMM YYYY');

    return new Promise((resolve) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Header
      doc.fontSize(20).font('Helvetica-Bold').text('SALARY SLIP', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('Employee Management System', { align: 'center' });
      doc.moveDown();

      // Pay period
      doc.rect(50, doc.y, 500, 25).fill('#f0f0f0').stroke();
      doc.fillColor('black').fontSize(12).text(`Pay Period: ${monthName}`, 55, doc.y - 20);
      doc.moveDown(1.5);

      // Employee info table
      const startY = doc.y;
      doc.fontSize(10);
      doc.text(`Employee ID: ${employee.employeeId}`, 50, startY);
      doc.text(`Name: ${employee.firstName} ${employee.lastName}`, 50, startY + 15);
      doc.text(`Department: ${employee.department}`, 50, startY + 30);
      doc.text(`Designation: ${employee.designation}`, 50, startY + 45);
      doc.text(`Working Days: ${payroll.workingDays}`, 300, startY);
      doc.text(`Present Days: ${payroll.presentDays}`, 300, startY + 15);
      doc.text(`Absent Days: ${payroll.absentDays}`, 300, startY + 30);
      doc.text(`Leave Days: ${payroll.leaveDays}`, 300, startY + 45);
      doc.moveDown(4);

      // Earnings & Deductions
      const tableY = doc.y;
      doc.font('Helvetica-Bold').text('EARNINGS', 50, tableY);
      doc.text('DEDUCTIONS', 300, tableY);
      doc.moveDown(0.5);
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.3);

      const earningsY = doc.y;
      doc.font('Helvetica').fontSize(9);
      doc.text(`Basic Salary: ₹${payroll.basic.toFixed(2)}`, 50, earningsY);
      doc.text(`HRA: ₹${payroll.hra.toFixed(2)}`, 50, earningsY + 15);
      doc.text(`Conveyance: ₹${payroll.conveyanceAllowance.toFixed(2)}`, 50, earningsY + 30);
      doc.text(`Medical: ₹${payroll.medicalAllowance.toFixed(2)}`, 50, earningsY + 45);
      doc.text(`Special Allowance: ₹${payroll.specialAllowance.toFixed(2)}`, 50, earningsY + 60);
      doc.text(`Overtime: ₹${payroll.overtimePay.toFixed(2)}`, 50, earningsY + 75);

      doc.text(`PF: ₹${(payroll.pf || 0).toFixed(2)}`, 300, earningsY);
      doc.text(`ESI: ₹${(payroll.esi || 0).toFixed(2)}`, 300, earningsY + 15);
      doc.text(`TDS: ₹${(payroll.tds || 0).toFixed(2)}`, 300, earningsY + 30);
      doc.text(`Other: ₹${payroll.otherDeductions?.toFixed(2) || '0.00'}`, 300, earningsY + 45);

      doc.moveDown(6);
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.3);

      doc.font('Helvetica-Bold').fontSize(10);
      doc.text(`Gross Earnings: ₹${payroll.grossEarnings.toFixed(2)}`, 50);
      doc.text(`Total Deductions: ₹${payroll.totalDeductions.toFixed(2)}`, 300, doc.y - 14);
      doc.moveDown();

      doc.fontSize(12).text(`NET SALARY: ₹${payroll.netSalary.toFixed(2)}`, { align: 'center' });
      doc.moveDown(2);
      doc.fontSize(8).font('Helvetica').text('This is a computer-generated salary slip and does not require a signature.', { align: 'center' });

      doc.end();
    });
  }

  async markAsPaid(payrollId: string, paymentDetails: { paymentMethod: string; transactionId?: string; paymentDate?: string }) {
    const payroll = await this.payrollModel.findByIdAndUpdate(
      payrollId,
      {
        status: PayrollStatus.PAID,
        paymentMethod: paymentDetails.paymentMethod,
        transactionId: paymentDetails.transactionId,
        paymentDate: paymentDetails.paymentDate ? new Date(paymentDetails.paymentDate) : new Date(),
      },
      { new: true },
    );
    if (!payroll) throw new NotFoundException('Payroll not found');
    return { message: 'Payroll marked as paid', data: payroll };
  }

  async getPayrollSummary(month: number, year: number) {
    const summary = await this.payrollModel.aggregate([
      { $match: { month, year } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalGross: { $sum: '$grossEarnings' },
          totalNet: { $sum: '$netSalary' },
          totalDeductions: { $sum: '$totalDeductions' },
        },
      },
    ]);
    return { message: 'Summary fetched', data: summary };
  }

  private getWorkingDays(start: Date, end: Date): number {
    let count = 0;
    const current = dayjs(start);
    const endDate = dayjs(end);
    let d = current;
    while (d.isBefore(endDate) || d.isSame(endDate, 'day')) {
      const dayOfWeek = d.day();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) count++;
      d = d.add(1, 'day');
    }
    return count;
  }
}
