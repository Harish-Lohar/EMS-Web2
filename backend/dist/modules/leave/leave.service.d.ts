import { Model, Types } from 'mongoose';
import { Leave, LeaveDocument, LeaveBalance, LeaveBalanceDocument, LeaveStatus, LeaveType } from './schemas/leave.schema';
import { EmployeeDocument } from '../employees/schemas/employee.schema';
export declare class LeaveService {
    private leaveModel;
    private balanceModel;
    private employeeModel;
    constructor(leaveModel: Model<LeaveDocument>, balanceModel: Model<LeaveBalanceDocument>, employeeModel: Model<EmployeeDocument>);
    applyLeave(dto: {
        employeeId: string;
        leaveType: LeaveType;
        startDate: string;
        endDate: string;
        reason: string;
        isHalfDay?: boolean;
        halfDayType?: string;
        attachmentUrl?: string;
    }): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, LeaveDocument> & Leave & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    approveLeave(leaveId: string, approvedBy: string, action: 'approve' | 'reject', rejectionReason?: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, LeaveDocument> & Leave & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    cancelLeave(leaveId: string, employeeId: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, LeaveDocument> & Leave & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    getMyLeaves(employeeId: string, page?: number, limit?: number): Promise<{
        message: string;
        data: {
            leaves: Omit<import("mongoose").Document<unknown, {}, LeaveDocument> & Leave & import("mongoose").Document<any, any, any> & {
                _id: Types.ObjectId;
            }, never>[];
            pagination: {
                total: number;
                page: number;
                limit: number;
            };
        };
    }>;
    getLeaveBalance(employeeId: string, year?: number): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, LeaveBalanceDocument> & LeaveBalance & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    getPendingLeaves(managerId?: string): Promise<{
        message: string;
        data: Omit<import("mongoose").Document<unknown, {}, LeaveDocument> & Leave & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        }, never>[];
    }>;
    getAllLeaves(filters: {
        status?: LeaveStatus;
        month?: number;
        year?: number;
        page?: number;
        limit?: number;
        employeeId?: string;
    }): Promise<{
        message: string;
        data: {
            leaves: Omit<Omit<import("mongoose").Document<unknown, {}, LeaveDocument> & Leave & import("mongoose").Document<any, any, any> & {
                _id: Types.ObjectId;
            }, never>, never>[];
            pagination: {
                total: number;
                page: number;
                limit: number;
                totalPages: number;
            };
        };
    }>;
    resetLeaveBalancesForYear(year: number): Promise<void>;
    private resolveEmployeeId;
    private getOrCreateBalance;
    private validateLeaveBalance;
    private deductLeaveBalance;
}
