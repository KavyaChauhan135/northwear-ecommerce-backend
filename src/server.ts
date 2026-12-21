import { env } from './config/env';
import { connectDB, disconnectDB } from './config/db';
import { createApp } from './app';
import { logger } from './utils/logger';

const start = async () => {
  await connectDB();
  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`API running in ${env.nodeEnv} mode on http://localhost:${env.port}/api`);
  });

  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down…`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection:', reason);
});

start().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});
