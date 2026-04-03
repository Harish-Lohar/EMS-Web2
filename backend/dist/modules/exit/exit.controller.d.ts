import { StreamableFile } from '@nestjs/common';
import { Response } from 'express';
import { ExitService } from './exit.service';
import { ExitStatus, ExitType } from './schemas/exit.schema';
export declare class ExitController {
    private readonly exitService;
    constructor(exitService: ExitService);
    initiate(body: {
        employeeId: string;
        exitType: ExitType;
        resignationDate: string;
        reason: string;
        noticePeriodDays?: number;
    }): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/exit.schema").ExitDocument> & import("./schemas/exit.schema").Exit & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    approve(id: string, userId: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/exit.schema").ExitDocument> & import("./schemas/exit.schema").Exit & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    updateClearance(id: string, body: {
        field: string;
        value: boolean;
    }): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/exit.schema").ExitDocument> & import("./schemas/exit.schema").Exit & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    settlement(id: string, body: {
        pendingSalary?: number;
        leaveEncashment?: number;
        gratuity?: number;
        deductions?: number;
    }): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/exit.schema").ExitDocument> & import("./schemas/exit.schema").Exit & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    complete(id: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/exit.schema").ExitDocument> & import("./schemas/exit.schema").Exit & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    experienceLetter(id: string, res: Response): Promise<StreamableFile>;
    findAll(status: ExitStatus, page: number, limit: number): Promise<{
        message: string;
        data: {
            exits: Omit<import("mongoose").Document<unknown, {}, import("./schemas/exit.schema").ExitDocument> & import("./schemas/exit.schema").Exit & import("mongoose").Document<any, any, any> & {
                _id: import("mongoose").Types.ObjectId;
            }, never>[];
            pagination: {
                total: number;
                page: number;
                limit: number;
            };
        };
    }>;
    findOne(id: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/exit.schema").ExitDocument> & import("./schemas/exit.schema").Exit & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
}
