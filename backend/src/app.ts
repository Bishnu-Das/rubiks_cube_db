import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import caseRoutes from './routes/cases.js';
import algorithmRoutes from './routes/algorithms.js';
import favoriteRoutes from './routes/favorites.js';
import checkedAlgorithmRoutes from './routes/checkedAlgorithms.js';
import searchRoutes from './routes/search.js';
import statisticsRoutes from './routes/statistics.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '5mb' }));
  app.use('/uploads', express.static(env.uploadDir));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/cases', caseRoutes);
  app.use('/api', algorithmRoutes);
  app.use('/api/favorites', favoriteRoutes);
  app.use('/api/checked-algorithms', checkedAlgorithmRoutes);
  app.use('/api/search', searchRoutes);
  app.use('/api/statistics', statisticsRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(errorHandler);
  return app;
}
