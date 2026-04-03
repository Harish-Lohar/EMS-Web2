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
exports.ExitSchema = exports.Exit = exports.ExitType = exports.ExitStatus = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
var ExitStatus;
(function (ExitStatus) {
    ExitStatus["INITIATED"] = "initiated";
    ExitStatus["NOTICE_PERIOD"] = "notice_period";
    ExitStatus["CLEARANCE_PENDING"] = "clearance_pending";
    ExitStatus["SETTLEMENT_PENDING"] = "settlement_pending";
    ExitStatus["COMPLETED"] = "completed";
    ExitStatus["WITHDRAWN"] = "withdrawn";
})(ExitStatus || (exports.ExitStatus = ExitStatus = {}));
var ExitType;
(function (ExitType) {
    ExitType["RESIGNATION"] = "resignation";
    ExitType["TERMINATION"] = "termination";
    ExitType["RETIREMENT"] = "retirement";
    ExitType["END_OF_CONTRACT"] = "end_of_contract";
})(ExitType || (exports.ExitType = ExitType = {}));
let Exit = class Exit {
};
exports.Exit = Exit;
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: 'Employee', required: true, index: true }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], Exit.prototype, "employeeId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ enum: Object.values(ExitType), required: true }),
    __metadata("design:type", String)
], Exit.prototype, "exitType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Date)
], Exit.prototype, "resignationDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Date)
], Exit.prototype, "lastWorkingDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 30 }),
    __metadata("design:type", Number)
], Exit.prototype, "noticePeriodDays", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], Exit.prototype, "reason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ enum: Object.values(ExitStatus), default: ExitStatus.INITIATED, index: true }),
    __metadata("design:type", String)
], Exit.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: 'User' }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], Exit.prototype, "approvedBy", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], Exit.prototype, "approvedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        type: {
            assetReturn: { type: Boolean, default: false },
            accessRevoked: { type: Boolean, default: false },
            libraryReturn: { type: Boolean, default: false },
            hrClearance: { type: Boolean, default: false },
            financeClearance: { type: Boolean, default: false },
            itClearance: { type: Boolean, default: false },
        },
    }),
    __metadata("design:type", Object)
], Exit.prototype, "clearance", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], Exit.prototype, "pendingSalary", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], Exit.prototype, "leaveEncashment", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], Exit.prototype, "gratuity", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], Exit.prototype, "deductions", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], Exit.prototype, "netSettlementAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], Exit.prototype, "experienceLetterUrl", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], Exit.prototype, "relievingLetterUrl", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], Exit.prototype, "exitInterviewNotes", void 0);
exports.Exit = Exit = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true, collection: 'exits' })
], Exit);
exports.ExitSchema = mongoose_1.SchemaFactory.createForClass(Exit);
exports.ExitSchema.index({ employeeId: 1, status: 1 });
exports.ExitSchema.index({ employeeId: 1 }, {
    unique: true,
    partialFilterExpression: {
        status: { $in: ['initiated', 'notice_period', 'clearance_pending', 'settlement_pending'] },
    },
});
//# sourceMappingURL=exit.schema.js.map