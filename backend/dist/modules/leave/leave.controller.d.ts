import { LeaveService } from './leave.service';
import { LeaveType, LeaveStatus } from './schemas/leave.schema';
declare class ApplyLeaveDto {
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    isHalfDay?: boolean;
    halfDayType?: string;
}
declare class ApproveLeaveDto {
    action: 'approve' | 'reject';
    rejectionReason?: string;
}
export declare class LeaveController {
    private readonly leaveService;
    constructor(leaveService: LeaveService);
    apply(user: any, dto: ApplyLeaveDto): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/leave.schema").LeaveDocument> & import("./schemas/leave.schema").Leave & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    myLeaves(user: any, page: number, limit: number): Promise<{
        message: string;
        data: {
            leaves: Omit<import("mongoose").Document<unknown, {}, import("./schemas/leave.schema").LeaveDocument> & import("./schemas/leave.schema").Leave & import("mongoose").Document<any, any, any> & {
                _id: import("mongoose").Types.ObjectId;
            }, never>[];
            pagination: {
                total: number;
                page: number;
                limit: number;
            };
        };
    }>;
    balance(user: any, year: number): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/leave.schema").LeaveBalanceDocument> & import("./schemas/leave.schema").LeaveBalance & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    pending(): Promise<{
        message: string;
        data: Omit<import("mongoose").Document<unknown, {}, import("./schemas/leave.schema").LeaveDocument> & import("./schemas/leave.schema").Leave & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        }, never>[];
    }>;
    all(status: LeaveStatus, month: number, year: number, page: number, limit: number, employeeId: string): Promise<{
        message: string;
        data: {
            leaves: Omit<Omit<import("mongoose").Document<unknown, {}, import("./schemas/leave.schema").LeaveDocument> & import("./schemas/leave.schema").Leave & import("mongoose").Document<any, any, any> & {
                _id: import("mongoose").Types.ObjectId;
            }, never>, never>[];
            pagination: {
                total: number;
                page: number;
                limit: number;
                totalPages: number;
            };
        };
    }>;
    approveLeave(id: string, approvedBy: string, dto: ApproveLeaveDto): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/leave.schema").LeaveDocument> & import("./schemas/leave.schema").Leave & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    cancel(id: string, user: any): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/leave.schema").LeaveDocument> & import("./schemas/leave.schema").Leave & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
}
export {};
