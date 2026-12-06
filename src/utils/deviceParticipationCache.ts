import type { AttemptAnswerRecord, QuizAttemptSummary } from '../types/quiz';

export interface CachedParticipationRecord {
  version: 1;
  summary: QuizAttemptSummary;
  answers: Record<string, AttemptAnswerRecord>;
  cachedAtIso: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const STORAGE_PREFIX = 'ebc_quiz_participation_v1:';
const COOKIE_PREFIX = 'ebc_quiz_done_';

export function buildDeviceCacheKey(eventId: string): string {
  const clean = (eventId || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
  return `${STORAGE_PREFIX}${clean}`;
}

export function buildDeviceCookieName(eventId: string): string {
  const clean = (eventId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${COOKIE_PREFIX}${clean}`;
}

export function serializeParticipationRecord(
  summary: QuizAttemptSummary,
  answers: Record<string, AttemptAnswerRecord> = {}
): string {
  const safePhoto =
    summary.photoUrl && summary.photoUrl.length <= 80_000 ? summary.photoUrl : '';
  const payload: CachedParticipationRecord = {
    version: 1,
    summary: {
      ...summary,
      photoUrl: safePhoto,
    },
    answers,
    cachedAtIso: new Date().toISOString(),
  };
  return JSON.stringify(payload);
}

export function parseParticipationRecord(
  raw: string | null | undefined,
  expectedEventId?: string
): CachedParticipationRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CachedParticipationRecord>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !parsed.summary ||
      typeof parsed.summary.id !== 'string' ||
      typeof parsed.summary.fullName !== 'string' ||
      typeof parsed.summary.eventId !== 'string' ||
      parsed.summary.status !== 'completed'
    ) {
      return null;
    }
    if (expectedEventId && parsed.summary.eventId !== expectedEventId) {
      return null;
    }
    return {
      version: 1,
      summary: parsed.summary,
      answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
      cachedAtIso:
        typeof parsed.cachedAtIso === 'string'
          ? parsed.cachedAtIso
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function getBrowserStorage(override?: StorageLike | null): StorageLike | null {
  if (override !== undefined) return override;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function readCookieValue(name: string): string | null {
  try {
    if (typeof document === 'undefined' || !document.cookie) return null;
    const prefix = `${name}=`;
    const parts = document.cookie.split(';');
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        return decodeURIComponent(trimmed.slice(prefix.length));
      }
    }
  } catch {
    return null;
  }
  return null;
}

function writeCookieMarker(name: string, fullName: string, attemptId: string): void {
  try {
    if (typeof document === 'undefined') return;
    const value = encodeURIComponent(JSON.stringify({ attemptId, fullName }));
    document.cookie = `${name}=${value}; path=/; max-age=${60 * 60 * 24 * 60}; SameSite=Lax`;
  } catch {
    // Ignore cookie restrictions in sandboxed contexts
  }
}

function clearCookieMarker(name: string): void {
  try {
    if (typeof document === 'undefined') return;
    document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
  } catch {
    // Ignore
  }
}

export function saveDeviceParticipation(
  summary: QuizAttemptSummary,
  answers: Record<string, AttemptAnswerRecord> = {},
  storageOverride?: StorageLike | null
): void {
  const storage = getBrowserStorage(storageOverride);
  const key = buildDeviceCacheKey(summary.eventId);
  const serialized = serializeParticipationRecord(summary, answers);
  if (storage) {
    try {
      storage.setItem(key, serialized);
    } catch {
      // Retry without answers/photo if quota is tight
      try {
        storage.setItem(
          key,
          serializeParticipationRecord({ ...summary, photoUrl: '' }, {})
        );
      } catch {
        // Fallback to cookie marker below
      }
    }
  }
  if (storageOverride === undefined) {
    writeCookieMarker(
      buildDeviceCookieName(summary.eventId),
      summary.fullName,
      summary.id
    );
  }
}

export function getDeviceParticipation(
  eventId: string,
  storageOverride?: StorageLike | null
): CachedParticipationRecord | null {
  const storage = getBrowserStorage(storageOverride);
  const key = buildDeviceCacheKey(eventId);
  if (storage) {
    try {
      const parsed = parseParticipationRecord(storage.getItem(key), eventId);
      if (parsed) return parsed;
    } catch {
      // Ignore storage access errors
    }
  }

  if (storageOverride === undefined) {
    const cookieVal = readCookieValue(buildDeviceCookieName(eventId));
    if (cookieVal) {
      try {
        const meta = JSON.parse(cookieVal) as { attemptId?: string; fullName?: string };
        if (meta && meta.fullName && meta.attemptId) {
          return {
            version: 1,
            summary: {
              id: meta.attemptId,
              eventId,
              fullName: meta.fullName,
              normalizedName: meta.fullName.trim().toLowerCase(),
              photoUrl: '',
              photoConsent: false,
              language: 'fr',
              status: 'completed',
              score: 0,
              maxPoints: 0,
              correctCount: 0,
              wrongCount: 0,
              totalQuestions: 0,
              percentage: 0,
              durationSeconds: 0,
              startedAtIso: new Date().toISOString(),
            },
            answers: {},
            cachedAtIso: new Date().toISOString(),
          };
        }
      } catch {
        // Ignore malformed cookie
      }
    }
  }
  return null;
}

export function clearDeviceParticipation(
  eventId: string,
  storageOverride?: StorageLike | null
): void {
  const storage = getBrowserStorage(storageOverride);
  if (storage) {
    try {
      storage.removeItem(buildDeviceCacheKey(eventId));
    } catch {
      // Ignore
    }
  }
  if (storageOverride === undefined) {
    clearCookieMarker(buildDeviceCookieName(eventId));
  }
}
