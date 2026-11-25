import { del, get, set } from 'idb-keyval';
import { CorruptBundleError, decryptBundle } from './crypto';
import type { BibleBundle } from './types';

const KEY = 'bible:ara';
const HASH_KEY = 'bible:ara:hash';
const base = () => import.meta.env?.BASE_URL ?? '/';
const binUrl = () => `${base()}data/ara.bin`;
const hashUrl = () => `${base()}data/ara.bin.sha256`;

export type BibleState =
  | { status: 'ready'; bundle: BibleBundle }
  | { status: 'locked' }
  | { status: 'offline-never-loaded' };

async function fetchRemoteHash(fetchFn: typeof fetch): Promise<string | null> {
  try {
    const res = await fetchFn(hashUrl(), { cache: 'no-cache' });
    if (!res.ok) return null;
    return (await res.text()).trim();
  } catch {
    return null;
  }
}

async function sha256Hex(data: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', data as BufferSource));
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function download(url: string, fetchFn: typeof fetch, init?: RequestInit): Promise<Uint8Array> {
  const res = await fetchFn(url, init);
  if (!res.ok) throw new Error(`Não foi possível baixar a Bíblia (HTTP ${res.status}).`);
  return new Uint8Array(await res.arrayBuffer());
}

export async function getBibleState(fetchFn: typeof fetch = fetch): Promise<BibleState> {
  const [cached, cachedHash] = await Promise.all([get<BibleBundle>(KEY), get<string>(HASH_KEY)]);
  const remoteHash = await fetchRemoteHash(fetchFn);
  if (cached && remoteHash && remoteHash !== cachedHash) {
    await forgetBible();
    return { status: 'locked' };
  }
  if (cached) return { status: 'ready', bundle: cached };
  return remoteHash === null ? { status: 'offline-never-loaded' } : { status: 'locked' };
}

/**
 * Baixa, confere e decifra o pacote. Os bytes baixados são a fonte da verdade: se o hash deles não
 * bate com o publicado (ex.: service worker antigo servindo o pacote velho), baixa de novo por uma
 * URL que não está em nenhum cache. Guarda sempre o hash dos bytes realmente decifrados.
 */
export async function unlockBible(passphrase: string, fetchFn: typeof fetch = fetch): Promise<BibleBundle> {
  const remoteHash = await fetchRemoteHash(fetchFn);
  let data = await download(binUrl(), fetchFn);
  let digest = await sha256Hex(data);
  if (remoteHash && digest !== remoteHash) {
    data = await download(`${binUrl()}?h=${remoteHash}`, fetchFn, { cache: 'no-store' });
    digest = await sha256Hex(data);
    if (digest !== remoteHash) throw new CorruptBundleError('o arquivo baixado não confere com o publicado');
  }
  const bundle = await decryptBundle(data, passphrase);
  await set(KEY, bundle);
  await set(HASH_KEY, digest);
  return bundle;
}

export async function forgetBible(): Promise<void> {
  await Promise.all([del(KEY), del(HASH_KEY)]);
}
