import type { Config } from '@netlify/functions';
import { loadBundledJson } from './ca-shared.mjs';

export default async () => {
  const idx = loadBundledJson('offline_library.json', { counts: {}, totalFiles: 0, files: [] });
  return Response.json(idx);
};

export const config: Config = {
  path: '/api/offline-index',
};
