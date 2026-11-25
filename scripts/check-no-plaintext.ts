// Falha se algum .sqlite estiver versionado, ou se houver texto bíblico legível em dist/, src/ ou public/.
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { findPlaintextLeaks, listFiles } from './plaintext-lib';

const tracked = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean);
const sqlite = tracked.filter((f) => /\.sqlite(-\w+)?$/i.test(f));
const scanned = [
  ...(existsSync('dist') ? listFiles('dist') : []),
  ...tracked.filter((f) => /^(src|public)\//.test(f) && existsSync(f)),
];
const leaks = findPlaintextLeaks(scanned);

if (sqlite.length || leaks.length) {
  if (sqlite.length) console.error(`Arquivos .sqlite versionados:\n- ${sqlite.join('\n- ')}`);
  if (leaks.length) console.error(`Texto bíblico legível encontrado em:\n- ${leaks.join('\n- ')}`);
  process.exit(1);
}
console.log(`OK: ${scanned.length} arquivos verificados, nenhum texto bíblico legível.`);
