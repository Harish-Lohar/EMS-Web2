import { HolidaysService } from './holidays.service';
declare class CreateHolidayDto {
    name: string;
    date: string;
    type?: string;
    description?: string;
}
export declare class HolidaysController {
    private readonly holidaysService;
    constructor(holidaysService: HolidaysService);
    create(dto: CreateHolidayDto): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/holiday.schema").HolidayDocument> & import("./schemas/holiday.schema").Holiday & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    findAll(year: number): Promise<{
        message: string;
        data: (import("mongoose").Document<unknown, {}, import("./schemas/holiday.schema").HolidayDocument> & import("./schemas/holiday.schema").Holiday & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        })[];
    }>;
    update(id: string, dto: Partial<CreateHolidayDto>): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/holiday.schema").HolidayDocument> & import("./schemas/holiday.schema").Holiday & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    delete(id: string): Promise<{
        message: string;
    }>;
}
export {};
