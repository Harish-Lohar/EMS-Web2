import { Model, Types } from 'mongoose';
import { Attendance, AttendanceDocument, AttendanceStatus } from './schemas/attendance.schema';
import { EmployeeDocument } from '../employees/schemas/employee.schema';
import { HolidayDocument } from '../holidays/schemas/holiday.schema';
export declare class AttendanceService {
    private attendanceModel;
    private employeeModel;
    private holidayModel;
    constructor(attendanceModel: Model<AttendanceDocument>, employeeModel: Model<EmployeeDocument>, holidayModel: Model<HolidayDocument>);
    checkIn(employeeId: string, location?: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, AttendanceDocument> & Attendance & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    checkOut(employeeId: string, location?: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, AttendanceDocument> & Attendance & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    getMyAttendance(employeeId: string, month: number, year: number): Promise<{
        message: string;
        data: {
            records: (import("mongoose").Document<unknown, {}, AttendanceDocument> & Attendance & import("mongoose").Document<any, any, any> & {
                _id: Types.ObjectId;
            })[];
            summary: {
                present: number;
                absent: number;
                halfDay: number;
                onLeave: number;
                wfh: number;
                totalHours: string;
                overtimeHours: string;
            };
        };
    }>;
    getTeamAttendance(date: string, department?: string): Promise<{
        message: string;
        data: Omit<import("mongoose").Document<unknown, {}, AttendanceDocument> & Attendance & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        }, never>[];
    }>;
    manualEntry(dto: {
        employeeId: string;
        date: string;
        status: AttendanceStatus;
        checkIn?: string;
        checkOut?: string;
        remarks?: string;
        markedBy: string;
    }): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, AttendanceDocument> & Attendance & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    autoMarkAbsent(): Promise<void>;
    getMonthlyReport(month: number, year: number): Promise<any[]>;
}
