import { Model, Types } from 'mongoose';
import { Exit, ExitDocument, ExitStatus, ExitType } from './schemas/exit.schema';
import { EmployeeDocument } from '../employees/schemas/employee.schema';
export declare class ExitService {
    private exitModel;
    private employeeModel;
    constructor(exitModel: Model<ExitDocument>, employeeModel: Model<EmployeeDocument>);
    initiateExit(dto: {
        employeeId: string;
        exitType: ExitType;
        resignationDate: string;
        reason: string;
        noticePeriodDays?: number;
    }): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, ExitDocument> & Exit & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    approveExit(exitId: string, approvedBy: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, ExitDocument> & Exit & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    updateClearance(exitId: string, clearanceField: string, value: boolean): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, ExitDocument> & Exit & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    processFinalSettlement(exitId: string, settlement: {
        pendingSalary?: number;
        leaveEncashment?: number;
        gratuity?: number;
        deductions?: number;
    }): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, ExitDocument> & Exit & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    completeExit(exitId: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, ExitDocument> & Exit & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    generateExperienceLetter(exitId: string): Promise<Buffer>;
    getExitList(filters: {
        status?: ExitStatus;
        page?: number;
        limit?: number;
    }): Promise<{
        message: string;
        data: {
            exits: Omit<import("mongoose").Document<unknown, {}, ExitDocument> & Exit & import("mongoose").Document<any, any, any> & {
                _id: Types.ObjectId;
            }, never>[];
            pagination: {
                total: number;
                page: number;
                limit: number;
            };
        };
    }>;
    getExitById(exitId: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, ExitDocument> & Exit & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
}
