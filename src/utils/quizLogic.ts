import type {
  AttemptAnswerRecord,
  Language,
  LeaderboardEntry,
  QuestionWithSolution,
  QuizEvent,
  QuizQuestion,
} from '../types/quiz';

export function normalizeParticipantName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function toStatDocId(eventId: string, fullName: string): string {
  const cleanEvent = eventId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50);
  const slug = normalizeParticipantName(fullName)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${cleanEvent}__${slug || 'participant'}`;
}

export function validateParticipantInput(
  fullName: string,
  lang: Language
): { valid: boolean; error?: string; trimmed: string } {
  const trimmed = fullName.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2) {
    return {
      valid: false,
      trimmed,
      error:
        lang === 'fr'
          ? 'Veuillez saisir votre nom et prénom (au moins 2 caractères).'
          : 'Please enter your full name (at least 2 characters).',
    };
  }
  if (trimmed.length > 80) {
    return {
      valid: false,
      trimmed,
      error:
        lang === 'fr'
          ? 'Le nom ne doit pas dépasser 80 caractères.'
          : 'Full name cannot exceed 80 characters.',
    };
  }
  return { valid: true, trimmed };
}

export interface ComputedResults {
  score: number;
  maxPoints: number;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  percentage: number;
  durationSeconds: number;
}

export function computeQuizResults(
  questions: Pick<QuizQuestion, 'id' | 'points'>[],
  answersMap: Record<string, AttemptAnswerRecord>,
  durationSeconds: number
): ComputedResults {
  let score = 0;
  let maxPoints = 0;
  let correctCount = 0;
  let wrongCount = 0;

  for (const q of questions) {
    maxPoints += q.points;
    const ans = answersMap[q.id];
    if (ans && ans.isCorrect) {
      score += q.points;
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  }

  const totalQuestions = questions.length;
  const percentage = maxPoints > 0 ? Math.round((score / maxPoints) * 100) : 0;

  return {
    score,
    maxPoints,
    correctCount,
    wrongCount,
    totalQuestions,
    percentage,
    durationSeconds: Math.max(0, Math.round(durationSeconds)),
  };
}

export interface EncouragementMessage {
  tier: 'master' | 'strong' | 'steady' | 'growing';
  title: string;
  body: string;
  verse: string;
}

export function getEncouragementTier(
  percentage: number,
  lang: Language
): EncouragementMessage {
  if (percentage >= 90) {
    return lang === 'fr'
      ? {
          tier: 'master',
          title: 'Détective Biblique d’Élite',
          body: 'Remarquable maîtrise des six figures de la semaine ! Ton attention aux Écritures et ta mémoire des détails honorent ce défi.',
          verse: '2 Timothée 2:15',
        }
      : {
          tier: 'master',
          title: 'Master Bible Detective',
          body: 'Outstanding command of all six characters from the week! Your attentiveness to Scripture and detail shines through.',
          verse: '2 Timothy 2:15',
        };
  }
  if (percentage >= 70) {
    return lang === 'fr'
      ? {
          tier: 'strong',
          title: 'Solide Discernement Biblique',
          body: 'Très belle performance ! Tu as retenu l’essentiel des enseignements de la semaine et relevé les indices clés avec assurance.',
          verse: 'Psaume 119:105',
        }
      : {
          tier: 'strong',
          title: 'Strong Biblical Insight',
          body: 'Great performance! You remembered the core lessons from the week and solved the key clues with confidence.',
          verse: 'Psalm 119:105',
        };
  }
  if (percentage >= 45) {
    return lang === 'fr'
      ? {
          tier: 'steady',
          title: 'Enquêteur Persévérant',
          body: 'Bravo pour ton engagement jusqu’au bout ! Chaque question est une occasion d’approfondir encore ces récits bibliques inspirants.',
          verse: 'Josué 1:8',
        }
      : {
          tier: 'steady',
          title: 'Dedicated Investigator',
          body: 'Well done for completing the challenge! Every question is an invitation to explore these inspiring biblical stories even further.',
          verse: 'Joshua 1:8',
        };
  }
  return lang === 'fr'
    ? {
        tier: 'growing',
        title: 'Chaque Découverte Compte',
        body: 'Merci pour ta participation enthousiaste ! La Parole de Dieu se révèle pas à pas : n’hésite pas à relire les corrections pour enrichir ta semaine.',
        verse: 'Proverbes 2:6',
      }
    : {
        tier: 'growing',
        title: 'Every Discovery Counts',
        body: 'Thank you for your enthusiastic participation! God’s Word unfolds step by step—review the explanations to enrich your week.',
        verse: 'Proverbs 2:6',
      };
}

export function sortLeaderboardEntries(
  entries: LeaderboardEntry[]
): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.durationSeconds !== b.durationSeconds) {
      return a.durationSeconds - b.durationSeconds;
    }
    return a.completedAtIso.localeCompare(b.completedAtIso);
  });
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatLeaderboardCsv(
  entries: LeaderboardEntry[],
  lang: Language
): string {
  const sorted = sortLeaderboardEntries(entries);
  const headers =
    lang === 'fr'
      ? [
          'Rang',
          'Nom et Prénom',
          'Score',
          'Score Max',
          'Bonnes Réponses',
          'Total Questions',
          'Pourcentage (%)',
          'Temps (s)',
          'Temps Formaté',
          'Consentement Photo WhatsApp',
          'Date de Participation',
        ]
      : [
          'Rank',
          'Full Name',
          'Score',
          'Max Points',
          'Correct Answers',
          'Total Questions',
          'Accuracy (%)',
          'Duration (s)',
          'Formatted Time',
          'WhatsApp Photo Consent',
          'Completed At',
        ];

  const rows = sorted.map((entry, idx) =>
    [
      idx + 1,
      entry.fullName,
      entry.score,
      entry.maxPoints,
      entry.correctCount,
      entry.totalQuestions,
      entry.percentage,
      entry.durationSeconds,
      formatDuration(entry.durationSeconds),
      entry.photoConsent ? (lang === 'fr' ? 'Oui' : 'Yes') : (lang === 'fr' ? 'Non' : 'No'),
      entry.completedAtIso,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function parseLocalDateTimeMs(value: string): number {
  const raw = (value || '').trim();
  if (!raw) return Number.NaN;
  const localMatch = raw.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/
  );
  if (localMatch) {
    const [, y, m, d, hh, mm, ss] = localMatch;
    return new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh),
      Number(mm),
      Number(ss || '0'),
      0
    ).getTime();
  }
  return Date.parse(raw);
}

export function formatClosingDeadline(
  closeAt: string,
  lang: Language,
  variant: 'full' | 'short' = 'full'
): string {
  const ms = parseLocalDateTimeMs(closeAt);
  if (Number.isNaN(ms)) {
    return lang === 'fr' ? 'mercredi à 23h59' : 'Wednesday at 11:59 PM';
  }
  const date = new Date(ms);
  const weekday = new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
    weekday: 'long',
  }).format(date);

  if (lang === 'fr') {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const timeStr = `${hours}h${minutes}`;
    if (variant === 'short') {
      return `${weekday} à ${timeStr}`;
    }
    const dayMonth = new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
    }).format(date);
    return `${weekday} ${dayMonth} à ${timeStr}`;
  }

  const timeEn = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
  if (variant === 'short') {
    return `${weekday} at ${timeEn}`;
  }
  const dayMonthEn = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
  return `${weekday}, ${dayMonthEn} at ${timeEn}`;
}

export function getUpcomingWednesdayEndIso(fromDate: Date = new Date()): string {
  const base = new Date(fromDate.getTime());
  const day = base.getDay(); // 0=Sun, 3=Wed
  let diff = (3 - day + 7) % 7;
  if (diff === 0 && (base.getHours() > 23 || (base.getHours() === 23 && base.getMinutes() >= 59))) {
    diff = 7;
  }
  base.setDate(base.getDate() + diff);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}T23:59`;
}

export function isEventWindowOpen(
  event: Pick<QuizEvent, 'registrationsOpen' | 'quizActive' | 'openAt' | 'closeAt'> & {
    closeOnEndDate?: boolean;
  },
  nowMs: number = Date.now()
): { allowed: boolean; closedByEndDate?: boolean; reasonFr?: string; reasonEn?: string } {
  if (!event.quizActive) {
    return {
      allowed: false,
      reasonFr: 'Le quiz est actuellement fermé par l’administrateur.',
      reasonEn: 'The quiz is currently closed by the administrator.',
    };
  }
  if (!event.registrationsOpen) {
    return {
      allowed: false,
      reasonFr: 'Les inscriptions pour cet événement sont actuellement fermées.',
      reasonEn: 'Registrations for this event are currently closed.',
    };
  }
  if (event.openAt) {
    const openMs = parseLocalDateTimeMs(event.openAt);
    if (!Number.isNaN(openMs) && nowMs < openMs) {
      return {
        allowed: false,
        reasonFr: 'L’événement n’est pas encore ouvert.',
        reasonEn: 'This event has not opened yet.',
      };
    }
  }
  const autoCloseEnabled = event.closeOnEndDate !== false;
  if (autoCloseEnabled && event.closeAt) {
    const closeMs = parseLocalDateTimeMs(event.closeAt);
    if (!Number.isNaN(closeMs) && nowMs >= closeMs) {
      const labelFr = formatClosingDeadline(event.closeAt, 'fr', 'full');
      const labelEn = formatClosingDeadline(event.closeAt, 'en', 'full');
      return {
        allowed: false,
        closedByEndDate: true,
        reasonFr: `Le questionnaire est clôturé depuis le ${labelFr}.`,
        reasonEn: `The quiz closed on ${labelEn}.`,
      };
    }
  }
  return { allowed: true };
}

export function reorderQuestionsList<T extends { order: number }>(
  list: T[],
  index: number,
  direction: 'up' | 'down'
): T[] {
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || index >= list.length || targetIndex < 0 || targetIndex >= list.length) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(targetIndex, 0, moved);
  return copy.map((item, idx) => ({ ...item, order: idx + 1 }));
}

export function computeEventTotals(questions: Pick<QuestionWithSolution, 'published' | 'points'>[]) {
  const published = questions.filter((q) => q.published);
  return {
    questionCount: published.length,
    totalPossiblePoints: published.reduce((sum, q) => sum + Math.max(1, q.points), 0),
  };
}

export function normalizeHexColor(input: string | undefined, fallback: string): string {
  const raw = (input || '').trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(raw)) {
    return raw.toUpperCase();
  }
  const shortMatch = raw.match(/^#([0-9A-Fa-f])([0-9A-Fa-f])([0-9A-Fa-f])$/);
  if (shortMatch) {
    return `#${shortMatch[1]}${shortMatch[1]}${shortMatch[2]}${shortMatch[2]}${shortMatch[3]}${shortMatch[3]}`.toUpperCase();
  }
  return fallback.toUpperCase();
}

export function isLeaderboardPhotoVisible(
  rank: number,
  leaderboardShowPhotos: boolean,
  photoConsent: boolean,
  publicPhotoUrl: string,
  leaderboardShowNames: boolean = true
): boolean {
  return (
    rank >= 1 &&
    rank <= 3 &&
    leaderboardShowNames &&
    leaderboardShowPhotos &&
    photoConsent &&
    Boolean(publicPhotoUrl)
  );
}

export function formatMaskedParticipantLabel(
  rank: number,
  lang: Language,
  isOwnAttempt: boolean = false
): string {
  const padded = String(Math.max(1, rank)).padStart(2, '0');
  if (isOwnAttempt) {
    return lang === 'fr'
      ? `Participation #${padded} · Vous (masqué au public)`
      : `Entry #${padded} · You (hidden from public)`;
  }
  return lang === 'fr'
    ? `Participant #${padded} · Identité masquée`
    : `Participant #${padded} · Identity Hidden`;
}

export function detectImageAssetKind(
  mimeType: string,
  fileName: string
): 'svg' | 'alpha' | 'jpeg' {
  const mime = (mimeType || '').toLowerCase();
  const name = (fileName || '').toLowerCase();
  if (mime === 'image/svg+xml' || name.endsWith('.svg')) {
    return 'svg';
  }
  if (
    mime === 'image/png' ||
    mime === 'image/webp' ||
    mime === 'image/gif' ||
    name.endsWith('.png') ||
    name.endsWith('.webp') ||
    name.endsWith('.gif')
  ) {
    return 'alpha';
  }
  return 'jpeg';
}

export function sanitizeSvgMarkup(rawSvg: string): string {
  return rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
}

export function getRelativeLuminance(hex: string): number {
  const clean = normalizeHexColor(hex, '#281A15').slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastInk(bgHex: string): '#1A110E' | '#FFFDF9' {
  return getRelativeLuminance(bgHex) > 0.42 ? '#1A110E' : '#FFFDF9';
}

export function resolveSurfaceTokens(palette: {
  primaryColor: string;
  secondaryColor: string;
  darkBgColor: string;
  goldColor: string;
  ivoryColor: string;
}) {
  const primary = normalizeHexColor(palette.primaryColor, '#B50912');
  const darkBg = normalizeHexColor(palette.darkBgColor, '#281A15');
  const gold = normalizeHexColor(palette.goldColor, '#D6A354');
  const ivory = normalizeHexColor(palette.ivoryColor, '#F3E9D9');

  const ivoryIsLight = getRelativeLuminance(ivory) > 0.42;
  const darkIsLight = getRelativeLuminance(darkBg) > 0.42;

  const cardBg = ivoryIsLight ? ivory : '#FFFDF9';
  const cardInk = darkIsLight ? '#1A110E' : darkBg;
  const cardMuted = '#4A3025';
  const onRed = getContrastInk(primary);
  const onGold = getContrastInk(gold);
  const onDarkBg = getContrastInk(darkBg);

  return {
    cardBg,
    cardInk,
    cardMuted,
    onRed,
    onGold,
    onDarkBg,
  };
}



