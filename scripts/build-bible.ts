// Uso: BIBLE_PASSPHRASE="..." npm run bible:build [-- --db ARA.sqlite --out public/data]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encryptBundle } from '../src/bible/crypto';
import { extractBundle, validateBundle } from '../src/bible/extract';
import { argValue, readPassphrase, sha256Hex } from './bible-common';

const passphrase = readPassphrase();
const db = argValue('--db', 'ARA.sqlite');
const outDir = argValue('--out', 'public/data');

const bundle = extractBundle(db);
const problems = validateBundle(bundle);
if (problems.length) {
  console.error(`Validação falhou (${problems.length} problemas):\n- ${problems.slice(0, 50).join('\n- ')}`);
  process.exit(1);
}
const data = await encryptBundle(bundle, passphrase);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'ara.bin'), data);
writeFileSync(join(outDir, 'ara.bin.sha256'), sha256Hex(data) + '\n');
console.log(`OK: ${join(outDir, 'ara.bin')} (${(data.length / 1024 / 1024).toFixed(2)} MB)`);
