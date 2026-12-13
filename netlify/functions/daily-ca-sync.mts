import type { Config } from '@netlify/functions';
import { runLiveCaSync } from './ca-shared.mjs';

export default async (req: Request) => {
  const { next_run } = await req.json().catch(() => ({}));
  console.log('Running scheduled 10:00 PM IST UPSC Chakra CA, IE Digital Plus & Archive sync. Next:', next_run);
  const res = await runLiveCaSync({ trigger: 'scheduled_2200_ist' });
  console.log('10 PM IST sync stored', res.totalItems, 'CA items and', res.magazines?.length || 0, 'magazines.');
};

export const config: Config = {
  schedule: '30 16 * * *', // 16:30 UTC = 22:00 (10:00 PM) IST daily
};
