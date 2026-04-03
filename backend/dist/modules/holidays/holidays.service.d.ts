import { Model } from 'mongoose';
import { Holiday, HolidayDocument } from './schemas/holiday.schema';
export declare class HolidaysService {
    private holidayModel;
    constructor(holidayModel: Model<HolidayDocument>);
    create(dto: {
        name: string;
        date: string;
        type?: string;
        description?: string;
    }): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, HolidayDocument> & Holiday & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    findAll(year?: number): Promise<{
        message: string;
        data: (import("mongoose").Document<unknown, {}, HolidayDocument> & Holiday & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        })[];
    }>;
    update(id: string, dto: Partial<{
        name: string;
        date: string;
        type: string;
        description: string;
    }>): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, HolidayDocument> & Holiday & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    remove(id: string): Promise<{
        message: string;
    }>;
}
