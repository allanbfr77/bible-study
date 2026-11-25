// Uso: BIBLE_PASSPHRASE="..." npm run bible:verify [-- --dir public/data]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decryptBundle } from '../src/bible/crypto';
import { validateBundle } from '../src/bible/extract';
import { argValue, readPassphrase, sha256Hex } from './bible-common';

const passphrase = readPassphrase();
const dir = argValue('--dir', 'public/data');
const data = new Uint8Array(readFileSync(join(dir, 'ara.bin')));
const expectedHash = readFileSync(join(dir, 'ara.bin.sha256'), 'utf8').trim();
if (sha256Hex(data) !== expectedHash) {
  console.error('ara.bin.sha256 não corresponde ao ara.bin. Gere novamente com npm run bible:build.');
  process.exit(1);
}
try {
  const problems = validateBundle(await decryptBundle(data, passphrase));
  if (problems.length) {
    console.error(`Validação falhou:\n- ${problems.slice(0, 50).join('\n- ')}`);
    process.exit(1);
  }
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
console.log('OK: ara.bin decifrado e válido.');
