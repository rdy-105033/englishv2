import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateStrictBatchEntriesWithAI } from '../lib/dictionary-ai.ts';
import type { CeecLevel } from '../src/data/ceecVocab.ts';
import { getAllOfflineEntries } from '../src/data/offlineDictionary.ts';
import type { DictionaryEntry } from '../src/types/vocabulary.ts';
import { CEEC_VOCAB_LIST, normalizeWordToken } from '../src/utils/ceecIndex.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(ROOT_DIR, 'public', 'vocab-cache');

const PRIORITY_LEVELS: CeecLevel[] = [4, 5, 3, 6];

interface LevelPackMap {
  [wordKey: string]: DictionaryEntry;
}

interface ManifestData {
  updatedAt: string;
  counts: Record<'3' | '4' | '5' | '6', number>;
  totals: Record<'3' | '4' | '5' | '6', number>;
  totalCached: number;
  totalCeec: number;
}

function parseArgs(argv: string[]) {
  let levelArg: CeecLevel | 'all' = 'all';
  let limit = Infinity;
  let batchSize = 8;
  let delayMs = 3500;
  let dryRun = false;
  let seedOnly = false;

  for (const arg of argv) {
    if (arg.startsWith('--level=')) {
      const val = arg.split('=')[1];
      if (val === '3' || val === '4' || val === '5' || val === '6') {
        levelArg = Number(val) as CeecLevel;
      } else if (val === 'all') {
        levelArg = 'all';
      }
    } else if (arg.startsWith('--limit=')) {
      const n = Number(arg.split('=')[1]);
      if (Number.isFinite(n) && n > 0) limit = Math.floor(n);
    } else if (arg.startsWith('--batch-size=')) {
      const n = Number(arg.split('=')[1]);
      if (Number.isFinite(n) && n >= 1 && n <= 8) batchSize = Math.floor(n);
    } else if (arg.startsWith('--delay=')) {
      const n = Number(arg.split('=')[1]);
      if (Number.isFinite(n) && n >= 500) delayMs = Math.floor(n);
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--seed-only') {
      seedOnly = true;
    }
  }

  return { levelArg, limit, batchSize, delayMs, dryRun, seedOnly };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getLevelFilePath(level: CeecLevel): string {
  return path.join(OUTPUT_DIR, `level-${level}.json`);
}

function readLevelPack(level: CeecLevel): LevelPackMap {
  const filePath = getLevelFilePath(level);
  if (!fs.existsSync(filePath)) return {};
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as LevelPackMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeJsonAtomic(filePath: string, data: unknown) {
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function writeManifest(packs: Record<CeecLevel, LevelPackMap>) {
  const counts: Record<'3' | '4' | '5' | '6', number> = {
    '3': Object.keys(packs[3]).length,
    '4': Object.keys(packs[4]).length,
    '5': Object.keys(packs[5]).length,
    '6': Object.keys(packs[6]).length,
  };
  const totals: Record<'3' | '4' | '5' | '6', number> = {
    '3': CEEC_VOCAB_LIST.filter((e) => e.level === 3).length,
    '4': CEEC_VOCAB_LIST.filter((e) => e.level === 4).length,
    '5': CEEC_VOCAB_LIST.filter((e) => e.level === 5).length,
    '6': CEEC_VOCAB_LIST.filter((e) => e.level === 6).length,
  };
  const manifest: ManifestData = {
    updatedAt: new Date().toISOString(),
    counts,
    totals,
    totalCached: counts['3'] + counts['4'] + counts['5'] + counts['6'],
    totalCeec: CEEC_VOCAB_LIST.length,
  };
  writeJsonAtomic(path.join(OUTPUT_DIR, 'manifest.json'), manifest);
}

function seedOfflineCuratedEntries(packs: Record<CeecLevel, LevelPackMap>): number {
  const offlineMap = new Map<string, DictionaryEntry>();
  for (const entry of getAllOfflineEntries()) {
    offlineMap.set(normalizeWordToken(entry.word), entry);
  }

  let added = 0;
  for (const item of CEEC_VOCAB_LIST) {
    const key = normalizeWordToken(item.primaryWord);
    const pack = packs[item.level];
    if (pack[key]) continue;

    let hit: DictionaryEntry | undefined = offlineMap.get(key);
    if (!hit) {
      for (const variant of item.variants) {
        const candidate = offlineMap.get(variant);
        if (candidate) {
          hit = candidate;
          break;
        }
      }
    }

    if (hit && !hit.isFallback) {
      pack[key] = hit;
      added++;
    }
  }
  return added;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const packs: Record<CeecLevel, LevelPackMap> = {
    3: readLevelPack(3),
    4: readLevelPack(4),
    5: readLevelPack(5),
    6: readLevelPack(6),
  };

  const seededCount = seedOfflineCuratedEntries(packs);
  for (const lvl of [3, 4, 5, 6] as CeecLevel[]) {
    writeJsonAtomic(getLevelFilePath(lvl), packs[lvl]);
  }
  writeManifest(packs);

  const targetLevels: CeecLevel[] = opts.levelArg === 'all' ? PRIORITY_LEVELS : [opts.levelArg];
  const pendingQueue: Array<{ level: CeecLevel; key: string; word: string }> = [];

  for (const lvl of targetLevels) {
    const levelEntries = CEEC_VOCAB_LIST.filter((e) => e.level === lvl);
    for (const item of levelEntries) {
      const key = normalizeWordToken(item.primaryWord);
      if (!key || packs[lvl][key]) continue;
      pendingQueue.push({ level: lvl, key, word: item.primaryWord });
    }
  }

  console.log(`=== LexiAtlas 離峰詞庫預生成工具 ===`);
  console.log(`已同步內建精選離線單字：+${seededCount} 筆`);
  for (const lvl of [3, 4, 5, 6] as CeecLevel[]) {
    const total = CEEC_VOCAB_LIST.filter((e) => e.level === lvl).length;
    const cached = Object.keys(packs[lvl]).length;
    console.log(`  Level ${lvl}: ${cached} / ${total} 筆已完成`);
  }
  console.log(`待生成單字數：${pendingQueue.length} 筆`);

  if (opts.seedOnly || opts.dryRun || pendingQueue.length === 0) {
    if (pendingQueue.length === 0) {
      console.log('所有目標單字皆已完成預生成！');
    }
    return;
  }

  const queueSlice = pendingQueue.slice(0, opts.limit);
  console.log(
    `本次將處理 ${queueSlice.length} 筆（每批 ${opts.batchSize} 字，間隔 ${opts.delayMs}ms）...`
  );

  let processed = 0;
  let generated = 0;

  // Group batches by level so each write keeps level packs neatly updated
  for (const lvl of targetLevels) {
    const levelItems = queueSlice.filter((item) => item.level === lvl);
    if (levelItems.length === 0) continue;

    console.log(`\n開始處理 Level ${lvl}（共 ${levelItems.length} 筆）...`);

    for (let i = 0; i < levelItems.length; i += opts.batchSize) {
      const batch = levelItems.slice(i, i + opts.batchSize);
      const words = batch.map((b) => b.word);

      let batchResults: Array<{ originalWord: string; entry: DictionaryEntry }> | null = null;
      let cooldownAttempt = 0;

      while (cooldownAttempt < 3) {
        try {
          batchResults = await generateStrictBatchEntriesWithAI(words);
          break;
        } catch (err) {
          const e = err as Error & { statusCode?: number };
          const status = e.statusCode ?? 500;
          if (status === 403 || status === 400) {
            console.error(`\n[中止] API 金鑰或權限錯誤 (${status})：${e.message}`);
            console.error('已安全保存目前所有進度；請確認 GEMINI_API_KEY 與帳單/額度後再續傳執行。');
            process.exit(1);
          }

          cooldownAttempt++;
          if ((status === 429 || status === 503 || status === 504) && cooldownAttempt < 3) {
            const waitSec = cooldownAttempt * 15;
            console.warn(
              `  [暫時壅塞 ${status}] 休眠 ${waitSec} 秒後重試（第 ${cooldownAttempt}/2 次冷卻）...`
            );
            await sleep(waitSec * 1000);
            continue;
          }

          console.error(`\n[中止] 批次處理失敗 (${status})：${e.message}`);
          console.error('已安全保存目前進度，稍後重跑相同指令即可從斷點自動續傳。');
          process.exit(1);
        }
      }

      if (batchResults && batchResults.length > 0) {
        let savedInBatch = 0;
        for (const item of batchResults) {
          const matchedBatchItem =
            batch.find((b) => b.word.toLowerCase() === item.originalWord.toLowerCase()) ??
            batch.find((b) => b.key === normalizeWordToken(item.entry.word));
          const storeKey = matchedBatchItem?.key || normalizeWordToken(item.entry.word);
          if (storeKey) {
            packs[lvl][storeKey] = item.entry;
            savedInBatch++;
          }
        }
        generated += savedInBatch;
        writeJsonAtomic(getLevelFilePath(lvl), packs[lvl]);
        writeManifest(packs);
      }

      processed += batch.length;
      const pct = Math.round((processed / queueSlice.length) * 100);
      console.log(
        `  進度 ${processed}/${queueSlice.length} (${pct}%)｜本批寫入 ${batchResults?.length ?? 0} 筆｜累計新增 ${generated} 筆`
      );

      if (i + opts.batchSize < levelItems.length) {
        await sleep(opts.delayMs);
      }
    }
  }

  console.log(`\n完成！本次共新增 ${generated} 筆預生成字典條目至 ${OUTPUT_DIR}`);
}

main().catch((err) => {
  console.error('預生成腳本發生未預期錯誤：', err);
  process.exit(1);
});
