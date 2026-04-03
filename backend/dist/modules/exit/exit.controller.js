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
exports.ExitController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const exit_service_1 = require("./exit.service");
const exit_schema_1 = require("./schemas/exit.schema");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
let ExitController = class ExitController {
    constructor(exitService) {
        this.exitService = exitService;
    }
    initiate(body) {
        return this.exitService.initiateExit(body);
    }
    approve(id, userId) {
        return this.exitService.approveExit(id, userId);
    }
    updateClearance(id, body) {
        return this.exitService.updateClearance(id, body.field, body.value);
    }
    settlement(id, body) {
        return this.exitService.processFinalSettlement(id, body);
    }
    complete(id) {
        return this.exitService.completeExit(id);
    }
    async experienceLetter(id, res) {
        const pdf = await this.exitService.generateExperienceLetter(id);
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="experience-letter-${id}.pdf"`,
        });
        return new common_1.StreamableFile(pdf);
    }
    findAll(status, page, limit) {
        return this.exitService.getExitList({ status, page, limit });
    }
    findOne(id) {
        return this.exitService.getExitById(id);
    }
};
exports.ExitController = ExitController;
__decorate([
    (0, common_1.Post)('initiate'),
    (0, roles_decorator_1.Roles)(roles_decorator_1.Role.ADMIN, roles_decorator_1.Role.HR),
    (0, swagger_1.ApiOperation)({ summary: 'Initiate exit/resignation' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ExitController.prototype, "initiate", null);
__decorate([
    (0, common_1.Patch)(':id/approve'),
    (0, roles_decorator_1.Roles)(roles_decorator_1.Role.ADMIN, roles_decorator_1.Role.HR),
    (0, swagger_1.ApiOperation)({ summary: 'Approve exit request' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ExitController.prototype, "approve", null);
__decorate([
    (0, common_1.Patch)(':id/clearance'),
    (0, roles_decorator_1.Roles)(roles_decorator_1.Role.ADMIN, roles_decorator_1.Role.HR),
    (0, swagger_1.ApiOperation)({ summary: 'Update clearance checklist' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ExitController.prototype, "updateClearance", null);
__decorate([
    (0, common_1.Patch)(':id/settlement'),
    (0, roles_decorator_1.Roles)(roles_decorator_1.Role.ADMIN, roles_decorator_1.Role.HR),
    (0, swagger_1.ApiOperation)({ summary: 'Process final settlement' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ExitController.prototype, "settlement", null);
__decorate([
    (0, common_1.Patch)(':id/complete'),
    (0, roles_decorator_1.Roles)(roles_decorator_1.Role.ADMIN, roles_decorator_1.Role.HR),
    (0, swagger_1.ApiOperation)({ summary: 'Mark exit as complete' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ExitController.prototype, "complete", null);
__decorate([
    (0, common_1.Get)(':id/experience-letter'),
    (0, roles_decorator_1.Roles)(roles_decorator_1.Role.ADMIN, roles_decorator_1.Role.HR),
    (0, swagger_1.ApiOperation)({ summary: 'Generate experience letter PDF' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ExitController.prototype, "experienceLetter", null);
__decorate([
    (0, common_1.Get)(),
    (0, roles_decorator_1.Roles)(roles_decorator_1.Role.ADMIN, roles_decorator_1.Role.HR),
    (0, swagger_1.ApiOperation)({ summary: 'Get exit requests list' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Query)('status')),
    __param(1, (0, common_1.Query)('page')),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, Number]),
    __metadata("design:returntype", void 0)
], ExitController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get exit request by ID' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ExitController.prototype, "findOne", null);
exports.ExitController = ExitController = __decorate([
    (0, swagger_1.ApiTags)('Exit'),
    (0, swagger_1.ApiBearerAuth)('access-token'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)('exit'),
    __metadata("design:paramtypes", [exit_service_1.ExitService])
], ExitController);
//# sourceMappingURL=exit.controller.js.map