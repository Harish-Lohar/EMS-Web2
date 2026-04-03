import { Document } from 'mongoose';
export type HolidayDocument = Holiday & Document;
export declare class Holiday {
    name: string;
    date: Date;
    type: string;
    description: string;
    isActive: boolean;
}
export declare const HolidaySchema: import("mongoose").Schema<Holiday, import("mongoose").Model<Holiday, any, any, any, Document<unknown, any, Holiday> & Holiday & {
    _id: import("mongoose").Types.ObjectId;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Holiday, Document<unknown, {}, import("mongoose").FlatRecord<Holiday>> & import("mongoose").FlatRecord<Holiday> & {
    _id: import("mongoose").Types.ObjectId;
}>;
