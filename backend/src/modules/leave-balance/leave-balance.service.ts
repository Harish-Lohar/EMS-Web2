import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as dayjs from 'dayjs';
import { LeaveBalance, LeaveBalanceDocument } from './schemas/leave-balance.schema';
import { LeaveType, LeaveTypeDocument } from '../leave-types/schemas/leave-type.schema';
import { Employee, EmployeeDocument } from '../employees/schemas/employee.schema';

@Injectable()
export class LeaveBalanceService {
  constructor(
    @InjectModel(LeaveBalance.name) private balanceModel: Model<LeaveBalanceDocument>,
    @InjectModel(LeaveType.name) private leaveTypeModel: Model<LeaveTypeDocument>,
    @InjectModel(Employee.name) private employeeModel: Model<EmployeeDocument>,
  ) {}

  async getBalance(userId: string, leaveTypeId: string, year: number): Promise<LeaveBalanceDocument | null> {
    await this.accrueForEmployee(userId, year);

    const balance = await this.balanceModel.findOne({
      employeeId: new Types.ObjectId(userId),
      leaveTypeId: new Types.ObjectId(leaveTypeId),
      year,
    }).lean() as any;

    if (balance) {
      await this.checkAndExpireBalance(balance);
    }

    return balance;
  }

  async getAllBalances(userId: string, year: number) {
    await this.accrueForEmployee(userId, year);

    const balances = await this.balanceModel
      .find({ employeeId: new Types.ObjectId(userId), year })
      .populate('leaveTypeId', 'name isPaid colorCode description accrualType')
      .lean();

    for (const b of balances) {
      await this.checkAndExpireBalance(b);
    }

    return balances;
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
        const isMonthlyAccrual = lt.accrualType === 'monthly';
        const startDays = isMonthlyAccrual ? 0 : lt.maxDaysPerYear;

        const balance = new this.balanceModel({
          employeeId: new Types.ObjectId(userId),
          leaveTypeId: lt._id,
          year,
          totalDays: startDays,
          remainingDays: startDays,
          usedDays: 0,
          pendingDays: 0,
          carryForwardDays: 0,
          lastAccrualMonth: isMonthlyAccrual ? 0 : 12,
          expiryDate: null,
          createdBy: createdBy ? new Types.ObjectId(createdBy) : null,
        });
        results.push(await balance.save());
      }
    }

    return results;
  }

  async accrueMonthlyBalance(userId: string, year: number): Promise<void> {
    const currentMonth = dayjs().month() + 1;
    const leaveTypes = await this.leaveTypeModel.find({
      isActive: true,
      accrualType: 'monthly',
    }).lean();

    for (const lt of leaveTypes) {
      const balance = await this.balanceModel.findOne({
        employeeId: new Types.ObjectId(userId),
        leaveTypeId: lt._id,
        year,
      });

      if (!balance) {
        await this.initializeBalances(userId, year);
        return this.accrueMonthlyBalance(userId, year);
      }

      if (balance.lastAccrualMonth < currentMonth) {
        const monthsToAccrue = currentMonth - balance.lastAccrualMonth;
        const daysToAdd = monthsToAccrue * lt.monthlyAccrualDays;

        balance.totalDays += daysToAdd;
        balance.remainingDays += daysToAdd;
        balance.lastAccrualMonth = currentMonth;
        await balance.save();
      }
    }
  }

  async accrueForEmployee(userId: string, year: number): Promise<void> {
    const currentMonth = dayjs().month() + 1;
    const leaveTypes = await this.leaveTypeModel.find({
      isActive: true,
      accrualType: 'monthly',
    }).lean();

    for (const lt of leaveTypes) {
      let balance = await this.balanceModel.findOne({
        employeeId: new Types.ObjectId(userId),
        leaveTypeId: lt._id,
        year,
      });

      if (!balance) {
        balance = new this.balanceModel({
          employeeId: new Types.ObjectId(userId),
          leaveTypeId: lt._id,
          year,
          totalDays: 0,
          remainingDays: 0,
          usedDays: 0,
          pendingDays: 0,
          carryForwardDays: 0,
          lastAccrualMonth: 0,
          expiryDate: null,
        });
      }

      if (balance.lastAccrualMonth < currentMonth) {
        const monthsToAccrue = currentMonth - balance.lastAccrualMonth;
        const daysToAdd = monthsToAccrue * lt.monthlyAccrualDays;

        balance.totalDays += daysToAdd;
        balance.remainingDays += daysToAdd;
        balance.lastAccrualMonth = currentMonth;
        await balance.save();
      }
    }
  }

  async deductDays(userId: string, leaveTypeId: string, days: number, year: number): Promise<void> {
    await this.accrueForEmployee(userId, year);

    const balance = await this.balanceModel.findOne({
      employeeId: new Types.ObjectId(userId),
      leaveTypeId: new Types.ObjectId(leaveTypeId),
      year,
    });

    if (!balance) {
      throw new NotFoundException('Leave balance record not found');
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

  async checkAndExpireBalance(balance: LeaveBalanceDocument): Promise<void> {
    if (balance.expiryDate && dayjs(balance.expiryDate).isBefore(dayjs(), 'day')) {
      const expired = balance.remainingDays;
      if (expired > 0) {
        await this.balanceModel.findByIdAndUpdate(balance._id, {
          $set: { remainingDays: 0, carryForwardDays: 0 },
        });
        balance.remainingDays = 0;
        balance.carryForwardDays = 0;
      }
    }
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
      let expiryDate = null;

      if (leaveType.carryForward && balance.remainingDays > 0) {
        carryForward = Math.min(balance.remainingDays, leaveType.carryForwardLimit);

        if (leaveType.carryForwardExpiryMonths > 0) {
          expiryDate = dayjs().add(leaveType.carryForwardExpiryMonths, 'month').toDate();
        }
      }

      const existing = await this.balanceModel.findOne({
        employeeId: balance.employeeId,
        leaveTypeId: balance.leaveTypeId,
        year: currentYear,
      });

      if (!existing) {
        const isMonthlyAccrual = leaveType.accrualType === 'monthly';
        const newBalanceDays = isMonthlyAccrual ? carryForward : leaveType.maxDaysPerYear + carryForward;

        await this.balanceModel.create({
          employeeId: balance.employeeId,
          leaveTypeId: balance.leaveTypeId,
          year: currentYear,
          totalDays: newBalanceDays,
          remainingDays: newBalanceDays,
          usedDays: 0,
          pendingDays: 0,
          carryForwardDays: carryForward,
          lastAccrualMonth: isMonthlyAccrual ? 0 : 12,
          expiryDate,
        });
      }
    }
  }

  async getTeamBalances(managerUserId: string, year: number) {
    const managerEmployee = await this.employeeModel.findOne({ userId: new Types.ObjectId(managerUserId) }).lean();
    if (!managerEmployee) return [];

    const teamEmployees = await this.employeeModel
      .find({ reportingManager: managerEmployee._id })
      .select('userId')
      .lean();

    const teamUserIds = teamEmployees.map((e: any) => e.userId).filter(Boolean);

    return this.balanceModel
      .find({ employeeId: { $in: teamUserIds }, year })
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
