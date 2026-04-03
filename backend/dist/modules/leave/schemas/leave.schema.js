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
exports.LeaveBalanceSchema = exports.LeaveBalance = exports.LeaveSchema = exports.Leave = exports.LeaveStatus = exports.LeaveType = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
var LeaveType;
(function (LeaveType) {
    LeaveType["CASUAL"] = "casual";
    LeaveType["SICK"] = "sick";
    LeaveType["EARNED"] = "earned";
    LeaveType["MATERNITY"] = "maternity";
    LeaveType["PATERNITY"] = "paternity";
    LeaveType["UNPAID"] = "unpaid";
    LeaveType["COMPENSATORY"] = "compensatory";
})(LeaveType || (exports.LeaveType = LeaveType = {}));
var LeaveStatus;
(function (LeaveStatus) {
    LeaveStatus["PENDING"] = "pending";
    LeaveStatus["APPROVED"] = "approved";
    LeaveStatus["REJECTED"] = "rejected";
    LeaveStatus["CANCELLED"] = "cancelled";
})(LeaveStatus || (exports.LeaveStatus = LeaveStatus = {}));
let Leave = class Leave {
};
exports.Leave = Leave;
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: 'Employee', required: true, index: true }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], Leave.prototype, "employeeId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ enum: Object.values(LeaveType), required: true }),
    __metadata("design:type", String)
], Leave.prototype, "leaveType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Date)
], Leave.prototype, "startDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Date)
], Leave.prototype, "endDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, min: 0.5 }),
    __metadata("design:type", Number)
], Leave.prototype, "numberOfDays", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Leave.prototype, "reason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ enum: Object.values(LeaveStatus), default: LeaveStatus.PENDING, index: true }),
    __metadata("design:type", String)
], Leave.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: 'User' }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], Leave.prototype, "approvedBy", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], Leave.prototype, "approvedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], Leave.prototype, "rejectionReason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: false }),
    __metadata("design:type", Boolean)
], Leave.prototype, "isHalfDay", void 0);
__decorate([
    (0, mongoose_1.Prop)({ enum: ['first_half', 'second_half'] }),
    __metadata("design:type", String)
], Leave.prototype, "halfDayType", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], Leave.prototype, "attachmentUrl", void 0);
exports.Leave = Leave = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true, collection: 'leaves' })
], Leave);
exports.LeaveSchema = mongoose_1.SchemaFactory.createForClass(Leave);
exports.LeaveSchema.index({ employeeId: 1, status: 1 });
exports.LeaveSchema.index({ startDate: -1 });
let LeaveBalance = class LeaveBalance {
};
exports.LeaveBalance = LeaveBalance;
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: 'Employee', required: true, index: true }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], LeaveBalance.prototype, "employeeId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], LeaveBalance.prototype, "year", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 12 }),
    __metadata("design:type", Number)
], LeaveBalance.prototype, "casualTotal", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], LeaveBalance.prototype, "casualUsed", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 12 }),
    __metadata("design:type", Number)
], LeaveBalance.prototype, "sickTotal", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], LeaveBalance.prototype, "sickUsed", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 15 }),
    __metadata("design:type", Number)
], LeaveBalance.prototype, "earnedTotal", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], LeaveBalance.prototype, "earnedUsed", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], LeaveBalance.prototype, "unpaidUsed", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], LeaveBalance.prototype, "compensatoryTotal", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], LeaveBalance.prototype, "compensatoryUsed", void 0);
exports.LeaveBalance = LeaveBalance = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true, collection: 'leave_balances' })
], LeaveBalance);
exports.LeaveBalanceSchema = mongoose_1.SchemaFactory.createForClass(LeaveBalance);
exports.LeaveBalanceSchema.index({ employeeId: 1, year: 1 }, { unique: true });
//# sourceMappingURL=leave.schema.js.map