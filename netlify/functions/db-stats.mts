import type { Config } from '@netlify/functions';
import { getDbStore, loadBundledJson } from './ca-shared.mjs';

export default async () => {
  const store = getDbStore();
  const [cachedCa, lastSync] = await Promise.all([
    store.get('ca_latest', { type: 'json', consistency: 'strong' }).catch(() => null),
    store.get('sync_last', { type: 'json', consistency: 'strong' }).catch(() => null),
  ]);
  const bundledCa = cachedCa || loadBundledJson('current_affairs.json', { items: [], magazines: [] });
  const refBooks = loadBundledJson('reference_books.json', { totalBooks: 0, totalChapters: 0, vivekMcqsCount: 0 });
  const sarrthi = loadBundledJson('sarrthi.json', { downloadedResourceCount: 0 });
  const offIdx = loadBundledJson('offline_library.json', { totalFiles: 1300 });
  return Response.json({
    ok: true,
    engine: 'Netlify Blobs + Scheduled 10 PM IST Sync + Isolated Auth DB',
    autoSyncSchedule: 'Daily 10:00 PM IST (22:00 IST)',
    counts: {
      syllabusTopics: 42,
      pyqQuestions: 5220,
      currentAffairs: bundledCa.items?.length || 0,
      digitalMagazines: bundledCa.magazines?.length || 0,
      offlineArtifacts: offIdx.totalFiles || 1300,
      referenceBooks: refBooks.totalBooks || 0,
      referenceChapters: refBooks.totalChapters || 0,
      sarrthiResources: sarrthi.downloadedResourceCount || 0,
      practiceMcqs: refBooks.vivekMcqsCount || 0,
    },
    recentLogs: lastSync ? [lastSync] : [],
  });
};

export const config: Config = {
  path: '/api/db-stats',
};
