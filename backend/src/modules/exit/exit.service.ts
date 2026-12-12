import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as PDFDocument from 'pdfkit';
import * as dayjs from 'dayjs';
import { Exit, ExitDocument, ExitStatus, ExitType } from './schemas/exit.schema';
import { Employee, EmployeeDocument, EmploymentStatus } from '../employees/schemas/employee.schema';

@Injectable()
export class ExitService {
  constructor(
    @InjectModel(Exit.name) private exitModel: Model<ExitDocument>,
    @InjectModel(Employee.name) private employeeModel: Model<EmployeeDocument>,
  ) {}

  async initiateExit(dto: {
    employeeId: string;
    exitType: ExitType;
    resignationDate: string;
    reason: string;
    noticePeriodDays?: number;
  }) {
    const employee = await this.employeeModel.findById(dto.employeeId);
    if (!employee) throw new NotFoundException('Employee not found');

    const existing = await this.exitModel.findOne({
      employeeId: new Types.ObjectId(dto.employeeId),
      status: { $nin: [ExitStatus.COMPLETED, ExitStatus.WITHDRAWN] },
    });
    if (existing) throw new BadRequestException('An exit request already exists for this employee');

    const noticePeriod = dto.noticePeriodDays || 30;
    const lastWorkingDate = dayjs(dto.resignationDate).add(noticePeriod, 'day').toDate();

    const exit = await this.exitModel.create({
      employeeId: new Types.ObjectId(dto.employeeId),
      exitType: dto.exitType,
      resignationDate: new Date(dto.resignationDate),
      lastWorkingDate,
      noticePeriodDays: noticePeriod,
      reason: dto.reason,
      status: ExitStatus.INITIATED,
      clearance: {
        assetReturn: false, accessRevoked: false, libraryReturn: false,
        hrClearance: false, financeClearance: false, itClearance: false,
      },
    });

    // Update employee status
    await this.employeeModel.findByIdAndUpdate(dto.employeeId, { status: EmploymentStatus.RESIGNED });

    return { message: 'Exit request initiated', data: exit };
  }

  async approveExit(exitId: string, approvedBy: string) {
    const exit = await this.exitModel.findByIdAndUpdate(
      exitId,
      {
        status: ExitStatus.NOTICE_PERIOD,
        approvedBy: new Types.ObjectId(approvedBy),
        approvedAt: new Date(),
      },
      { new: true },
    );
    if (!exit) throw new NotFoundException('Exit record not found');
    return { message: 'Exit approved', data: exit };
  }

  async updateClearance(exitId: string, clearanceField: string, value: boolean) {
    const update = { [`clearance.${clearanceField}`]: value };
    const exit = await this.exitModel.findByIdAndUpdate(exitId, { $set: update }, { new: true });
    if (!exit) throw new NotFoundException('Exit record not found');

    // Check if all clearances are done
    const c = exit.clearance;
    const allCleared = c.assetReturn && c.accessRevoked && c.libraryReturn &&
                       c.hrClearance && c.financeClearance && c.itClearance;

    if (allCleared && exit.status === ExitStatus.NOTICE_PERIOD) {
      await this.exitModel.findByIdAndUpdate(exitId, { status: ExitStatus.CLEARANCE_PENDING });
    }

    return { message: 'Clearance updated', data: exit };
  }

  async processFinalSettlement(exitId: string, settlement: {
    pendingSalary?: number;
    leaveEncashment?: number;
    gratuity?: number;
    deductions?: number;
  }) {
    const netAmount = (settlement.pendingSalary || 0) +
                      (settlement.leaveEncashment || 0) +
                      (settlement.gratuity || 0) -
                      (settlement.deductions || 0);

    const exit = await this.exitModel.findByIdAndUpdate(
      exitId,
      {
        ...settlement,
        netSettlementAmount: netAmount,
        status: ExitStatus.SETTLEMENT_PENDING,
      },
      { new: true },
    );
    return { message: 'Settlement calculated', data: exit };
  }

  async completeExit(exitId: string) {
    const exit = await this.exitModel.findById(exitId).populate('employeeId');
    if (!exit) throw new NotFoundException('Exit not found');

    const employeeId = (exit.employeeId as any)._id || exit.employeeId;
    const exitStatus = exit.exitType === ExitType.RESIGNATION
      ? EmploymentStatus.RESIGNED
      : exit.exitType === ExitType.TERMINATION
        ? EmploymentStatus.TERMINATED
        : EmploymentStatus.TERMINATED;

    await this.employeeModel.findByIdAndUpdate(employeeId, {
      status: exitStatus,
      dateOfLeaving: (exit as any).lastWorkingDate,
    });

    exit.status = ExitStatus.COMPLETED;
    await exit.save();

    return { message: 'Exit completed', data: exit };
  }

  async withdrawExit(exitId: string) {
    const exit = await this.exitModel.findById(exitId).populate('employeeId');
    if (!exit) throw new NotFoundException('Exit not found');

    if (exit.status === ExitStatus.COMPLETED) {
      throw new BadRequestException('Cannot withdraw a completed exit');
    }

    const employeeId = (exit.employeeId as any)._id || exit.employeeId;
    await this.employeeModel.findByIdAndUpdate(employeeId, { status: 'active' });

    exit.status = ExitStatus.WITHDRAWN;
    await exit.save();

    return { message: 'Exit withdrawn and employee restored to active', data: exit };
  }

  async generateExperienceLetter(exitId: string): Promise<Buffer> {
    const exit = await this.exitModel.findById(exitId).populate('employeeId') as any;
    if (!exit) throw new NotFoundException('Exit not found');

    const employee = exit.employeeId;
    const joiningDate = dayjs(employee.dateOfJoining).format('MMMM DD, YYYY');
    const lastDate = dayjs(exit.lastWorkingDate).format('MMMM DD, YYYY');
    const today = dayjs().format('MMMM DD, YYYY');
    const yearsOfExp = dayjs(exit.lastWorkingDate).diff(dayjs(employee.dateOfJoining), 'year');

    return new Promise((resolve) => {
      const doc = new PDFDocument({ margin: 60 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc.fontSize(20).font('Helvetica-Bold').text('EXPERIENCE CERTIFICATE', { align: 'center' });
      doc.moveDown();
      doc.fontSize(10).font('Helvetica').text(`Date: ${today}`, { align: 'right' });
      doc.moveDown(2);

      doc.fontSize(12).text('To Whomsoever It May Concern,');
      doc.moveDown();
      doc.text(
        `This is to certify that ${employee.firstName} ${employee.lastName} (Employee ID: ${employee.employeeId}) ` +
        `was employed with us as ${employee.designation} in the ${employee.department} department ` +
        `from ${joiningDate} to ${lastDate}.`,
        { lineGap: 5 },
      );
      doc.moveDown();
      doc.text(
        `During their tenure of ${yearsOfExp} year(s), they demonstrated exceptional skills and ` +
        `professionalism. We found them to be a dedicated and hardworking team member.`,
        { lineGap: 5 },
      );
      doc.moveDown();
      doc.text('We wish them all the best in their future endeavors.');
      doc.moveDown(3);
      doc.text('Authorized Signatory');
      doc.text('Employee Management System');

      doc.end();
    });
  }

  async getExitList(filters: { status?: ExitStatus; page?: number; limit?: number }) {
    const { status, page = 1, limit = 20 } = filters;
    const query: any = {};
    if (status) query.status = status;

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

  async getExitById(exitId: string) {
    const exit = await this.exitModel.findById(exitId)
      .populate('employeeId')
      .populate('approvedBy', 'firstName lastName');
    if (!exit) throw new NotFoundException('Exit not found');
    return { message: 'Exit fetched', data: exit };
  }
}
