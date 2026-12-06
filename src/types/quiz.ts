export type Language = 'fr' | 'en';

export type TimerMode = 'total' | 'per_question';

export type RouteView =
  | 'home'
  | 'identification'
  | 'instructions'
  | 'quiz'
  | 'results'
  | 'leaderboard'
  | 'admin_login'
  | 'admin_dashboard';

export type AdminTab = 'overview' | 'branding' | 'questions' | 'participants' | 'settings';

export interface QuizEvent {
  id: string;
  isPublished: boolean;
  eventName: string;
  programTitleFr: string;
  programTitleEn: string;
  titleFr: string;
  titleEn: string;
  subtitleFr: string;
  subtitleEn: string;
  taglineFr: string;
  taglineEn: string;
  descriptionFr: string;
  descriptionEn: string;
  confirmationMessageFr: string;
  confirmationMessageEn: string;
  primaryColor: string;
  secondaryColor: string;
  darkBgColor: string;
  goldColor: string;
  ivoryColor: string;
  churchLogoUrl: string;
  programLogoUrl: string;
  backgroundImageUrl: string;
  heroPosterUrl: string;
  openAt: string;
  closeAt: string;
  closeOnEndDate: boolean;
  registrationsOpen: boolean;
  quizActive: boolean;
  maxAttemptsPerName: number;
  immediateCorrections: boolean;
  publishCorrections: boolean;
  leaderboardPublic: boolean;
  leaderboardUnlocked: boolean;
  leaderboardShowPerformance: boolean;
  leaderboardShowNames: boolean;
  leaderboardShowPhotos: boolean;
  leaderboardShowScores: boolean;
  leaderboardShowTimes: boolean;
  timerEnabled: boolean;
  timerMode: TimerMode;
  timerDurationSeconds: number;
  autoAdvanceSeconds: number;
  questionCount: number;
  totalPossiblePoints: number;
}

export interface QuizQuestion {
  id: string;
  eventId: string;
  order: number;
  published: boolean;
  characterTag: string;
  questionFr: string;
  questionEn: string;
  optionsFr: [string, string, string, string];
  optionsEn: [string, string, string, string];
  points: number;
  imageUrl?: string;
}

export interface QuestionSolution {
  eventId: string;
  questionId: string;
  correctIndex: number;
  explanationFr: string;
  explanationEn: string;
  reference: string;
}

export interface QuestionWithSolution extends QuizQuestion {
  correctIndex: number;
  explanationFr: string;
  explanationEn: string;
  reference: string;
}

export interface ParticipantDraft {
  fullName: string;
  photoUrl: string;
  photoConsent: boolean;
}

export interface AttemptAnswerRecord {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
  pointsEarned: number;
  correctIndex: number;
  explanationFr: string;
  explanationEn: string;
  reference: string;
}

export interface QuizAttemptSummary {
  id: string;
  eventId: string;
  fullName: string;
  normalizedName: string;
  photoUrl: string;
  photoConsent: boolean;
  language: Language;
  status: 'in_progress' | 'completed';
  score: number;
  maxPoints: number;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  percentage: number;
  durationSeconds: number;
  startedAtIso: string;
  finishedAtIso?: string;
}

export interface LeaderboardEntry {
  attemptId: string;
  eventId: string;
  fullName: string;
  publicPhotoUrl: string;
  photoConsent: boolean;
  score: number;
  maxPoints: number;
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  durationSeconds: number;
  completedAtIso: string;
  isAnonymous?: boolean;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: 'admin' | 'super_admin';
}
