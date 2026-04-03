"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExitModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const exit_controller_1 = require("./exit.controller");
const exit_service_1 = require("./exit.service");
const exit_schema_1 = require("./schemas/exit.schema");
const employee_schema_1 = require("../employees/schemas/employee.schema");
let ExitModule = class ExitModule {
};
exports.ExitModule = ExitModule;
exports.ExitModule = ExitModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: exit_schema_1.Exit.name, schema: exit_schema_1.ExitSchema },
                { name: employee_schema_1.Employee.name, schema: employee_schema_1.EmployeeSchema },
            ]),
        ],
        controllers: [exit_controller_1.ExitController],
        providers: [exit_service_1.ExitService],
        exports: [exit_service_1.ExitService],
    })
], ExitModule);
//# sourceMappingURL=exit.module.js.map