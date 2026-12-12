import { Injectable, NotFoundException, BadRequestException, ForbiddenException, Logger, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import * as dayjs from 'dayjs';
import * as PDFDocument from 'pdfkit';
import { Payroll, PayrollDocument, PayrollStatus } from './schemas/payroll.schema';
import { Employee, EmployeeDocument } from '../employees/schemas/employee.schema';
import { Attendance, AttendanceDocument } from '../attendance/schemas/attendance.schema';
import { Holiday, HolidayDocument } from '../holidays/schemas/holiday.schema';
import { SettingsService } from '../settings/settings.service';

@Injectable()
export class PayrollService {
  private readonly logger = new Logger(PayrollService.name);

  constructor(
    @InjectModel(Payroll.name) private payrollModel: Model<PayrollDocument>,
    @InjectModel(Employee.name) private employeeModel: Model<EmployeeDocument>,
    @InjectModel(Attendance.name) private attendanceModel: Model<AttendanceDocument>,
    @InjectModel(Holiday.name) private holidayModel: Model<HolidayDocument>,
    private settingsService: SettingsService,
    @Optional() @InjectQueue('payroll') private payrollQueue?: Queue,
  ) {}

  async generateMonthlyPayroll(month: number, year: number, processedBy: string) {
    if (this.payrollQueue) {
      // Queue the job for background processing
      const job = await this.payrollQueue.add('generate-payroll', {
        month, year, processedBy,
      }, { attempts: 3, backoff: 5000 });

      return { message: `Payroll generation for ${month}/${year} queued`, data: { jobId: job.id } };
    }

    // No Redis configured → process inline (deployments without a queue)
    this.logger.log(`No queue configured — processing payroll for ${month}/${year} inline`);
    const result = await this.runPayrollGeneration(month, year, processedBy);
    return { message: `Payroll generation for ${month}/${year} completed`, data: result };
  }

  /**
   * Generate payroll for every active employee. Used by the queue processor
   * (background) and as the inline fallback when Redis is not configured.
   */
  async runPayrollGeneration(
    month: number,
    year: number,
    processedBy: string,
    onProgress?: (done: number, total: number) => void,
  ) {
    const employees = await this.employeeModel.find({ status: 'active' }).select('_id');
    let processed = 0;
    const errors: string[] = [];

    for (const employee of employees) {
      try {
        await this.processPayrollForEmployee(employee._id.toString(), month, year, processedBy);
        processed++;
        onProgress?.(processed, employees.length);
      } catch (err) {
        errors.push(`${employee._id}: ${err.message}`);
        this.logger.error(`Failed to process payroll for ${employee._id}: ${err.message}`);
      }
    }

    this.logger.log(`Payroll processed: ${processed}/${employees.length} employees`);
    return { processed, total: employees.length, errors };
  }

  async processPayrollForEmployee(employeeId: string, month: number, year: number, processedBy: string) {
    const employee = await this.employeeModel.findById(employeeId);
    if (!employee) throw new NotFoundException('Employee not found');
    if (!employee.salaryStructure?.basic) throw new BadRequestException('Salary structure not configured');

    const existing = await this.payrollModel.findOne({
      employeeId: new Types.ObjectId(employeeId), month, year,
    });
    // Allow re-processing if status is DRAFT or PROCESSED (re-generate)
    // Block only if PAID (already paid, shouldn't change)
    if (existing && existing.status === PayrollStatus.PAID) {
      throw new BadRequestException('Cannot re-generate payroll that has already been paid');
    }

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);

    // Get working days from admin settings
    const workingDaysInMonth = await this.getWorkingDays(start, end);

    // Get holidays for the month from holidays collection
    const holidays = await this.holidayModel.find({
      date: { $gte: start, $lte: end },
    }).lean();
    const holidayDateSet = new Set(holidays.map(h => dayjs(h.date).format('YYYY-MM-DD')));

    const attendanceRecords = await this.attendanceModel.find({
      employeeId: new Types.ObjectId(employeeId),
      date: { $gte: start, $lte: end },
    });

    // Build a map of attendance by date for quick lookup
    const attByDate = new Map<string, any>();
    for (const a of attendanceRecords) {
      attByDate.set(dayjs(a.date).format('YYYY-MM-DD'), a);
    }

    const presentDays = attendanceRecords.filter((a) => ['present', 'wfh'].includes(a.status)).length;
    const halfDays = attendanceRecords.filter((a) => a.status === 'half_day').length;
    const leaveDays = attendanceRecords.filter((a) => a.status === 'on_leave').length;

    // Holiday logic: A holiday counts if employee was NOT present on that day
    // If employee worked on a holiday (present/wfh), count as working day, not holiday
    let holidayDays = 0;
    for (const h of holidays) {
      const dateStr = dayjs(h.date).format('YYYY-MM-DD');
      const att = attByDate.get(dateStr);
      if (!att || !['present', 'wfh', 'half_day'].includes(att.status)) {
        // Employee was absent or no record → it's a holiday (paid)
        holidayDays++;
      } else {
        // Employee worked on holiday → count as present, not holiday
      }
    }

    // Overtime settings from admin
    const overtimeSettings = await this.settingsService.get('overtimeRate');
    const overtimeEnabled = overtimeSettings?.enabled !== false;
    const overtimeMultiplier = overtimeSettings?.rate || 1.5;

    const absentDays = workingDaysInMonth - presentDays - halfDays * 0.5 - leaveDays - holidayDays;
    const overtimeHours = attendanceRecords.reduce((s, a) => s + (a.overtimeHours || 0), 0);

    const salary = employee.salaryStructure;
    const perDaySalary = salary.grossSalary / workingDaysInMonth;
    const lopDeduction = Math.max(0, absentDays) * perDaySalary;
    const overtimePay = overtimeEnabled
      ? overtimeHours * (salary.basic / (workingDaysInMonth * 8)) * overtimeMultiplier
      : 0;

    const grossEarnings = salary.grossSalary + overtimePay - lopDeduction;
    const actualPf = salary.pfEnabled !== false ? (salary.pf || 0) : 0;
    const actualEsi = salary.esiEnabled !== false ? (salary.esi || 0) : 0;
    const actualTds = salary.tdsEnabled !== false ? (salary.tds || 0) : 0;
    const totalDeductions = actualPf + actualEsi + actualTds;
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
          pf: actualPf,
          esi: actualEsi,
          tds: actualTds,
          totalDeductions,
          netSalary,
          workingDays: workingDaysInMonth,
          presentDays,
          absentDays: Math.max(0, absentDays),
          leaveDays,
          holidayDays,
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
    const query: any = { employeeId: new Types.ObjectId(employeeId), status: { $in: [PayrollStatus.PROCESSED, PayrollStatus.PAID] } };
    if (year) query.year = year;
    const payslips = await this.payrollModel.find(query).sort({ year: -1, month: -1 });
    return { message: 'Payslips fetched', data: payslips };
  }

  async generateSalarySlipPDF(payrollId: string, requestingUserId?: string, requestingUserRole?: string): Promise<Buffer> {
    const payroll = await this.payrollModel
      .findById(payrollId)
      .populate('employeeId');
    if (!payroll) throw new NotFoundException('Payroll record not found');

    const employee = payroll.employeeId as any;

    // Access check: admin/hr can download any, employees can only download their own
    if (requestingUserRole !== 'admin' && requestingUserRole !== 'hr') {
      const payrollEmpId = (payroll.employeeId?._id || payroll.employeeId)?.toString();
      if (!requestingUserId || payrollEmpId !== requestingUserId) {
        throw new ForbiddenException('Access denied');
      }
    }
    const monthName = dayjs(`${payroll.year}-${payroll.month}-01`).format('MMMM YYYY');
    const pageWidth = 595.28;
    const margin = 50;
    const contentWidth = pageWidth - margin * 2;

    return new Promise((resolve) => {
      const doc = new PDFDocument({ size: 'A4', margin });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // ── Header ──
      doc.rect(0, 0, pageWidth, 80).fill('#1a237e');
      doc.fillColor('#ffffff').fontSize(22).font('Helvetica-Bold').text('SALARY SLIP', margin, 20, { width: contentWidth, align: 'center' });
      doc.fontSize(10).font('Helvetica').text('Employee Management System', margin, 48, { width: contentWidth, align: 'center' });
      doc.moveDown(3);

      // ── Pay Period Bar ──
      const periodY = 90;
      doc.rect(margin, periodY, contentWidth, 28).fill('#e8eaf6');
      doc.fillColor('#1a237e').fontSize(11).font('Helvetica-Bold').text(`Pay Period: ${monthName}`, margin + 10, periodY + 7, { width: contentWidth - 20 });
      doc.moveDown(2.5);

      // ── Employee Info ──
      const infoY = doc.y + 5;
      doc.rect(margin, infoY, contentWidth, 70).fill('#fafafa').stroke('#e0e0e0');
      doc.fillColor('#333333').fontSize(9).font('Helvetica-Bold');

      // Left column
      const leftX = margin + 12;
      let y = infoY + 12;
      const labelColor = '#666666';
      const valueColor = '#222222';
      const lineHeight = 15;

      const addField = (label: string, value: string, x: number, yPos: number) => {
        doc.fillColor(labelColor).font('Helvetica').text(label, x, yPos, { continued: false });
        doc.fillColor(valueColor).font('Helvetica-Bold').text(value || '—', x + 90, yPos, { width: 150 });
      };

      addField('Employee ID:', employee.employeeId, leftX, y);
      addField('Name:', `${employee.firstName} ${employee.lastName}`, leftX, y + lineHeight);
      addField('Department:', employee.department, leftX, y + lineHeight * 2);
      addField('Designation:', employee.designation, leftX, y + lineHeight * 3);

      // Right column
      const rightX = margin + 280;
      y = infoY + 12;

      const addInfoField = (label: string, value: string | number, x: number, yPos: number) => {
        doc.fillColor(labelColor).font('Helvetica').text(label, x, yPos, { continued: false });
        doc.fillColor(valueColor).font('Helvetica-Bold').text(String(value ?? 0), x + 90, yPos);
      };

      addInfoField('Working Days:', payroll.workingDays, rightX, y);
      addInfoField('Present Days:', payroll.presentDays, rightX, y + lineHeight);
      addInfoField('Absent Days:', payroll.absentDays, rightX, y + lineHeight * 2);
      addInfoField('Leave Days:', payroll.leaveDays, rightX, y + lineHeight * 3);
      addInfoField('Holiday Days:', payroll.holidayDays || 0, rightX, y + lineHeight * 4);

      doc.moveDown(5);
      doc.y = infoY + 80;

      // ── Earnings & Deductions Table ──
      const tableTop = doc.y;
      const colW = contentWidth / 2;
      const rowH = 22;

      // Table header
      doc.rect(margin, tableTop, colW, 24).fill('#1a237e');
      doc.rect(margin + colW, tableTop, colW, 24).fill('#1a237e');
      doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold');
      doc.text('EARNINGS', margin + 8, tableTop + 6, { width: colW - 16 });
      doc.text('DEDUCTIONS', margin + colW + 8, tableTop + 6, { width: colW - 16 });

      // Table rows
      const earnings = [
        ['Basic Salary', payroll.basic],
        ['HRA', payroll.hra],
        ['Conveyance Allowance', payroll.conveyanceAllowance],
        ['Medical Allowance', payroll.medicalAllowance],
        ['Special Allowance', payroll.specialAllowance],
        ['Overtime Pay', payroll.overtimePay],
      ];

      const deductions = [
        ['PF', payroll.pf || 0, employee.salaryStructure?.pfEnabled === false],
        ['ESI', payroll.esi || 0, employee.salaryStructure?.esiEnabled === false],
        ['TDS', payroll.tds || 0, employee.salaryStructure?.tdsEnabled === false],
        ['Other Deductions', payroll.otherDeductions || 0, false],
      ];

      const maxRows = Math.max(earnings.length, deductions.length);
      let rowY = tableTop + 24;

      for (let i = 0; i < maxRows; i++) {
        const bgColor = i % 2 === 0 ? '#ffffff' : '#f5f5f5';
        doc.rect(margin, rowY, colW, rowH).fill(bgColor).stroke('#e0e0e0');
        doc.rect(margin + colW, rowY, colW, rowH).fill(bgColor).stroke('#e0e0e0');

        // Earnings side
        if (i < earnings.length) {
          const eLabel = String(earnings[i][0]);
          const eAmount = Number(earnings[i][1]);
          doc.fillColor('#444').font('Helvetica').fontSize(9);
          doc.text(eLabel, margin + 8, rowY + 6, { width: colW - 100, continued: false });
          doc.fillColor(eAmount > 0 ? '#2e7d32' : '#999').font('Helvetica-Bold');
          doc.text(`₹${eAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, margin + colW - 110, rowY + 6, { width: 100, align: 'right' });
        }

        // Deductions side
        if (i < deductions.length) {
          const dRow = deductions[i];
          const dLabel = dRow[0] as string;
          const dAmount = dRow[1] as number;
          const dDisabled = dRow[2] as boolean;
          doc.fillColor('#444').font('Helvetica').fontSize(9);
          const labelText = dDisabled ? `${dLabel} (N/A)` : dLabel;
          doc.text(labelText, margin + colW + 8, rowY + 6, { width: colW - 100, continued: false });
          doc.fillColor(dDisabled ? '#999' : '#c62828').font('Helvetica-Bold');
          doc.text(`₹${dAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, margin + colW * 2 - 110, rowY + 6, { width: 100, align: 'right' });
        }

        rowY += rowH;
      }

      // ── Totals ──
      rowY += 4;
      doc.rect(margin, rowY, contentWidth, 28).fill('#e8eaf6').stroke('#bdbdbd');
      doc.fillColor('#1a237e').fontSize(10).font('Helvetica-Bold');
      doc.text('Gross Earnings', margin + 8, rowY + 7, { width: 200 });
      doc.text(`₹${payroll.grossEarnings.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, margin + 180, rowY + 7, { width: 100, align: 'right' });
      doc.text('Total Deductions', margin + colW + 8, rowY + 7, { width: 200 });
      doc.text(`₹${payroll.totalDeductions.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, margin + colW + 180, rowY + 7, { width: 100, align: 'right' });

      // ── Net Salary ──
      rowY += 38;
      doc.rect(margin, rowY, contentWidth, 36).fill('#1a237e');
      doc.fillColor('#ffffff').fontSize(14).font('Helvetica-Bold');
      doc.text(`NET SALARY: ₹${payroll.netSalary.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, margin, rowY + 9, { width: contentWidth, align: 'center' });

      // ── Footer ──
      rowY += 50;
      doc.fillColor('#999999').fontSize(8).font('Helvetica');
      doc.text('This is a computer-generated salary slip and does not require a signature.', margin, rowY, { width: contentWidth, align: 'center' });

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

  private async getWorkingDays(start: Date, end: Date): Promise<number> {
    const workingDaysConfig = await this.settingsService.getWorkingDays();
    let count = 0;
    let d = dayjs(start);
    const endDate = dayjs(end);
    while (d.isBefore(endDate) || d.isSame(endDate, 'day')) {
      if (workingDaysConfig.includes(d.day())) count++;
      d = d.add(1, 'day');
    }
    return count;
  }
}
