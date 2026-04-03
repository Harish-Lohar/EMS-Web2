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
Object.defineProperty(exports, "__esModule", { value: true });
exports.HolidaySchema = exports.Holiday = void 0;
const mongoose_1 = require("@nestjs/mongoose");
let Holiday = class Holiday {
};
exports.Holiday = Holiday;
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], Holiday.prototype, "name", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, index: true }),
    __metadata("design:type", Date)
], Holiday.prototype, "date", void 0);
__decorate([
    (0, mongoose_1.Prop)({ enum: ['national', 'regional', 'optional'], default: 'national' }),
    __metadata("design:type", String)
], Holiday.prototype, "type", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], Holiday.prototype, "description", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: true }),
    __metadata("design:type", Boolean)
], Holiday.prototype, "isActive", void 0);
exports.Holiday = Holiday = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true, collection: 'holidays' })
], Holiday);
exports.HolidaySchema = mongoose_1.SchemaFactory.createForClass(Holiday);
exports.HolidaySchema.index({ date: 1 });
//# sourceMappingURL=holiday.schema.js.map