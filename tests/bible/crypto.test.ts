import {
  CorruptBundleError,
  decryptBundle,
  encryptBundle,
  validatePassphrase,
  WrongPassphraseError,
} from '../../src/bible/crypto';
import type { BibleBundle } from '../../src/bible/types';

const PASS = 'teste um dois tres';
const bundle: BibleBundle = {
  translation: 'ARA',
  copyright: 'Teste',
  books: [{ id: 1, name: 'Gênesis', testament: 1, chapters: [['Primeira frase inventada.', 'Segunda frase.']] }],
};

describe('bundle crypto', () => {
  it('round-trips a bundle', async () => {
    const data = await encryptBundle(bundle, PASS);
    expect(await decryptBundle(data, PASS)).toEqual(bundle);
  });

  it('starts with the BIBL1 magic header', async () => {
    const data = await encryptBundle(bundle, PASS);
    expect(new TextDecoder().decode(data.slice(0, 5))).toBe('BIBL1');
  });

  it('uses random salt and iv', async () => {
    const a = await encryptBundle(bundle, PASS);
    const b = await encryptBundle(bundle, PASS);
    expect(Buffer.from(a.slice(5, 33)).equals(Buffer.from(b.slice(5, 33)))).toBe(false);
  });

  it('does not contain plaintext', async () => {
    const data = await encryptBundle(bundle, PASS);
    expect(Buffer.from(data).includes(Buffer.from('inventada'))).toBe(false);
  });

  it('rejects a wrong passphrase', async () => {
    const data = await encryptBundle(bundle, PASS);
    await expect(decryptBundle(data, 'outra frase bem diferente')).rejects.toBeInstanceOf(WrongPassphraseError);
  });

  it('rejects tampered ciphertext', async () => {
    const data = await encryptBundle(bundle, PASS);
    data[data.length - 1] ^= 0xff;
    await expect(decryptBundle(data, PASS)).rejects.toBeInstanceOf(WrongPassphraseError);
  });

  it('rejects a wrong header', async () => {
    const data = await encryptBundle(bundle, PASS);
    data[0] = 0x58;
    await expect(decryptBundle(data, PASS)).rejects.toBeInstanceOf(CorruptBundleError);
  });

  it('rejects a truncated file', async () => {
    await expect(decryptBundle(new Uint8Array(20), PASS)).rejects.toBeInstanceOf(CorruptBundleError);
  });
});

describe('validatePassphrase', () => {
  it.each([
    ['um dois tres', false],
    ['um dois tres quatro', true],
    ['  um   dois  tres   quatro  ', true],
    ['', false],
  ])('%j → %s', (p, ok) => {
    expect(validatePassphrase(p)).toBe(ok);
  });
});

describe('passphrase normalization', () => {
  it('ignores repeated inner spaces and Unicode form', async () => {
    const data = await encryptBundle(bundle, 'frase com acentuação aqui');
    const nfd = 'frase  com   acentuação aqui'.normalize('NFD');
    expect(await decryptBundle(data, nfd)).toEqual(bundle);
  });
});
