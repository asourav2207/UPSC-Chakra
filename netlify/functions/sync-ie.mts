import type { Config } from '@netlify/functions';
import { runLiveCaSync } from './ca-shared.mjs';

export default async (req: Request) => {
  try {
    const body = await req.json().catch(() => ({}));
    const out = await runLiveCaSync({ cookie: body?.cookie || '' });
    return Response.json({
      ok: true,
      magazinesCount: out.magazines?.length || 0,
      newPdfsDownloaded: 0,
      caItemsCount: out.totalItems,
      ...out,
    });
  } catch (err: any) {
    return Response.json({ ok: false, error: err?.message || 'IE Sync failed' }, { status: 500 });
  }
};

export const config: Config = {
  path: '/api/sync-ie',
  method: ['POST'],
};
