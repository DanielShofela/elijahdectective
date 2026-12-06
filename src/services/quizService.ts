import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type { User } from 'firebase/auth';
import {
  DEFAULT_EVENT,
  DEFAULT_EVENT_ID,
  DEFAULT_QUESTIONS,
} from '../data/defaultEventData';
import { db, handleFirestoreError, OperationType, storage } from '../lib/firebase';
import type {
  AttemptAnswerRecord,
  Language,
  LeaderboardEntry,
  QuestionSolution,
  QuestionWithSolution,
  QuizAttemptSummary,
  QuizEvent,
  QuizQuestion,
} from '../types/quiz';
import {
  computeEventTotals,
  detectImageAssetKind,
  normalizeHexColor,
  normalizeParticipantName,
  sanitizeSvgMarkup,
  sortLeaderboardEntries,
  toStatDocId,
} from '../utils/quizLogic';

export const BOOTSTRAP_ADMIN_EMAIL = 'daniel.shofela01@gmail.com';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function makeClientId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
  return `${prefix}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function parseEventDoc(id: string, data: Record<string, unknown>): QuizEvent {
  return {
    id,
    isPublished: data.isPublished !== undefined ? Boolean(data.isPublished) : DEFAULT_EVENT.isPublished,
    eventName: String(data.eventName ?? DEFAULT_EVENT.eventName),
    programTitleFr: String(data.programTitleFr ?? DEFAULT_EVENT.programTitleFr),
    programTitleEn: String(data.programTitleEn ?? DEFAULT_EVENT.programTitleEn),
    titleFr: String(data.titleFr ?? DEFAULT_EVENT.titleFr),
    titleEn: String(data.titleEn ?? DEFAULT_EVENT.titleEn),
    subtitleFr: String(data.subtitleFr ?? DEFAULT_EVENT.subtitleFr),
    subtitleEn: String(data.subtitleEn ?? DEFAULT_EVENT.subtitleEn),
    taglineFr: String(data.taglineFr ?? DEFAULT_EVENT.taglineFr),
    taglineEn: String(data.taglineEn ?? DEFAULT_EVENT.taglineEn),
    descriptionFr: String(data.descriptionFr ?? DEFAULT_EVENT.descriptionFr),
    descriptionEn: String(data.descriptionEn ?? DEFAULT_EVENT.descriptionEn),
    confirmationMessageFr: String(data.confirmationMessageFr ?? DEFAULT_EVENT.confirmationMessageFr),
    confirmationMessageEn: String(data.confirmationMessageEn ?? DEFAULT_EVENT.confirmationMessageEn),
    primaryColor: normalizeHexColor(
      typeof data.primaryColor === 'string' ? data.primaryColor : undefined,
      DEFAULT_EVENT.primaryColor
    ),
    secondaryColor: normalizeHexColor(
      typeof data.secondaryColor === 'string' ? data.secondaryColor : undefined,
      DEFAULT_EVENT.secondaryColor
    ),
    darkBgColor: normalizeHexColor(
      typeof data.darkBgColor === 'string' ? data.darkBgColor : undefined,
      DEFAULT_EVENT.darkBgColor
    ),
    goldColor: normalizeHexColor(
      typeof data.goldColor === 'string' ? data.goldColor : undefined,
      DEFAULT_EVENT.goldColor
    ),
    ivoryColor: normalizeHexColor(
      typeof data.ivoryColor === 'string' ? data.ivoryColor : undefined,
      DEFAULT_EVENT.ivoryColor
    ),
    churchLogoUrl: typeof data.churchLogoUrl === 'string' ? data.churchLogoUrl : '',
    programLogoUrl: typeof data.programLogoUrl === 'string' ? data.programLogoUrl : '',
    backgroundImageUrl: typeof data.backgroundImageUrl === 'string' ? data.backgroundImageUrl : '',
    heroPosterUrl:
      typeof data.heroPosterUrl === 'string'
        ? data.heroPosterUrl
        : DEFAULT_EVENT.heroPosterUrl,
    openAt: typeof data.openAt === 'string' ? data.openAt : '',
    closeOnEndDate:
      data.closeOnEndDate !== undefined
        ? Boolean(data.closeOnEndDate)
        : DEFAULT_EVENT.closeOnEndDate,
    closeAt:
      typeof data.closeAt === 'string' && data.closeAt.trim().length > 0
        ? data.closeAt
        : data.closeOnEndDate === undefined
          ? DEFAULT_EVENT.closeAt
          : '',
    registrationsOpen:
      data.registrationsOpen !== undefined
        ? Boolean(data.registrationsOpen)
        : DEFAULT_EVENT.registrationsOpen,
    quizActive:
      data.quizActive !== undefined ? Boolean(data.quizActive) : DEFAULT_EVENT.quizActive,
    maxAttemptsPerName: Number(data.maxAttemptsPerName ?? DEFAULT_EVENT.maxAttemptsPerName),
    immediateCorrections:
      data.immediateCorrections !== undefined
        ? Boolean(data.immediateCorrections)
        : DEFAULT_EVENT.immediateCorrections,
    publishCorrections:
      data.publishCorrections !== undefined
        ? Boolean(data.publishCorrections)
        : DEFAULT_EVENT.publishCorrections,
    leaderboardShowPerformance:
      data.leaderboardShowPerformance !== undefined
        ? Boolean(data.leaderboardShowPerformance)
        : DEFAULT_EVENT.leaderboardShowPerformance,
    leaderboardShowNames:
      data.leaderboardShowNames !== undefined ? Boolean(data.leaderboardShowNames) : false,
    leaderboardUnlocked:
      data.leaderboardShowNames !== undefined
        ? Boolean(data.leaderboardShowNames) && Boolean(data.leaderboardUnlocked)
        : false,
    leaderboardPublic:
      data.leaderboardShowPerformance !== undefined
        ? Boolean(data.leaderboardShowPerformance)
        : DEFAULT_EVENT.leaderboardShowPerformance,
    leaderboardShowPhotos:
      data.leaderboardShowNames !== undefined && data.leaderboardShowPhotos !== undefined
        ? Boolean(data.leaderboardShowPhotos)
        : false,
    leaderboardShowScores:
      data.leaderboardShowScores !== undefined
        ? Boolean(data.leaderboardShowScores)
        : DEFAULT_EVENT.leaderboardShowScores,
    leaderboardShowTimes:
      data.leaderboardShowTimes !== undefined
        ? Boolean(data.leaderboardShowTimes)
        : DEFAULT_EVENT.leaderboardShowTimes,
    timerEnabled:
      data.timerEnabled !== undefined ? Boolean(data.timerEnabled) : DEFAULT_EVENT.timerEnabled,
    timerMode: data.timerMode === 'per_question' ? 'per_question' : 'total',
    timerDurationSeconds: Number(data.timerDurationSeconds ?? DEFAULT_EVENT.timerDurationSeconds),
    autoAdvanceSeconds: Number(data.autoAdvanceSeconds ?? DEFAULT_EVENT.autoAdvanceSeconds),
    questionCount: Number(data.questionCount ?? DEFAULT_EVENT.questionCount),
    totalPossiblePoints: Number(data.totalPossiblePoints ?? DEFAULT_EVENT.totalPossiblePoints),
  };
}

export function buildEventFirestorePayload(
  event: QuizEvent,
  overrideTotals?: { questionCount: number; totalPossiblePoints: number }
): Record<string, unknown> {
  const safeMin2 = (val: string | undefined, fallback: string, max: number) => {
    const trimmed = (val ?? '').trim();
    return (trimmed.length >= 2 ? trimmed : fallback).slice(0, max);
  };
  return {
    id: event.id,
    isPublished: Boolean(event.isPublished),
    eventName: safeMin2(event.eventName, DEFAULT_EVENT.eventName, 140),
    programTitleFr: (event.programTitleFr ?? '').trim().slice(0, 120),
    programTitleEn: (event.programTitleEn ?? '').trim().slice(0, 120),
    titleFr: safeMin2(event.titleFr, DEFAULT_EVENT.titleFr, 140),
    titleEn: safeMin2(event.titleEn, DEFAULT_EVENT.titleEn, 140),
    subtitleFr: (event.subtitleFr ?? '').trim().slice(0, 200),
    subtitleEn: (event.subtitleEn ?? '').trim().slice(0, 200),
    taglineFr: (event.taglineFr ?? '').trim().slice(0, 240),
    taglineEn: (event.taglineEn ?? '').trim().slice(0, 240),
    descriptionFr: (event.descriptionFr ?? '').trim().slice(0, 1200),
    descriptionEn: (event.descriptionEn ?? '').trim().slice(0, 1200),
    confirmationMessageFr: (event.confirmationMessageFr ?? '').trim().slice(0, 500),
    confirmationMessageEn: (event.confirmationMessageEn ?? '').trim().slice(0, 500),
    primaryColor: normalizeHexColor(event.primaryColor, DEFAULT_EVENT.primaryColor),
    secondaryColor: normalizeHexColor(event.secondaryColor, DEFAULT_EVENT.secondaryColor),
    darkBgColor: normalizeHexColor(event.darkBgColor, DEFAULT_EVENT.darkBgColor),
    goldColor: normalizeHexColor(event.goldColor, DEFAULT_EVENT.goldColor),
    ivoryColor: normalizeHexColor(event.ivoryColor, DEFAULT_EVENT.ivoryColor),
    churchLogoUrl: (event.churchLogoUrl || '').slice(0, 400000),
    programLogoUrl: (event.programLogoUrl || '').slice(0, 400000),
    backgroundImageUrl: (event.backgroundImageUrl || '').slice(0, 400000),
    heroPosterUrl: (event.heroPosterUrl || '').slice(0, 400000),
    openAt: (event.openAt || '').slice(0, 40),
    closeAt: (event.closeAt || '').slice(0, 40),
    closeOnEndDate: Boolean(event.closeOnEndDate),
    registrationsOpen: Boolean(event.registrationsOpen),
    quizActive: Boolean(event.quizActive),
    maxAttemptsPerName: Math.max(1, Math.min(50, Math.round(event.maxAttemptsPerName || 1))),
    immediateCorrections: Boolean(event.immediateCorrections),
    publishCorrections: Boolean(event.publishCorrections),
    leaderboardPublic: Boolean(event.leaderboardShowPerformance),
    leaderboardUnlocked: Boolean(event.leaderboardShowNames),
    leaderboardShowPerformance: Boolean(event.leaderboardShowPerformance),
    leaderboardShowNames: Boolean(event.leaderboardShowNames),
    leaderboardShowPhotos: Boolean(event.leaderboardShowPhotos),
    leaderboardShowScores: Boolean(event.leaderboardShowScores),
    leaderboardShowTimes: Boolean(event.leaderboardShowTimes),
    timerEnabled: Boolean(event.timerEnabled),
    timerMode: event.timerMode === 'per_question' ? 'per_question' : 'total',
    timerDurationSeconds: Math.max(
      5,
      Math.min(7200, Math.round(event.timerDurationSeconds || 420))
    ),
    autoAdvanceSeconds: Math.max(0, Math.min(30, Math.round(event.autoAdvanceSeconds || 0))),
    questionCount: Math.max(
      0,
      Math.min(200, Math.round(overrideTotals?.questionCount ?? event.questionCount ?? 0))
    ),
    totalPossiblePoints: Math.max(
      0,
      Math.min(
        100000,
        Math.round(overrideTotals?.totalPossiblePoints ?? event.totalPossiblePoints ?? 0)
      )
    ),
    updatedAt: serverTimestamp(),
  };
}

export async function fetchEventConfig(
  eventId: string = DEFAULT_EVENT_ID
): Promise<{ event: QuizEvent; isSeededInDb: boolean }> {
  const path = `events/${eventId}`;
  try {
    const snap = await getDoc(doc(db, 'events', eventId));
    if (!snap.exists()) {
      return { event: DEFAULT_EVENT, isSeededInDb: false };
    }
    return {
      isSeededInDb: true,
      event: parseEventDoc(snap.id, snap.data()),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToEventConfig(
  eventId: string,
  onChange: (payload: { event: QuizEvent; isSeededInDb: boolean }) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const docRef = doc(db, 'events', eventId);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onChange({ event: DEFAULT_EVENT, isSeededInDb: false });
      } else {
        onChange({ event: parseEventDoc(snap.id, snap.data()), isSeededInDb: true });
      }
    },
    (error) => {
      console.error('Event snapshot listener error:', error);
      onError?.(error);
    }
  );
}

export async function fetchPublicQuestions(
  eventId: string,
  isSeededInDb: boolean
): Promise<QuizQuestion[]> {
  if (!isSeededInDb) {
    return DEFAULT_QUESTIONS.filter((q) => q.published).map(
      ({ correctIndex: _c, explanationFr: _ef, explanationEn: _ee, reference: _r, ...pub }) => pub
    );
  }
  const path = 'questions';
  try {
    const q = query(
      collection(db, 'questions'),
      where('eventId', '==', eventId),
      where('published', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return [];
    }
    const list: QuizQuestion[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        eventId: String(data.eventId),
        order: Number(data.order ?? 0),
        published: Boolean(data.published),
        characterTag: String(data.characterTag ?? ''),
        questionFr: String(data.questionFr ?? ''),
        questionEn: String(data.questionEn ?? ''),
        optionsFr: (data.optionsFr as [string, string, string, string]) ?? ['', '', '', ''],
        optionsEn: (data.optionsEn as [string, string, string, string]) ?? ['', '', '', ''],
        points: Number(data.points ?? 10),
        imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
      };
    });
    return list.sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchQuestionSolution(
  questionId: string,
  isSeededInDb: boolean
): Promise<QuestionSolution> {
  if (!isSeededInDb) {
    const found = DEFAULT_QUESTIONS.find((q) => q.id === questionId);
    if (!found) {
      throw new Error(`Solution not found for question ${questionId}`);
    }
    return {
      eventId: found.eventId,
      questionId: found.id,
      correctIndex: found.correctIndex,
      explanationFr: found.explanationFr,
      explanationEn: found.explanationEn,
      reference: found.reference,
    };
  }
  const path = `questionSolutions/${questionId}`;
  try {
    const snap = await getDoc(doc(db, 'questionSolutions', questionId));
    if (!snap.exists()) {
      const fallback = DEFAULT_QUESTIONS.find((q) => q.id === questionId);
      if (fallback) {
        return {
          eventId: fallback.eventId,
          questionId: fallback.id,
          correctIndex: fallback.correctIndex,
          explanationFr: fallback.explanationFr,
          explanationEn: fallback.explanationEn,
          reference: fallback.reference,
        };
      }
      throw new Error(`Solution missing for ${questionId}`);
    }
    const data = snap.data();
    return {
      eventId: String(data.eventId),
      questionId: String(data.questionId),
      correctIndex: Number(data.correctIndex),
      explanationFr: String(data.explanationFr ?? ''),
      explanationEn: String(data.explanationEn ?? ''),
      reference: String(data.reference ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkParticipantEligibility(
  eventId: string,
  fullName: string,
  maxAttemptsPerName: number
): Promise<{ allowed: boolean; currentCount: number }> {
  const statId = toStatDocId(eventId, fullName);
  const path = `participantStats/${statId}`;
  try {
    const snap = await getDoc(doc(db, 'participantStats', statId));
    if (!snap.exists()) {
      return { allowed: true, currentCount: 0 };
    }
    const currentCount = Number(snap.data().attemptCount ?? 0);
    return {
      allowed: currentCount < maxAttemptsPerName,
      currentCount,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function startQuizAttempt(params: {
  eventId: string;
  fullName: string;
  photoUrl: string;
  photoConsent: boolean;
  language: Language;
  maxPoints: number;
  totalQuestions: number;
}): Promise<string> {
  const attemptId = makeClientId('att');
  const normalizedName = normalizeParticipantName(params.fullName);
  const statId = toStatDocId(params.eventId, params.fullName);

  const statRef = doc(db, 'participantStats', statId);
  const attemptRef = doc(db, 'attempts', attemptId);

  try {
    const existingStat = await getDoc(statRef);
    const batch = writeBatch(db);

    if (existingStat.exists()) {
      const nextCount = Number(existingStat.data().attemptCount ?? 0) + 1;
      batch.set(statRef, {
        eventId: params.eventId,
        normalizedName,
        attemptCount: nextCount,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(statRef, {
        eventId: params.eventId,
        normalizedName,
        attemptCount: 1,
        updatedAt: serverTimestamp(),
      });
    }

    const attemptPayload: Record<string, unknown> = {
      eventId: params.eventId,
      fullName: params.fullName.trim().slice(0, 80),
      normalizedName: normalizedName.slice(0, 100),
      photoConsent: Boolean(params.photoConsent),
      language: params.language,
      status: 'in_progress',
      score: 0,
      maxPoints: params.maxPoints,
      correctCount: 0,
      wrongCount: 0,
      totalQuestions: params.totalQuestions,
      percentage: 0,
      durationSeconds: 0,
      startedAt: serverTimestamp(),
    };
    if (params.photoUrl) {
      attemptPayload.photoUrl = params.photoUrl.slice(0, 300000);
    }

    batch.set(attemptRef, attemptPayload);
    await batch.commit();
    return attemptId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `attempts/${attemptId}`);
  }
}

export async function recordQuestionAnswer(
  attemptId: string,
  answer: {
    questionId: string;
    selectedIndex: number;
    isCorrect: boolean;
    pointsEarned: number;
  }
): Promise<void> {
  const path = `attempts/${attemptId}/answers/${answer.questionId}`;
  try {
    await setDoc(doc(db, 'attempts', attemptId, 'answers', answer.questionId), {
      questionId: answer.questionId,
      selectedIndex: answer.selectedIndex,
      isCorrect: answer.isCorrect,
      pointsEarned: answer.pointsEarned,
      answeredAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function completeQuizAttempt(params: {
  attemptId: string;
  eventId: string;
  fullName: string;
  photoUrl: string;
  photoConsent: boolean;
  score: number;
  maxPoints: number;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  percentage: number;
  durationSeconds: number;
}): Promise<void> {
  const attemptRef = doc(db, 'attempts', params.attemptId);
  const leaderboardRef = doc(db, 'leaderboard', params.attemptId);
  const scoreboardRef = doc(db, 'scoreboard', params.attemptId);

  try {
    const batch = writeBatch(db);
    batch.update(attemptRef, {
      status: 'completed',
      score: params.score,
      correctCount: params.correctCount,
      wrongCount: params.wrongCount,
      percentage: params.percentage,
      durationSeconds: params.durationSeconds,
      finishedAt: serverTimestamp(),
    });

    const publicPhotoUrl =
      params.photoConsent && params.photoUrl ? params.photoUrl.slice(0, 300000) : '';

    batch.set(leaderboardRef, {
      eventId: params.eventId,
      attemptId: params.attemptId,
      fullName: params.fullName.trim().slice(0, 80),
      publicPhotoUrl,
      photoConsent: Boolean(params.photoConsent),
      score: params.score,
      maxPoints: params.maxPoints,
      correctCount: params.correctCount,
      totalQuestions: params.totalQuestions,
      percentage: params.percentage,
      durationSeconds: params.durationSeconds,
      completedAt: serverTimestamp(),
    });

    batch.set(scoreboardRef, {
      eventId: params.eventId,
      attemptId: params.attemptId,
      score: params.score,
      maxPoints: params.maxPoints,
      correctCount: params.correctCount,
      totalQuestions: params.totalQuestions,
      percentage: params.percentage,
      durationSeconds: params.durationSeconds,
      completedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `attempts/${params.attemptId}`);
  }
}

export async function fetchPublicLeaderboard(
  eventId: string,
  options: { includeIdentities: boolean } = { includeIdentities: false }
): Promise<LeaderboardEntry[]> {
  const collectionName = options.includeIdentities ? 'leaderboard' : 'scoreboard';
  try {
    const q = query(
      collection(db, collectionName),
      where('eventId', '==', eventId),
      limit(200)
    );
    const snap = await getDocs(q);
    const entries: LeaderboardEntry[] = snap.docs.map((d) => {
      const data = d.data();
      if (!options.includeIdentities) {
        return {
          attemptId: d.id,
          eventId: String(data.eventId),
          fullName: '',
          publicPhotoUrl: '',
          photoConsent: false,
          score: Number(data.score ?? 0),
          maxPoints: Number(data.maxPoints ?? 0),
          correctCount: Number(data.correctCount ?? 0),
          totalQuestions: Number(data.totalQuestions ?? 0),
          percentage: Number(data.percentage ?? 0),
          durationSeconds: Number(data.durationSeconds ?? 0),
          completedAtIso: tsToIso(data.completedAt),
          isAnonymous: true,
        };
      }
      const consent = Boolean(data.photoConsent);
      return {
        attemptId: d.id,
        eventId: String(data.eventId),
        fullName: String(data.fullName ?? ''),
        publicPhotoUrl: consent && data.publicPhotoUrl ? String(data.publicPhotoUrl) : '',
        photoConsent: consent,
        score: Number(data.score ?? 0),
        maxPoints: Number(data.maxPoints ?? 0),
        correctCount: Number(data.correctCount ?? 0),
        totalQuestions: Number(data.totalQuestions ?? 0),
        percentage: Number(data.percentage ?? 0),
        durationSeconds: Number(data.durationSeconds ?? 0),
        completedAtIso: tsToIso(data.completedAt),
        isAnonymous: false,
      };
    });
    return sortLeaderboardEntries(entries);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function syncMissingScoreboardEntries(
  eventId: string,
  attempts: QuizAttemptSummary[]
): Promise<void> {
  const completed = attempts.filter((a) => a.status === 'completed');
  if (completed.length === 0) return;
  try {
    const existingSnap = await getDocs(
      query(collection(db, 'scoreboard'), where('eventId', '==', eventId), limit(250))
    );
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const missing = completed.filter((a) => !existingIds.has(a.id));
    if (missing.length === 0) return;

    for (let i = 0; i < missing.length; i += 400) {
      const batch = writeBatch(db);
      missing.slice(i, i + 400).forEach((a) => {
        batch.set(doc(db, 'scoreboard', a.id), {
          eventId: a.eventId,
          attemptId: a.id,
          score: a.score,
          maxPoints: a.maxPoints,
          correctCount: a.correctCount,
          totalQuestions: Math.max(1, a.totalQuestions),
          percentage: a.percentage,
          durationSeconds: a.durationSeconds,
          completedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (err) {
    console.warn('Scoreboard backfill skipped:', err);
  }
}

export async function fetchAttemptDetails(attemptId: string): Promise<{
  attempt: QuizAttemptSummary | null;
  answers: Record<string, AttemptAnswerRecord>;
}> {
  const path = `attempts/${attemptId}`;
  try {
    const snap = await getDoc(doc(db, 'attempts', attemptId));
    if (!snap.exists()) return { attempt: null, answers: {} };
    const data = snap.data();
    const attempt: QuizAttemptSummary = {
      id: snap.id,
      eventId: String(data.eventId),
      fullName: String(data.fullName ?? ''),
      normalizedName: String(data.normalizedName ?? ''),
      photoUrl: data.photoUrl ? String(data.photoUrl) : '',
      photoConsent: Boolean(data.photoConsent),
      language: (data.language === 'en' ? 'en' : 'fr') as Language,
      status: data.status === 'completed' ? 'completed' : 'in_progress',
      score: Number(data.score ?? 0),
      maxPoints: Number(data.maxPoints ?? 0),
      correctCount: Number(data.correctCount ?? 0),
      wrongCount: Number(data.wrongCount ?? 0),
      totalQuestions: Number(data.totalQuestions ?? 0),
      percentage: Number(data.percentage ?? 0),
      durationSeconds: Number(data.durationSeconds ?? 0),
      startedAtIso: tsToIso(data.startedAt),
      finishedAtIso: data.finishedAt ? tsToIso(data.finishedAt) : undefined,
    };
    const ansSnap = await getDocs(
      query(collection(db, 'attempts', attemptId, 'answers'), limit(200))
    );
    const answers: Record<string, AttemptAnswerRecord> = {};
    ansSnap.docs.forEach((d) => {
      const a = d.data();
      answers[d.id] = {
        questionId: d.id,
        selectedIndex: Number(a.selectedIndex ?? -1),
        isCorrect: Boolean(a.isCorrect),
        pointsEarned: Number(a.pointsEarned ?? 0),
        correctIndex: 0,
        explanationFr: '',
        explanationEn: '',
        reference: '',
      };
    });
    return { attempt, answers };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// === Admin Operations ===

export async function verifyAdminAccess(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if (user.email === BOOTSTRAP_ADMIN_EMAIL) {
    try {
      const adminRef = doc(db, 'admins', user.uid);
      const snap = await getDoc(adminRef);
      if (!snap.exists()) {
        await setDoc(adminRef, {
          uid: user.uid,
          email: user.email,
          displayName: (user.displayName || 'Administrateur').slice(0, 120),
          role: 'super_admin',
          createdAt: serverTimestamp(),
        });
      }
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admins/${user.uid}`);
    }
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function seedDemoDataToFirestore(
  event: QuizEvent,
  questions: QuestionWithSolution[]
): Promise<QuizEvent> {
  try {
    const totals = computeEventTotals(questions);
    const batch = writeBatch(db);
    const eventRef = doc(db, 'events', event.id);
    const sanitizedEvent: QuizEvent = {
      ...event,
      questionCount: totals.questionCount,
      totalPossiblePoints: totals.totalPossiblePoints,
    };

    batch.set(eventRef, buildEventFirestorePayload(sanitizedEvent, totals));

    for (const q of questions) {
      const qRef = doc(db, 'questions', q.id);
      const solRef = doc(db, 'questionSolutions', q.id);
      const qPayload: Record<string, unknown> = {
        eventId: event.id,
        order: Math.max(0, Math.round(q.order)),
        published: Boolean(q.published),
        characterTag: (q.characterTag || '').trim().slice(0, 60),
        questionFr: q.questionFr.trim().slice(0, 600),
        questionEn: q.questionEn.trim().slice(0, 600),
        optionsFr: q.optionsFr.map((o) => o.trim().slice(0, 240)),
        optionsEn: q.optionsEn.map((o) => o.trim().slice(0, 240)),
        points: Math.max(1, Math.min(1000, Math.round(q.points || 10))),
        updatedAt: serverTimestamp(),
      };
      if (q.imageUrl) {
        qPayload.imageUrl = q.imageUrl.slice(0, 400000);
      }
      batch.set(qRef, qPayload);

      batch.set(solRef, {
        eventId: event.id,
        questionId: q.id,
        correctIndex: Math.max(0, Math.min(3, Math.round(q.correctIndex || 0))),
        explanationFr: (q.explanationFr || '').trim().slice(0, 1000),
        explanationEn: (q.explanationEn || '').trim().slice(0, 1000),
        reference: (q.reference || '').trim().slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return sanitizedEvent;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `events/${event.id}`);
  }
}

export async function saveEventConfig(event: QuizEvent): Promise<QuizEvent> {
  const path = `events/${event.id}`;
  try {
    const payload = buildEventFirestorePayload(event);
    await setDoc(doc(db, 'events', event.id), payload);
    return {
      ...event,
      primaryColor: String(payload.primaryColor),
      secondaryColor: String(payload.secondaryColor),
      darkBgColor: String(payload.darkBgColor),
      goldColor: String(payload.goldColor),
      ivoryColor: String(payload.ivoryColor),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllQuestionsForAdmin(
  eventId: string,
  isSeededInDb: boolean
): Promise<QuestionWithSolution[]> {
  if (!isSeededInDb) {
    return DEFAULT_QUESTIONS;
  }
  const path = 'questions';
  try {
    const qSnap = await getDocs(
      query(collection(db, 'questions'), where('eventId', '==', eventId), limit(200))
    );
    const solSnap = await getDocs(
      query(collection(db, 'questionSolutions'), where('eventId', '==', eventId), limit(200))
    );
    const solMap = new Map<string, QuestionSolution>();
    solSnap.docs.forEach((d) => {
      const s = d.data();
      solMap.set(d.id, {
        eventId: String(s.eventId),
        questionId: String(s.questionId),
        correctIndex: Number(s.correctIndex ?? 0),
        explanationFr: String(s.explanationFr ?? ''),
        explanationEn: String(s.explanationEn ?? ''),
        reference: String(s.reference ?? ''),
      });
    });

    const merged: QuestionWithSolution[] = qSnap.docs.map((d) => {
      const data = d.data();
      const sol = solMap.get(d.id);
      return {
        id: d.id,
        eventId: String(data.eventId),
        order: Number(data.order ?? 0),
        published: Boolean(data.published),
        characterTag: String(data.characterTag ?? ''),
        questionFr: String(data.questionFr ?? ''),
        questionEn: String(data.questionEn ?? ''),
        optionsFr: (data.optionsFr as [string, string, string, string]) ?? ['', '', '', ''],
        optionsEn: (data.optionsEn as [string, string, string, string]) ?? ['', '', '', ''],
        points: Number(data.points ?? 10),
        imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
        correctIndex: sol?.correctIndex ?? 0,
        explanationFr: sol?.explanationFr ?? '',
        explanationEn: sol?.explanationEn ?? '',
        reference: sol?.reference ?? '',
      };
    });

    return merged.sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveQuestionWithSolution(
  question: QuestionWithSolution,
  allQuestionsAfterSave: QuestionWithSolution[],
  currentEvent: QuizEvent
): Promise<void> {
  const path = `questions/${question.id}`;
  try {
    const batch = writeBatch(db);
    const qPayload: Record<string, unknown> = {
      eventId: question.eventId,
      order: Math.max(0, Math.round(question.order)),
      published: Boolean(question.published),
      characterTag: (question.characterTag || '').trim().slice(0, 60),
      questionFr: question.questionFr.trim().slice(0, 600),
      questionEn: question.questionEn.trim().slice(0, 600),
      optionsFr: question.optionsFr.map((o) => o.trim().slice(0, 240)),
      optionsEn: question.optionsEn.map((o) => o.trim().slice(0, 240)),
      points: Math.max(1, Math.min(1000, Math.round(question.points))),
      updatedAt: serverTimestamp(),
    };
    if (question.imageUrl) {
      qPayload.imageUrl = question.imageUrl.slice(0, 400000);
    }
    batch.set(doc(db, 'questions', question.id), qPayload);
    batch.set(doc(db, 'questionSolutions', question.id), {
      eventId: question.eventId,
      questionId: question.id,
      correctIndex: Math.max(0, Math.min(3, Math.round(question.correctIndex))),
      explanationFr: (question.explanationFr || '').trim().slice(0, 1000),
      explanationEn: (question.explanationEn || '').trim().slice(0, 1000),
      reference: (question.reference || '').trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });

    const totals = computeEventTotals(allQuestionsAfterSave);
    batch.set(
      doc(db, 'events', currentEvent.id),
      buildEventFirestorePayload(currentEvent, totals)
    );

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteQuestionAndSolution(
  questionId: string,
  remainingQuestions: QuestionWithSolution[],
  currentEvent: QuizEvent
): Promise<void> {
  const path = `questions/${questionId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'questions', questionId));
    batch.delete(doc(db, 'questionSolutions', questionId));

    const totals = computeEventTotals(remainingQuestions);
    batch.set(
      doc(db, 'events', currentEvent.id),
      buildEventFirestorePayload(currentEvent, totals)
    );

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function reorderQuestionsInDb(
  questions: QuestionWithSolution[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const q of questions) {
      batch.update(doc(db, 'questions', q.id), {
        order: q.order,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'questions');
  }
}

export async function fetchAllAttemptsForAdmin(
  eventId: string
): Promise<QuizAttemptSummary[]> {
  const path = 'attempts';
  try {
    const q = query(
      collection(db, 'attempts'),
      where('eventId', '==', eventId),
      orderBy('startedAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        eventId: String(data.eventId),
        fullName: String(data.fullName ?? ''),
        normalizedName: String(data.normalizedName ?? ''),
        photoUrl: data.photoUrl ? String(data.photoUrl) : '',
        photoConsent: Boolean(data.photoConsent),
        language: (data.language === 'en' ? 'en' : 'fr') as Language,
        status: data.status === 'completed' ? 'completed' : 'in_progress',
        score: Number(data.score ?? 0),
        maxPoints: Number(data.maxPoints ?? 0),
        correctCount: Number(data.correctCount ?? 0),
        wrongCount: Number(data.wrongCount ?? 0),
        totalQuestions: Number(data.totalQuestions ?? 0),
        percentage: Number(data.percentage ?? 0),
        durationSeconds: Number(data.durationSeconds ?? 0),
        startedAtIso: tsToIso(data.startedAt),
        finishedAtIso: data.finishedAt ? tsToIso(data.finishedAt) : undefined,
      };
    });
  } catch (error) {
    // Fallback without composite index if needed
    try {
      const fallbackQ = query(
        collection(db, 'attempts'),
        where('eventId', '==', eventId),
        limit(200)
      );
      const snap = await getDocs(fallbackQ);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            eventId: String(data.eventId),
            fullName: String(data.fullName ?? ''),
            normalizedName: String(data.normalizedName ?? ''),
            photoUrl: data.photoUrl ? String(data.photoUrl) : '',
            photoConsent: Boolean(data.photoConsent),
            language: (data.language === 'en' ? 'en' : 'fr') as Language,
            status: (data.status === 'completed' ? 'completed' : 'in_progress') as
              | 'completed'
              | 'in_progress',
            score: Number(data.score ?? 0),
            maxPoints: Number(data.maxPoints ?? 0),
            correctCount: Number(data.correctCount ?? 0),
            wrongCount: Number(data.wrongCount ?? 0),
            totalQuestions: Number(data.totalQuestions ?? 0),
            percentage: Number(data.percentage ?? 0),
            durationSeconds: Number(data.durationSeconds ?? 0),
            startedAtIso: tsToIso(data.startedAt),
            finishedAtIso: data.finishedAt ? tsToIso(data.finishedAt) : undefined,
          };
        })
        .sort((a, b) => b.startedAtIso.localeCompare(a.startedAtIso));
    } catch (innerError) {
      handleFirestoreError(innerError || error, OperationType.LIST, path);
    }
  }
}

export async function deleteAttemptAndLeaderboard(attemptId: string): Promise<void> {
  try {
    const ansSnap = await getDocs(
      query(collection(db, 'attempts', attemptId, 'answers'), limit(250))
    );
    const batch = writeBatch(db);
    ansSnap.docs.forEach((ansDoc) => batch.delete(ansDoc.ref));
    batch.delete(doc(db, 'attempts', attemptId));
    batch.delete(doc(db, 'leaderboard', attemptId));
    batch.delete(doc(db, 'scoreboard', attemptId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `attempts/${attemptId}`);
  }
}

export async function resetParticipantStat(
  eventId: string,
  fullName: string
): Promise<void> {
  const statId = toStatDocId(eventId, fullName);
  try {
    await deleteDoc(doc(db, 'participantStats', statId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `participantStats/${statId}`);
  }
}

export async function deleteAllEventParticipations(eventId: string): Promise<void> {
  try {
    const [attSnap, lbSnap, sbSnap, statSnap] = await Promise.all([
      getDocs(query(collection(db, 'attempts'), where('eventId', '==', eventId), limit(400))),
      getDocs(query(collection(db, 'leaderboard'), where('eventId', '==', eventId), limit(400))),
      getDocs(query(collection(db, 'scoreboard'), where('eventId', '==', eventId), limit(400))),
      getDocs(
        query(collection(db, 'participantStats'), where('eventId', '==', eventId), limit(400))
      ),
    ]);

    const refs: ReturnType<typeof doc>[] = [];
    for (const attDoc of attSnap.docs) {
      const ansSnap = await getDocs(
        query(collection(db, 'attempts', attDoc.id, 'answers'), limit(200))
      );
      ansSnap.docs.forEach((a) => refs.push(a.ref));
      refs.push(attDoc.ref);
    }
    lbSnap.docs.forEach((d) => refs.push(d.ref));
    sbSnap.docs.forEach((d) => refs.push(d.ref));
    statSnap.docs.forEach((d) => refs.push(d.ref));

    for (let i = 0; i < refs.length; i += 400) {
      const batch = writeBatch(db);
      refs.slice(i, i + 400).forEach((r) => batch.delete(r));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `attempts/${eventId}`);
  }
}

// === Media Compression & Firebase Storage Upload (preserving SVG & alpha transparency) ===

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function compressImageToDataUrl(
  file: File,
  maxDimension: number = 480,
  quality: number = 0.78,
  outputMime: 'image/jpeg' | 'image/webp' | 'image/png' = 'image/jpeg'
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format image non pris en charge.'));
      img.onload = () => {
        const naturalW = img.naturalWidth || img.width || maxDimension;
        const naturalH = img.naturalHeight || img.height || maxDimension;
        const scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
        const width = Math.max(1, Math.round(naturalW * scale));
        const height = Math.max(1, Math.round(naturalH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL(outputMime, quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadAssetWithFallback(
  file: File,
  folder: string,
  maxDimension: number = 640
): Promise<string> {
  const assetKind = detectImageAssetKind(file.type, file.name);

  // Preserve vector SVG natively with transparent background (never rasterize to opaque JPEG)
  if (assetKind === 'svg') {
    const rawText = await file.text();
    const cleanSvg = sanitizeSvgMarkup(rawText);
    if (!cleanSvg.toLowerCase().includes('<svg')) {
      throw new Error('Le fichier SVG semble invalide ou vide.');
    }
    const svgBlob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
    const svgDataUrl = `data:image/svg+xml;base64,${utf8ToBase64(cleanSvg)}`;

    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48);
      const storageRef = ref(storage, `${folder}/${Date.now()}_${safeName}`);
      const uploadPromise = uploadBytes(storageRef, svgBlob, {
        contentType: 'image/svg+xml',
      }).then((snap) => getDownloadURL(snap.ref));
      const timeoutPromise = new Promise<string>((_, reject) =>
        setTimeout(() => reject(new Error('Storage timeout')), 3500)
      );
      return await Promise.race([uploadPromise, timeoutPromise]);
    } catch {
      if (svgDataUrl.length <= 280000) {
        return svgDataUrl;
      }
      // If an SVG contains huge embedded bitmaps, fall back to transparent WebP (never black JPEG)
      const webpFallback = await compressImageToDataUrl(file, maxDimension, 0.85, 'image/webp');
      if (webpFallback.length <= 280000) {
        return webpFallback;
      }
      return compressImageToDataUrl(file, 360, 0.72, 'image/webp');
    }
  }

  // Preserve alpha channel for PNG / WebP / GIF logos using transparent WebP
  const targetMime: 'image/webp' | 'image/jpeg' =
    assetKind === 'alpha' ? 'image/webp' : 'image/jpeg';
  const ext = targetMime === 'image/webp' ? 'webp' : 'jpg';
  const compressedDataUrl = await compressImageToDataUrl(
    file,
    maxDimension,
    targetMime === 'image/webp' ? 0.85 : 0.8,
    targetMime
  );

  // Attempt Firebase Storage upload first (with a short 3.5s race so UI never hangs)
  try {
    const res = await fetch(compressedDataUrl);
    const blob = await res.blob();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48);
    const storageRef = ref(storage, `${folder}/${Date.now()}_${safeName}.${ext}`);

    const uploadPromise = uploadBytes(storageRef, blob, {
      contentType: targetMime,
    }).then((snap) => getDownloadURL(snap.ref));

    const timeoutPromise = new Promise<string>((_, reject) =>
      setTimeout(() => reject(new Error('Storage timeout')), 3500)
    );

    const downloadUrl = await Promise.race([uploadPromise, timeoutPromise]);
    return downloadUrl;
  } catch {
    if (compressedDataUrl.length <= 250000) {
      return compressedDataUrl;
    }
    const medium = await compressImageToDataUrl(
      file,
      Math.min(420, maxDimension),
      0.68,
      targetMime
    );
    if (medium.length <= 250000) {
      return medium;
    }
    return compressImageToDataUrl(file, 280, 0.58, targetMime);
  }
}

