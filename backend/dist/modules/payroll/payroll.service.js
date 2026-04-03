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
exports.PayrollService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const bull_1 = require("@nestjs/bull");
const dayjs = require("dayjs");
const PDFDocument = require("pdfkit");
const payroll_schema_1 = require("./schemas/payroll.schema");
const employee_schema_1 = require("../employees/schemas/employee.schema");
const attendance_schema_1 = require("../attendance/schemas/attendance.schema");
let PayrollService = class PayrollService {
    constructor(payrollModel, employeeModel, attendanceModel, payrollQueue) {
        this.payrollModel = payrollModel;
        this.employeeModel = employeeModel;
        this.attendanceModel = attendanceModel;
        this.payrollQueue = payrollQueue;
    }
    async generateMonthlyPayroll(month, year, processedBy) {
        const job = await this.payrollQueue.add('generate-payroll', {
            month, year, processedBy,
        }, { attempts: 3, backoff: 5000 });
        return { message: `Payroll generation for ${month}/${year} queued`, data: { jobId: job.id } };
    }
    async processPayrollForEmployee(employeeId, month, year, processedBy) {
        const employee = await this.employeeModel.findById(employeeId);
        if (!employee)
            throw new common_1.NotFoundException('Employee not found');
        if (!employee.salaryStructure?.basic)
            throw new common_1.BadRequestException('Salary structure not configured');
        const existing = await this.payrollModel.findOne({
            employeeId: new mongoose_2.Types.ObjectId(employeeId), month, year,
        });
        if (existing && existing.status !== payroll_schema_1.PayrollStatus.DRAFT) {
            throw new common_1.BadRequestException('Payroll already processed for this period');
        }
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 0);
        const workingDaysInMonth = this.getWorkingDays(start, end);
        const attendanceRecords = await this.attendanceModel.find({
            employeeId: new mongoose_2.Types.ObjectId(employeeId),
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
        const payroll = await this.payrollModel.findOneAndUpdate({ employeeId: new mongoose_2.Types.ObjectId(employeeId), month, year }, {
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
                status: payroll_schema_1.PayrollStatus.PROCESSED,
                processedBy: new mongoose_2.Types.ObjectId(processedBy),
            },
        }, { upsert: true, new: true });
        return payroll;
    }
    async getPayrollList(filters) {
        const { month, year, status, page = 1, limit = 20 } = filters;
        const query = {};
        if (month)
            query.month = month;
        if (year)
            query.year = year;
        if (status)
            query.status = status;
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
    async getMyPayslips(employeeId, year) {
        const query = { employeeId: new mongoose_2.Types.ObjectId(employeeId), status: payroll_schema_1.PayrollStatus.PROCESSED };
        if (year)
            query.year = year;
        const payslips = await this.payrollModel.find(query).sort({ year: -1, month: -1 });
        return { message: 'Payslips fetched', data: payslips };
    }
    async generateSalarySlipPDF(payrollId) {
        const payroll = await this.payrollModel
            .findById(payrollId)
            .populate('employeeId');
        if (!payroll)
            throw new common_1.NotFoundException('Payroll record not found');
        const employee = payroll.employeeId;
        const monthName = dayjs(`${payroll.year}-${payroll.month}-01`).format('MMMM YYYY');
        return new Promise((resolve) => {
            const doc = new PDFDocument({ margin: 50 });
            const chunks = [];
            doc.on('data', (chunk) => chunks.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.fontSize(20).font('Helvetica-Bold').text('SALARY SLIP', { align: 'center' });
            doc.fontSize(12).font('Helvetica').text('Employee Management System', { align: 'center' });
            doc.moveDown();
            doc.rect(50, doc.y, 500, 25).fill('#f0f0f0').stroke();
            doc.fillColor('black').fontSize(12).text(`Pay Period: ${monthName}`, 55, doc.y - 20);
            doc.moveDown(1.5);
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
    async markAsPaid(payrollId, paymentDetails) {
        const payroll = await this.payrollModel.findByIdAndUpdate(payrollId, {
            status: payroll_schema_1.PayrollStatus.PAID,
            paymentMethod: paymentDetails.paymentMethod,
            transactionId: paymentDetails.transactionId,
            paymentDate: paymentDetails.paymentDate ? new Date(paymentDetails.paymentDate) : new Date(),
        }, { new: true });
        if (!payroll)
            throw new common_1.NotFoundException('Payroll not found');
        return { message: 'Payroll marked as paid', data: payroll };
    }
    async getPayrollSummary(month, year) {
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
    getWorkingDays(start, end) {
        let count = 0;
        const current = dayjs(start);
        const endDate = dayjs(end);
        let d = current;
        while (d.isBefore(endDate) || d.isSame(endDate, 'day')) {
            const dayOfWeek = d.day();
            if (dayOfWeek !== 0 && dayOfWeek !== 6)
                count++;
            d = d.add(1, 'day');
        }
        return count;
    }
};
exports.PayrollService = PayrollService;
exports.PayrollService = PayrollService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(payroll_schema_1.Payroll.name)),
    __param(1, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __param(2, (0, mongoose_1.InjectModel)(attendance_schema_1.Attendance.name)),
    __param(3, (0, bull_1.InjectQueue)('payroll')),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model, Object])
], PayrollService);
//# sourceMappingURL=payroll.service.js.map