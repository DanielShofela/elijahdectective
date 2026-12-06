import React, { useCallback, useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Database,
  Eye,
  HelpCircle,
  LayoutDashboard,
  Loader2,
  LogOut,
  Palette,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_QUESTIONS } from '../../data/defaultEventData';
import { auth } from '../../lib/firebase';
import {
  deleteAllEventParticipations,
  deleteAttemptAndLeaderboard,
  deleteQuestionAndSolution,
  fetchAllAttemptsForAdmin,
  fetchAllQuestionsForAdmin,
  reorderQuestionsInDb,
  resetParticipantStat,
  saveEventConfig,
  saveQuestionWithSolution,
  seedDemoDataToFirestore,
  syncMissingScoreboardEntries,
} from '../../services/quizService';
import type {
  AdminTab,
  Language,
  QuestionWithSolution,
  QuizAttemptSummary,
  QuizEvent,
} from '../../types/quiz';
import { getDeviceParticipation } from '../../utils/deviceParticipationCache';
import { formatClosingDeadline, isEventWindowOpen } from '../../utils/quizLogic';
import { AdminBrandingPanel } from './AdminBrandingPanel';
import { AdminParticipantsPanel } from './AdminParticipantsPanel';
import { AdminQuestionsPanel } from './AdminQuestionsPanel';
import { AdminSettingsPanel } from './AdminSettingsPanel';

interface AdminDashboardShellProps {
  event: QuizEvent;
  isSeededInDb: boolean;
  lang: Language;
  onEventUpdated: (updated: QuizEvent, seededNow?: boolean) => void;
  onQuestionsUpdated: () => Promise<void>;
  onDeviceCacheCleared: () => void;
  onPreviewParticipant: () => void;
  onSignedOut: () => void;
}

export const AdminDashboardShell: React.FC<AdminDashboardShellProps> = ({
  event,
  isSeededInDb,
  lang,
  onEventUpdated,
  onQuestionsUpdated,
  onDeviceCacheCleared,
  onPreviewParticipant,
  onSignedOut,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [questions, setQuestions] = useState<QuestionWithSolution[]>([]);
  const [attempts, setAttempts] = useState<QuizAttemptSummary[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const autoSeedTriggeredRef = useRef(false);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    setActionError(null);
    try {
      const [qList, attList] = await Promise.all([
        fetchAllQuestionsForAdmin(event.id, isSeededInDb),
        fetchAllAttemptsForAdmin(event.id),
      ]);
      setQuestions(qList);
      setAttempts(attList);
      if (isSeededInDb) {
        void syncMissingScoreboardEntries(event.id, attList);
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les données depuis Cloud Firestore.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [event.id, isSeededInDb]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleInitializeDatabase = useCallback(async () => {
    setSeeding(true);
    setActionError(null);
    try {
      const initialQuestions = questions.length > 0 ? questions : DEFAULT_QUESTIONS;
      const savedEvent = await seedDemoDataToFirestore(event, initialQuestions);
      onEventUpdated(savedEvent, true);
      await onQuestionsUpdated();
      const [qList, attList] = await Promise.all([
        fetchAllQuestionsForAdmin(savedEvent.id, true),
        fetchAllAttemptsForAdmin(savedEvent.id),
      ]);
      setQuestions(qList);
      setAttempts(attList);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Échec de l’initialisation Cloud Firestore. Vérifiez vos permissions administrateur.'
      );
    } finally {
      setSeeding(false);
    }
  }, [event, onEventUpdated, onQuestionsUpdated, questions]);

  // Automatically connect and persist initial production structure into Firestore on first admin entry
  useEffect(() => {
    if (!isSeededInDb && !loadingData && !seeding && !autoSeedTriggeredRef.current) {
      autoSeedTriggeredRef.current = true;
      void handleInitializeDatabase();
    }
  }, [handleInitializeDatabase, isSeededInDb, loadingData, seeding]);

  const handleSaveEvent = async (updated: QuizEvent) => {
    setActionError(null);
    try {
      const savedEvent = !isSeededInDb
        ? await seedDemoDataToFirestore(
            updated,
            questions.length > 0 ? questions : DEFAULT_QUESTIONS
          )
        : await saveEventConfig(updated);
      onEventUpdated(savedEvent, true);
      await onQuestionsUpdated();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erreur lors de la publication vers Cloud Firestore.';
      setActionError(msg);
      throw err instanceof Error ? err : new Error(msg);
    }
  };

  const handleSaveQuestion = async (
    q: QuestionWithSolution,
    updatedList: QuestionWithSolution[]
  ) => {
    setActionError(null);
    try {
      if (!isSeededInDb) {
        const savedEvent = await seedDemoDataToFirestore(event, updatedList);
        onEventUpdated(savedEvent, true);
      } else {
        await saveQuestionWithSolution(q, updatedList, event);
      }
      setQuestions(updatedList);
      await onQuestionsUpdated();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erreur lors de la sauvegarde de la question.';
      setActionError(msg);
      throw err instanceof Error ? err : new Error(msg);
    }
  };

  const handleDeleteQuestion = async (
    questionId: string,
    remaining: QuestionWithSolution[]
  ) => {
    setActionError(null);
    try {
      if (!isSeededInDb) {
        const savedEvent = await seedDemoDataToFirestore(event, remaining);
        onEventUpdated(savedEvent, true);
      } else {
        await deleteQuestionAndSolution(questionId, remaining, event);
      }
      setQuestions(remaining);
      await onQuestionsUpdated();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erreur lors de la suppression de la question.';
      setActionError(msg);
      throw err instanceof Error ? err : new Error(msg);
    }
  };

  const handleReorderQuestions = async (reordered: QuestionWithSolution[]) => {
    setActionError(null);
    setQuestions(reordered);
    try {
      if (!isSeededInDb) {
        const savedEvent = await seedDemoDataToFirestore(event, reordered);
        onEventUpdated(savedEvent, true);
      } else {
        await reorderQuestionsInDb(reordered);
      }
      await onQuestionsUpdated();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erreur lors de la réorganisation des questions.';
      setActionError(msg);
      throw err instanceof Error ? err : new Error(msg);
    }
  };

  const handleDeleteAttempt = async (attempt: QuizAttemptSummary) => {
    setActionError(null);
    try {
      await deleteAttemptAndLeaderboard(attempt.id);
      await resetParticipantStat(attempt.eventId, attempt.fullName);
      setAttempts((prev) => prev.filter((item) => item.id !== attempt.id));
      if (getDeviceParticipation(event.id)?.summary.id === attempt.id) {
        onDeviceCacheCleared();
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Impossible de supprimer la tentative.';
      setActionError(msg);
      throw err instanceof Error ? err : new Error(msg);
    }
  };

  const handleClearAllAttempts = async () => {
    setActionError(null);
    try {
      await deleteAllEventParticipations(event.id);
      setAttempts([]);
      onDeviceCacheCleared();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Impossible de supprimer toutes les participations.';
      setActionError(msg);
      throw err instanceof Error ? err : new Error(msg);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    onSignedOut();
  };

  const completedAttempts = attempts.filter((a) => a.status === 'completed');
  const avgPercentage =
    completedAttempts.length > 0
      ? Math.round(
          completedAttempts.reduce((sum, a) => sum + a.percentage, 0) /
            completedAttempts.length
        )
      : 0;

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Tableau de bord', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'branding', label: 'Direction artistique', icon: <Palette className="w-4 h-4" /> },
    { id: 'questions', label: 'Questions', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'participants', label: 'Participants & Classement', icon: <Users className="w-4 h-4" /> },
    { id: 'settings', label: 'Paramètres', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Admin Context Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-ebc-gold/20">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-ebc-gold">
            Administration · {auth.currentUser?.email}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-ebc-ivory mt-0.5">
            {event.eventName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {seeding ? (
            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-ebc-gold/15 border border-ebc-gold/35 text-xs font-semibold text-ebc-gold">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Synchronisation Cloud Firestore...</span>
            </span>
          ) : isSeededInDb ? (
            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-950/90 border border-emerald-500/45 text-xs font-semibold text-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Base Firestore connectée</span>
            </span>
          ) : (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleInitializeDatabase()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ebc-gold text-ebc-on-gold text-xs font-bold hover:brightness-105 cursor-pointer disabled:opacity-60"
            >
              <Database className="w-4 h-4" />
              <span>Connecter et initialiser Firestore</span>
            </button>
          )}

          <button
            type="button"
            onClick={onPreviewParticipant}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-ebc-gold/35 text-xs font-semibold text-ebc-ivory hover:bg-white/10 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-ebc-gold" />
            <span>Aperçu participant</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-950/85 border border-red-400/45 text-xs font-semibold text-red-100 hover:bg-red-900 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mb-6 flex items-start justify-between gap-3 p-4 rounded-xl bg-red-950/75 border border-red-400/50 text-sm text-red-100"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-red-200">Erreur de synchronisation Firestore</p>
              <p className="text-xs text-red-100/90 mt-0.5">{actionError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Fermer l’alerte"
            className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Sidebar + Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 dark-parchment-panel rounded-2xl p-3 border border-ebc-gold/25 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer text-left ${
                  active
                    ? 'bg-ebc-red text-ebc-on-red'
                    : 'text-ebc-ivory/80 hover:bg-white/10 hover:text-ebc-ivory'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9 min-w-0">
          {loadingData ? (
            <div className="dark-parchment-panel rounded-2xl p-12 text-center border border-ebc-gold/25">
              <Loader2 className="w-8 h-8 text-ebc-gold animate-spin mx-auto mb-3" />
              <p className="text-sm text-ebc-ivory/80">
                Chargement des données de l’événement...
              </p>
            </div>
          ) : activeTab === 'overview' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="dark-parchment-panel rounded-xl p-5 border border-ebc-gold/25">
                  <p className="text-xs text-ebc-gold font-semibold uppercase tracking-wider">
                    Questions
                  </p>
                  <p className="text-3xl font-display font-bold text-ebc-ivory tabular-nums mt-1">
                    {questions.filter((q) => q.published).length}
                  </p>
                  <p className="text-xs text-ebc-ivory/65 mt-1">
                    sur {questions.length} créées
                  </p>
                </div>

                <div className="dark-parchment-panel rounded-xl p-5 border border-ebc-gold/25">
                  <p className="text-xs text-ebc-gold font-semibold uppercase tracking-wider">
                    Participations
                  </p>
                  <p className="text-3xl font-display font-bold text-ebc-ivory tabular-nums mt-1">
                    {attempts.length}
                  </p>
                  <p className="text-xs text-ebc-ivory/65 mt-1">
                    {completedAttempts.length} terminées
                  </p>
                </div>

                <div className="dark-parchment-panel rounded-xl p-5 border border-ebc-gold/25">
                  <p className="text-xs text-ebc-gold font-semibold uppercase tracking-wider">
                    Moyenne
                  </p>
                  <p className="text-3xl font-display font-bold text-ebc-ivory tabular-nums mt-1">
                    {avgPercentage}%
                  </p>
                  <p className="text-xs text-ebc-ivory/65 mt-1">taux de réussite</p>
                </div>

                <div className="dark-parchment-panel rounded-xl p-5 border border-ebc-gold/25">
                  <p className="text-xs text-ebc-gold font-semibold uppercase tracking-wider">
                    État & Classement
                  </p>
                  {(() => {
                    const status = isEventWindowOpen(event);
                    return (
                      <p className="text-xl font-display font-bold text-ebc-ivory mt-2">
                        {status.allowed
                          ? 'Actif'
                          : status.closedByEndDate
                            ? 'Clôturé'
                            : 'Fermé'}
                      </p>
                    );
                  })()}
                  <p className="text-xs text-ebc-ivory/75 mt-1">
                    {`Fin : ${formatClosingDeadline(event.closeAt || '2026-12-09T23:59', 'fr', 'short')}`}
                  </p>
                  <p className="text-xs text-ebc-ivory/65 mt-0.5">
                    {event.leaderboardShowPerformance === false
                      ? 'Classement fermé'
                      : event.leaderboardShowNames
                        ? 'Proclamation : noms visibles'
                        : 'Anonyme (scores & temps)'}
                  </p>
                </div>
              </div>

              <div className="parchment-card rounded-2xl p-6 sm:p-8 border border-ebc-gold/40 space-y-4">
                <div className="flex items-center gap-2.5 text-ebc-red">
                  <Award className="w-5 h-5" />
                  <h2 className="text-xl font-display font-bold text-ebc-card-ink">
                    Actions rapides d’administration
                  </h2>
                </div>
                <p className="text-sm text-ebc-card-muted leading-relaxed">
                  {isSeededInDb
                    ? 'La base Cloud Firestore est connectée en production : toutes vos modifications de direction artistique, questions et paramètres sont enregistrées et diffusées en temps réel sur le site.'
                    : seeding
                      ? 'Connexion et publication de la configuration initiale dans Cloud Firestore en cours...'
                      : 'Cliquez sur « Connecter et initialiser Firestore » si la synchronisation automatique n’a pas encore abouti.'}
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('questions')}
                    className="px-4 py-2 rounded-xl bg-[#281A15] text-[#F3E9D9] text-xs font-bold cursor-pointer"
                  >
                    Gérer les questions
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('branding')}
                    className="px-4 py-2 rounded-xl bg-ebc-red text-ebc-on-red text-xs font-bold cursor-pointer"
                  >
                    Personnaliser l’identité visuelle
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('participants')}
                    className="px-4 py-2 rounded-xl border border-ebc-card-muted/35 text-ebc-card-ink text-xs font-bold cursor-pointer"
                  >
                    Consulter le classement & CSV
                  </button>
                </div>
              </div>
            </div>
          ) : activeTab === 'branding' ? (
            <AdminBrandingPanel
              event={event}
              lang={lang}
              onSaveEvent={handleSaveEvent}
            />
          ) : activeTab === 'questions' ? (
            <AdminQuestionsPanel
              event={event}
              questions={questions}
              onSaveQuestion={handleSaveQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onReorderQuestions={handleReorderQuestions}
            />
          ) : activeTab === 'participants' ? (
            <AdminParticipantsPanel
              event={event}
              attempts={attempts}
              onRefresh={loadAdminData}
              onDeleteAttempt={handleDeleteAttempt}
              onClearAllAttempts={handleClearAllAttempts}
              onUpdateEventVisibility={handleSaveEvent}
            />
          ) : (
            <AdminSettingsPanel event={event} onSaveEvent={handleSaveEvent} />
          )}
        </main>
      </div>
    </div>
  );
};
