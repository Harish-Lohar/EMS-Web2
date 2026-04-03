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
exports.LeaveController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const swagger_2 = require("@nestjs/swagger");
const leave_service_1 = require("./leave.service");
const leave_schema_1 = require("./schemas/leave.schema");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
class ApplyLeaveDto {
}
__decorate([
    (0, swagger_2.ApiProperty)({ enum: leave_schema_1.LeaveType }),
    (0, class_validator_1.IsEnum)(leave_schema_1.LeaveType),
    __metadata("design:type", String)
], ApplyLeaveDto.prototype, "leaveType", void 0);
__decorate([
    (0, swagger_2.ApiProperty)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], ApplyLeaveDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_2.ApiProperty)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], ApplyLeaveDto.prototype, "endDate", void 0);
__decorate([
    (0, swagger_2.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ApplyLeaveDto.prototype, "reason", void 0);
__decorate([
    (0, swagger_2.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ApplyLeaveDto.prototype, "isHalfDay", void 0);
__decorate([
    (0, swagger_2.ApiPropertyOptional)({ enum: ['first_half', 'second_half'] }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], ApplyLeaveDto.prototype, "halfDayType", void 0);
class ApproveLeaveDto {
}
__decorate([
    (0, swagger_2.ApiProperty)({ enum: ['approve', 'reject'] }),
    (0, class_validator_1.IsEnum)(['approve', 'reject']),
    __metadata("design:type", String)
], ApproveLeaveDto.prototype, "action", void 0);
__decorate([
    (0, swagger_2.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ApproveLeaveDto.prototype, "rejectionReason", void 0);
let LeaveController = class LeaveController {
    constructor(leaveService) {
        this.leaveService = leaveService;
    }
    apply(user, dto) {
        return this.leaveService.applyLeave({ ...dto, employeeId: user.employeeId?.toString() || user._id });
    }
    myLeaves(user, page, limit) {
        return this.leaveService.getMyLeaves(user.employeeId?.toString() || user._id, page, limit);
    }
    balance(user, year) {
        return this.leaveService.getLeaveBalance(user.employeeId?.toString() || user._id, year);
    }
    pending() {
        return this.leaveService.getPendingLeaves();
    }
    all(status, month, year, page, limit, employeeId) {
        return this.leaveService.getAllLeaves({ status, month, year, page, limit, employeeId });
    }
    approveLeave(id, approvedBy, dto) {
        return this.leaveService.approveLeave(id, approvedBy, dto.action, dto.rejectionReason);
    }
    cancel(id, user) {
        return this.leaveService.cancelLeave(id, user.employeeId?.toString() || user._id);
    }
};
exports.LeaveController = LeaveController;
__decorate([
    (0, common_1.Post)('apply'),
    (0, swagger_1.ApiOperation)({ summary: 'Apply for leave' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, ApplyLeaveDto]),
    __metadata("design:returntype", void 0)
], LeaveController.prototype, "apply", null);
__decorate([
    (0, common_1.Get)('my'),
    (0, swagger_1.ApiOperation)({ summary: 'Get my leave requests' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('page')),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Number]),
    __metadata("design:returntype", void 0)
], LeaveController.prototype, "myLeaves", null);
__decorate([
    (0, common_1.Get)('balance'),
    (0, swagger_1.ApiOperation)({ summary: 'Get my leave balance' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('year')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], LeaveController.prototype, "balance", null);
__decorate([
    (0, common_1.Get)('pending'),
    (0, roles_decorator_1.Roles)(roles_decorator_1.Role.ADMIN, roles_decorator_1.Role.HR, roles_decorator_1.Role.MANAGER),
    (0, swagger_1.ApiOperation)({ summary: 'Get all pending leave requests' }),
    openapi.ApiResponse({ status: 200 }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], LeaveController.prototype, "pending", null);
__decorate([
    (0, common_1.Get)('all'),
    (0, roles_decorator_1.Roles)(roles_decorator_1.Role.ADMIN, roles_decorator_1.Role.HR, roles_decorator_1.Role.MANAGER),
    (0, swagger_1.ApiOperation)({ summary: 'Get all leaves with filters' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('month')),
    __param(2, (0, common_1.Query)('year')),
    __param(3, (0, common_1.Query)('page')),
    __param(4, (0, common_1.Query)('limit')),
    __param(5, (0, common_1.Query)('employeeId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, Number, Number, Number, String]),
    __metadata("design:returntype", void 0)
], LeaveController.prototype, "all", null);
__decorate([
    (0, common_1.Patch)(':id/action'),
    (0, roles_decorator_1.Roles)(roles_decorator_1.Role.ADMIN, roles_decorator_1.Role.HR, roles_decorator_1.Role.MANAGER),
    (0, swagger_1.ApiOperation)({ summary: 'Approve or reject leave (Admin, HR, Manager)' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('_id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, ApproveLeaveDto]),
    __metadata("design:returntype", void 0)
], LeaveController.prototype, "approveLeave", null);
__decorate([
    (0, common_1.Patch)(':id/cancel'),
    (0, swagger_1.ApiOperation)({ summary: 'Cancel a leave request' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], LeaveController.prototype, "cancel", null);
exports.LeaveController = LeaveController = __decorate([
    (0, swagger_1.ApiTags)('Leave'),
    (0, swagger_1.ApiBearerAuth)('access-token'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)('leave'),
    __metadata("design:paramtypes", [leave_service_1.LeaveService])
], LeaveController);
//# sourceMappingURL=leave.controller.js.map