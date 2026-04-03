import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExitController } from './exit.controller';
import { ExitService } from './exit.service';
import { Exit, ExitSchema } from './schemas/exit.schema';
import { Employee, EmployeeSchema } from '../employees/schemas/employee.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Exit.name, schema: ExitSchema },
      { name: Employee.name, schema: EmployeeSchema },
    ]),
  ],
  controllers: [ExitController],
  providers: [ExitService],
  exports: [ExitService],
})
export class ExitModule {}
