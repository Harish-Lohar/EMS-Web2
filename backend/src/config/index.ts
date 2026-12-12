import * as dotenv from 'dotenv';
import { registerAs } from '@nestjs/config';

// Load .env synchronously so module-time flags (queueEnabled) see the same
// values ConfigModule will later load. First file wins, matching
// ConfigModule's envFilePath order: ['.env.local', '.env'].
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

export const appConfig = registerAs('app', () => ({
  port: parseInt(process.env.PORT, 10) || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
}));

export const databaseConfig = registerAs('database', () => ({
  uri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
  name: process.env.MONGODB_DB_NAME || 'ems_db',
}));

export const jwtConfig = registerAs('jwt', () => ({
  accessSecret: process.env.JWT_ACCESS_SECRET || 'access_secret_change_in_prod',
  refreshSecret: process.env.JWT_REFRESH_SECRET || 'refresh_secret_change_in_prod',
  accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
}));

// BullMQ (payroll queue) is optional: enabled only when REDIS_HOST is set.
// Without it, payroll generation falls back to inline processing — lets the
// app deploy to free tiers that don't offer Redis.
export const queueEnabled = !!process.env.REDIS_HOST;

export const redisConfig = registerAs('redis', () => ({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT, 10) || 6379,
  password: process.env.REDIS_PASSWORD,
}));

export const cloudinaryConfig = registerAs('cloudinary', () => ({
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
  // AWS S3 alternative
  awsAccessKey: process.env.AWS_ACCESS_KEY_ID,
  awsSecretKey: process.env.AWS_SECRET_ACCESS_KEY,
  awsRegion: process.env.AWS_REGION || 'us-east-1',
  awsBucket: process.env.AWS_S3_BUCKET,
  storageProvider: process.env.STORAGE_PROVIDER || 'cloudinary', // 'cloudinary' | 's3'
}));
