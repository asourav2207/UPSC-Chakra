#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const ROOT = '/Users/adityasourav/Downloads/UPSC Saarthi';
const TOPPERS_NOTES_DIR = path.join(ROOT, 'offline-library', 'toppers', 'rank-1-10-notes');
const HIST_OPT_DIR = path.join(ROOT, 'offline-library', 'history-optional', 'topper-notes');

fs.mkdirSync(TOPPERS_NOTES_DIR, { recursive: true });
fs.mkdirSync(HIST_OPT_DIR, { recursive: true });

// ============================================================================
// 1. Download Verified Rank 1-10 GS/Subject Notes & History Optional Notes
// ============================================================================
const DOWNLOAD_TARGETS = [
  // History Optional Topper Notes (Shruti Sharma AIR 1, Nausheen AIR 9, Surabhi Yadav AIR 14, Deeksha Chourasiya)
  { dir: HIST_OPT_DIR, filename: 'shruti-sharma-air1-ancient-india-1.pdf', driveId: '1X9MobypMRE9FRZLt6ELTDfvmwP-F6XyZ', title: 'Shruti Sharma (AIR 1) Ancient India History Optional Notes Part 1', topper: 'Shruti Sharma (AIR 1, 2021)', period: 'Ancient India' },
  { dir: HIST_OPT_DIR, filename: 'shruti-sharma-air1-ancient-india-2.pdf', driveId: '1JWl1Z2H_ybhRgJ8l9oSzFVMZ4SwFzCNb', title: 'Shruti Sharma (AIR 1) Ancient India History Optional Notes Part 2', topper: 'Shruti Sharma (AIR 1, 2021)', period: 'Ancient India' },
  { dir: HIST_OPT_DIR, filename: 'shruti-sharma-air1-modern-india.pdf', driveId: '1maFCkv9ZzqluSe0uipCfqtS0cpISK5vO', title: 'Shruti Sharma (AIR 1) Modern India History Optional Notes', topper: 'Shruti Sharma (AIR 1, 2021)', period: 'Modern India' },
  { dir: HIST_OPT_DIR, filename: 'shruti-sharma-air1-world-history-1.pdf', driveId: '1khat-kU06yfvUAqHtdUrzM8vlrAFGFci', title: 'Shruti Sharma (AIR 1) World History Optional Notes Part 1', topper: 'Shruti Sharma (AIR 1, 2021)', period: 'World History' },
  { dir: HIST_OPT_DIR, filename: 'shruti-sharma-air1-world-history-2.pdf', driveId: '1ZjwkJCDLb0bzUBOzY8OcQWjfPXgzJV4n', title: 'Shruti Sharma (AIR 1) World History Optional Notes Part 2', topper: 'Shruti Sharma (AIR 1, 2021)', period: 'World History' },
  { dir: HIST_OPT_DIR, filename: 'shruti-sharma-air1-evaluated-copy-1.pdf', driveId: '1zg1gcsr1PktbwD1DfdiFw97uz7cJt44L', title: 'Shruti Sharma (AIR 1) Evaluated Test Copy 1', topper: 'Shruti Sharma (AIR 1, 2021)', period: 'History Optional & GS' },
  { dir: HIST_OPT_DIR, filename: 'shruti-sharma-air1-evaluated-copy-2.pdf', driveId: '1fB8Ozo_nbZP2eTjNSrkb5MmiAwS8kiox', title: 'Shruti Sharma (AIR 1) Evaluated Test Copy 2', topper: 'Shruti Sharma (AIR 1, 2021)', period: 'History Optional & GS' },

  { dir: HIST_OPT_DIR, filename: 'nausheen-air9-history-opt-copy-1.pdf', driveId: '1Xt_patONc9YEEQJUGRhsC-ED-meI0s_T', title: 'Nausheen (AIR 9, 2023) History Optional Copy 1', topper: 'Nausheen (AIR 9, 2023)', period: 'Paper I & II' },
  { dir: HIST_OPT_DIR, filename: 'nausheen-air9-history-opt-copy-2.pdf', driveId: '1ATpQYzFbmUbOLbI2kGZiLaC1UF2aDyYP', title: 'Nausheen (AIR 9, 2023) History Optional Copy 2', topper: 'Nausheen (AIR 9, 2023)', period: 'Paper I & II' },
  { dir: HIST_OPT_DIR, filename: 'nausheen-air9-history-opt-copy-3.pdf', driveId: '16GLezQ0TPWNjCkxXS5zS9t68If_P-ev2', title: 'Nausheen (AIR 9, 2023) History Optional Copy 3', topper: 'Nausheen (AIR 9, 2023)', period: 'Paper I & II' },
  { dir: HIST_OPT_DIR, filename: 'nausheen-air9-history-opt-copy-4.pdf', driveId: '14KgAAoD2jKkNjRv3ZfULw9Dg8kD2oPof', title: 'Nausheen (AIR 9, 2023) History Optional Copy 4', topper: 'Nausheen (AIR 9, 2023)', period: 'Paper I & II' },
  { dir: HIST_OPT_DIR, filename: 'nausheen-air9-history-opt-copy-5.pdf', driveId: '1n-MSEZUNlL-BvgTl2IGH7PHKSTPhADW2', title: 'Nausheen (AIR 9, 2023) History Optional Copy 5', topper: 'Nausheen (AIR 9, 2023)', period: 'Paper I & II' },

  { dir: HIST_OPT_DIR, filename: 'surabhi-yadav-air14-medieval-history.pdf', driveId: '1h37Z6GNigleeJ8d6jE_m-Ed1MfEaZ377', title: 'Surabhi Yadav (AIR 14) Medieval India History Optional Notes', topper: 'Surabhi Yadav (AIR 14, 2025)', period: 'Medieval India' },
  { dir: HIST_OPT_DIR, filename: 'surabhi-yadav-air14-modern-history.pdf', driveId: '1Jw9XGR-nJvOaewGYztjVoJijGtzWPBp0', title: 'Surabhi Yadav (AIR 14) Modern History Optional Notes', topper: 'Surabhi Yadav (AIR 14, 2025)', period: 'Modern India' },
  { dir: HIST_OPT_DIR, filename: 'surabhi-yadav-air14-world-history-1.pdf', driveId: '1mLrADV18bjPEl3XBpl7xgcr_NdmwrfWQ', title: 'Surabhi Yadav (AIR 14) World History Optional Notes Part 1', topper: 'Surabhi Yadav (AIR 14, 2025)', period: 'World History' },
  { dir: HIST_OPT_DIR, filename: 'surabhi-yadav-air14-world-history-2.pdf', driveId: '1MVePnJgBcbgeyT9oeYUXpD6Ltjhz6Oq-', title: 'Surabhi Yadav (AIR 14) World History Optional Notes Part 2', topper: 'Surabhi Yadav (AIR 14, 2025)', period: 'World History' },

  { dir: HIST_OPT_DIR, filename: 'deeksha-chourasiya-paper1-ancient-medieval.pdf', driveId: '17VwEUIUpumCDw9yWyaoQP936J2CZrnJz', title: 'Deeksha Chourasiya (AIR 44) Paper 1 Ancient & Medieval Notes', topper: 'Deeksha Chourasiya (AIR 44, 2025)', period: 'Ancient & Medieval' },
  { dir: HIST_OPT_DIR, filename: 'deeksha-chourasiya-ancient.pdf', driveId: '1GXxOzQNmgZbctHByvfSVqod7HavJef5Q', title: 'Deeksha Chourasiya (AIR 44) Ancient India Notes', topper: 'Deeksha Chourasiya (AIR 44, 2025)', period: 'Ancient India' },
  { dir: HIST_OPT_DIR, filename: 'deeksha-chourasiya-modern.pdf', driveId: '1nxTU5mYh8o1n0Kw-XwIVBGFFAlque5aY', title: 'Deeksha Chourasiya (AIR 44) Modern India Notes', topper: 'Deeksha Chourasiya (AIR 44, 2025)', period: 'Modern India' },
  { dir: HIST_OPT_DIR, filename: 'deeksha-chourasiya-paper1-strategy.pdf', driveId: '15Cb45qGxh_ARU_ccc46oLfaj0ls719vN', title: 'History Optional Paper 1 Strategy & Booklist (Ancient + Medieval)', topper: 'Deeksha Chourasiya (AIR 44, 2025)', period: 'Paper I Strategy' },
  { dir: HIST_OPT_DIR, filename: 'deeksha-chourasiya-paper2-strategy.pdf', driveId: '1Z3Lni4pdI2ihIxMOh0Wx6aqlwRar1P0v', title: 'History Optional Paper 2 Strategy (Modern + World)', topper: 'Deeksha Chourasiya (AIR 44, 2025)', period: 'Paper II Strategy' },
  { dir: HIST_OPT_DIR, filename: 'civilsdaily-xfactor-ancient-medieval-art-culture.pdf', driveId: '1jRZl3R-vnGUghwEziZM5fj6A8tLezsam', title: 'CivilsDaily X-Factor Ancient, Medieval & Art Culture Compilation', topper: 'CivilsDaily Value-Add', period: 'Ancient, Medieval & Culture' },

  // Rank 1-10 GS / Essay / Ethics / Subject-Wise Notes Across Years
  { dir: TOPPERS_NOTES_DIR, filename: 'anudeep-durishetty-air1-answer-and-essay.pdf', driveId: '1UsgPRysrlyIVQco4z0NtBeInBlwIfmP4', title: 'Anudeep Durishetty (AIR 1, 2017) Fundamentals of Answer & Essay Writing', topper: 'Anudeep Durishetty (AIR 1, 2017)', subject: 'Essay & Answer Writing' },
  { dir: TOPPERS_NOTES_DIR, filename: 'anudeep-durishetty-air1-notes-1.pdf', driveId: '1OFqtLaprPlhC9JgT7GmNWnFJJQ_9qq_2', title: 'Anudeep Durishetty (AIR 1, 2017) Complete Notes Part 1', topper: 'Anudeep Durishetty (AIR 1, 2017)', subject: 'GS & Ethics' },
  { dir: TOPPERS_NOTES_DIR, filename: 'anudeep-durishetty-air1-notes-2.pdf', driveId: '1p-1tHPBvkbURgcg36GbjVJWoqSPRMB9z', title: 'Anudeep Durishetty (AIR 1, 2017) Complete Notes Part 2', topper: 'Anudeep Durishetty (AIR 1, 2017)', subject: 'GS & Ethics' },
  { dir: TOPPERS_NOTES_DIR, filename: 'anudeep-durishetty-air1-notes-3.pdf', driveId: '18jBSDEZ9BsKdMjftbI-bFKKTudbGd0wh', title: 'Anudeep Durishetty (AIR 1, 2017) Complete Notes Part 3', topper: 'Anudeep Durishetty (AIR 1, 2017)', subject: 'GS & Ethics' },
  { dir: TOPPERS_NOTES_DIR, filename: 'anudeep-durishetty-air1-notes-4.pdf', driveId: '1f0rtTzR2fyu4BsSVw-6ZlCQ2a02uwTgk', title: 'Anudeep Durishetty (AIR 1, 2017) Complete Notes Part 4', topper: 'Anudeep Durishetty (AIR 1, 2017)', subject: 'GS & Ethics' },
  { dir: TOPPERS_NOTES_DIR, filename: 'shruti-sharma-air1-ethics-notes.pdf', driveId: '1YM-cUu-s8xzAIDbuLhrFPJIWA6NuuBJj', title: 'Shruti Sharma (AIR 1, 2021) Ethics GS-4 Value-Add Notes', topper: 'Shruti Sharma (AIR 1, 2021)', subject: 'GS 4 Ethics' },
  { dir: TOPPERS_NOTES_DIR, filename: 'pradeep-singh-air1-architecture.pdf', driveId: '13OKhIEhYrmo1-pXMPnDULlZCBt-DFexR', title: 'Pradeep Singh (AIR 1, 2019) Indian Architecture Notes', topper: 'Pradeep Singh (AIR 1, 2019)', subject: 'Art & Culture' },
  { dir: TOPPERS_NOTES_DIR, filename: 'pradeep-singh-air1-innovation-tech.pdf', driveId: '19rVUPwhBnFvjzVPb8mF8PAU9GMoLe2es', title: 'Pradeep Singh (AIR 1, 2019) Innovation & Science Technology Notes', topper: 'Pradeep Singh (AIR 1, 2019)', subject: 'Science & Technology' },
  { dir: TOPPERS_NOTES_DIR, filename: 'pradeep-singh-air1-infrastructure.pdf', driveId: '1pPJRz3t64l6oZYUOQpqyNiBzNpmU63oh', title: 'Pradeep Singh (AIR 1, 2019) Infrastructure Railways & Ports Notes', topper: 'Pradeep Singh (AIR 1, 2019)', subject: 'Indian Economy' },
  { dir: TOPPERS_NOTES_DIR, filename: 'pradeep-singh-air1-industry-tourism.pdf', driveId: '1cdkVL2VVbj-GwqcQIyWWKieWIvmfapM0', title: 'Pradeep Singh (AIR 1, 2019) Industry & Tourism Notes', topper: 'Pradeep Singh (AIR 1, 2019)', subject: 'Indian Economy' },
  { dir: TOPPERS_NOTES_DIR, filename: 'pradeep-singh-air1-employment-labour.pdf', driveId: '1kmZ9wTOBRjoC4dayoFvSY_IWmC63q20z', title: 'Pradeep Singh (AIR 1, 2019) Employment & Labour Reforms Notes', topper: 'Pradeep Singh (AIR 1, 2019)', subject: 'Indian Economy' },
  { dir: TOPPERS_NOTES_DIR, filename: 'animesh-pradhan-air2-polity-governance.pdf', driveId: '1tAvPMmeSzH6MzVhzakTL6KI0bztVY8NT', title: 'Animesh Pradhan (AIR 2, 2023) Polity & Governance Topper Notes', topper: 'Animesh Pradhan (AIR 2, 2023)', subject: 'Indian Polity & Governance' },
  { dir: TOPPERS_NOTES_DIR, filename: 'animesh-pradhan-air2-geography.pdf', driveId: '1kgAf0skwDfL214olL8xS8XhY7CiaItF8', title: 'Animesh Pradhan (AIR 2, 2023) Geography Topper Notes', topper: 'Animesh Pradhan (AIR 2, 2023)', subject: 'Geography' },
  { dir: TOPPERS_NOTES_DIR, filename: 'ishita-kishore-air1-essay-copy.pdf', driveId: '1-TPOuLLa6OGANn2s5iZvxB5AZvEjs6Qq', title: 'Ishita Kishore (AIR 1, 2022) Essay Topper Answer Booklet', topper: 'Ishita Kishore (AIR 1, 2022)', subject: 'Essay' },
  { dir: TOPPERS_NOTES_DIR, filename: 'aditya-srivastava-air1-vision-copy-1.pdf', driveId: '1jTcm-tPzdKkXPWNRXHK63bJ7VjgZDBVK', title: 'Aditya Srivastava (AIR 1, 2023) VisionIAS Topper Booklet 1', topper: 'Aditya Srivastava (AIR 1, 2023)', subject: 'GS Answers' },
  { dir: TOPPERS_NOTES_DIR, filename: 'aditya-srivastava-air1-vision-copy-2.pdf', driveId: '1Wzvo3Hpklo1rKpTYRUKIbissZgwn8XX9', title: 'Aditya Srivastava (AIR 1, 2023) VisionIAS Topper Booklet 2', topper: 'Aditya Srivastava (AIR 1, 2023)', subject: 'GS Answers' },
  { dir: TOPPERS_NOTES_DIR, filename: 'shakti-dubey-air1-vision-copy-1.pdf', driveId: '14j7m6O2GS8GHZxN342uQO4WNt8ZF-ruc', title: 'Shakti Dubey (AIR 1, 2024) VisionIAS Topper Booklet 1', topper: 'Shakti Dubey (AIR 1, 2024)', subject: 'GS Answers' },
  { dir: TOPPERS_NOTES_DIR, filename: 'shakti-dubey-air1-vision-copy-2.pdf', driveId: '1vIOtNS2_MQqdP9SVptFfYNpR3J8yaCyg', title: 'Shakti Dubey (AIR 1, 2024) VisionIAS Topper Booklet 2', topper: 'Shakti Dubey (AIR 1, 2024)', subject: 'GS Answers' },
  { dir: TOPPERS_NOTES_DIR, filename: 'northstar-topper-geography-diagrams.pdf', driveId: '1HDHiYhTSiWt9tKvhNbidmvPcyRtDab3J', title: 'Northstar IAS Topper Diagrams for Geography GS-1', topper: 'Topper Compilation', subject: 'Geography' },
  { dir: TOPPERS_NOTES_DIR, filename: 'itopper-indian-polity-notes.pdf', driveId: '1A4D5a-JO5hDibVY5mr-CekBsGsIZJDH1', title: 'iTopper Concise Indian Polity Value-Add Notes', topper: 'Topper Compilation', subject: 'Indian Polity' },
  { dir: TOPPERS_NOTES_DIR, filename: 'itopper-indian-economy-notes.pdf', driveId: '14mbfprlyu-QAqYe-as3LrzKKxqoU2xSu', title: 'iTopper Concise Indian Economy Value-Add Notes', topper: 'Topper Compilation', subject: 'Indian Economy' },
  { dir: TOPPERS_NOTES_DIR, filename: 'itopper-environment-notes.pdf', driveId: '1l697sn4z3PA1IWNnx2cIMZVRWRMN2yQu', title: 'iTopper Concise Environment & Ecology Notes', topper: 'Topper Compilation', subject: 'Environment' },
];

function isValidPdf(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const st = fs.statSync(filePath);
  if (st.size < 1000) return false;
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(32);
  fs.readSync(fd, buf, 0, 32, 0);
  fs.closeSync(fd);
  return buf.toString('latin1').includes('%PDF');
}

async function downloadDrivePdf(t) {
  const dest = path.join(t.dir, t.filename);
  t.destPath = dest;
  t.offlineUrl = dest.startsWith(HIST_OPT_DIR)
    ? `/offline-library/history-optional/topper-notes/${t.filename}`
    : `/offline-library/toppers/rank-1-10-notes/${t.filename}`;
  t.remoteUrl = `https://drive.google.com/file/d/${t.driveId}/view?usp=sharing`;

  if (isValidPdf(dest)) return 'cached';
  const urls = [
    `https://drive.usercontent.google.com/download?id=${t.driveId}&export=download&confirm=t`,
    `https://drive.google.com/uc?export=download&id=${t.driveId}`,
  ];
  for (const u of urls) {
    try {
      const res = await fetch(u, {
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' }
      });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.subarray(0, 64).toString('latin1').includes('%PDF')) {
        fs.writeFileSync(dest, buf);
        return 'downloaded';
      }
    } catch {}
  }
  return 'failed';
}

const dlQueue = [...DOWNLOAD_TARGETS];
const dlStats = { cached: 0, downloaded: 0, failed: 0 };
await Promise.all(Array.from({ length: 6 }, async () => {
  while (dlQueue.length) {
    const t = dlQueue.shift();
    const st = await downloadDrivePdf(t);
    dlStats[st] = (dlStats[st] || 0) + 1;
    t.status = st;
  }
}));
console.log('Topper & History Optional PDF Downloads:', dlStats);
for (const t of DOWNLOAD_TARGETS.filter(x => x.status === 'failed')) {
  console.log('  Failed PDF:', t.filename, t.remoteUrl);
}
fs.writeFileSync('/tmp/downloaded_topper_manifest.json', JSON.stringify(DOWNLOAD_TARGETS.filter(t => isValidPdf(t.destPath)), null, 2));

// ============================================================================
// 2. Scrape Open Public Telegram Channels (t.me/s/<channel>) with Pagination
// ============================================================================
const OPEN_CHANNELS = [
  { handle: 'akanshdhullofficial', author: 'Akansh Dhull (AIR 3, CSE 2025)', isHistoryOpt: false },
  { handle: 'shaktidubey_1', author: 'Shakti Dubey (AIR 1, CSE 2024)', isHistoryOpt: false },
  { handle: 'Ramshinde705', author: 'Ram Shinde (Topper Rank 2024)', isHistoryOpt: false },
  { handle: 'upsc_toppers_notes', author: 'UPSC Toppers Notes Public Archive', isHistoryOpt: false },
  { handle: 'toppernotesupsc', author: 'Topper Notes UPSC', isHistoryOpt: false },
  { handle: 'upscwithease', author: 'Arpita Sharma Public Archive (@upscwithease)', isHistoryOpt: false },
  { handle: 'forumiasofficial', author: 'ForumIAS Official', isHistoryOpt: false },
  { handle: 'visioniasofficial', author: 'VisionIAS Official', isHistoryOpt: false },
];

function stripTags(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const tgPosts = [];
for (const ch of OPEN_CHANNELS) {
  let beforeId = null;
  for (let page = 0; page < 3; page++) {
    const url = beforeId ? `https://t.me/s/${ch.handle}?before=${beforeId}` : `https://t.me/s/${ch.handle}`;
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!res.ok) break;
      const html = await res.text();
      const blocks = html.split('<div class="tgme_widget_message_wrap');
      if (blocks.length <= 1) break;
      let minId = Infinity;
      for (let i = 1; i < blocks.length; i++) {
        const blk = blocks[i];
        const postMatch = blk.match(/data-post="([^"]+)"/);
        const postSlug = postMatch ? postMatch[1] : '';
        const msgNum = Number(postSlug.split('/')[1] || 0);
        if (msgNum > 0 && msgNum < minId) minId = msgNum;

        const textMatch = blk.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
        const text = textMatch ? stripTags(textMatch[1]) : '';
        const docMatch = blk.match(/<div class="tgme_widget_message_document_title"[^>]*>([\s\S]*?)<\/div>/i);
        const docTitle = docMatch ? stripTags(docMatch[1]) : '';
        const dateMatch = blk.match(/datetime="([^"]+)"/);
        const date = dateMatch ? dateMatch[1].slice(0, 10) : '';
        const links = [...blk.matchAll(/href="(https?:\/\/[^"]+)"/gi)]
          .map(m => m[1])
          .filter(h => !h.includes(`t.me/${ch.handle}`) && !h.includes('telegram.org'));

        if ((text && text.length > 25) || docTitle) {
          tgPosts.push({
            channel: `@${ch.handle}`,
            author: ch.author,
            postUrl: postSlug ? `https://t.me/${postSlug}` : `https://t.me/s/${ch.handle}`,
            date,
            docTitle,
            text: text.slice(0, 1400),
            links: [...new Set(links)].slice(0, 5),
          });
        }
      }
      if (!isFinite(minId) || minId <= 1) break;
      beforeId = minId;
    } catch { break; }
  }
}
// Deduplicate Telegram posts by postUrl
const uniqueTg = [...new Map(tgPosts.map(p => [p.postUrl + '::' + p.docTitle, p])).values()];
fs.writeFileSync('/tmp/telegram_scraped_posts.json', JSON.stringify(uniqueTg, null, 2));
console.log(`Scraped ${uniqueTg.length} unique public Telegram posts across ${OPEN_CHANNELS.length} channels.`);

// ============================================================================
// 3. Scrape Free SelfStudyHistory Topic Briefs & Maps (Comprehensive History Optional)
// ============================================================================
const SSH_INDEXES = [
  { period: 'Ancient India', url: 'https://selfstudyhistory.com/ancient-indian-history/' },
  { period: 'Medieval India', url: 'https://selfstudyhistory.com/medieval-indian-history/' },
  { period: 'Modern India', url: 'https://selfstudyhistory.com/modern-indian-history/' },
  { period: 'World History', url: 'https://selfstudyhistory.com/world-history/' },
  { period: 'Map Work', url: 'https://selfstudyhistory.com/map-history-optional/' },
];

const topicUrls = [];
const seenSsh = new Set();
for (const idx of SSH_INDEXES) {
  try {
    const res = await fetch(idx.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) continue;
    const html = await res.text();
    const contentMatch = html.match(/class="entry-content[^"]*"[\s\S]*$/i);
    const area = contentMatch ? contentMatch[0].slice(0, 90000) : html;
    const matches = [...area.matchAll(/<a[^>]+href="(https:\/\/selfstudyhistory\.com\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
    let added = 0;
    for (const m of matches) {
      const link = m[1].split('#')[0];
      const title = stripTags(m[2]);
      if (
        title.length >= 12 &&
        title.length <= 130 &&
        !seenSsh.has(link) &&
        !/(?:category|tag|login|register|cart|checkout|product|test-series|contact|about|privacy|terms|syllabus|free-study|topic-wise|ancient-indian-history|medieval-indian-history|modern-indian-history|world-history|map-history-optional)\/?$/i.test(link)
      ) {
        seenSsh.add(link);
        topicUrls.push({ period: idx.period, title, url: link });
        added++;
        if (added >= 18) break;
      }
    }
  } catch {}
}
console.log(`Discovered ${topicUrls.length} SelfStudyHistory topic articles across 5 periods. Fetching excerpts...`);

const sshArticles = [];
const sshQueue = [...topicUrls];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (sshQueue.length) {
    const item = sshQueue.shift();
    try {
      const res = await fetch(item.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!res.ok) continue;
      const html = await res.text();
      const entryM = html.match(/<div[^>]+class="[^"]*entry-content[^"]*"[^>]*>([\s\S]*?)<\/div>\s*(?:<footer|<div class="post|<section)/i);
      const rawBody = entryM ? stripTags(entryM[1]) : stripTags(html.slice(0, 35000));
      const cleanLines = rawBody
        .split('\n')
        .map(s => s.trim())
        .filter(s => s.length > 25 && !/click here to join|enroll now|copyright|previous post|next post|share this/i.test(s));
      const summary = cleanLines.slice(0, 6).join(' ').slice(0, 950);
      const keyPointers = cleanLines.filter(l => l.length > 35 && l.length < 220).slice(0, 5);
      if (summary.length > 80) {
        sshArticles.push({
          ...item,
          summary,
          keyPointers,
        });
      }
    } catch {}
  }
}));
fs.writeFileSync('/tmp/selfstudyhistory_scraped.json', JSON.stringify(sshArticles, null, 2));
console.log(`Extracted ${sshArticles.length} full SelfStudyHistory topic briefs.`);
