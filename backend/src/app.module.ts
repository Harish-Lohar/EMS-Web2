import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { BullModule } from '@nestjs/bull';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

import { AuthModule } from './modules/auth/auth.module';
import { EmployeesModule } from './modules/employees/employees.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { LeaveModule } from './modules/leave/leave.module';
import { PayrollModule } from './modules/payroll/payroll.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { ExitModule } from './modules/exit/exit.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { HolidaysModule } from './modules/holidays/holidays.module';
import { LeaveTypesModule } from './modules/leave-types/leave-types.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SettingsModule } from './modules/settings/settings.module';
import { appConfig, databaseConfig, jwtConfig, redisConfig, cloudinaryConfig, queueEnabled } from './config';
import { HealthController } from './health.controller';

@Module({
  imports: [
    // Config
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig, redisConfig, cloudinaryConfig],
      envFilePath: ['.env.local', '.env'],
    }),

    // Database
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('database.uri'),
        dbName: config.get<string>('database.name'),
      }),
    }),

    // Rate limiting
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),

    // Cron jobs
    ScheduleModule.forRoot(),

    // BullMQ / Redis — optional; payroll runs inline when Redis is not configured
    ...(queueEnabled
      ? [
          BullModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
              redis: {
                host: config.get<string>('redis.host', 'localhost'),
                port: config.get<number>('redis.port', 6379),
                password: config.get<string>('redis.password'),
              },
            }),
          }),
        ]
      : []),

    // Winston logger
    WinstonModule.forRoot({
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.colorize(),
            winston.format.printf(({ timestamp, level, message, context }) =>
              `[${timestamp}] [${level}] [${context || 'App'}] ${message}`,
            ),
          ),
        }),
        // File transports are skipped on serverless (Vercel's filesystem is
        // read-only outside /tmp) — console transport always stays.
        ...(process.env.VERCEL
          ? []
          : [
              new winston.transports.File({
                filename: 'logs/error.log',
                level: 'error',
                format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
              }),
              new winston.transports.File({
                filename: 'logs/combined.log',
                format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
              }),
            ]),
      ],
    }),

    // Feature modules
    AuthModule,
    EmployeesModule,
    AttendanceModule,
    LeaveModule,
    PayrollModule,
    DocumentsModule,
    ExitModule,
    DashboardModule,
    HolidaysModule,
    LeaveTypesModule,
    NotificationsModule,
    SettingsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
