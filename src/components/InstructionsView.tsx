import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Edit3,
  HelpCircle,
  Loader2,
  Lock,
  Shield,
  ShieldAlert,
  User,
} from 'lucide-react';
import type { Language, ParticipantDraft, QuizEvent } from '../types/quiz';
import type { CachedParticipationRecord } from '../utils/deviceParticipationCache';
import { formatDuration, isEventWindowOpen } from '../utils/quizLogic';

interface InstructionsViewProps {
  event: QuizEvent;
  lang: Language;
  draft: ParticipantDraft;
  questionCount: number;
  totalPoints: number;
  cachedParticipation: CachedParticipationRecord | null;
  onEditIdentity: () => void;
  onBackHome: () => void;
  onViewMyResult: () => void;
  onStartActualQuiz: () => Promise<void>;
}

export const InstructionsView: React.FC<InstructionsViewProps> = ({
  event,
  lang,
  draft,
  questionCount,
  totalPoints,
  cachedParticipation,
  onEditIdentity,
  onBackHome,
  onViewMyResult,
  onStartActualQuiz,
}) => {
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const windowStatus = isEventWindowOpen(event);

  const handleLaunch = async () => {
    setErrorMsg(null);
    const currentStatus = isEventWindowOpen(event);
    if (!currentStatus.allowed) {
      setErrorMsg(
        (lang === 'fr' ? currentStatus.reasonFr : currentStatus.reasonEn) ||
          (lang === 'fr' ? 'Le questionnaire est clôturé.' : 'The quiz is closed.')
      );
      return;
    }
    setStarting(true);
    try {
      await onStartActualQuiz();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'fr'
            ? 'Impossible de démarrer la session de quiz. Vérifiez votre connexion.'
            : 'Unable to start the quiz session. Please check your connection.'
      );
      setStarting(false);
    }
  };

  if (!windowStatus.allowed) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 text-center">
        <div className="parchment-card rounded-2xl p-8 border border-ebc-gold/40 space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-ebc-card-ink/10 flex items-center justify-center text-ebc-red">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-display font-bold text-ebc-card-ink">
            {lang === 'fr' ? 'Questionnaire clôturé' : 'Quiz Closed'}
          </h1>
          <p className="text-sm text-ebc-card-muted">
            {lang === 'fr' ? windowStatus.reasonFr : windowStatus.reasonEn}
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="px-5 py-2.5 rounded-xl bg-ebc-red text-ebc-on-red text-sm font-semibold cursor-pointer"
          >
            {lang === 'fr' ? 'Retour à l’accueil' : 'Back to Home'}
          </button>
        </div>
      </div>
    );
  }

  if (cachedParticipation) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 text-center">
        <div
          role="alert"
          className="parchment-card rounded-2xl p-8 sm:p-10 border border-ebc-gold/50 space-y-5 shadow-xl"
        >
          <div className="mx-auto w-14 h-14 rounded-full bg-ebc-red/12 flex items-center justify-center text-ebc-red">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-display font-bold text-ebc-card-ink">
            {lang === 'fr'
              ? 'Participation déjà enregistrée sur cet appareil'
              : 'Quiz Already Completed on This Device'}
          </h1>
          <p className="text-sm text-ebc-card-muted">
            {lang === 'fr'
              ? `Cet appareil a déjà terminé le quiz au nom de « ${cachedParticipation.summary.fullName} ». Pour éviter les participations multiples, vous ne pouvez pas relancer le questionnaire.`
              : `This device has already completed the quiz under “${cachedParticipation.summary.fullName}”. To prevent multiple entries, restarting the quiz is not allowed.`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onViewMyResult}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-ebc-red text-ebc-on-red text-sm font-bold cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>{lang === 'fr' ? 'Consulter mon résultat' : 'View My Result'}</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="px-5 py-3 rounded-xl border border-ebc-card-muted/30 text-ebc-card-ink text-sm font-semibold cursor-pointer"
            >
              {lang === 'fr' ? 'Retour à l’accueil' : 'Back to Home'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <button
        type="button"
        onClick={onEditIdentity}
        className="inline-flex items-center gap-2 text-sm text-ebc-gold hover:text-ebc-ivory mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>
          {lang === 'fr' ? 'Modifier mes informations' : 'Edit my information'}
        </span>
      </button>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="parchment-card rounded-2xl p-6 sm:p-10 border border-ebc-gold/40 space-y-8"
      >
        {/* Identity Summary Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-ebc-card-muted/15">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-black/5 border border-ebc-card-muted/20 flex items-center justify-center overflow-hidden shrink-0">
              {draft.photoUrl ? (
                <img
                  src={draft.photoUrl}
                  alt={draft.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-7 h-7 text-ebc-card-muted" />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-ebc-red">
                {lang === 'fr' ? 'Étape 2 sur 2 · Récapitulatif' : 'Step 2 of 2 · Summary'}
              </p>
              <h1 className="text-2xl font-display font-bold text-ebc-card-ink">
                {draft.fullName}
              </h1>
              <p className="text-xs text-ebc-card-muted/85 mt-0.5 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-ebc-red" />
                <span>
                  {draft.photoUrl
                    ? draft.photoConsent
                      ? lang === 'fr'
                        ? 'Photo ajoutée · Affichée uniquement si tu termines dans le Top 3'
                        : 'Photo added · Shown only if you finish in the Top 3'
                      : lang === 'fr'
                        ? 'Photo ajoutée · Restera privée'
                        : 'Photo added · Kept private'
                    : lang === 'fr'
                      ? 'Sans photo · Nom uniquement dans le classement'
                      : 'No photo · Name only in leaderboard'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onEditIdentity}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-ebc-card-muted/25 text-xs font-semibold text-ebc-card-ink hover:bg-white/70 transition-colors cursor-pointer self-start sm:self-center"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{lang === 'fr' ? 'Modifier' : 'Edit'}</span>
          </button>
        </div>

        {/* Instructions Grid */}
        <div>
          <h2 className="text-xl font-display font-bold text-ebc-card-ink mb-4">
            {lang === 'fr'
              ? 'Règles et déroulement du défi'
              : 'Challenge Rules & Format'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="p-4 rounded-xl bg-white/75 border border-ebc-card-muted/15">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ebc-red mb-1">
                <HelpCircle className="w-4 h-4" />
                <span>{lang === 'fr' ? 'Format' : 'Format'}</span>
              </div>
              <p className="text-lg font-display font-bold text-ebc-card-ink tabular-nums">
                {questionCount} {lang === 'fr' ? 'questions' : 'questions'}
              </p>
              <p className="text-xs text-ebc-card-muted/85 mt-0.5">
                {lang === 'fr'
                  ? 'Affichées une par une'
                  : 'Displayed one by one'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white/75 border border-ebc-card-muted/15">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ebc-red mb-1">
                <Award className="w-4 h-4" />
                <span>{lang === 'fr' ? 'Barème' : 'Scoring'}</span>
              </div>
              <p className="text-lg font-display font-bold text-ebc-card-ink tabular-nums">
                {totalPoints} {lang === 'fr' ? 'pts max' : 'max pts'}
              </p>
              <p className="text-xs text-ebc-card-muted/85 mt-0.5">
                {lang === 'fr'
                  ? 'Ex-æquo départagés au temps'
                  : 'Ties broken by shortest time'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white/75 border border-ebc-card-muted/15">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ebc-red mb-1">
                <Clock className="w-4 h-4" />
                <span>{lang === 'fr' ? 'Chronomètre' : 'Timer'}</span>
              </div>
              <p className="text-lg font-display font-bold text-ebc-card-ink tabular-nums">
                {event.timerEnabled
                  ? formatDuration(event.timerDurationSeconds)
                  : lang === 'fr'
                    ? 'Désactivé'
                    : 'Off'}
              </p>
              <p className="text-xs text-ebc-card-muted/85 mt-0.5">
                {event.timerEnabled
                  ? event.timerMode === 'total'
                    ? lang === 'fr'
                      ? 'Pour tout le quiz'
                      : 'For the entire quiz'
                    : lang === 'fr'
                      ? 'Par question'
                      : 'Per question'
                  : lang === 'fr'
                    ? 'Temps mesuré sans limite'
                    : 'Elapsed time tracked'}
              </p>
            </div>
          </div>

          <ul className="space-y-2.5 text-sm text-ebc-card-muted">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-ebc-red shrink-0 mt-1" />
              <span>
                {lang === 'fr'
                  ? 'Une seule réponse est possible par question. Sélectionnez une carte puis cliquez sur « Valider ma réponse ».'
                  : 'Only one answer is allowed per question. Select an option card then click “Validate my answer”.'}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-ebc-red shrink-0 mt-1" />
              <span>
                {event.immediateCorrections
                  ? lang === 'fr'
                    ? 'Après chaque validation, vous découvrirez immédiatement si votre réponse est correcte avec sa référence biblique.'
                    : 'After each validation, you will immediately see whether your answer is right along with its biblical reference.'
                  : lang === 'fr'
                    ? 'Vos réponses sont enregistrées immédiatement. Les corrections seront accessibles à la fin selon les paramètres de l’événement.'
                    : 'Your answers are saved immediately. Corrections will be shown at the end if enabled by the organizer.'}
              </span>
            </li>
            {event.timerEnabled && (
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-ebc-red shrink-0 mt-1" />
                <span>
                  {lang === 'fr'
                    ? 'Le chronomètre démarre dès que vous cliquez sur « Lancer le quiz ». À expiration du temps, aucune nouvelle réponse n’est acceptée.'
                    : 'The timer starts as soon as you click “Launch Quiz”. Once time expires, no further answers are accepted.'}
                </span>
              </li>
            )}
          </ul>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-ebc-red/12 border border-ebc-red/40 text-sm text-ebc-red"
          >
            {errorMsg}
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-ebc-card-muted/80">
            {lang === 'fr'
              ? `Tentatives autorisées : ${event.maxAttemptsPerName}`
              : `Allowed attempts: ${event.maxAttemptsPerName}`}
          </p>

          <button
            type="button"
            disabled={starting}
            onClick={handleLaunch}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl text-base font-bold bg-ebc-red text-ebc-on-red shadow-xl transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {starting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{lang === 'fr' ? 'Préparation...' : 'Starting...'}</span>
              </>
            ) : (
              <>
                <span>{lang === 'fr' ? 'LANCER LE QUIZ' : 'LAUNCH QUIZ'}</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
