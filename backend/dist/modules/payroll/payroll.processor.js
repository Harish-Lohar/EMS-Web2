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
var PayrollProcessor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PayrollProcessor = void 0;
const bull_1 = require("@nestjs/bull");
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const payroll_service_1 = require("./payroll.service");
const employee_schema_1 = require("../employees/schemas/employee.schema");
let PayrollProcessor = PayrollProcessor_1 = class PayrollProcessor {
    constructor(payrollService, employeeModel) {
        this.payrollService = payrollService;
        this.employeeModel = employeeModel;
        this.logger = new common_1.Logger(PayrollProcessor_1.name);
    }
    async handleGeneratePayroll(job) {
        const { month, year, processedBy } = job.data;
        this.logger.log(`Processing payroll for ${month}/${year}`);
        const employees = await this.employeeModel.find({ status: 'active' }).select('_id');
        let processed = 0;
        const errors = [];
        for (const employee of employees) {
            try {
                await this.payrollService.processPayrollForEmployee(employee._id.toString(), month, year, processedBy);
                processed++;
                await job.progress(Math.round((processed / employees.length) * 100));
            }
            catch (err) {
                errors.push(`${employee._id}: ${err.message}`);
                this.logger.error(`Failed to process payroll for ${employee._id}: ${err.message}`);
            }
        }
        this.logger.log(`Payroll processed: ${processed}/${employees.length} employees`);
        return { processed, total: employees.length, errors };
    }
};
exports.PayrollProcessor = PayrollProcessor;
__decorate([
    (0, bull_1.Process)('generate-payroll'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PayrollProcessor.prototype, "handleGeneratePayroll", null);
exports.PayrollProcessor = PayrollProcessor = PayrollProcessor_1 = __decorate([
    (0, bull_1.Processor)('payroll'),
    __param(1, (0, mongoose_1.InjectModel)(employee_schema_1.Employee.name)),
    __metadata("design:paramtypes", [payroll_service_1.PayrollService,
        mongoose_2.Model])
], PayrollProcessor);
//# sourceMappingURL=payroll.processor.js.map