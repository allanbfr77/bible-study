import 'fake-indexeddb/auto';
import { createHash } from 'node:crypto';
import { clear, get } from 'idb-keyval';
import { CorruptBundleError, encryptBundle, WrongPassphraseError } from '../../src/bible/crypto';
import { forgetBible, getBibleState, unlockBible } from '../../src/bible/store';
import type { BibleBundle } from '../../src/bible/types';
import { tinyBundle } from '../helpers/bundles';

const PASS = 'teste um dois tres';
const sha = (d: Uint8Array) => createHash('sha256').update(d).digest('hex');

/** Servidor falso. `staleBin`, se definido, simula o cache do service worker respondendo a URL sem `?h=`. */
function fakeServer(bin: Uint8Array) {
  const calls = { bin: 0, binBusted: 0, hash: 0 };
  let online = true;
  const server = {
    calls,
    bin,
    hash: sha(bin),
    staleBin: undefined as Uint8Array | undefined,
    publish(next: Uint8Array) {
      server.bin = next;
      server.hash = sha(next);
    },
    setOnline(v: boolean) {
      online = v;
    },
    fetch: (async (input: string) => {
      if (!online) throw new TypeError('Failed to fetch');
      const url = new URL(String(input), 'http://x');
      if (url.pathname.endsWith('ara.bin.sha256')) {
        calls.hash++;
        return new Response(server.hash + '\n');
      }
      if (url.pathname.endsWith('ara.bin')) {
        calls.bin++;
        if (url.searchParams.has('h')) {
          calls.binBusted++;
          return new Response(server.bin as BodyInit);
        }
        return new Response((server.staleBin ?? server.bin) as BodyInit);
      }
      return new Response('not found', { status: 404 });
    }) as unknown as typeof fetch,
  };
  return server;
}

let bin: Uint8Array;
let binB: Uint8Array;
const bundleB: BibleBundle = { ...tinyBundle, copyright: 'Versão B' };
beforeAll(async () => {
  bin = await encryptBundle(tinyBundle, PASS);
  binB = await encryptBundle(bundleB, PASS);
});
beforeEach(() => clear());

describe('bible store', () => {
  it('is locked on first use', async () => {
    expect(await getBibleState(fakeServer(bin).fetch)).toEqual({ status: 'locked' });
  });

  it('is ready after unlocking, without downloading the bundle again', async () => {
    const s = fakeServer(bin);
    expect(await unlockBible(PASS, s.fetch)).toEqual(tinyBundle);
    expect(await getBibleState(s.fetch)).toEqual({ status: 'ready', bundle: tinyBundle });
    expect(s.calls.bin).toBe(1);
  });

  it('stores nothing on a wrong passphrase', async () => {
    const s = fakeServer(bin);
    await expect(unlockBible('frase errada mas longa', s.fetch)).rejects.toBeInstanceOf(WrongPassphraseError);
    expect(await getBibleState(s.fetch)).toEqual({ status: 'locked' });
  });

  it('locks again and clears the cache when the remote hash changes', async () => {
    const s = fakeServer(bin);
    await unlockBible(PASS, s.fetch);
    s.publish(binB);
    expect(await getBibleState(s.fetch)).toEqual({ status: 'locked' });
    expect(await get('bible:ara')).toBeUndefined();
  });

  it('bypasses a stale cached bundle after an update and stores the fresh one', async () => {
    const s = fakeServer(bin);
    await unlockBible(PASS, s.fetch);
    s.publish(binB);
    s.staleBin = bin; // o service worker antigo ainda responde com o pacote velho
    expect(await getBibleState(s.fetch)).toEqual({ status: 'locked' });
    expect(await unlockBible(PASS, s.fetch)).toEqual(bundleB);
    expect(s.calls.binBusted).toBe(1);
    expect(await getBibleState(s.fetch)).toEqual({ status: 'ready', bundle: bundleB });
  });

  it('reports a corrupt download when even the fresh bundle does not match the hash', async () => {
    const s = fakeServer(bin);
    s.hash = 'f'.repeat(64);
    await expect(unlockBible(PASS, s.fetch)).rejects.toBeInstanceOf(CorruptBundleError);
    expect(await get('bible:ara')).toBeUndefined();
  });

  it('stores the digest of the downloaded bytes, even if the hash fetch failed', async () => {
    const s = fakeServer(bin);
    const failingHash = (async (input: string) =>
      String(input).endsWith('.sha256') ? Promise.reject(new TypeError('timeout')) : s.fetch(input)) as unknown as typeof fetch;
    await unlockBible(PASS, failingHash);
    expect(await get('bible:ara:hash')).toBe(sha(bin));
    expect(await getBibleState(s.fetch)).toEqual({ status: 'ready', bundle: tinyBundle });
  });

  it('stays ready offline when cached', async () => {
    const s = fakeServer(bin);
    await unlockBible(PASS, s.fetch);
    s.setOnline(false);
    expect(await getBibleState(s.fetch)).toEqual({ status: 'ready', bundle: tinyBundle });
  });

  it('reports offline-never-loaded with no cache and no network', async () => {
    const s = fakeServer(bin);
    s.setOnline(false);
    expect(await getBibleState(s.fetch)).toEqual({ status: 'offline-never-loaded' });
  });

  it('forgets the cached bible', async () => {
    const s = fakeServer(bin);
    await unlockBible(PASS, s.fetch);
    await forgetBible();
    expect(await getBibleState(s.fetch)).toEqual({ status: 'locked' });
  });
});
