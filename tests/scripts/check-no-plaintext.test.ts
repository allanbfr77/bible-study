import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findPlaintextLeaks, listFiles } from '../../scripts/plaintext-lib';

let dir: string;
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), 'leak-'))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const sentinel = Buffer.from('bm8gcHJpbmNpcGlvIGNyaW91IGRldXMgb3MgY2V1cyBlIGEgdGVycmE=', 'base64').toString();

describe('findPlaintextLeaks', () => {
  it('flags a file containing a sentinel verse, regardless of accents and punctuation', () => {
    mkdirSync(join(dir, 'assets'));
    // O sentinela com maiúsculas, acentos e pontuação deve ser detectado mesmo assim.
    const decorated = sentinel.replace('principio', 'princípio').replace(' criou', ', criou').toUpperCase() + '.';
    writeFileSync(join(dir, 'assets', 'a.js'), `const x = "${decorated}";`);
    writeFileSync(join(dir, 'ok.js'), 'const y = 1;');
    expect(findPlaintextLeaks(listFiles(dir))).toEqual([join(dir, 'assets', 'a.js')]);
  });

  it('passes clean files', () => {
    writeFileSync(join(dir, 'ok.js'), `// ${sentinel.slice(0, 10)}`);
    expect(findPlaintextLeaks(listFiles(dir))).toEqual([]);
  });
});
