import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

/**
 * Shared application configuration, used by both entry points:
 * - src/main.ts   → local dev / Render (long-running server)
 * - api/index.ts  → Vercel (serverless)
 *
 * Keep every middleware/prefix/pipe/filter here so both behave identically.
 */
export async function setupApp(app: INestApplication): Promise<void> {
  const configService = app.get(ConfigService);
  const logger = app.get(WINSTON_MODULE_NEST_PROVIDER);
  app.useLogger(logger);

  // Security
  app.use(helmet());
  app.use(compression());
  app.use(cookieParser());

  // Friendly root response (outside the /api/v1 prefix) — mirrors EVM backend
  app.use((req, res, next) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && req.url.split('?')[0] === '/') {
      return res.json({ message: 'Backend server is running' });
    }
    next();
  });

  // CORS
  app.enableCors({
    origin: configService.get('FRONTEND_URL', 'http://localhost:3000'),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Refresh-Token'],
  });

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global filters
  app.useGlobalFilters(new AllExceptionsFilter(logger));

  // Global interceptors
  app.useGlobalInterceptors(
    new LoggingInterceptor(logger),
    new TransformInterceptor(),
  );

  // Swagger setup
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Employee Management System API')
    .setDescription('Comprehensive EMS API documentation')
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
      'access-token',
    )
    .addTag('Auth', 'Authentication & authorization endpoints')
    .addTag('Employees', 'Employee management')
    .addTag('Attendance', 'Attendance tracking')
    .addTag('Leave', 'Leave management')
    .addTag('Payroll', 'Payroll & salary management')
    .addTag('Documents', 'Document management')
    .addTag('Exit', 'Exit management')
    .addTag('Dashboard', 'Admin dashboard & reports')
    .addTag('Holidays', 'Holiday management')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });
}
