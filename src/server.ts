import 'reflect-metadata';
import dotenv from 'dotenv';
dotenv.config();

import { env } from './config/env';
import { logger } from './config/logger';
import { connectDatabase } from './config/database';

import './database/models/index';

import { createApp } from './app';
import { scheduleAuthCleanup } from './modules/auth/auth.cleanup';
import { mkdirSync, existsSync } from 'fs';
import path from 'path';

async function bootstrap(): Promise<void> {

  for (const dir of ['products', 'avatars']) {
    const p = path.join(process.cwd(), 'uploads', dir);
    if (!existsSync(p)) mkdirSync(p, { recursive: true });
  }

  await connectDatabase();

  const app = createApp();

  scheduleAuthCleanup();

  app.listen(env.PORT, () => {
    logger.info(`Server running on http://localhost:${env.PORT}`);
    logger.info(`API docs: http://localhost:${env.PORT}/api/docs`);
  });
}

bootstrap().catch((err) => {
  logger.error('Bootstrap fatal error', { error: err instanceof Error ? err.message : err, stack: err?.stack });
  process.exit(1);
});
