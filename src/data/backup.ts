import { HIGHLIGHT_COLORS, type Favorite, type Highlight, type Note, type ReadChapter, type SyncRecord } from './types';
import { db } from './db';

export interface BackupFile {
  app: 'formacao-biblica';
  version: 1;
  exportedAt: string;
  highlights: Highlight[];
  favorites: Favorite[];
  notes: Note[];
  readChapters: ReadChapter[];
}

export class InvalidBackupError extends Error {
  constructor(detail: string) {
    super(`Arquivo de cópia inválido: ${detail}`);
    this.name = 'InvalidBackupError';
  }
}

/** Inclui registros excluídos (deleted: 1), necessários para a sincronização do Plano 3. */
export async function exportData(): Promise<BackupFile> {
  return {
    app: 'formacao-biblica',
    version: 1,
    exportedAt: new Date().toISOString(),
    highlights: await db.highlights.toArray(),
    favorites: await db.favorites.toArray(),
    notes: await db.notes.toArray(),
    readChapters: await db.readChapters.toArray(),
  };
}

export function backupFileName(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `formacao-biblica-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.json`;
}

const isInt = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;
const isBase = (r: Record<string, unknown>) =>
  typeof r.id === 'string' && r.id.length > 0 && Number.isFinite(r.updatedAt) && (r.deleted === 0 || r.deleted === 1);
const isVerse = (r: Record<string, unknown>) => isInt(r.bookId) && isInt(r.chapter) && isInt(r.verse);

const VALIDATORS = {
  highlights: (r: Record<string, unknown>) => isBase(r) && isVerse(r) && HIGHLIGHT_COLORS.includes(r.color as never),
  favorites: (r: Record<string, unknown>) => isBase(r) && isVerse(r),
  notes: (r: Record<string, unknown>) =>
    isBase(r) &&
    isInt(r.bookId) &&
    isInt(r.chapter) &&
    isInt(r.verseStart) &&
    isInt(r.verseEnd) &&
    typeof r.text === 'string' &&
    Number.isFinite(r.createdAt),
  readChapters: (r: Record<string, unknown>) => isBase(r) && isInt(r.bookId) && isInt(r.chapter),
} as const;
type TableName = keyof typeof VALIDATORS;
const TABLES = Object.keys(VALIDATORS) as TableName[];

function parse(json: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new InvalidBackupError('não é um arquivo JSON.');
  }
  const d = data as Record<string, unknown>;
  if (!d || d.app !== 'formacao-biblica') throw new InvalidBackupError('não foi gerado por este aplicativo.');
  if (d.version !== 1) throw new InvalidBackupError('versão não suportada.');
  for (const t of TABLES) {
    const rows = d[t];
    if (!Array.isArray(rows)) throw new InvalidBackupError(`faltam os dados de "${t}".`);
    rows.forEach((r, i) => {
      if (!r || typeof r !== 'object' || !VALIDATORS[t](r as Record<string, unknown>)) {
        throw new InvalidBackupError(`registro ${i + 1} de "${t}" está incompleto.`);
      }
    });
  }
  return d as unknown as BackupFile;
}

/** Valida tudo antes de gravar; mescla por "vence o mais recente" (updatedAt) numa única transação. */
export async function importData(json: string): Promise<{ added: number; updated: number; unchanged: number }> {
  const file = parse(json);
  const result = { added: 0, updated: 0, unchanged: 0 };
  await db.transaction('rw', TABLES.map((t) => db[t]), async () => {
    for (const t of TABLES) {
      const table = db[t] as unknown as { bulkGet(ids: string[]): Promise<(SyncRecord | undefined)[]>; bulkPut(r: SyncRecord[]): Promise<unknown> };
      const incoming = file[t] as SyncRecord[];
      const current = await table.bulkGet(incoming.map((r) => r.id));
      const toPut: SyncRecord[] = [];
      incoming.forEach((r, i) => {
        const existing = current[i];
        if (!existing) {
          result.added++;
          toPut.push(r);
        } else if (r.updatedAt > existing.updatedAt) {
          result.updated++;
          toPut.push(r);
        } else {
          result.unchanged++;
        }
      });
      await table.bulkPut(toPut);
    }
  });
  return result;
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
