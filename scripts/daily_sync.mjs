import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectLiveCurrentAffairs } from '../netlify/functions/ca-shared.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CA_JSON = path.join(ROOT, 'src', 'data', 'current_affairs.json');
const SYLLABUS_JSON = path.join(ROOT, 'src', 'data', 'syllabus.json');
const HOTSPOTS_JSON = path.join(ROOT, 'src', 'data', 'pyq_hotspots.json');

async function main() {
  const syllabus = JSON.parse(fs.readFileSync(SYLLABUS_JSON, 'utf8'));
  const hotspots = fs.existsSync(HOTSPOTS_JSON) ? JSON.parse(fs.readFileSync(HOTSPOTS_JSON, 'utf8')) : [];
  const existing = fs.existsSync(CA_JSON) ? JSON.parse(fs.readFileSync(CA_JSON, 'utf8')) : { magazines: [] };

  const out = await collectLiveCurrentAffairs({ syllabus, hotspots, existing });
  fs.writeFileSync(CA_JSON, JSON.stringify(out, null, 2), 'utf8');
  console.log(
    `10:00 AM IST Daily Sync complete: ${out.totalItems} MCQs, ${out.newspaperDigest?.totalArticles || 0} IE newspaper articles (${out.newspaperDigest?.hotspotCount || 0} PYQ hotspots), ${out.pibAndBudgetUpdates?.length || 0} PIB/Budget updates, ${out.magazines?.length || 0} IE Digital+ magazines.`
  );
}

main();
