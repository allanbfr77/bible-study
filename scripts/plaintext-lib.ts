import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { normalizeText } from '../src/bible/search';

// Frases-sentinela (normalizadas) em base64, para que este arquivo não contenha texto bíblico.
const SENTINELS = [
  'bm8gcHJpbmNpcGlvIGNyaW91IGRldXMgb3MgY2V1cyBlIGEgdGVycmE=',
  'cG9ycXVlIGRldXMgYW1vdSBhbyBtdW5kbyBkZSB0YWwgbWFuZWlyYQ==',
  'byBzZW5ob3IgZSBvIG1ldSBwYXN0b3IgbmFkYSBtZSBmYWx0YXJh',
].map((s) => Buffer.from(s, 'base64').toString());

export function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? listFiles(p) : [p];
  });
}

export function findPlaintextLeaks(files: string[]): string[] {
  return files.filter((f) => {
    const text = normalizeText(readFileSync(f).toString('utf8'));
    return SENTINELS.some((s) => text.includes(s));
  });
}
