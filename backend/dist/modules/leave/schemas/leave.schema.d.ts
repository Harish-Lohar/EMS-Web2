import { Document, Types } from 'mongoose';
export type LeaveDocument = Leave & Document;
export declare enum LeaveType {
    CASUAL = "casual",
    SICK = "sick",
    EARNED = "earned",
    MATERNITY = "maternity",
    PATERNITY = "paternity",
    UNPAID = "unpaid",
    COMPENSATORY = "compensatory"
}
export declare enum LeaveStatus {
    PENDING = "pending",
    APPROVED = "approved",
    REJECTED = "rejected",
    CANCELLED = "cancelled"
}
export declare class Leave {
    employeeId: Types.ObjectId;
    leaveType: LeaveType;
    startDate: Date;
    endDate: Date;
    numberOfDays: number;
    reason: string;
    status: LeaveStatus;
    approvedBy: Types.ObjectId;
    approvedAt: Date;
    rejectionReason: string;
    isHalfDay: boolean;
    halfDayType: string;
    attachmentUrl: string;
}
export declare const LeaveSchema: import("mongoose").Schema<Leave, import("mongoose").Model<Leave, any, any, any, Document<unknown, any, Leave> & Leave & {
    _id: Types.ObjectId;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Leave, Document<unknown, {}, import("mongoose").FlatRecord<Leave>> & import("mongoose").FlatRecord<Leave> & {
    _id: Types.ObjectId;
}>;
export type LeaveBalanceDocument = LeaveBalance & Document;
export declare class LeaveBalance {
    employeeId: Types.ObjectId;
    year: number;
    casualTotal: number;
    casualUsed: number;
    sickTotal: number;
    sickUsed: number;
    earnedTotal: number;
    earnedUsed: number;
    unpaidUsed: number;
    compensatoryTotal: number;
    compensatoryUsed: number;
}
export declare const LeaveBalanceSchema: import("mongoose").Schema<LeaveBalance, import("mongoose").Model<LeaveBalance, any, any, any, Document<unknown, any, LeaveBalance> & LeaveBalance & {
    _id: Types.ObjectId;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, LeaveBalance, Document<unknown, {}, import("mongoose").FlatRecord<LeaveBalance>> & import("mongoose").FlatRecord<LeaveBalance> & {
    _id: Types.ObjectId;
}>;
