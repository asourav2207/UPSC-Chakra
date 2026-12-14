import type { Config } from '@netlify/functions';
import { runLiveCaSync } from './ca-shared.mjs';

export default async (req: Request) => {
  const { next_run } = await req.json().catch(() => ({}));
  console.log('Running scheduled 10:00 AM IST UPSC Chakra CA, IE Digital Plus & Archive sync. Next:', next_run);
  const res = await runLiveCaSync({ trigger: 'scheduled_1000_ist' });
  console.log('10 AM IST sync stored', res.totalItems, 'CA items and', res.magazines?.length || 0, 'magazines.');
};

export const config: Config = {
  schedule: '30 4 * * *', // 04:30 UTC = 10:00 AM IST daily
};
