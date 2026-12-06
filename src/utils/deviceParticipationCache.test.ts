import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDeviceCacheKey,
  clearDeviceParticipation,
  getDeviceParticipation,
  parseParticipationRecord,
  saveDeviceParticipation,
  type StorageLike,
} from './deviceParticipationCache';
import type { AttemptAnswerRecord, QuizAttemptSummary } from '../types/quiz';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
  };
}

const sampleSummary: QuizAttemptSummary = {
  id: 'att_12345',
  eventId: 'bible-detective-week-jour-7',
  fullName: 'Grace Mensah',
  normalizedName: 'grace mensah',
  photoUrl: '',
  photoConsent: false,
  language: 'fr',
  status: 'completed',
  score: 95,
  maxPoints: 120,
  correctCount: 8,
  wrongCount: 2,
  totalQuestions: 10,
  percentage: 79,
  durationSeconds: 185,
  startedAtIso: '2026-12-06T20:00:00.000Z',
  finishedAtIso: '2026-12-06T20:03:05.000Z',
};

const sampleAnswers: Record<string, AttemptAnswerRecord> = {
  'bdw-q01': {
    questionId: 'bdw-q01',
    selectedIndex: 0,
    isCorrect: true,
    pointsEarned: 10,
    correctIndex: 0,
    explanationFr: 'Explication FR',
    explanationEn: 'Explanation EN',
    reference: 'Exode 4:1-5',
  },
};

test('saveDeviceParticipation stores completed summary and answers per event and detects repeat access', () => {
  const mem = createMemoryStorage();
  assert.equal(getDeviceParticipation(sampleSummary.eventId, mem), null);

  saveDeviceParticipation(sampleSummary, sampleAnswers, mem);

  const cached = getDeviceParticipation(sampleSummary.eventId, mem);
  assert.ok(cached);
  assert.equal(cached.summary.fullName, 'Grace Mensah');
  assert.equal(cached.summary.score, 95);
  assert.equal(cached.summary.percentage, 79);
  assert.equal(cached.answers['bdw-q01']?.isCorrect, true);

  // Different event ID remains unaffected
  assert.equal(getDeviceParticipation('other-event', mem), null);
});

test('clearDeviceParticipation removes cached participation for an event', () => {
  const mem = createMemoryStorage();
  saveDeviceParticipation(sampleSummary, sampleAnswers, mem);
  assert.ok(getDeviceParticipation(sampleSummary.eventId, mem));

  clearDeviceParticipation(sampleSummary.eventId, mem);
  assert.equal(getDeviceParticipation(sampleSummary.eventId, mem), null);
  assert.equal(mem.getItem(buildDeviceCacheKey(sampleSummary.eventId)), null);
});

test('parseParticipationRecord rejects malformed or mismatched payloads safely', () => {
  assert.equal(parseParticipationRecord('not json'), null);
  assert.equal(
    parseParticipationRecord(
      JSON.stringify({ version: 1, summary: { ...sampleSummary, status: 'in_progress' } })
    ),
    null
  );
  assert.equal(
    parseParticipationRecord(
      JSON.stringify({ version: 1, summary: sampleSummary, answers: {} }),
      'different-event'
    ),
    null
  );
});
