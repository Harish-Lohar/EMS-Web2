"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HolidaysService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const holiday_schema_1 = require("./schemas/holiday.schema");
let HolidaysService = class HolidaysService {
    constructor(holidayModel) {
        this.holidayModel = holidayModel;
    }
    async create(dto) {
        const holiday = await this.holidayModel.create(dto);
        return { message: 'Holiday created', data: holiday };
    }
    async findAll(year) {
        const y = year || new Date().getFullYear();
        const holidays = await this.holidayModel.find({
            date: { $gte: new Date(y, 0, 1), $lte: new Date(y, 11, 31) },
            isActive: true,
        }).sort({ date: 1 });
        return { message: 'Holidays fetched', data: holidays };
    }
    async update(id, dto) {
        const holiday = await this.holidayModel.findByIdAndUpdate(id, dto, { new: true });
        if (!holiday)
            throw new common_1.NotFoundException('Holiday not found');
        return { message: 'Holiday updated', data: holiday };
    }
    async remove(id) {
        await this.holidayModel.findByIdAndDelete(id);
        return { message: 'Holiday deleted' };
    }
};
exports.HolidaysService = HolidaysService;
exports.HolidaysService = HolidaysService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(holiday_schema_1.Holiday.name)),
    __metadata("design:paramtypes", [mongoose_2.Model])
], HolidaysService);
//# sourceMappingURL=holidays.service.js.map