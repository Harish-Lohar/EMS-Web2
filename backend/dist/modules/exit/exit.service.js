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
exports.ExitService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const PDFDocument = require("pdfkit");
const dayjs = require("dayjs");
const exit_schema_1 = require("./schemas/exit.schema");
const employee_schema_1 = require("../employees/schemas/employee.schema");
let ExitService = class ExitService {
    constructor(exitModel, employeeModel) {
        this.exitModel = exitModel;
        this.employeeModel = employeeModel;
    }
    async initiateExit(dto) {
        const employee = await this.employeeModel.findById(dto.employeeId);
        if (!employee)
            throw new common_1.NotFoundException('Employee not found');
        const existing = await this.exitModel.findOne({
            employeeId: new mongoose_2.Types.ObjectId(dto.employeeId),
            status: { $nin: [exit_schema_1.ExitStatus.COMPLETED, exit_schema_1.ExitStatus.WITHDRAWN] },
        });
        if (existing)
            throw new common_1.BadRequestException('An exit request already exists for this employee');
        const noticePeriod = dto.noticePeriodDays || 30;
        const lastWorkingDate = dayjs(dto.resignationDate).add(noticePeriod, 'day').toDate();
        const exit = await this.exitModel.create({
            employeeId: new mongoose_2.Types.ObjectId(dto.employeeId),
            exitType: dto.exitType,
            resignationDate: new Date(dto.resignationDate),
            lastWorkingDate,
            noticePeriodDays: noticePeriod,
            reason: dto.reason,
            status: exit_schema_1.ExitStatus.INITIATED,
            clearance: {
                assetReturn: false, accessRevoked: false, libraryReturn: false,
                hrClearance: false, financeClearance: false, itClearance: false,
            },
        });
        await this.employeeModel.findByIdAndUpdate(dto.employeeId, { status: employee_schema_1.EmploymentStatus.RESIGNED });
        return { message: 'Exit request initiated', data: exit };
    }
    async approveExit(exitId, approvedBy) {
        const exit = await this.exitModel.findByIdAndUpdate(exitId, {
            status: exit_schema_1.ExitStatus.NOTICE_PERIOD,
            approvedBy: new mongoose_2.Types.ObjectId(approvedBy),
            approvedAt: new Date(),
        }, { new: true });
        if (!exit)
            throw new common_1.NotFoundException('Exit record not found');
        return { message: 'Exit approved', data: exit };
    }
    async updateClearance(exitId, clearanceField, value) {
        const update = { [`clearance.${clearanceField}`]: value };
        const exit = await this.exitModel.findByIdAndUpdate(exitId, { $set: update }, { new: true });
        if (!exit)
            throw new common_1.NotFoundException('Exit record not found');
        const c = exit.clearance;
        const allCleared = c.assetReturn && c.accessRevoked && c.libraryReturn &&
            c.hrClearance && c.financeClearance && c.itClearance;
        if (allCleared && exit.status === exit_schema_1.ExitStatus.NOTICE_PERIOD) {
            await this.exitModel.findByIdAndUpdate(exitId, { status: exit_schema_1.ExitStatus.CLEARANCE_PENDING });
        }
        return { message: 'Clearance updated', data: exit };
    }
    async processFinalSettlement(exitId, settlement) {
        const netAmount = (settlement.pendingSalary || 0) +
            (settlement.leaveEncashment || 0) +
            (settlement.gratuity || 0) -
            (settlement.deductions || 0);
        const exit = await this.exitModel.findByIdAndUpdate(exitId, {
            ...settlement,
            netSettlementAmount: netAmount,
            status: exit_schema_1.ExitStatus.SETTLEMENT_PENDING,
        }, { new: true });
        return { message: 'Settlement calculated', data: exit };
    }
    async completeExit(exitId) {
        const exit = await this.exitModel.findByIdAndUpdate(exitId, { status: exit_schema_1.ExitStatus.COMPLETED }, { new: true }).populate('employeeId');
        if (!exit)
            throw new common_1.NotFoundException('Exit not found');
        await this.employeeModel.findByIdAndUpdate(exit.employeeId, {
            status: employee_schema_1.EmploymentStatus.TERMINATED,
            dateOfLeaving: exit.lastWorkingDate,
        });
        return { message: 'Exit completed', data: exit };
    }
    async generateExperienceLetter(exitId) {
        const exit = await this.exitModel.findById(exitId).populate('employeeId');
        if (!exit)
            throw new common_1.NotFoundException('Exit not found');
        const employee = exit.employeeId;
        const joiningDate = dayjs(employee.dateOfJoining).format('MMMM DD, YYYY');
        const lastDate = dayjs(exit.lastWorkingDate).format('MMMM DD, YYYY');
        const today = dayjs().format('MMMM DD, YYYY');
        const yearsOfExp = dayjs(exit.lastWorkingDate).diff(dayjs(employee.dateOfJoining), 'year');
        return new Promise((resolve) => {
            const doc = new PDFDocument({ margin: 60 });
            const chunks = [];
            doc.on('data', (chunk) => chunks.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.fontSize(20).font('Helvetica-Bold').text('EXPERIENCE CERTIFICATE', { align: 'center' });
            doc.moveDown();
            doc.fontSize(10).font('Helvetica').text(`Date: ${today}`, { align: 'right' });
            doc.moveDown(2);
            doc.fontSize(12).text('To Whomsoever It May Concern,');
            doc.moveDown();
            doc.text(`This is to certify that ${employee.firstName} ${employee.lastName} (Employee ID: ${employee.employeeId}) ` +
                `was employed with us as ${employee.designation} in the ${employee.department} department ` +
                `from ${joiningDate} to ${lastDate}.`, { lineGap: 5 });
            doc.moveDown();
            doc.text(`During their tenure of ${yearsOfExp} year(s), they demonstrated exceptional skills and ` +
                `professionalism. We found them to be a dedicated and hardworking team member.`, { lineGap: 5 });
            doc.moveDown();
            doc.text('We wish them all the best in their future endeavors.');
            doc.moveDown(3);
            doc.text('Authorized Signatory');
            doc.text('Employee Management System');
            doc.end();
        });
    }
    async getExitList(filters) {
        const { status, page = 1, limit = 20 } = filters;
        const query = {};
        if (status)
            query.status = status;
        const [exits, total] = await Promise.all([
            this.exitModel.find(query)
                .populate('employeeId', 'firstName lastName employeeId department designation')
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            this.exitModel.countDocuments(query),
        ]);
        return { message: 'Exit list fetched', data: { exits, pagination: { total, page, limit } } };
    }
    async getExitById(exitId) {
        const exit = await this.exitModel.findById(exitId)
            .populate('employeeId')
            .populate('approvedBy', 'firstName lastName');
        if (!exit)
            throw new common_1.NotFoundException('Exit not found');
        return { message: 'Exit fetched', data: exit };
    }
};
exports.ExitService = ExitService;
exports.ExitService = ExitService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(exit_schema_1.Exit.name)),
    __param(1, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model])
], ExitService);
//# sourceMappingURL=exit.service.js.map