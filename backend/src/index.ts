import { app } from './app';
import { env } from './config/env';
import { closeDatabaseConnection } from './db/client';

const server = Bun.serve({
  port: env.PORT,
  fetch: app.fetch,
});

console.log(`${env.APP_NAME} berjalan di http://localhost:${server.port}/api/v1 (${env.NODE_ENV})`);

const shutdown = async (signal: string) => {
  console.log(`\nMenerima sinyal ${signal}, menutup server dengan aman...`);
  server.stop();
  await closeDatabaseConnection();
  process.exit(0);
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
