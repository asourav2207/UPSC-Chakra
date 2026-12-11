import type { Config } from '@netlify/functions';
import { runLiveCaSync } from './ca-shared.mjs';

export default async (req: Request) => {
  const { next_run } = await req.json().catch(() => ({}));
  console.log('Running scheduled 6:00 AM IST UPSC Chakra CA & IE Digital Plus sync. Next:', next_run);
  const res = await runLiveCaSync();
  console.log('Scheduled sync stored', res.totalItems, 'CA items and', res.magazines?.length || 0, 'magazines.');
};

export const config: Config = {
  schedule: '30 0 * * *', // 00:30 UTC = 06:00 AM IST daily
};
