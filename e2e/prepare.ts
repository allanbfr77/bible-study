// Gera um build de teste em e2e/.dist com uma Bíblia SINTÉTICA (texto inventado) cifrada com a frase de teste.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { BOOKS } from '../src/bible/books';
import { encryptBundle } from '../src/bible/crypto';
import type { BibleBundle } from '../src/bible/types';

const OUT = 'e2e/.dist';
const bundle: BibleBundle = {
  translation: 'ARA',
  copyright: 'Sintético para testes',
  books: BOOKS.map((b) => ({
    id: b.id,
    name: b.name,
    testament: b.testament,
    chapters: Array.from({ length: b.chapterCount }, (_, c) =>
      Array.from({ length: 20 }, (_, v) => `Frase de teste ${b.id}.${c + 1}.${v + 1}.`),
    ),
  })),
};
bundle.books[42].chapters[2][15] = 'Verso com a palavra marcador para a busca.';

execSync(`npx vite build --outDir ${OUT} --emptyOutDir`, { stdio: 'inherit', env: { ...process.env, VITE_BASE: '/bible-study/' } });
const data = await encryptBundle(bundle, 'teste um dois tres');
mkdirSync(`${OUT}/data`, { recursive: true });
writeFileSync(`${OUT}/data/ara.bin`, data);
writeFileSync(`${OUT}/data/ara.bin.sha256`, createHash('sha256').update(data).digest('hex') + '\n');
// O service worker precisa listar ara.bin no precache: o build já o inclui se public/data/ara.bin existir.
// No build de teste o arquivo é adicionado depois, então ele é cacheado em tempo de execução (CacheFirst).
// Versão B (simula uma atualização publicada): guardada fora da pasta servida; o teste a troca.
bundle.books[11].chapters[4][0] = 'Frase ATUALIZADA de 2 Reis 5:1.';
const dataB = await encryptBundle(bundle, 'teste um dois tres');
mkdirSync('e2e/.dist-update', { recursive: true });
writeFileSync('e2e/.dist-update/ara.bin', dataB);
writeFileSync('e2e/.dist-update/ara.bin.sha256', createHash('sha256').update(dataB).digest('hex') + '\n');
console.log('e2e build pronto');
