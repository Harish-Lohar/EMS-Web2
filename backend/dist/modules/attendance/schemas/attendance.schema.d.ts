import { Document, Types } from 'mongoose';
export type AttendanceDocument = Attendance & Document;
export declare enum AttendanceStatus {
    PRESENT = "present",
    ABSENT = "absent",
    HALF_DAY = "half_day",
    HOLIDAY = "holiday",
    WEEKEND = "weekend",
    ON_LEAVE = "on_leave",
    WFH = "wfh"
}
export declare class Attendance {
    employeeId: Types.ObjectId;
    date: Date;
    status: AttendanceStatus;
    checkIn: Date;
    checkOut: Date;
    workingHours: number;
    checkInLocation: string;
    checkOutLocation: string;
    remarks: string;
    isManualEntry: boolean;
    markedBy: Types.ObjectId;
    overtimeHours: number;
}
export declare const AttendanceSchema: import("mongoose").Schema<Attendance, import("mongoose").Model<Attendance, any, any, any, Document<unknown, any, Attendance> & Attendance & {
    _id: Types.ObjectId;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Attendance, Document<unknown, {}, import("mongoose").FlatRecord<Attendance>> & import("mongoose").FlatRecord<Attendance> & {
    _id: Types.ObjectId;
}>;
