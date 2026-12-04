import type { DbFarmKind } from './farm-records-codec';

export type FarmRecordKind = DbFarmKind;

const VALID_KINDS = new Set<string>(['culture', 'elevage', 'stock', 'rappel']);

export type PendingFarmRecord = {
  localId: string;
  user_id: string;
  kind: DbFarmKind;
  name: string;
  quantity: number;
  unit: string;
  notes: string;
  due_date: string | null;
  created_at: string;
};

export type PendingQuestion = {
  localId: string;
  question: string;
  language: string;
  createdAt: string;
};

const RECORDS_PREFIX = 'vuna_offline_records:';
const CACHE_PREFIX = 'vuna_cached_records:';
const QUESTIONS_KEY = 'vuna_offline_questions';

function safeReadArray<T>(key: string, guard?: (item: unknown) => item is T): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return guard ? parsed.filter(guard) : (parsed as T[]);
  } catch {
    return [];
  }
}

function isPendingFarmRecord(value: unknown): value is PendingFarmRecord {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v['localId'] === 'string' &&
    typeof v['user_id'] === 'string' &&
    typeof v['kind'] === 'string' &&
    VALID_KINDS.has(v['kind']) &&
    typeof v['name'] === 'string' &&
    typeof v['quantity'] === 'number' &&
    Number.isFinite(v['quantity'])
  );
}

function isPendingQuestion(value: unknown): value is PendingQuestion {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v['localId'] === 'string' &&
    typeof v['question'] === 'string' &&
    typeof v['language'] === 'string'
  );
}

function safeWrite(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function getCachedRecords<T>(userId: string): T[] {
  return safeReadArray<T>(`${CACHE_PREFIX}${userId}`);
}

export function setCachedRecords<T>(userId: string, rows: T[]): void {
  safeWrite(`${CACHE_PREFIX}${userId}`, rows);
}

export function getPendingRecords(userId: string): PendingFarmRecord[] {
  return safeReadArray<PendingFarmRecord>(`${RECORDS_PREFIX}${userId}`, isPendingFarmRecord);
}

export function addPendingRecord(
  userId: string,
  record: Omit<PendingFarmRecord, 'localId' | 'user_id' | 'created_at'>,
): PendingFarmRecord {
  const entry: PendingFarmRecord = {
    ...record,
    localId: `offline-${crypto.randomUUID()}`,
    user_id: userId,
    created_at: new Date().toISOString(),
  };
  const current = getPendingRecords(userId);
  safeWrite(`${RECORDS_PREFIX}${userId}`, [entry, ...current]);
  return entry;
}

export function removePendingRecord(userId: string, localId: string): void {
  const next = getPendingRecords(userId).filter((r) => r.localId !== localId);
  safeWrite(`${RECORDS_PREFIX}${userId}`, next);
}

export function getPendingQuestions(): PendingQuestion[] {
  return safeReadArray<PendingQuestion>(QUESTIONS_KEY, isPendingQuestion);
}

export function addPendingQuestion(question: string, language: string): PendingQuestion {
  const item: PendingQuestion = {
    localId: `q-${crypto.randomUUID()}`,
    question,
    language,
    createdAt: new Date().toISOString(),
  };
  const current = getPendingQuestions();
  safeWrite(QUESTIONS_KEY, [...current, item]);
  return item;
}

export function removePendingQuestion(localId: string): void {
  const next = getPendingQuestions().filter((q) => q.localId !== localId);
  safeWrite(QUESTIONS_KEY, next);
}
