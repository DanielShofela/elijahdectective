/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { DEFAULT_EVENT, DEFAULT_EVENT_ID } from './data/defaultEventData';
import { auth } from './lib/firebase';
import {
  fetchEventConfig,
  fetchPublicQuestions,
  startQuizAttempt,
  subscribeToEventConfig,
  verifyAdminAccess,
} from './services/quizService';
import { resolveSurfaceTokens } from './utils/quizLogic';
import {
  clearDeviceParticipation,
  getDeviceParticipation,
  saveDeviceParticipation,
  type CachedParticipationRecord,
} from './utils/deviceParticipationCache';
import type {
  AttemptAnswerRecord,
  Language,
  ParticipantDraft,
  QuizAttemptSummary,
  QuizEvent,
  QuizQuestion,
  RouteView,
} from './types/quiz';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeaderNav } from './components/HeaderNav';
import { HomeView } from './components/HomeView';
import { IdentificationView } from './components/IdentificationView';
import { InstructionsView } from './components/InstructionsView';
import { QuizPlayView } from './components/QuizPlayView';
import { ResultsView } from './components/ResultsView';
import { LeaderboardView } from './components/LeaderboardView';
import { AdminLoginView } from './components/admin/AdminLoginView';
import { AdminDashboardShell } from './components/admin/AdminDashboardShell';

function viewFromPathname(pathname: string): RouteView {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/identification') return 'identification';
  if (clean === '/instructions') return 'instructions';
  if (clean === '/quiz') return 'quiz';
  if (clean === '/resultats') return 'results';
  if (clean === '/classement') return 'leaderboard';
  if (clean === '/admin') return 'admin_login';
  return 'home';
}

function pathnameFromView(view: RouteView): string {
  switch (view) {
    case 'identification':
      return '/identification';
    case 'instructions':
      return '/instructions';
    case 'quiz':
      return '/quiz';
    case 'results':
      return '/resultats';
    case 'leaderboard':
      return '/classement';
    case 'admin_login':
    case 'admin_dashboard':
      return '/admin';
    default:
      return '/';
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>('fr');
  const [event, setEvent] = useState<QuizEvent>(DEFAULT_EVENT);
  const [isSeededInDb, setIsSeededInDb] = useState<boolean>(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loadingInitial, setLoadingInitial] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentView, setCurrentView] = useState<RouteView>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'identification';
    return viewFromPathname(window.location.pathname);
  });

  const [isAdminAuthed, setIsAdminAuthed] = useState<boolean>(false);
  const [authChecked, setAuthChecked] = useState<boolean>(false);

  const [participantDraft, setParticipantDraft] = useState<ParticipantDraft>({
    fullName: '',
    photoUrl: '',
    photoConsent: false,
  });
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null);
  const [completedSummary, setCompletedSummary] =
    useState<QuizAttemptSummary | null>(null);
  const [completedAnswers, setCompletedAnswers] = useState<
    Record<string, AttemptAnswerRecord>
  >({});
  const [cachedParticipation, setCachedParticipation] =
    useState<CachedParticipationRecord | null>(() =>
      getDeviceParticipation(DEFAULT_EVENT_ID)
    );

  const navigate = useCallback((view: RouteView) => {
    setCurrentView(view);
    const targetPath = pathnameFromView(view);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadPublicData = useCallback(async () => {
    setLoadingInitial(true);
    setLoadError(null);
    try {
      const { event: loadedEvent, isSeededInDb: seeded } =
        await fetchEventConfig(DEFAULT_EVENT_ID);
      const qList = await fetchPublicQuestions(loadedEvent.id, seeded);
      setEvent(loadedEvent);
      setIsSeededInDb(seeded);
      setQuestions(qList);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les données du quiz.'
      );
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  // Real-time Firestore listener so saved branding, copy, and settings appear immediately
  useEffect(() => {
    const unsub = subscribeToEventConfig(DEFAULT_EVENT_ID, ({ event: liveEvent, isSeededInDb: seeded }) => {
      setEvent(liveEvent);
      setCachedParticipation(getDeviceParticipation(liveEvent.id));
      setIsSeededInDb((prevSeeded) => {
        if (!prevSeeded && seeded) {
          void fetchPublicQuestions(liveEvent.id, true)
            .then((qs) => setQuestions(qs))
            .catch(() => {});
        }
        return seeded;
      });
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const ok = await verifyAdminAccess(user);
          setIsAdminAuthed(ok);
          if (ok && window.location.pathname.startsWith('/admin')) {
            setCurrentView('admin_dashboard');
          }
        } catch {
          setIsAdminAuthed(false);
        }
      } else {
        setIsAdminAuthed(false);
      }
      setAuthChecked(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const handlePop = () => {
      const next = viewFromPathname(window.location.pathname);
      if (next === 'admin_login' && isAdminAuthed) {
        setCurrentView('admin_dashboard');
      } else {
        setCurrentView(next);
      }
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, [isAdminAuthed]);

  const totalPoints = useMemo(
    () => questions.reduce((sum, q) => sum + q.points, 0),
    [questions]
  );

  const handleStartQuizFlow = () => {
    setCompletedSummary(null);
    setCompletedAnswers({});
    setActiveAttemptId(null);
    setCachedParticipation(getDeviceParticipation(event.id));
    navigate('identification');
  };

  const handleViewMyResult = () => {
    const latest = getDeviceParticipation(event.id) || cachedParticipation;
    if (!latest) return;
    setCachedParticipation(latest);
    setCompletedSummary(latest.summary);
    setCompletedAnswers(latest.answers || {});
    navigate('results');
  };

  const handleLaunchQuizAttempt = async () => {
    const existingDevice = getDeviceParticipation(event.id);
    if (existingDevice) {
      setCachedParticipation(existingDevice);
      throw new Error(
        lang === 'fr'
          ? 'Cet appareil a déjà terminé le quiz. Une seule participation est autorisée par appareil.'
          : 'This device has already completed the quiz. Only one participation is allowed per device.'
      );
    }
    const attemptId = await startQuizAttempt({
      eventId: event.id,
      fullName: participantDraft.fullName,
      photoUrl: participantDraft.photoUrl,
      photoConsent: participantDraft.photoConsent,
      language: lang,
      maxPoints: totalPoints,
      totalQuestions: questions.length,
    });
    setActiveAttemptId(attemptId);
    navigate('quiz');
  };

  const handleQuizCompleted = (
    summary: QuizAttemptSummary,
    answers: Record<string, AttemptAnswerRecord>
  ) => {
    saveDeviceParticipation(summary, answers);
    setCachedParticipation(getDeviceParticipation(summary.eventId));
    setCompletedSummary(summary);
    setCompletedAnswers(answers);
    navigate('results');
  };

  const effectiveSummary = completedSummary || cachedParticipation?.summary || null;
  const effectiveAnswers =
    completedSummary !== null
      ? completedAnswers
      : cachedParticipation?.answers || {};

  const resolvedView: RouteView = useMemo(() => {
    if (currentView === 'instructions' && (!participantDraft.fullName || cachedParticipation)) {
      return 'identification';
    }
    if (currentView === 'quiz' && (!activeAttemptId || questions.length === 0 || cachedParticipation)) {
      return 'identification';
    }
    if (currentView === 'results' && !effectiveSummary) {
      return 'home';
    }
    if (currentView === 'admin_dashboard' && !isAdminAuthed) {
      return 'admin_login';
    }
    if (currentView === 'admin_login' && isAdminAuthed) {
      return 'admin_dashboard';
    }
    return currentView;
  }, [
    activeAttemptId,
    cachedParticipation,
    currentView,
    effectiveSummary,
    isAdminAuthed,
    participantDraft.fullName,
    questions.length,
  ]);

  const primaryColor = event.primaryColor || '#B50912';
  const secondaryColor = event.secondaryColor || '#4A3025';
  const darkBgColor = event.darkBgColor || '#281A15';
  const goldColor = event.goldColor || '#D6A354';
  const ivoryColor = event.ivoryColor || '#F3E9D9';

  const surfaceTokens = useMemo(
    () =>
      resolveSurfaceTokens({
        primaryColor,
        secondaryColor,
        darkBgColor,
        goldColor,
        ivoryColor,
      }),
    [primaryColor, secondaryColor, darkBgColor, goldColor, ivoryColor]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--ebc-red', primaryColor);
    root.style.setProperty('--ebc-brown', secondaryColor);
    root.style.setProperty('--ebc-dark', darkBgColor);
    root.style.setProperty('--ebc-gold', goldColor);
    root.style.setProperty('--ebc-ivory', ivoryColor);
    root.style.setProperty('--ebc-on-red', surfaceTokens.onRed);
    root.style.setProperty('--ebc-on-gold', surfaceTokens.onGold);
    root.style.setProperty('--ebc-card-bg', surfaceTokens.cardBg);
    root.style.setProperty('--ebc-card-ink', surfaceTokens.cardInk);
    root.style.setProperty('--ebc-card-muted', surfaceTokens.cardMuted);
  }, [primaryColor, secondaryColor, darkBgColor, goldColor, ivoryColor, surfaceTokens]);

  const themeVars = {
    '--ebc-red': primaryColor,
    '--ebc-brown': secondaryColor,
    '--ebc-dark': darkBgColor,
    '--ebc-gold': goldColor,
    '--ebc-ivory': ivoryColor,
    '--ebc-on-red': surfaceTokens.onRed,
    '--ebc-on-gold': surfaceTokens.onGold,
    '--ebc-card-bg': surfaceTokens.cardBg,
    '--ebc-card-ink': surfaceTokens.cardInk,
    '--ebc-card-muted': surfaceTokens.cardMuted,
    backgroundColor: darkBgColor,
    color: ivoryColor,
    backgroundImage: event.backgroundImageUrl
      ? `linear-gradient(color-mix(in srgb, ${darkBgColor} 86%, transparent), color-mix(in srgb, ${darkBgColor} 94%, transparent)), url(${event.backgroundImageUrl})`
      : undefined,
    backgroundSize: 'cover',
    backgroundAttachment: 'fixed',
  } as React.CSSProperties;

  return (
    <ErrorBoundary>
      <div
        className="min-h-screen flex flex-col parchment-grain selection:bg-ebc-red selection:text-ebc-ivory"
        style={themeVars}
      >
        <HeaderNav
          event={event}
          lang={lang}
          currentView={resolvedView}
          isAdminAuthed={isAdminAuthed}
          onNavigate={(view) => {
            if (view === 'admin_login' && isAdminAuthed) {
              navigate('admin_dashboard');
            } else {
              navigate(view);
            }
          }}
          onStartQuiz={handleStartQuizFlow}
        />

        <main className="flex-1">
          {loadingInitial ? (
            <div className="max-w-3xl mx-auto px-4 py-24 text-center">
              <Loader2 className="w-9 h-9 text-ebc-gold animate-spin mx-auto mb-3" />
              <p className="text-sm text-ebc-ivory/80">
                {lang === 'fr'
                  ? 'Chargement de Bible Detective Week...'
                  : 'Loading Bible Detective Week...'}
              </p>
            </div>
          ) : loadError ? (
            <div className="max-w-xl mx-auto px-4 py-16 text-center">
              <div className="parchment-card rounded-2xl p-8 border border-ebc-gold/40 space-y-4">
                <p className="text-base font-bold text-ebc-red">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void loadPublicData()}
                  className="px-5 py-2.5 rounded-xl bg-ebc-red text-ebc-ivory text-sm font-semibold cursor-pointer"
                >
                  {lang === 'fr' ? 'Réessayer' : 'Retry'}
                </button>
              </div>
            </div>
          ) : resolvedView === 'home' ? (
            <HomeView
              event={event}
              lang={lang}
              questionCount={questions.length}
              totalPoints={totalPoints}
              cachedParticipation={cachedParticipation}
              onChangeLang={setLang}
              onStartQuiz={handleStartQuizFlow}
              onViewMyResult={handleViewMyResult}
              onOpenLeaderboard={() => navigate('leaderboard')}
            />
          ) : resolvedView === 'identification' ? (
            <IdentificationView
              event={event}
              lang={lang}
              initialDraft={participantDraft}
              cachedParticipation={cachedParticipation}
              onBack={() => navigate('home')}
              onViewMyResult={handleViewMyResult}
              onContinue={(draft) => {
                setParticipantDraft(draft);
                navigate('instructions');
              }}
            />
          ) : resolvedView === 'instructions' ? (
            <InstructionsView
              event={event}
              lang={lang}
              draft={participantDraft}
              questionCount={questions.length}
              totalPoints={totalPoints}
              cachedParticipation={cachedParticipation}
              onEditIdentity={() => navigate('identification')}
              onBackHome={() => navigate('home')}
              onViewMyResult={handleViewMyResult}
              onStartActualQuiz={handleLaunchQuizAttempt}
            />
          ) : resolvedView === 'quiz' && activeAttemptId ? (
            <QuizPlayView
              event={event}
              lang={lang}
              isSeededInDb={isSeededInDb}
              attemptId={activeAttemptId}
              draft={participantDraft}
              questions={questions}
              onCompleted={handleQuizCompleted}
            />
          ) : resolvedView === 'results' && effectiveSummary ? (
            <ResultsView
              event={event}
              lang={lang}
              summary={effectiveSummary}
              questions={questions}
              answers={effectiveAnswers}
              onGoHome={() => navigate('home')}
              onOpenLeaderboard={() => navigate('leaderboard')}
            />
          ) : resolvedView === 'leaderboard' ? (
            <LeaderboardView
              event={event}
              lang={lang}
              isAdminAuthed={isAdminAuthed}
              ownAttemptId={completedSummary?.id || cachedParticipation?.summary.id || null}
              onBackHome={() => navigate('home')}
            />
          ) : resolvedView === 'admin_login' ? (
            authChecked ? (
              <AdminLoginView
                lang={lang}
                onSuccess={() => {
                  setIsAdminAuthed(true);
                  navigate('admin_dashboard');
                }}
                onBackHome={() => navigate('home')}
              />
            ) : (
              <div className="py-24 text-center">
                <Loader2 className="w-7 h-7 text-[#D6A354] animate-spin mx-auto" />
              </div>
            )
          ) : resolvedView === 'admin_dashboard' ? (
            <AdminDashboardShell
              event={event}
              isSeededInDb={isSeededInDb}
              lang={lang}
              onEventUpdated={(updated, seededNow) => {
                setEvent(updated);
                if (seededNow) setIsSeededInDb(true);
              }}
              onQuestionsUpdated={async () => {
                const updatedQs = await fetchPublicQuestions(event.id, true);
                setQuestions(updatedQs);
              }}
              onDeviceCacheCleared={() => {
                clearDeviceParticipation(event.id);
                setCachedParticipation(null);
              }}
              onPreviewParticipant={() => navigate('home')}
              onSignedOut={() => {
                setIsAdminAuthed(false);
                navigate('home');
              }}
            />
          ) : null}
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="border-t border-ebc-gold/20 py-6 px-4 sm:px-6 text-xs text-ebc-ivory/65">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <span>
              © {new Date().getFullYear()} Elijah Baptist Church · Bible Detective Week
            </span>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="hover:text-ebc-gold transition-colors cursor-pointer"
              >
                {lang === 'fr' ? 'Accueil' : 'Home'}
              </button>
              <button
                type="button"
                onClick={() => navigate('leaderboard')}
                className="hover:text-ebc-gold transition-colors cursor-pointer"
              >
                {lang === 'fr' ? 'Classement' : 'Leaderboard'}
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate(isAdminAuthed ? 'admin_dashboard' : 'admin_login')
                }
                className="hover:text-ebc-gold transition-colors cursor-pointer"
              >
                {lang === 'fr' ? 'Administration' : 'Admin'}
              </button>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
