import { Queue, Worker } from 'bullmq';
import { importMenu } from './import';

// without REDIS_URL the app still runs; only background loads are unavailable
export function menuQueue() {
  if (!process.env.REDIS_URL) return null;
  const connection = { url: process.env.REDIS_URL };
  const queue = new Queue('menu-load', { connection });
  // one job at a time, so two loads never interleave
  new Worker('menu-load', () => importMenu(process.env.MENU_FILE ?? 'data/menu.csv'), { connection, concurrency: 1 })
    .on('failed', (_job, e) => console.error('Menu load failed:', e.message));
  queue.on('error', (e) => console.error('Redis:', e.message));
  return queue;
}
