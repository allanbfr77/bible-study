# Plano 2 — Dados pessoais locais: Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Acrescentar ao leitor as marcações coloridas, as anotações por versículo ou trecho, os favoritos, o histórico e o acompanhamento da leitura da Bíblia inteira, todos guardados no aparelho, com exportação e importação.

**Architecture:** Os dados do usuário ficam num banco IndexedDB separado da Bíblia (Dexie, banco `formacao-dados`). Cada registro já nasce pronto para a sincronização do Plano 3:
- tem um `id` estável;
- tem `updatedAt`, em milissegundos;
- é excluído por marcação (`deleted: 0|1`), nunca apagado de verdade.

A interface lê os dados com consultas reativas (`useLiveQuery`), então qualquer mudança aparece na hora em todas as telas.

**Tech Stack:** o mesmo do Plano 1, mais `dexie` e `dexie-react-hooks`.

**Spec:** `docs/superpowers/specs/2026-11-24-plataforma-biblica-design.md` (seções 3.1, 3.2, 3.6, 6 e 8 "Sincronização", 13).

## Global Constraints

- **Os dados do usuário nunca são apagados por ações sobre a Bíblia.** "Esquecer a Bíblia" e a troca de hash só limpam `bible:*` no idb-keyval. O banco `formacao-dados` é separado.
- **Todo registro sincronizável** tem `id: string`, `updatedAt: number` (ms) e `deleted: 0 | 1`. Excluir significa gravar `deleted: 1` e um novo `updatedAt`. As consultas da interface ignoram `deleted: 1`.
- **Ids determinísticos** para marcas que valem por versículo ou capítulo:
  - marcação: `hl:{bookId}.{chapter}.{verse}`;
  - favorito: `fav:{bookId}.{chapter}.{verse}`;
  - capítulo lido: `read:{bookId}.{chapter}`.
  - Anotações usam `crypto.randomUUID()`.
- **Cores de marcação** (5, nesta ordem): `amarelo`, `verde`, `azul`, `rosa`, `roxo`. O texto sobre a cor precisa de contraste de pelo menos 4.5:1 nos temas claro e escuro.
- **Total da Bíblia: 1.189 capítulos.** Esse é o denominador do progresso.
- **Sem metas nem cobranças** (spec 3.2). O progresso é só informativo.
- **Texto do usuário é mostrado como texto, nunca como HTML.**
- **Testes usam somente textos inventados**, nunca versículos reais. A verificação de vazamento do Plano 1 continua valendo.
- **Toda a interface em pt-BR.** Alvos de toque com no mínimo 44 px.

## Review Focus

1. **Os dados pessoais sobrevivem a `forgetBible()` e à troca do hash da Bíblia.** Teste na Task 1.
2. **Anotação com texto vazio ou só com espaços não é salva.** Se já existia, ela é excluída. Teste na Task 2.
3. **Texto de anotação com `<script>` ou HTML aparece literalmente**, sem executar nada. Teste na Task 6.
4. **Importar um arquivo inválido** (JSON quebrado, outro aplicativo, versão desconhecida) mostra um erro e não altera nenhum dado. Teste na Task 4.
5. **A seleção de versículos é limpa ao trocar de capítulo.** Uma marcação nunca vai parar no capítulo errado. Teste na Task 5.

---

## Estrutura de arquivos

```
src/data/types.ts        # tipos dos registros
src/data/db.ts           # Dexie: banco 'formacao-dados', tabelas e índices
src/data/marks.ts        # marcações coloridas e favoritos
src/data/notes.ts        # anotações
src/data/reading.ts      # capítulos lidos, estatísticas, próximo capítulo
src/data/history.ts      # histórico de capítulos abertos (só local)
src/data/backup.ts       # exportar e importar JSON; armazenamento persistente
src/ui/reader/SelectionBar.tsx   # barra de ações dos versículos selecionados
src/ui/reader/NoteEditor.tsx     # diálogo de anotação
src/ui/progress/ProgressPage.tsx # progresso por livro e geral
src/ui/progress/StartPointCard.tsx # "Onde você parou?" (primeiro uso)
src/ui/notes/NotesPage.tsx       # Minhas anotações, marcações, favoritos e dados
tests/data/*.test.ts, tests/ui/**  # espelham src
```

## Tipos (`src/data/types.ts`)

```ts
export type HighlightColor = 'amarelo' | 'verde' | 'azul' | 'rosa' | 'roxo';
export const HIGHLIGHT_COLORS: readonly HighlightColor[] = ['amarelo', 'verde', 'azul', 'rosa', 'roxo'];
export interface VerseKey { bookId: number; chapter: number; verse: number }
export interface SyncRecord { id: string; updatedAt: number; deleted: 0 | 1 }
export interface Highlight extends SyncRecord, VerseKey { color: HighlightColor }
export interface Favorite extends SyncRecord, VerseKey {}
export interface Note extends SyncRecord { bookId: number; chapter: number; verseStart: number; verseEnd: number; text: string; createdAt: number }
export interface ReadChapter extends SyncRecord { bookId: number; chapter: number }
export interface HistoryEntry { id: string; bookId: number; chapter: number; visitedAt: number } // id = `${bookId}.${chapter}`
```

---

### Task 1: Banco de dados, marcações e favoritos

**Files:** Create: `src/data/types.ts`, `src/data/db.ts`, `src/data/marks.ts`, `tests/data/marks.test.ts`

**Interfaces:**
- Produces:
  - `db` (Dexie), com as tabelas `highlights`, `favorites`, `notes`, `readChapters` e `history`. O índice de busca por capítulo é `[bookId+chapter]` em todas.
  - `resetUserData(): Promise<void>`, usada só nos testes.
  - `setHighlight(verses: VerseKey[], color: HighlightColor): Promise<void>`.
  - `clearHighlight(verses: VerseKey[]): Promise<void>`.
  - `toggleFavorite(verses: VerseKey[]): Promise<void>`. Se todos os versículos já forem favoritos, desfavorita todos; caso contrário, favorita todos.
  - `getChapterMarks(bookId, chapter): Promise<{ highlights: Map<number, HighlightColor>; favorites: Set<number> }>`.
  - O hook `useChapterMarks(bookId, chapter)`, que devolve o mesmo valor (vazio enquanto carrega).
  - Os hooks `useAllHighlights(): Highlight[]` e `useAllFavorites(): Favorite[]`, em ordem canônica e sem os excluídos (usados na Task 8).

- [ ] **Step 1: Testes** em `tests/data/marks.test.ts`, com `fake-indexeddb/auto` e `resetUserData()` em `beforeEach`.
  - `setHighlight` em 2 versículos → `getChapterMarks` devolve as duas cores.
  - Marcar de novo com outra cor substitui a cor, com o mesmo id `hl:12.5.1`.
  - `clearHighlight` → o registro continua existindo com `deleted: 1` e `updatedAt` maior que o anterior, e some de `getChapterMarks`.
  - Marcar de novo depois de limpar volta a deixar `deleted: 0`.
  - `toggleFavorite([v1, v2])` com só v1 favorito → os dois ficam favoritos. Chamar de novo → nenhum fica.
  - **Review Focus 1:** depois de `forgetBible()` (de `src/bible/store`), as marcações continuam lá.
- [ ] **Step 2:** `npx vitest run tests/data` → FAIL (módulo inexistente).
- [ ] **Step 3:** Instalar `dexie` e `dexie-react-hooks`. Implementar. O banco se chama `formacao-dados`, na versão 1, com as chaves primárias `id` e os índices `[bookId+chapter]`, `updatedAt` e `deleted`.
- [ ] **Step 4:** `npx vitest run tests/data` → PASS.
- [ ] **Step 5:** Commit `feat(data): user database, highlights and favorites`.

### Task 2: Anotações

**Files:** Create: `src/data/notes.ts`, `tests/data/notes.test.ts`

**Interfaces:**
- Consumes: `db`, os tipos.
- Produces:
  - `saveNote(input: { id?: string; bookId: number; chapter: number; verseStart: number; verseEnd: number; text: string }): Promise<Note | null>`;
  - `deleteNote(id: string): Promise<void>`;
  - `listNotes(): Promise<Note[]>`, em ordem canônica (livro, capítulo, versículo inicial) e depois por `createdAt`;
  - `notesForChapter(bookId, chapter): Promise<Note[]>`;
  - `searchNotes(query: string): Promise<Note[]>`, sem distinguir acentos, usando `normalizeText` de `src/bible/search`;
  - os hooks `useNotes()` e `useChapterNotes(bookId, chapter)`.

- [ ] **Step 1: Testes.**
  - Criar → recebe um `id` UUID, `createdAt === updatedAt` e `deleted: 0`.
  - Editar com o mesmo `id` → mantém `createdAt`, aumenta `updatedAt` e troca o texto.
  - **Review Focus 2:** `text: '   '` sem `id` → devolve `null` e não grava nada. Com o `id` de uma anotação existente → ela fica com `deleted: 1` e a função devolve `null`.
  - Uma anotação de um trecho (`verseStart: 4`, `verseEnd: 7`) aparece em `notesForChapter`.
  - `searchNotes('graca')` encontra "Graça e paz", e `searchNotes('x')` (menos de 2 caracteres) devolve `[]`.
  - `deleteNote` → some de `listNotes`.
  - O texto é guardado com `trim()` nas pontas.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(data): notes per verse or passage`.

### Task 3: Leitura, progresso e histórico

**Files:** Create: `src/data/reading.ts`, `src/data/history.ts`, `tests/data/reading.test.ts`

**Interfaces:**
- Consumes: `db`, `BOOKS` e `nextChapter` (de `src/ui/reader/navigation.ts`, mover para `src/bible/navigation.ts` e atualizar os imports).
- Produces:
  - `setChapterRead(bookId, chapter, read: boolean): Promise<void>`;
  - `markAllBefore(pos: Position): Promise<number>`, que marca como lidos todos os capítulos **anteriores** a `pos` em ordem canônica e devolve quantos marcou;
  - `readingStats(): Promise<{ read: number; total: 1189; byBook: Map<number, number> }>`;
  - `readChaptersOf(bookId): Promise<Set<number>>`;
  - `continuePosition(last: Position, isRead: (p: Position) => boolean): Position`, função pura: se `last` estiver lido, devolve o próximo capítulo não lido depois dele (e, se não houver mais nenhum, o próprio `last`); se não estiver lido, devolve `last`;
  - os hooks `useReadingStats()` e `useIsChapterRead(bookId, chapter)`;
  - em `history.ts`: `recordVisit(bookId, chapter): Promise<void>`, que guarda no máximo 30 entradas e remove as mais antigas; `recentVisits(limit: number): Promise<HistoryEntry[]>`, das mais recentes para as mais antigas; e o hook `useRecentVisits(limit)`.

- [ ] **Step 1: Testes.**
  - Marcar e desmarcar: desmarcar grava `deleted: 1`.
  - Marcar duas vezes não duplica: `read` continua 1.
  - `markAllBefore({bookId: 12, chapter: 1})` → devolve 313 (soma dos capítulos de Gênesis a 1 Reis = 50+40+27+36+34+24+21+4+31+24+22), e `readingStats().read === 313`.
  - `byBook.get(11) === 22`.
  - `continuePosition`:
    - `last` não lido → devolve `last`;
    - `last = 2 Reis 25`, lido → devolve `1 Crônicas 1`;
    - `2 Reis 1` lido e `2 Reis 2` também lido → devolve `2 Reis 3`;
    - Apocalipse 22 lido → devolve Apocalipse 22.
  - `recordVisit` 35 vezes, em capítulos diferentes → `recentVisits(50).length === 30`, com o último visitado em primeiro.
  - Visitar de novo um capítulo já no histórico o move para o topo, sem duplicar.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar e mover `navigation.ts`. Rodar a suíte inteira para confirmar que os testes do leitor continuam passando.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(data): reading progress and history`.

### Task 4: Exportar, importar e armazenamento persistente

**Files:** Create: `src/data/backup.ts`, `tests/data/backup.test.ts`

**Interfaces:**
- Produces:
  - `exportData(): Promise<BackupFile>`, com `BackupFile = { app: 'formacao-biblica'; version: 1; exportedAt: string; highlights: Highlight[]; favorites: Favorite[]; notes: Note[]; readChapters: ReadChapter[] }`. Inclui os registros com `deleted: 1`, para que a sincronização futura funcione.
  - `backupFileName(date: Date): string` → `formacao-biblica-AAAA-MM-DD.json`.
  - `importData(json: string): Promise<{ added: number; updated: number; unchanged: number }>`.
  - `InvalidBackupError` (com mensagem em pt-BR).
  - `requestPersistentStorage(): Promise<boolean>`, que chama `navigator.storage?.persist?.()` e devolve `false` se não houver suporte.

- [ ] **Step 1: Testes.**
  - Exportar e depois importar num banco vazio recupera tudo (`toEqual` em cada tabela).
  - **Mescla pelo mais recente:** quando o mesmo `id` existe nos dois lados, vence o `updatedAt` maior, nos dois sentidos (importar um registro mais antigo não o altera). Os contadores `added`, `updated` e `unchanged` saem corretos.
  - **Review Focus 4:** cada uma das entradas abaixo lança `InvalidBackupError` e deixa o banco sem nenhuma mudança (contagem e conteúdo iguais):
    - `'{quebrado'`;
    - `JSON.stringify({ app: 'outro' })`;
    - `{ app: 'formacao-biblica', version: 2 }`;
    - um registro de nota sem `text`.
  - `backupFileName(new Date(2026, 10, 25))` → `'formacao-biblica-2026-11-25.json'`.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar. Valide tudo **antes** de gravar e grave numa única transação do Dexie.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(data): export/import backup with last-write-wins merge`.

### Task 5: Seleção de versículos, cores e favoritos no leitor

**Files:**
- Create: `src/ui/reader/SelectionBar.tsx`, `tests/ui/reader/marks.test.tsx`.
- Modify: `src/ui/reader/ChapterView.tsx`, `src/styles/tokens.css`, `src/styles/app.css`.

**Interfaces:**
- Consumes: `setHighlight`, `clearHighlight`, `toggleFavorite` e `useChapterMarks` (Task 1); `recordVisit` (Task 3).
- Produces:
  - a prop `onAddNote(range: { verseStart: number; verseEnd: number })` do `SelectionBar`, consumida pela Task 6;
  - os tokens CSS `--hl-amarelo`, `--hl-verde`, `--hl-azul`, `--hl-rosa` e `--hl-roxo`, nos temas claro e escuro.

- [ ] **Step 1: Testes** (jsdom, com o bundle sintético do Plano 1).
  - Tocar no versículo 3 → ele recebe `aria-pressed="true"` e aparece a barra `role="toolbar"` com nome "Ações dos versículos selecionados".
  - Tocar no 5 → os dois ficam selecionados e a barra mostra "2 versículos".
  - Clicar em "Marcar de verde" → `verse-3` e `verse-5` ficam com `data-highlight="verde"`, a seleção é limpa e a barra some.
  - "Remover marcação" tira a cor.
  - "Favoritar" → o versículo mostra um ícone com o nome acessível "Favorito".
  - Tocar de novo num versículo selecionado tira a seleção dele.
  - A tecla Esc limpa a seleção.
  - **Review Focus 5:** selecionar o versículo 2 e navegar para o próximo capítulo → nenhum versículo selecionado e nenhuma barra visível.
  - Abrir um capítulo chama `recordVisit`, ou seja, `recentVisits(1)` devolve esse capítulo.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar.
  - O versículo vira um elemento clicável com `role="button"`, `tabIndex=0`, `aria-pressed` e ativação por Enter ou Espaço.
  - A barra fica fixa na parte de baixo da área de leitura (acima do menu inferior no celular) e traz: 5 botões de cor (`aria-label="Marcar de {cor}"`), "Remover marcação", "Favoritar", "Anotar" e "Cancelar".
  - Para as cores, escolher valores de fundo com contraste de pelo menos 4.5:1 contra `--text`, nos dois temas, e registrar os valores medidos em `docs/design/escolha-visual.md`.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(reader): verse selection, color highlights and favorites`.

### Task 6: Anotações no leitor e painel lateral

**Files:**
- Create: `src/ui/reader/NoteEditor.tsx`, `tests/ui/reader/notes.test.tsx`.
- Modify: `src/ui/reader/ChapterView.tsx`, `src/ui/reader/SidePanel.tsx`.

**Interfaces:**
- Consumes: `saveNote`, `deleteNote` e `useChapterNotes` (Task 2); `useChapterMarks` (Task 1); `onAddNote` (Task 5).

- [ ] **Step 1: Testes.**
  - Selecionar os versículos 4 e 7 e clicar em "Anotar" → abre o diálogo (`role="dialog"`) com o título "Anotação — 2 Reis 5:4-7".
  - Digitar e clicar em "Salvar" → o diálogo fecha, os versículos 4 a 7 mostram o indicador "Tem anotação", e a aba "Minhas notas" do painel lista a anotação com a referência e o texto.
  - Clicar na anotação no painel → reabre o diálogo para editar. "Excluir" remove a anotação, depois de confirmar ("Excluir esta anotação?" com os botões "Excluir" e "Cancelar").
  - **Review Focus 3:** salvar o texto `<script>alert(1)</script><b>x</b>` → o painel mostra esse texto literalmente e não existe nenhum `<b>` dentro do item.
  - Salvar com o texto vazio → o botão "Salvar" fica desabilitado.
  - A aba "Marcações" do painel lista as marcações coloridas e os favoritos do capítulo (por exemplo, "5:3 — verde"). Se não houver nenhuma, mostra "Nenhuma marcação neste capítulo."
  - A aba "Minhas notas" sem anotações mostra "Nenhuma anotação neste capítulo."
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar. O diálogo usa `<dialog>` ou um elemento com `role="dialog"` e `aria-modal`, foco inicial no campo de texto, e Esc fecha sem salvar. O texto é mostrado com `white-space: pre-wrap`.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(reader): notes editor and side panel lists`.

### Task 7: "Marcar como lido", progresso, primeiro uso e Início

**Files:**
- Create: `src/ui/progress/ProgressPage.tsx`, `src/ui/progress/StartPointCard.tsx`, `tests/ui/progress.test.tsx`.
- Modify: `src/ui/reader/ChapterView.tsx`, `src/ui/Home.tsx`, `src/ui/Layout.tsx`, `src/App.tsx`.

**Interfaces:**
- Consumes: todas as funções da Task 3.
- Produces: a rota `#/progresso`; e a chave `reading:start-chosen` no localStorage (via `readJSON` e `writeJSON`).

- [ ] **Step 1: Testes.**
  - No fim do capítulo, o botão "Marcar como lido" vira "Lido ✓", com `aria-pressed="true"`. Clicar de novo desmarca.
  - Início, no primeiro uso (sem capítulos lidos e sem `reading:start-chosen`):
    - aparece o cartão "Onde você parou na leitura?", com um seletor de livro e capítulo já em 2 Reis 1;
    - "Confirmar" marca todos os capítulos anteriores (313) e o cartão some;
    - "Começar do início" não marca nada e o cartão some;
    - depois de qualquer das duas escolhas, o cartão não volta mais.
  - "Continuar leitura" usa `continuePosition`: com 2 Reis 5 aberto por último e marcado como lido, o link vai para `/biblia/12/6`.
  - O Início mostra "Progresso: 313 de 1.189 capítulos (26%)", com um link para `#/progresso`.
  - O Início mostra "Abertos recentemente", com até 5 capítulos do histórico.
  - Em `#/progresso`: o título "Sua leitura da Bíblia", a porcentagem geral e, para cada livro, "lidos/total". Abrir um livro mostra a grade de capítulos, com os lidos marcados por `data-read="true"`. O botão "Marcar livro inteiro como lido" marca todos os capítulos do livro.
  - Arredondamento: a porcentagem usa `Math.floor`, então 1.188 de 1.189 mostra 99%, e não 100%.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar. Acrescentar o item "Progresso" à navegação (no celular, o menu inferior fica com Início, Bíblia, Buscar, Progresso e Notas).
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(progress): mark as read, start point, progress page`.

### Task 8: Página "Notas" e "Meus dados"

**Files:**
- Create: `src/ui/notes/NotesPage.tsx`, `tests/ui/notes-page.test.tsx`.
- Modify: `src/App.tsx`, `src/ui/Layout.tsx`.

**Interfaces:**
- Consumes: `useNotes`, `searchNotes`, `exportData`, `importData`, `backupFileName`, `requestPersistentStorage`, `InvalidBackupError`; e uma listagem de marcações e favoritos (acrescentar à Task 1, em `marks.ts`, os hooks `useAllHighlights()` e `useAllFavorites()`, em ordem canônica).
- Produces: a rota `#/notas`.

- [ ] **Step 1: Testes.**
  - As abas são "Anotações", "Marcações", "Favoritos" e "Meus dados".
  - Anotações: estão agrupadas por livro em ordem canônica; o campo "Buscar nas anotações" filtra sem distinguir acentos; cada item leva para `/biblia/{b}/{c}?v={verseStart}`.
  - Marcações e Favoritos: são listados com a referência, a cor e o texto do versículo, vindo do bundle.
  - Meus dados:
    - o botão "Exportar meus dados" gera um download com o nome de `backupFileName` (testar o `href` com `blob:` e o atributo `download`, simulando `URL.createObjectURL`);
    - "Importar" com um arquivo válido mostra "Importação concluída: N novos, M atualizados";
    - com um arquivo inválido mostra a mensagem do `InvalidBackupError` em `role="alert"`.
  - Ao abrir o app, `requestPersistentStorage()` é chamada uma vez. Testar com um `navigator.storage.persist` simulado.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar. O texto em "Meus dados" explica: "Seus dados ficam guardados neste aparelho. Exporte uma cópia de vez em quando, até a sincronização entre aparelhos ficar pronta."
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(notes): notes, highlights, favorites and backup page`.

### Task 9: Testes de ponta a ponta e verificação final

**Files:** Create: `e2e/personal-data.spec.ts`

- [ ] **Step 1:** Escrever os cenários, nos projetos desktop e android:
  - marcar um versículo de amarelo, anotar um trecho, recarregar a página → a marcação e a anotação continuam lá;
  - "Marcar como lido" → o progresso no Início aumenta 1;
  - no primeiro uso, confirmar 2 Reis 1 → "313 de 1.189";
  - offline (`context.setOffline(true)`, após o service worker estar ativo) → marcar e anotar funcionam;
  - exportar → o arquivo baixado tem `app: "formacao-biblica"`.
- [ ] **Step 2:** `npx playwright test` → todos passam.
- [ ] **Step 3:** `npm test && npx tsc -b && npm run build && npm run check:plaintext` → tudo passa.
- [ ] **Step 4:** Commit `test(e2e): personal data flows`.
