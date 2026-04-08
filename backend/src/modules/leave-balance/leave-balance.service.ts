import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LeaveBalance, LeaveBalanceDocument } from './schemas/leave-balance.schema';
import { LeaveType, LeaveTypeDocument } from '../leave-types/schemas/leave-type.schema';

@Injectable()
export class LeaveBalanceService {
  constructor(
    @InjectModel(LeaveBalance.name) private balanceModel: Model<LeaveBalanceDocument>,
    @InjectModel(LeaveType.name) private leaveTypeModel: Model<LeaveTypeDocument>,
  ) {}

  async getBalance(userId: string, leaveTypeId: string, year: number): Promise<LeaveBalanceDocument | null> {
    return this.balanceModel
      .findOne({
        employeeId: new Types.ObjectId(userId),
        leaveTypeId: new Types.ObjectId(leaveTypeId),
        year,
      })
      .lean() as any;
  }

  async getAllBalances(userId: string, year: number) {
    return this.balanceModel
      .find({ employeeId: new Types.ObjectId(userId), year })
      .populate('leaveTypeId', 'name isPaid colorCode description')
      .lean();
  }

  async initializeBalances(userId: string, year: number, createdBy?: string) {
    const leaveTypes = await this.leaveTypeModel.find({ isActive: true }).lean();
    const results = [];

    for (const lt of leaveTypes) {
      const existing = await this.balanceModel.findOne({
        employeeId: new Types.ObjectId(userId),
        leaveTypeId: lt._id,
        year,
      });

      if (!existing) {
        const balance = new this.balanceModel({
          employeeId: new Types.ObjectId(userId),
          leaveTypeId: lt._id,
          year,
          totalDays: lt.maxDaysPerYear,
          remainingDays: lt.maxDaysPerYear,
          usedDays: 0,
          pendingDays: 0,
          carryForwardDays: 0,
          createdBy: createdBy ? new Types.ObjectId(createdBy) : null,
        });
        results.push(await balance.save());
      }
    }

    return results;
  }

  async deductDays(userId: string, leaveTypeId: string, days: number, year: number): Promise<void> {
    const balance = await this.balanceModel.findOne({
      employeeId: new Types.ObjectId(userId),
      leaveTypeId: new Types.ObjectId(leaveTypeId),
      year,
    });

    if (!balance) {
      // Auto-initialize if doesn't exist
      await this.initializeBalances(userId, year);
      return this.deductDays(userId, leaveTypeId, days, year);
    }

    balance.pendingDays += days;
    balance.remainingDays = Math.max(0, balance.remainingDays - days);
    await balance.save();
  }

  async confirmDays(userId: string, leaveTypeId: string, days: number, year: number): Promise<void> {
    await this.balanceModel.findOneAndUpdate(
      {
        employeeId: new Types.ObjectId(userId),
        leaveTypeId: new Types.ObjectId(leaveTypeId),
        year,
      },
      {
        $inc: { usedDays: days, pendingDays: -days },
      },
    );
  }

  async restoreDays(userId: string, leaveTypeId: string, days: number, year: number): Promise<void> {
    const balance = await this.balanceModel.findOne({
      employeeId: new Types.ObjectId(userId),
      leaveTypeId: new Types.ObjectId(leaveTypeId),
      year,
    });

    if (!balance) return;

    // Try to restore from pending first, then from used
    const fromPending = Math.min(days, balance.pendingDays);
    const fromUsed = days - fromPending;

    balance.pendingDays = Math.max(0, balance.pendingDays - fromPending);
    balance.usedDays = Math.max(0, balance.usedDays - fromUsed);
    balance.remainingDays += days;
    await balance.save();
  }

  async adjustBalance(
    userId: string,
    leaveTypeId: string,
    year: number,
    adjustment: number,
    reason: string,
  ): Promise<void> {
    const balance = await this.balanceModel.findOne({
      employeeId: new Types.ObjectId(userId),
      leaveTypeId: new Types.ObjectId(leaveTypeId),
      year,
    });

    if (!balance) throw new NotFoundException('Balance record not found');

    balance.totalDays += adjustment;
    balance.remainingDays += adjustment;
    await balance.save();
  }

  async yearlyReset(): Promise<void> {
    const currentYear = new Date().getFullYear();
    const previousYear = currentYear - 1;

    const leaveTypes = await this.leaveTypeModel.find({ isActive: true }).lean();
    const previousBalances = await this.balanceModel
      .find({ year: previousYear })
      .lean();

    for (const balance of previousBalances) {
      const leaveType = leaveTypes.find(
        (lt) => lt._id.toString() === balance.leaveTypeId.toString(),
      );

      if (!leaveType) continue;

      let carryForward = 0;
      if (leaveType.carryForward && balance.remainingDays > 0) {
        carryForward = Math.min(balance.remainingDays, leaveType.carryForwardLimit);
      }

      const existing = await this.balanceModel.findOne({
        employeeId: balance.employeeId,
        leaveTypeId: balance.leaveTypeId,
        year: currentYear,
      });

      if (!existing) {
        await this.balanceModel.create({
          employeeId: balance.employeeId,
          leaveTypeId: balance.leaveTypeId,
          year: currentYear,
          totalDays: leaveType.maxDaysPerYear + carryForward,
          remainingDays: leaveType.maxDaysPerYear + carryForward,
          usedDays: 0,
          pendingDays: 0,
          carryForwardDays: carryForward,
        });
      }
    }
  }

  async getTeamBalances(managerUserId: string, year: number) {
    const teamMembers = await this.balanceModel.db
      .model('User')
      .find({ managerId: new Types.ObjectId(managerUserId), isActive: true })
      .lean();

    const teamIds = teamMembers.map((m: any) => m._id);

    return this.balanceModel
      .find({ employeeId: { $in: teamIds }, year })
      .populate('employeeId', 'firstName lastName email department')
      .populate('leaveTypeId', 'name colorCode')
      .lean();
  }

  async getAllEmployeeBalances(year: number) {
    return this.balanceModel
      .find({ year })
      .populate('employeeId', 'firstName lastName email department role')
      .populate('leaveTypeId', 'name colorCode isPaid')
      .sort({ employeeId: 1 })
      .lean();
  }
}
