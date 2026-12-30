import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  uploadDir: path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads'),
  adminSeedEmail: process.env.ADMIN_SEED_EMAIL || 'admin@cubelib.local',
  adminSeedUsername: process.env.ADMIN_SEED_USERNAME || 'admin',
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD || 'AdminPassword123!',
};
