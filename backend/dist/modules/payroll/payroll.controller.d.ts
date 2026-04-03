import { StreamableFile } from '@nestjs/common';
import { Response } from 'express';
import { PayrollService } from './payroll.service';
import { PayrollStatus } from './schemas/payroll.schema';
export declare class PayrollController {
    private readonly payrollService;
    constructor(payrollService: PayrollService);
    generate(body: {
        month: number;
        year: number;
    }, userId: string): Promise<{
        message: string;
        data: {
            jobId: import("bull").JobId;
        };
    }>;
    findAll(month: number, year: number, status: PayrollStatus, page: number, limit: number): Promise<{
        message: string;
        data: {
            payrolls: Omit<import("mongoose").Document<unknown, {}, import("./schemas/payroll.schema").PayrollDocument> & import("./schemas/payroll.schema").Payroll & import("mongoose").Document<any, any, any> & {
                _id: import("mongoose").Types.ObjectId;
            }, never>[];
            pagination: {
                total: number;
                page: number;
                limit: number;
                totalPages: number;
            };
        };
    }>;
    summary(month: number, year: number): Promise<{
        message: string;
        data: any[];
    }>;
    myPayslips(user: any, year: number): Promise<{
        message: string;
        data: (import("mongoose").Document<unknown, {}, import("./schemas/payroll.schema").PayrollDocument> & import("./schemas/payroll.schema").Payroll & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        })[];
    }>;
    downloadSlip(id: string, res: Response): Promise<StreamableFile>;
    markPaid(id: string, body: {
        paymentMethod: string;
        transactionId?: string;
        paymentDate?: string;
    }): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/payroll.schema").PayrollDocument> & import("./schemas/payroll.schema").Payroll & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
}
