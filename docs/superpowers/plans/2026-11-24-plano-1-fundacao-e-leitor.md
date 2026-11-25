# Plano 1 — Fundação e Leitor Bíblico: Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar no GitHub Pages um app instalável (PWA) que lê a ARA criptografada, com navegação, busca, referências, temas e funcionamento offline.

**Architecture:** Um script local converte `ARA.sqlite` (somente leitura) em um único pacote JSON. O pacote é compactado com gzip e criptografado (AES-256-GCM, chave PBKDF2 derivada de uma frase-senha) em `public/data/ara.bin`. O navegador baixa o pacote, pede a frase-senha uma vez, decifra e guarda o resultado no IndexedDB. A partir daí, leitura e busca rodam em memória, sem servidor. O mesmo módulo de criptografia (WebCrypto) roda no Node e no navegador.

**Tech Stack:** Node 24, TypeScript, Vite, React 18, React Router (HashRouter), vite-plugin-pwa, idb-keyval, Vitest + fake-indexeddb + Testing Library, Playwright, tsx, `node:sqlite` (embutido no Node 24, sem dependência nativa).

**Spec:** `docs/superpowers/specs/2026-11-24-plataforma-biblica-design.md` (seções 3.1, 7, 8, 9, 12 etapas 0–2, 13, 14).

**Planos seguintes (fora deste):**
- Plano 2: dados pessoais locais (marcações, notas, favoritos, histórico, acompanhamento da leitura).
- Plano 3: conta e sincronização com o Supabase, cópia de segurança.
- Plano 4: motor de conteúdo e painel de contexto.
- Plano 5: trilhas e avaliações.
- Plano 6: estudo aprofundado.
- Produção do conteúdo em paralelo, a partir do Plano 4.

## Global Constraints

- Os arquivos `*.sqlite` **nunca** são escritos nem commitados. São abertos apenas com `readOnly: true`, e o `.gitignore` os exclui **antes do primeiro `git add`**.
- Nenhum texto bíblico legível no repositório nem em `dist/`. A verificação automática procura frases-sentinela de versículos conhecidos (guardadas em base64) e falha se encontrar alguma.
- Integridade da ARA: 66 livros, 1.189 capítulos, 31.104 versículos, nenhum vazio, sem lacunas nem duplicados.
- Criptografia: AES-256-GCM, PBKDF2-SHA256 com 600.000 iterações, sal de 16 bytes, IV de 12 bytes. Layout do arquivo: `"BIBL1"` (5 bytes ASCII) | sal | IV | texto cifrado com tag. O texto claro é o JSON compactado com gzip.
- A frase-senha vem da variável de ambiente `BIBLE_PASSPHRASE` (local e no secret do GitHub Actions) e exige **no mínimo 4 palavras**.
- Desempenho (spec 13): capítulo abre em < 200 ms e busca responde em < 300 ms, depois da primeira abertura.
- Todo texto da interface em pt-BR. Tema claro, escuro e do sistema, com ajuste de tamanho da letra.
- Plataformas-alvo de teste: Chrome no Windows (1280×800) e no Android (Pixel 7, 412×915, para o Xiaomi Poco X6 Pro).
- Roteamento com `HashRouter`, porque o GitHub Pages não reescreve rotas. A base do Vite vem de `VITE_BASE`, com padrão `/bible-study/`.
- **Desvio registrado em relação à spec, decidido pelo construtor:** a busca varre em memória o texto já normalizado, em vez de usar um índice pré-gerado. São 31 mil versículos, então a varredura cabe no limite de 300 ms. Isso também dispensa um segundo arquivo criptografado e dá busca exata por frase.

## Review Focus

1. **"Jo" ambíguo:** `Jó 1` deve abrir Jó, enquanto `Jo 1` e `jo 1` abrem João. A distinção é feita pelo acento, antes de normalizar. Teste na Task 3.
2. **Frase-senha errada ou pacote corrompido:** mostrar a mensagem "Frase-senha incorreta" ou "Arquivo da Bíblia corrompido — recarregue", permitir nova tentativa e nunca deixar a tela em branco. Testes nas Tasks 4 e 9.
3. **Rota inválida** (`#/biblia/12/99`, `#/biblia/abc/1`): mostrar "Capítulo não encontrado" com um link para a lista de livros. Teste na Task 10.
4. **Busca com consulta vazia, de 1 letra ou com palavra muito comum** ("e"): consultas com menos de 2 caracteres não buscam. O resultado é limitado a 500 itens e o total aparece, sem travar a tela. Testes nas Tasks 6 e 11.
5. **Pacote atualizado no servidor** (frase-senha trocada ou pacote regenerado): o cache guarda o SHA-256 do `ara.bin`. Se o hash mudar, o app pede a frase-senha de novo, em vez de usar dados velhos ou falhar. Teste na Task 7.

---

## Estrutura de arquivos

```
.gitignore                     # *.sqlite, node_modules, dist, .env*
package.json / tsconfig.json / vite.config.ts / playwright.config.ts
scripts/build-bible.ts         # sqlite → pacote → ara.bin (roda no PC)
scripts/verify-bible.ts        # CI: decifra ara.bin e valida
scripts/check-no-plaintext.ts  # CI: falha se houver texto bíblico legível em dist/ ou no git
src/bible/types.ts             # BibleBundle, BookData, Reference, VerseHit
src/bible/books.ts             # metadados estáticos dos 66 livros
src/bible/reference.ts         # parseReference / formatReference
src/bible/crypto.ts            # encryptBundle / decryptBundle (Node + navegador)
src/bible/extract.ts           # extractBundle / validateBundle (somente Node)
src/bible/search.ts            # normalizeText / createSearchIndex / search
src/bible/store.ts             # carregar, decifrar e guardar o pacote no IndexedDB
src/ui/…                       # componentes React (Tasks 9–11)
src/styles/tokens.css          # tokens de design escolhidos na Task 1
tests/…                        # espelha src/; e2e/ para Playwright
.github/workflows/deploy.yml
```

## Tipos compartilhados (`src/bible/types.ts`)

```ts
export type Testament = 1 | 2;
export interface BookData { id: number; name: string; testament: Testament; chapters: string[][] } // chapters[c-1][v-1]
export interface BibleBundle { translation: 'ARA'; copyright: string; books: BookData[] }
export interface Reference { bookId: number; chapter: number; verseStart?: number; verseEnd?: number; chapterEnd?: number }
export interface VerseHit { bookId: number; chapter: number; verse: number; text: string }
```

---

### Task 1: Telas de exemplo e tokens de design (exige decisão do usuário)

**Files:** Create: `src/styles/tokens.css`, `docs/design/escolha-visual.md`

**Interfaces:**
- Produces: variáveis CSS em `:root` e em `[data-theme="dark"]`: `--bg`, `--surface`, `--text`, `--text-muted`, `--accent`, `--border`, `--font-reading`, `--font-ui`, `--reading-size` (padrão `1.125rem`), `--reading-line` (padrão `1.7`).

- [ ] **Step 1:** Carregar a skill `ui-ux-pro-max:ui-ux-pro-max` e produzir **3 direções visuais**. Cada uma mostra a tela de leitura (barra lateral, texto de 2 Reis 5 com números de versículo e painel de contexto) em tema claro e escuro, no tamanho de PC e de celular. Mostrar ao usuário como artifact ou pelo companheiro visual.
- [ ] **Step 2:** **PARAR e perguntar ao usuário qual direção ele escolhe.** Não seguir sem a resposta.
- [ ] **Step 3:** Escrever `tokens.css` com a direção escolhida e registrar a escolha em `docs/design/escolha-visual.md`. Verificar o contraste do texto contra o fundo em ambos os temas: no mínimo 4.5:1 (WCAG AA).

### Task 2: Estrutura do projeto e proteção do git

**Files:** Create: `.gitignore`, `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `tests/smoke.test.ts`

- [ ] **Step 1:** `git init` e criar o `.gitignore` com `*.sqlite`, `node_modules/`, `dist/`, `.env*`, `test-results/` e `playwright-report/`. **Esse deve ser o primeiro arquivo do repositório.**
- [ ] **Step 2:** Verificar: `git status --porcelain --ignored | grep sqlite` lista os 4 `.sqlite` como ignorados (`!!`). Gravar nome, tamanho e mtime de cada `.sqlite` em `docs/sqlite-baseline.txt`.
- [ ] **Step 3:** Criar o projeto Vite + React + TS. Instalar `react-router-dom idb-keyval`, e como dependências de desenvolvimento `vitest jsdom @testing-library/react @testing-library/user-event fake-indexeddb tsx @playwright/test vite-plugin-pwa`. Configurar `base: process.env.VITE_BASE ?? '/bible-study/'`. Scripts: `dev`, `build`, `test`, `e2e`, `bible:build`, `bible:verify`, `check:plaintext`.
- [ ] **Step 4:** Escrever o teste `tests/smoke.test.ts`: `expect(1 + 1).toBe(2)`. Rodar `npm test`. Esperado: PASS.
- [ ] **Step 5:** Commit `chore: scaffold project with sqlite files ignored`. Antes, confirmar que `git ls-files '*.sqlite'` retorna vazio.

### Task 3: Metadados dos livros e interpretador de referências

**Files:** Create: `src/bible/types.ts`, `src/bible/books.ts`, `src/bible/reference.ts`, `tests/bible/books.test.ts`, `tests/bible/reference.test.ts`

**Interfaces:**
- Produces: `BOOKS: readonly BookMeta[]`, com `BookMeta = { id: number; name: string; abbrev: string; testament: Testament; chapterCount: number; aliases: string[] }`; `getBook(id: number): BookMeta | undefined`; `parseReference(input: string): Reference | null`; `formatReference(ref: Reference): string`. Exemplo: `{bookId:43,chapter:3,verseStart:16}` → `"João 3:16"`.

Abreviações (padrão SBB): Gn Êx Lv Nm Dt Js Jz Rt 1Sm 2Sm 1Rs 2Rs 1Cr 2Cr Ed Ne Et Jó Sl Pv Ec Ct Is Jr Lm Ez Dn Os Jl Am Ob Jn Mq Na Hc Sf Ag Zc Ml Mt Mc Lc Jo At Rm 1Co 2Co Gl Ef Fp Cl 1Ts 2Ts 1Tm 2Tm Tt Fm Hb Tg 1Pe 2Pe 1Jo 2Jo 3Jo Jd Ap. Os nomes são os do banco (por exemplo, livro 44: "Atos dos Apóstolos"). As quantidades de capítulos, na ordem: `50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22`.

- [ ] **Step 1: Testes que devem falhar.**
  - `books.test.ts`: `BOOKS.length === 66`; a soma de `chapterCount` é `1189`; os ids vão de 1 a 66; as abreviações são únicas.
  - `books.test.ts` com `describe.skipIf(!existsSync('ARA.sqlite'))`: os nomes e as quantidades de capítulos batem com o banco, aberto via `new DatabaseSync('ARA.sqlite', { readOnly: true })`.
  - `reference.test.ts`, com `it.each`:
    - `"Jo 3.16"`, `"João 3:16"`, `"joao 3:16"` e `"jo3.16"` → `{43,3,16}`.
    - `"Jó 1"` → `{bookId:18,chapter:1}`. `"Jo 1"` → `{bookId:43,chapter:1}`.
    - `"1Co 13"` e `"1 co 13"` → `{46,13}`.
    - `"1 Coríntios 13.4-7"` → `{46,13,4,7}`.
    - `"Gn 1–3"` (traço longo) → `{bookId:1,chapter:1,chapterEnd:3}`.
    - `"Rm 8:28-30"` → `{45,8,28,30}`.
    - `"Ez 1"` → 26 e `"Ed 1"` → 15.
    - `"Fp 4"` → 50 e `"Fm 1"` → 57.
    - `"Jn 1"` → 32 e `"Jl 1"` → 29.
    - `"Sl 151"` → `null`; `"Xyz 1"` → `null`; `""` → `null`; `"amor"` → `null`.
  - `formatReference` cobrindo os casos de verso único, intervalo e capítulo.
- [ ] **Step 2:** `npm test -- tests/bible` → FAIL (módulos inexistentes).
- [ ] **Step 3:** Implementar. Abordagem do interpretador:
  - Testar primeiro o prefixo **com acento**, em minúsculas (`jó` → 18).
  - Depois normalizar: NFD, remover diacríticos, minúsculas, tirar espaços entre número e nome, trocar `–`/`—` por `-`, aceitar `.` ou `:` como separador.
  - Procurar a correspondência mais longa entre as abreviações e os aliases (nome completo sem acento, nome sem espaços).
  - Validar capítulo e versículo contra `chapterCount`. O número de versículos de cada capítulo não é conhecido aqui: o leitor valida isso.
- [ ] **Step 4:** `npm test -- tests/bible` → PASS.
- [ ] **Step 5:** Commit `feat(bible): book metadata and reference parser`.

### Task 4: Criptografia do pacote

**Files:** Create: `src/bible/crypto.ts`, `tests/bible/crypto.test.ts`

**Interfaces:**
- Produces: `encryptBundle(bundle: BibleBundle, passphrase: string): Promise<Uint8Array>`; `decryptBundle(data: Uint8Array, passphrase: string): Promise<BibleBundle>`; `validatePassphrase(p: string): boolean` (4 ou mais palavras separadas por espaço); as classes `WrongPassphraseError` e `CorruptBundleError`, ambas extendendo `Error`.

- [ ] **Step 1: Testes.**
  - Ida e volta: um pacote de 1 livro decifrado é igual ao original (`toEqual`).
  - Os 5 primeiros bytes são `BIBL1`.
  - Duas cifragens do mesmo pacote produzem bytes diferentes (sal e IV aleatórios).
  - Frase-senha errada lança `WrongPassphraseError`.
  - Alterar um byte do texto cifrado lança `WrongPassphraseError`. A tag do GCM não distingue esse caso de senha errada, e isso é aceitável.
  - Cabeçalho diferente de `BIBL1` ou arquivo com menos de 33 bytes lança `CorruptBundleError`.
  - `validatePassphrase('um dois tres')` é false; `validatePassphrase('um dois tres quatro')` é true.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar com `globalThis.crypto.subtle`, que existe no Node 24 e no navegador, e com `CompressionStream`/`DecompressionStream('gzip')`. Parâmetros conforme as Global Constraints.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(bible): encrypted bundle format`.

### Task 5: Extração, validação e scripts de geração e verificação

**Files:** Create: `src/bible/extract.ts`, `scripts/build-bible.ts`, `scripts/verify-bible.ts`, `tests/bible/extract.test.ts`

**Interfaces:**
- Consumes: `BOOKS` (Task 3); `encryptBundle`, `decryptBundle` e `validatePassphrase` (Task 4).
- Produces: `extractBundle(dbPath: string): BibleBundle`, que abre o banco **somente leitura** e lê `copyright` da tabela `metadata`; `validateBundle(b: BibleBundle): string[]`, que devolve a lista de problemas (vazia quando está tudo certo); o arquivo `public/data/ara.bin`; e o arquivo `public/data/ara.bin.sha256`, com o hash SHA-256 em hexadecimal de `ara.bin`, usado pela Task 7.

- [ ] **Step 1: Testes.** Cada teste cria um SQLite temporário com `DatabaseSync` no diretório temporário do sistema, com o mesmo esquema do ARA e 2 livros.
  - `extractBundle` agrupa os versículos por capítulo, em ordem.
  - Converte `chapter` REAL (por exemplo, `23.0`, que aparece na NAA) em inteiro.
  - `validateBundle` aponta: livro faltando (`"esperados 66 livros"`), versículo vazio (`"versículo vazio: 1 1:2"`), quantidade de capítulos diferente de `BOOKS`, e total diferente de `31104`.
  - Com `describe.skipIf` (o banco só existe no PC): `validateBundle(extractBundle('ARA.sqlite'))` devolve `[]`.
  - Depois do teste, o arquivo `ARA.sqlite` continua com o mesmo `mtime` e o mesmo tamanho.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar o `extract.ts`. O `build-bible.ts` funciona assim: lê `BIBLE_PASSPHRASE`; aborta com mensagem clara se a frase-senha faltar ou for curta; extrai; valida (aborta e lista os problemas, se houver); cifra; grava `ara.bin` e o hash. O `verify-bible.ts` decifra `public/data/ara.bin` com `BIBLE_PASSPHRASE` e roda `validateBundle`. Ambos saem com código 1 em caso de falha.
- [ ] **Step 4:** `npm test` → PASS. Depois `BIBLE_PASSPHRASE="…4 palavras…" npm run bible:build && npm run bible:verify` → sai com 0 e o `ara.bin` fica com menos de 3 MB.
- [ ] **Step 5:** Commit `feat(bible): sqlite extraction and encrypted build`. O `ara.bin` **entra** no commit, porque está cifrado. O `.sqlite` não entra.

### Task 6: Busca

**Files:** Create: `src/bible/search.ts`, `tests/bible/search.test.ts`

**Interfaces:**
- Produces: `normalizeText(s: string): string` (NFD, sem diacríticos, minúsculas, pontuação vira espaço, espaços colapsados, sem espaços nas pontas); `createSearchIndex(b: BibleBundle): SearchIndex`; `search(idx: SearchIndex, query: string, opts?: { testament?: Testament; bookId?: number; limit?: number }): { hits: VerseHit[]; total: number }`, com `limit` padrão de 500.

- [ ] **Step 1: Testes.**
  - `"ceus"` encontra `"céus"`; `"ESPÍRITO"` encontra `"Espírito"`.
  - A frase `"venha luz e veio"` encontra `"Falou o mestre: Venha luz; e veio luz."` (texto inventado).
  - Os filtros `testament: 2` e `bookId` restringem os resultados.
  - Os resultados vêm em ordem canônica.
  - Consulta `""` ou `"e"` (menos de 2 caracteres após normalizar) → `{hits:[], total:0}`.
  - Uma palavra presente em 2.000 versículos sintéticos → `hits.length === 500` e `total === 2000`.
  - Desempenho: em um pacote sintético de 31.104 versículos, `search(idx, 'senhor')` leva menos de 300 ms.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar. O índice guarda um array de textos normalizados com um espaço nas pontas, e um array paralelo de `[bookId, chapter, verse]`. A busca é por `includes` da consulta normalizada. O índice é construído uma única vez.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(bible): accent-insensitive phrase search`.

### Task 7: Armazenamento local do pacote

**Files:** Create: `src/bible/store.ts`, `tests/bible/store.test.ts`

**Interfaces:**
- Consumes: `decryptBundle` (Task 4); os arquivos `ara.bin` e `ara.bin.sha256` (Task 5).
- Produces:
  - `getBibleState(fetchFn?: typeof fetch): Promise<{ status: 'ready'; bundle: BibleBundle } | { status: 'locked' } | { status: 'offline-never-loaded' }>`
  - `unlockBible(passphrase: string, fetchFn?: typeof fetch): Promise<BibleBundle>`, que propaga `WrongPassphraseError` e `CorruptBundleError`.
  - `forgetBible(): Promise<void>`.
  - Chaves no IndexedDB: `bible:ara` (pacote decifrado) e `bible:ara:hash`.

- [ ] **Step 1: Testes** com `fake-indexeddb/auto` e um `fetchFn` falso.
  - Primeiro uso → `locked`.
  - Depois de `unlockBible` com a senha certa → `ready`, sem nova chamada a fetch do `.bin`.
  - Senha errada → `WrongPassphraseError`, e nada é gravado.
  - O hash remoto muda → `locked` e o cache é apagado.
  - Sem rede (o fetch lança erro) e com cache → `ready`.
  - Sem rede e sem cache → `offline-never-loaded`.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar com `idb-keyval`. O fetch de `ara.bin.sha256` usa `cache: 'no-cache'`. Em caso de falha de rede, o cache existente é mantido.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(bible): local bundle cache with update detection`.

### Task 8: Pipeline de publicação e verificação de vazamento

**Files:** Create: `scripts/check-no-plaintext.ts`, `.github/workflows/deploy.yml`, `docs/publicar.md`

- [ ] **Step 1:** Escrever o `check-no-plaintext.ts`. Ele falha (código 1) se `git ls-files` listar qualquer `*.sqlite`, ou se algum arquivo de `dist/` contiver, depois de normalizar, alguma das frases-sentinela (versículos conhecidos, guardados em base64 no script). Teste em `tests/scripts/check-no-plaintext.test.ts`: uma pasta temporária com um arquivo contendo a frase → falha; sem a frase → passa.
- [ ] **Step 2:** Escrever o `deploy.yml`. Dispara em push para `main`. Passos: `npm ci` → `npm test` → `npm run bible:verify` (com `secrets.BIBLE_PASSPHRASE`) → `npm run build` → `npm run check:plaintext` → `actions/upload-pages-artifact` (`dist`) → `actions/deploy-pages`.
- [ ] **Step 3:** Escrever o `docs/publicar.md` em pt-BR, em linguagem para quem não é programador:
  1. criar o repositório público `bible-study` no GitHub;
  2. ativar o Pages com a fonte "GitHub Actions";
  3. criar o secret `BIBLE_PASSPHRASE`;
  4. fazer `git push`;
  5. guardar a frase-senha num lugar seguro;
  6. regenerar com `npm run bible:build` se esquecer a frase-senha.
- [ ] **Step 4:** Rodar `npm test` → PASS. Rodar `npm run build && npm run check:plaintext` → sai com 0.
- [ ] **Step 5:** Commit `ci: deploy to GitHub Pages with plaintext leak check`.

### Task 9: Estrutura do app, tema e tela de desbloqueio

**Files:** Create: `src/App.tsx` (substitui o existente), `src/ui/Layout.tsx`, `src/ui/UnlockScreen.tsx`, `src/ui/settings.ts`, `src/ui/BibleContext.tsx`, testes em `tests/ui/`

**Interfaces:**
- Consumes: tokens (Task 1); `getBibleState`, `unlockBible` (Task 7); `createSearchIndex` (Task 6).
- Produces:
  - `useBible(): { bundle: BibleBundle; index: SearchIndex }`, disponível apenas dentro do app desbloqueado;
  - `useSettings(): { theme: 'light'|'dark'|'system'; fontScale: number; set… }`, persistido em `localStorage` com try/catch;
  - rotas `#/` (Início), `#/biblia`, `#/biblia/:bookId/:chapter` e `#/busca?q=`.

- [ ] **Step 1: Testes** com Testing Library.
  - Com estado `locked`, aparece "Digite sua frase-senha".
  - Senha errada → aparece "Frase-senha incorreta" e o campo continua disponível.
  - Com `CorruptBundleError` → aparece "Arquivo da Bíblia corrompido — recarregue a página".
  - Com `offline-never-loaded` → aparece "Conecte-se à internet uma vez para baixar a Bíblia".
  - Ao trocar o tema, `document.documentElement.dataset.theme` muda.
  - O tamanho da letra ajusta `--reading-size`, entre 0.875 e 1.5 rem.
  - `localStorage` lançando exceção não quebra o app.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar. O layout tem barra lateral com Início e Bíblia (os outros módulos só entram nos planos seguintes), barra de busca no topo, área central e painel direito. No celular (< 768 px), a barra lateral vira um menu inferior. A tela Início mostra "Continuar leitura", que leva à última passagem guardada em `localStorage` (`reader:last`), ou a 2 Reis 1 quando não houver nenhuma.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(ui): app shell, themes, unlock flow`.

### Task 10: Leitor de capítulos

**Files:** Create: `src/ui/reader/BookPicker.tsx`, `src/ui/reader/ChapterView.tsx`, `src/ui/reader/VerseText.tsx`, `src/ui/reader/SidePanel.tsx`, testes em `tests/ui/reader/`

**Interfaces:**
- Consumes: `useBible`, `BOOKS`, `formatReference`.
- Produces: `splitBrackets(text: string): Array<{ text: string; bracketed: boolean }>`, exportada de `VerseText.tsx`.

- [ ] **Step 1: Testes.**
  - `#/biblia/12/5` mostra o título "2 Reis 5" e o versículo "1" com o texto vindo do pacote.
  - Os botões "Capítulo anterior" e "Próximo capítulo" atravessam livros: o próximo depois de 2 Reis 25 é 1 Crônicas 1; não há anterior em Gênesis 1 nem próximo em Apocalipse 22.
  - `#/biblia/12/99` e `#/biblia/abc/1` → "Capítulo não encontrado", com link para `#/biblia`.
  - `splitBrackets('livra-nos do mal [pois teu é o reino]!')` devolve 3 partes, com a do meio marcada como `bracketed`.
  - O trecho entre colchetes tem `title` e `aria-describedby` com o texto: *"Trecho entre colchetes: ausente em alguns dos manuscritos mais antigos do Novo Testamento. A ARA o mantém entre colchetes."*
  - `?v=16` rola até o versículo 16 e o destaca.
  - O painel direito tem as abas "Contexto" (conteúdo: "Contexto em preparação."), "Minhas notas" e "Marcações" (ambas com "Disponível em breve.").
  - Abrir um capítulo grava `reader:last`.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar. O BookPicker agrupa por AT e NT e mostra uma grade de capítulos. A leitura usa `--font-reading` e `--reading-size`. No celular, o painel vira uma gaveta inferior aberta por um botão "Contexto".
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(reader): chapter navigation and reading view`.

### Task 11: Interface de busca e salto para referência

**Files:** Create: `src/ui/search/SearchBar.tsx`, `src/ui/search/SearchResults.tsx`, testes em `tests/ui/search/`

- [ ] **Step 1: Testes.**
  - Digitar "Jo 3.16" e pressionar Enter navega para `#/biblia/43/3?v=16`.
  - Digitar "Jó 1" navega para `#/biblia/18/1`.
  - Digitar "amor" mostra os resultados com a referência formatada, e clicar num resultado abre o versículo.
  - Os filtros AT, NT e de livro funcionam.
  - Com mais de 500 ocorrências, aparece "Mostrando 500 de N resultados".
  - Uma consulta de 1 caractere mostra "Digite ao menos 2 letras".
  - Uma consulta sem resultados mostra "Nenhum versículo encontrado".
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar. `parseReference` tem prioridade: se reconhecer uma referência, navega até ela; caso contrário, faz a busca por texto. Os resultados são renderizados em lotes de 100, com o botão "Mostrar mais".
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(search): search UI and reference jump`.

### Task 12: PWA offline e testes de ponta a ponta

**Files:** Modify: `vite.config.ts`. Create: `public/icons/*`, `playwright.config.ts`, `e2e/reader.spec.ts`

- [ ] **Step 1:** Configurar o `vite-plugin-pwa`:
  - `registerType: 'autoUpdate'`;
  - precache do app e de `data/ara.bin`;
  - `ara.bin.sha256` com a estratégia NetworkFirst;
  - manifest em pt-BR (`name: "Formação Bíblica"`, `display: "standalone"`, ícones de 192 e 512).
- [ ] **Step 2:** Escrever o `e2e/reader.spec.ts` para os projetos `desktop` (1280×800) e `android` (preset Pixel 7). O servidor é o `vite preview`, e o `ara.bin` de teste é gerado em `globalSetup` a partir de um pacote sintético cifrado com a frase-senha `teste um dois tres`. Cenários:
  - desbloquear → abrir 2 Reis 5 → próximo capítulo;
  - buscar uma palavra → abrir o resultado;
  - recarregar a página com `context.setOffline(true)` → o capítulo continua sendo lido e a busca continua funcionando;
  - trocar para o tema escuro;
  - medir que a navegação entre capítulos leva menos de 200 ms (`performance.now()` em volta do clique, até o título novo aparecer).
- [ ] **Step 3:** `npx playwright install chromium && npm run e2e` → todos PASS nos dois projetos.
- [ ] **Step 4:** Commit `feat(pwa): offline install and e2e coverage`.

### Task 13: Verificação final e entrega

- [ ] **Step 1:** Rodar `npm test && npm run e2e && npm run build && npm run check:plaintext` → tudo passa.
- [ ] **Step 2:** Rodar `node -e` para confirmar que o `mtime` e o tamanho dos 4 `.sqlite` não mudaram desde o início do projeto (registrados em `docs/sqlite-baseline.txt` na Task 2).
- [ ] **Step 3:** Pedir ao usuário que siga o `docs/publicar.md` (criar o repositório, o secret e fazer o push) e que instale o app pelo Chrome no Poco X6 Pro. Confirmar com ele que a leitura funciona no celular em modo avião. **Não fazer push sem a autorização do usuário.**
