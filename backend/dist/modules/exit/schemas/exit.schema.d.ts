import { Document, Types } from 'mongoose';
export type ExitDocument = Exit & Document;
export declare enum ExitStatus {
    INITIATED = "initiated",
    NOTICE_PERIOD = "notice_period",
    CLEARANCE_PENDING = "clearance_pending",
    SETTLEMENT_PENDING = "settlement_pending",
    COMPLETED = "completed",
    WITHDRAWN = "withdrawn"
}
export declare enum ExitType {
    RESIGNATION = "resignation",
    TERMINATION = "termination",
    RETIREMENT = "retirement",
    END_OF_CONTRACT = "end_of_contract"
}
export declare class Exit {
    employeeId: Types.ObjectId;
    exitType: ExitType;
    resignationDate: Date;
    lastWorkingDate: Date;
    noticePeriodDays: number;
    reason: string;
    status: ExitStatus;
    approvedBy: Types.ObjectId;
    approvedAt: Date;
    clearance: {
        assetReturn: boolean;
        accessRevoked: boolean;
        libraryReturn: boolean;
        hrClearance: boolean;
        financeClearance: boolean;
        itClearance: boolean;
    };
    pendingSalary: number;
    leaveEncashment: number;
    gratuity: number;
    deductions: number;
    netSettlementAmount: number;
    experienceLetterUrl: string;
    relievingLetterUrl: string;
    exitInterviewNotes: string;
}
export declare const ExitSchema: import("mongoose").Schema<Exit, import("mongoose").Model<Exit, any, any, any, Document<unknown, any, Exit> & Exit & {
    _id: Types.ObjectId;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Exit, Document<unknown, {}, import("mongoose").FlatRecord<Exit>> & import("mongoose").FlatRecord<Exit> & {
    _id: Types.ObjectId;
}>;
