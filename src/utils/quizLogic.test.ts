import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEventTotals,
  computeQuizResults,
  detectImageAssetKind,
  formatClosingDeadline,
  formatDuration,
  formatLeaderboardCsv,
  formatMaskedParticipantLabel,
  getContrastInk,
  getEncouragementTier,
  getUpcomingWednesdayEndIso,
  isEventWindowOpen,
  isLeaderboardPhotoVisible,
  normalizeHexColor,
  normalizeParticipantName,
  parseLocalDateTimeMs,
  reorderQuestionsList,
  resolveSurfaceTokens,
  sanitizeSvgMarkup,
  sortLeaderboardEntries,
  toStatDocId,
  validateParticipantInput,
} from './quizLogic';
import type { LeaderboardEntry } from '../types/quiz';

test('normalizeParticipantName removes accents, trims, and collapses whitespace', () => {
  assert.equal(normalizeParticipantName('  Éléonore   M\'Bappé  '), "eleonore m'bappe");
  assert.equal(normalizeParticipantName('Jean-Luc   Kouassi'), 'jean-luc kouassi');
});

test('toStatDocId builds deterministic Firestore-safe IDs', () => {
  const id = toStatDocId('bible-detective-week-jour-7', 'Élodie Kouamé!');
  assert.equal(id, 'bible-detective-week-jour-7__elodie-kouame');
  assert.match(id, /^[a-zA-Z0-9_-]+$/);
});

test('validateParticipantInput enforces min/max bounds', () => {
  assert.equal(validateParticipantInput(' ', 'fr').valid, false);
  assert.equal(validateParticipantInput('A', 'en').valid, false);
  assert.equal(validateParticipantInput('A'.repeat(81), 'fr').valid, false);
  const ok = validateParticipantInput('  Daniel   Shofela  ', 'fr');
  assert.equal(ok.valid, true);
  assert.equal(ok.trimmed, 'Daniel Shofela');
});

test('computeQuizResults computes score, counts, and percentage accurately', () => {
  const questions = [
    { id: 'q1', points: 10 },
    { id: 'q2', points: 15 },
    { id: 'q3', points: 15 },
  ];
  const answers = {
    q1: {
      questionId: 'q1',
      selectedIndex: 0,
      isCorrect: true,
      pointsEarned: 10,
      correctIndex: 0,
      explanationFr: '',
      explanationEn: '',
      reference: 'Ex 4:1',
    },
    q2: {
      questionId: 'q2',
      selectedIndex: 2,
      isCorrect: false,
      pointsEarned: 0,
      correctIndex: 1,
      explanationFr: '',
      explanationEn: '',
      reference: 'Ruth 2:1',
    },
    q3: {
      questionId: 'q3',
      selectedIndex: 1,
      isCorrect: true,
      pointsEarned: 15,
      correctIndex: 1,
      explanationFr: '',
      explanationEn: '',
      reference: 'Dan 6:10',
    },
  };

  const res = computeQuizResults(questions, answers, 95);
  assert.equal(res.score, 25);
  assert.equal(res.maxPoints, 40);
  assert.equal(res.correctCount, 2);
  assert.equal(res.wrongCount, 1);
  assert.equal(res.percentage, 63);
  assert.equal(res.durationSeconds, 95);
});

test('sortLeaderboardEntries ranks by highest score then shortest time', () => {
  const base: Omit<LeaderboardEntry, 'attemptId' | 'fullName' | 'score' | 'durationSeconds'> = {
    eventId: 'evt',
    publicPhotoUrl: '',
    photoConsent: false,
    maxPoints: 120,
    correctCount: 8,
    totalQuestions: 10,
    percentage: 80,
    completedAtIso: '2026-12-06T12:00:00.000Z',
  };

  const sorted = sortLeaderboardEntries([
    { ...base, attemptId: 'a1', fullName: 'Slow High', score: 100, durationSeconds: 210 },
    { ...base, attemptId: 'a2', fullName: 'Fast High', score: 100, durationSeconds: 115 },
    { ...base, attemptId: 'a3', fullName: 'Top Score', score: 115, durationSeconds: 300 },
  ]);

  assert.deepEqual(
    sorted.map((s) => s.fullName),
    ['Top Score', 'Fast High', 'Slow High']
  );
});

test('formatDuration and formatLeaderboardCsv produce valid formats', () => {
  assert.equal(formatDuration(75), '01:15');
  const csv = formatLeaderboardCsv(
    [
      {
        attemptId: 'a1',
        eventId: 'evt',
        fullName: 'Marie, "Claire"',
        publicPhotoUrl: '',
        photoConsent: true,
        score: 120,
        maxPoints: 120,
        correctCount: 10,
        totalQuestions: 10,
        percentage: 100,
        durationSeconds: 85,
        completedAtIso: '2026-12-06T12:00:00.000Z',
      },
    ],
    'fr'
  );
  assert.match(csv, /"Marie, ""Claire"""/);
  assert.match(csv, /01:25/);
});

test('isEventWindowOpen respects quizActive, registrationsOpen, and schedule', () => {
  const now = Date.parse('2026-12-06T12:00:00Z');
  assert.equal(
    isEventWindowOpen(
      { registrationsOpen: true, quizActive: true, openAt: '', closeAt: '' },
      now
    ).allowed,
    true
  );
  assert.equal(
    isEventWindowOpen(
      { registrationsOpen: false, quizActive: true, openAt: '', closeAt: '' },
      now
    ).allowed,
    false
  );
  assert.equal(
    isEventWindowOpen(
      {
        registrationsOpen: true,
        quizActive: true,
        openAt: '2026-12-07T00:00:00Z',
        closeAt: '',
      },
      now
    ).allowed,
    false
  );
});

test('getEncouragementTier returns respectful tiers across score ranges', () => {
  assert.equal(getEncouragementTier(95, 'fr').tier, 'master');
  assert.equal(getEncouragementTier(75, 'en').tier, 'strong');
  assert.equal(getEncouragementTier(50, 'fr').tier, 'steady');
  assert.equal(getEncouragementTier(20, 'en').tier, 'growing');
});

test('reorderQuestionsList and computeEventTotals update order and points', () => {
  const items = [
    { id: '1', order: 1, published: true, points: 10 },
    { id: '2', order: 2, published: false, points: 20 },
    { id: '3', order: 3, published: true, points: 15 },
  ];
  const reordered = reorderQuestionsList(items, 2, 'up');
  assert.deepEqual(
    reordered.map((i) => `${i.id}:${i.order}`),
    ['1:1', '3:2', '2:3']
  );
  assert.deepEqual(computeEventTotals(items), {
    questionCount: 2,
    totalPossiblePoints: 25,
  });
});

test('normalizeHexColor validates 6-digit hex, expands 3-digit shorthand, and falls back safely', () => {
  assert.equal(normalizeHexColor('#a1b2c3', '#B50912'), '#A1B2C3');
  assert.equal(normalizeHexColor(' #f0a ', '#B50912'), '#FF00AA');
  assert.equal(normalizeHexColor('invalid', '#D6A354'), '#D6A354');
  assert.equal(normalizeHexColor('', '#281A15'), '#281A15');
});

test('isLeaderboardPhotoVisible restricts public photos strictly to Top 3 with consent and revealed names', () => {
  assert.equal(isLeaderboardPhotoVisible(1, true, true, 'https://example.com/a.jpg', true), true);
  assert.equal(isLeaderboardPhotoVisible(2, true, true, 'https://example.com/b.jpg', true), true);
  assert.equal(isLeaderboardPhotoVisible(3, true, true, 'https://example.com/c.jpg', true), true);
  assert.equal(isLeaderboardPhotoVisible(4, true, true, 'https://example.com/d.jpg', true), false);
  assert.equal(isLeaderboardPhotoVisible(1, true, false, 'https://example.com/a.jpg', true), false);
  assert.equal(isLeaderboardPhotoVisible(1, false, true, 'https://example.com/a.jpg', true), false);
  assert.equal(isLeaderboardPhotoVisible(1, true, true, 'https://example.com/a.jpg', false), false);
  assert.equal(isLeaderboardPhotoVisible(1, true, true, ''), false);
});

test('formatMaskedParticipantLabel masks identities consistently and tags own attempt locally', () => {
  assert.equal(formatMaskedParticipantLabel(1, 'fr', false), 'Participant #01 · Identité masquée');
  assert.equal(formatMaskedParticipantLabel(3, 'fr', true), 'Participation #03 · Vous (masqué au public)');
  assert.equal(formatMaskedParticipantLabel(2, 'en', false), 'Participant #02 · Identity Hidden');
});

test('detectImageAssetKind preserves svg and alpha formats without rasterizing to black JPEG', () => {
  assert.equal(detectImageAssetKind('image/svg+xml', 'logo.svg'), 'svg');
  assert.equal(detectImageAssetKind('', 'church-logo.SVG'), 'svg');
  assert.equal(detectImageAssetKind('image/png', 'crest.png'), 'alpha');
  assert.equal(detectImageAssetKind('image/webp', 'badge.webp'), 'alpha');
  assert.equal(detectImageAssetKind('image/jpeg', 'selfie.jpg'), 'jpeg');
});

test('sanitizeSvgMarkup strips scripts and inline event handlers while keeping vector shapes', () => {
  const dirty = '<svg viewBox="0 0 10 10" onload="alert(1)"><script>alert(2)</script><circle cx="5" cy="5" r="4"/></svg>';
  const clean = sanitizeSvgMarkup(dirty);
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('onload='), false);
  assert.equal(clean.includes('<circle cx="5" cy="5" r="4"/>'), true);
});

test('getContrastInk and resolveSurfaceTokens guarantee legible contrast on light and dark themes', () => {
  assert.equal(getContrastInk('#B50912'), '#FFFDF9');
  assert.equal(getContrastInk('#FFE5DB'), '#1A110E');

  const lightTheme = resolveSurfaceTokens({
    primaryColor: '#B50912',
    secondaryColor: '#FFE2D6',
    darkBgColor: '#FFE5DB',
    goldColor: '#D6A354',
    ivoryColor: '#030303',
  });
  assert.equal(lightTheme.onRed, '#FFFDF9');
  assert.equal(lightTheme.cardBg, '#FFFDF9');
  assert.equal(lightTheme.cardInk, '#1A110E');

  const darkTheme = resolveSurfaceTokens({
    primaryColor: '#B50912',
    secondaryColor: '#4A3025',
    darkBgColor: '#281A15',
    goldColor: '#D6A354',
    ivoryColor: '#F3E9D9',
  });
  assert.equal(darkTheme.onRed, '#FFFDF9');
  assert.equal(darkTheme.cardBg, '#F3E9D9');
  assert.equal(darkTheme.cardInk, '#281A15');
});

test('isEventWindowOpen closes automatically at closeAt when closeOnEndDate is enabled', () => {
  const beforeClose = parseLocalDateTimeMs('2026-12-09T23:58');
  const atClose = parseLocalDateTimeMs('2026-12-09T23:59');
  const afterClose = parseLocalDateTimeMs('2026-12-10T00:05');

  assert.equal(
    isEventWindowOpen(
      {
        registrationsOpen: true,
        quizActive: true,
        openAt: '',
        closeAt: '2026-12-09T23:59',
        closeOnEndDate: true,
      },
      beforeClose
    ).allowed,
    true
  );

  const closedAtEnd = isEventWindowOpen(
    {
      registrationsOpen: true,
      quizActive: true,
      openAt: '',
      closeAt: '2026-12-09T23:59',
      closeOnEndDate: true,
    },
    atClose
  );
  assert.equal(closedAtEnd.allowed, false);
  assert.equal(closedAtEnd.closedByEndDate, true);

  assert.equal(
    isEventWindowOpen(
      {
        registrationsOpen: true,
        quizActive: true,
        openAt: '',
        closeAt: '2026-12-09T23:59',
        closeOnEndDate: false,
      },
      afterClose
    ).allowed,
    true
  );
});

test('formatClosingDeadline and getUpcomingWednesdayEndIso format Wednesday 23:59 accurately', () => {
  assert.equal(formatClosingDeadline('2026-12-09T23:59', 'fr', 'short'), 'mercredi à 23h59');
  assert.match(formatClosingDeadline('2026-12-09T23:59', 'fr', 'full'), /mercredi.*23h59/i);
  assert.match(formatClosingDeadline('2026-12-09T23:59', 'en', 'short'), /Wednesday.*11:59/i);

  const wed = getUpcomingWednesdayEndIso(new Date(2026, 11, 6, 14, 0)); // Sunday Dec 6, 2026
  assert.equal(wed, '2026-12-09T23:59');
});




