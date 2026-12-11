import type { Config } from '@netlify/functions';
import { loadBundledJson } from './ca-shared.mjs';

export default async () => {
  const idx = loadBundledJson('offline_library.json', { counts: {}, totalFiles: 0 });
  return Response.json({
    ok: true,
    service: 'UPSC Chakra Cloud Server',
    offlineCounts: idx.counts || {},
    offlineTotal: idx.totalFiles || 0,
    timestamp: new Date().toISOString(),
  });
};

export const config: Config = {
  path: '/api/health',
};
