import type { Config } from '@netlify/functions';
import { runLiveCaSync } from './ca-shared.mjs';

export default async (req: Request) => {
  try {
    const out = await runLiveCaSync();
    return Response.json({ ok: true, ...out });
  } catch (err: any) {
    return Response.json({ ok: false, error: err?.message || 'Refresh failed' }, { status: 500 });
  }
};

export const config: Config = {
  path: '/api/refresh-ca',
  method: ['GET', 'POST'],
};
