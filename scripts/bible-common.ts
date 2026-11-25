import { createHash } from 'node:crypto';
import { validatePassphrase } from '../src/bible/crypto';

export function readPassphrase(): string {
  const p = process.env.BIBLE_PASSPHRASE ?? '';
  if (!validatePassphrase(p)) {
    console.error('BIBLE_PASSPHRASE ausente ou curta: use uma frase-senha com 4 ou mais palavras.');
    process.exit(1);
  }
  return p;
}

export const sha256Hex = (data: Uint8Array) => createHash('sha256').update(data).digest('hex');

export function argValue(name: string, fallback: string): string {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
