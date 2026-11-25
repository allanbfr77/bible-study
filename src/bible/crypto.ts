import type { BibleBundle } from './types';

const MAGIC = new TextEncoder().encode('BIBL1');
const SALT_LEN = 16;
const IV_LEN = 12;
const HEADER_LEN = MAGIC.length + SALT_LEN + IV_LEN;
const ITERATIONS = 600_000;

export class WrongPassphraseError extends Error {
  constructor() {
    super('Frase-senha incorreta');
    this.name = 'WrongPassphraseError';
  }
}

export class CorruptBundleError extends Error {
  constructor(detail: string) {
    super(`Arquivo da Bíblia corrompido: ${detail}`);
    this.name = 'CorruptBundleError';
  }
}

/** Forma canônica da frase-senha: Unicode NFC, um único espaço entre palavras, sem espaços nas pontas. */
export function normalizePassphrase(p: string): string {
  return p.normalize('NFC').trim().split(/\s+/).join(' ');
}

export function validatePassphrase(p: string): boolean {
  return normalizePassphrase(p).split(' ').filter(Boolean).length >= 4;
}

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([data as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const subtle = globalThis.crypto.subtle;
  const base = await subtle.importKey('raw', new TextEncoder().encode(normalizePassphrase(passphrase)), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITERATIONS },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptBundle(bundle: BibleBundle, passphrase: string): Promise<Uint8Array> {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_LEN));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_LEN));
  const key = await deriveKey(passphrase, salt);
  const plain = await pipe(new TextEncoder().encode(JSON.stringify(bundle)), new CompressionStream('gzip'));
  const cipher = new Uint8Array(await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain as BufferSource));
  const out = new Uint8Array(HEADER_LEN + cipher.length);
  out.set(MAGIC, 0);
  out.set(salt, MAGIC.length);
  out.set(iv, MAGIC.length + SALT_LEN);
  out.set(cipher, HEADER_LEN);
  return out;
}

export async function decryptBundle(data: Uint8Array, passphrase: string): Promise<BibleBundle> {
  if (data.length <= HEADER_LEN) throw new CorruptBundleError('arquivo muito curto');
  if (!MAGIC.every((b, i) => data[i] === b)) throw new CorruptBundleError('cabeçalho inválido');
  const salt = data.slice(MAGIC.length, MAGIC.length + SALT_LEN);
  const iv = data.slice(MAGIC.length + SALT_LEN, HEADER_LEN);
  const key = await deriveKey(passphrase, salt);
  let plain: Uint8Array;
  try {
    plain = new Uint8Array(
      await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data.slice(HEADER_LEN) as BufferSource),
    );
  } catch {
    throw new WrongPassphraseError();
  }
  try {
    const json = new TextDecoder().decode(await pipe(plain, new DecompressionStream('gzip')));
    const bundle = JSON.parse(json) as BibleBundle;
    if (!Array.isArray(bundle.books)) throw new Error('sem livros');
    return bundle;
  } catch (e) {
    throw new CorruptBundleError(e instanceof Error ? e.message : 'conteúdo inválido');
  }
}
