import type { Config } from '@netlify/functions';
import { getDbStore, loadBundledJson } from './ca-shared.mjs';

export default async () => {
  const store = getDbStore();
  const [cachedCa, lastSync] = await Promise.all([
    store.get('ca_latest', { type: 'json', consistency: 'strong' }).catch(() => null),
    store.get('sync_last', { type: 'json', consistency: 'strong' }).catch(() => null),
  ]);
  const bundledCa = cachedCa || loadBundledJson('current_affairs.json', { items: [], magazines: [] });
  return Response.json({
    ok: true,
    engine: 'Netlify Blobs + Scheduled Functions (Postgres migration ready)',
    counts: {
      syllabusTopics: 42,
      pyqQuestions: 5220,
      currentAffairs: bundledCa.items?.length || 0,
      digitalMagazines: bundledCa.magazines?.length || 0,
      offlineArtifacts: 285,
    },
    recentLogs: lastSync ? [lastSync] : [],
  });
};

export const config: Config = {
  path: '/api/db-stats',
};
