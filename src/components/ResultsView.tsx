import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Home,
  Lock,
  Trophy,
  User,
  XCircle,
} from 'lucide-react';
import type {
  AttemptAnswerRecord,
  Language,
  QuizAttemptSummary,
  QuizEvent,
  QuizQuestion,
} from '../types/quiz';
import { formatClosingDeadline, formatDuration, getEncouragementTier } from '../utils/quizLogic';

interface ResultsViewProps {
  event: QuizEvent;
  lang: Language;
  summary: QuizAttemptSummary;
  questions: QuizQuestion[];
  answers: Record<string, AttemptAnswerRecord>;
  onGoHome: () => void;
  onOpenLeaderboard: () => void;
}

const CELEBRATION_PIECES = [
  { x: -120, y: -45, delay: 0.05, color: '#D6A354' },
  { x: -80, y: -70, delay: 0.12, color: '#B50912' },
  { x: -35, y: -85, delay: 0.08, color: '#F3E9D9' },
  { x: 35, y: -85, delay: 0.14, color: '#D6A354' },
  { x: 85, y: -65, delay: 0.06, color: '#B50912' },
  { x: 125, y: -40, delay: 0.16, color: '#D6A354' },
];

export const ResultsView: React.FC<ResultsViewProps> = ({
  event,
  lang,
  summary,
  questions,
  answers,
  onGoHome,
  onOpenLeaderboard,
}) => {
  const [showCorrections, setShowCorrections] = useState(false);
  const encouragement = getEncouragementTier(summary.percentage, lang);
  const confirmationMsg =
    lang === 'fr' ? event.confirmationMessageFr : event.confirmationMessageEn;
  const deadlineShort = formatClosingDeadline(
    event.closeAt || '2026-12-09T23:59',
    lang,
    'short'
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Main Celebration & Score Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="parchment-card rounded-2xl p-6 sm:p-10 border border-ebc-gold/50 relative overflow-hidden"
      >
        {/* Subtle Celebration Animation on Completion */}
        <div className="relative flex flex-col items-center text-center pb-7 border-b border-ebc-card-muted/15">
          <div className="relative mb-4">
            {CELEBRATION_PIECES.map((p, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                animate={{
                  opacity: [0, 1, 0],
                  x: p.x,
                  y: p.y,
                  scale: [0.5, 1.15, 0.7],
                  rotate: [0, 140],
                }}
                transition={{ duration: 1.4, delay: p.delay, ease: 'easeOut' }}
                className="w-2.5 h-2.5 rounded-sm absolute left-1/2 top-1/2 pointer-events-none"
                style={{ backgroundColor: p.color }}
              />
            ))}

            {summary.photoUrl && summary.photoConsent ? (
              <img
                src={summary.photoUrl}
                alt={summary.fullName}
                referrerPolicy="no-referrer"
                className="w-24 h-24 rounded-2xl object-cover border-4 border-ebc-gold shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-[#281A15] border-4 border-ebc-gold flex items-center justify-center shadow-lg">
                {summary.photoUrl ? (
                  <Award className="w-10 h-10 text-ebc-gold" />
                ) : (
                  <User className="w-10 h-10 text-ebc-gold" />
                )}
              </div>
            )}
          </div>

          <p className="text-xs font-bold uppercase tracking-widest text-ebc-red mb-1">
            {encouragement.title}
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-ebc-card-ink">
            {summary.fullName}
          </h1>
          <p className="text-sm sm:text-base text-ebc-card-muted max-w-2xl mt-3 leading-relaxed">
            {encouragement.body}
          </p>
          <p className="text-xs font-semibold text-ebc-red mt-2">
            {encouragement.verse}
          </p>
        </div>

        {/* 4 Metric Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-7 border-b border-ebc-card-muted/15">
          <div className="p-4 rounded-xl bg-white/85 border border-ebc-card-muted/15 text-center">
            <p className="text-xs uppercase tracking-wider text-ebc-card-muted/85 font-semibold">
              {lang === 'fr' ? 'Score final' : 'Final Score'}
            </p>
            <p className="text-2xl sm:text-3xl font-display font-bold text-ebc-red tabular-nums mt-1">
              {summary.score}
              <span className="text-sm font-normal text-ebc-card-muted">
                /{summary.maxPoints}
              </span>
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/85 border border-ebc-card-muted/15 text-center">
            <p className="text-xs uppercase tracking-wider text-ebc-card-muted/85 font-semibold">
              {lang === 'fr' ? 'Réussite' : 'Accuracy'}
            </p>
            <p className="text-2xl sm:text-3xl font-display font-bold text-ebc-card-ink tabular-nums mt-1">
              {summary.percentage}%
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/85 border border-ebc-card-muted/15 text-center">
            <p className="text-xs uppercase tracking-wider text-ebc-card-muted/85 font-semibold">
              {lang === 'fr' ? 'Bonnes / Erreurs' : 'Right / Wrong'}
            </p>
            <p className="text-2xl sm:text-3xl font-display font-bold text-ebc-card-ink tabular-nums mt-1">
              {summary.correctCount}
              <span className="text-base font-normal text-ebc-card-muted/75">
                {' '}
                / {summary.wrongCount}
              </span>
            </p>
          </div>

          <div className="p-4 rounded-xl bg-white/85 border border-ebc-card-muted/15 text-center">
            <p className="text-xs uppercase tracking-wider text-ebc-card-muted/85 font-semibold flex items-center justify-center gap-1">
              <Clock className="w-3.5 h-3.5 text-ebc-red" />
              <span>{lang === 'fr' ? 'Temps réalisé' : 'Time Taken'}</span>
            </p>
            <p className="text-2xl sm:text-3xl font-display font-bold text-ebc-card-ink tabular-nums mt-1">
              {formatDuration(summary.durationSeconds)}
            </p>
          </div>
        </div>

        {/* Confirmation Note & Privacy Reminder */}
        <div className="pt-6 space-y-4">
          <p className="text-sm text-ebc-card-muted leading-relaxed text-center">
            {confirmationMsg}
          </p>

          {summary.photoUrl && summary.photoConsent && (
            <p className="text-xs text-ebc-card-muted/85 text-center">
              {lang === 'fr'
                ? 'Rappel : seules les photos des 3 meilleurs participants au classement final sont affichées publiquement.'
                : 'Reminder: only the photos of the Top 3 participants on the final leaderboard are displayed publicly.'}
            </p>
          )}

          {event.leaderboardShowPerformance === false ? (
            <div className="mx-auto max-w-xl p-3.5 rounded-xl bg-ebc-gold/15 border border-ebc-gold/45 flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-ebc-card-ink text-center">
              <Lock className="w-4 h-4 text-ebc-red shrink-0" />
              <span>
                {lang === 'fr'
                  ? `Le classement ne sera visible qu’à la clôture du questionnaire (${deadlineShort}).`
                  : `The leaderboard will only be visible once the quiz closes (${deadlineShort}).`}
              </span>
            </div>
          ) : !event.leaderboardShowNames ? (
            <div className="mx-auto max-w-xl p-3.5 rounded-xl bg-ebc-gold/15 border border-ebc-gold/45 flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-ebc-card-ink text-center">
              <Lock className="w-4 h-4 text-ebc-red shrink-0" />
              <span>
                {lang === 'fr'
                  ? 'Le classement des performances (scores et temps) est visible. Les noms et photos restent masqués jusqu’au jour de la proclamation.'
                  : 'Performance standings (scores and times) are visible. Names and photos stay hidden until proclamation day.'}
              </span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {event.publishCorrections && (
              <button
                type="button"
                onClick={() => setShowCorrections((prev) => !prev)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-ebc-red text-ebc-on-red shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                <span>
                  {showCorrections
                    ? lang === 'fr'
                      ? 'Masquer les corrections'
                      : 'Hide Corrections'
                    : lang === 'fr'
                      ? 'Consulter les corrections'
                      : 'Review Corrections'}
                </span>
                {showCorrections ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            )}

            {event.leaderboardShowPerformance !== false && (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-[#281A15] text-[#FFFDF9] hover:bg-[#3A2720] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trophy className="w-4 h-4 text-ebc-gold" />
                <span>
                  {lang === 'fr' ? 'Voir le classement' : 'View Leaderboard'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border border-ebc-card-muted/30 text-ebc-card-ink hover:bg-white/75 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4" />
              <span>{lang === 'fr' ? 'Retour à l’accueil' : 'Back to Home'}</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Expandable Corrections Panel */}
      {event.publishCorrections && showCorrections && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="dark-parchment-panel rounded-2xl p-6 sm:p-8 border border-ebc-gold/30 space-y-5"
        >
          <div className="border-b border-ebc-gold/20 pb-4">
            <h2 className="text-2xl font-display font-bold text-ebc-ivory">
              {lang === 'fr'
                ? 'Corrections et références bibliques'
                : 'Answer Review & Biblical References'}
            </h2>
            <p className="text-xs text-ebc-ivory/70 mt-1">
              {lang === 'fr'
                ? 'Retrouve chaque question, ta réponse et le passage associé.'
                : 'Review each question, your choice, and the corresponding Scripture.'}
            </p>
          </div>

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const ans = answers[q.id];
              const options = lang === 'fr' ? q.optionsFr : q.optionsEn;
              const prompt = lang === 'fr' ? q.questionFr : q.questionEn;
              const explanation = ans
                ? lang === 'fr'
                  ? ans.explanationFr
                  : ans.explanationEn
                : '';

              return (
                <div
                  key={q.id}
                  className="p-5 rounded-xl bg-ebc-brown/25 border border-ebc-gold/25 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono-tabular text-ebc-gold font-semibold">
                      Q{String(idx + 1).padStart(2, '0')} · {q.points} pts
                    </span>
                    {ans?.isCorrect ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-700 text-white font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {lang === 'fr' ? 'Correct' : 'Correct'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-ebc-red text-ebc-on-red font-semibold">
                        <XCircle className="w-3.5 h-3.5" />
                        {lang === 'fr' ? 'Incorrect' : 'Incorrect'}
                      </span>
                    )}
                  </div>

                  <p className="text-base font-display font-semibold text-ebc-ivory">
                    {prompt}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                    <div className="p-2.5 rounded-lg bg-ebc-dark/45 border border-ebc-gold/20">
                      <span className="text-ebc-ivory/70 block mb-0.5">
                        {lang === 'fr' ? 'Ta réponse' : 'Your answer'}
                      </span>
                      <span className="text-ebc-ivory font-medium">
                        {ans && ans.selectedIndex >= 0
                          ? options[ans.selectedIndex]
                          : lang === 'fr'
                            ? 'Non répondu (temps écoulé)'
                            : 'Unanswered (time expired)'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-emerald-600/15 border border-emerald-600/45">
                      <span className="text-ebc-ivory/75 font-semibold block mb-0.5">
                        {lang === 'fr' ? 'Bonne réponse' : 'Correct answer'}
                      </span>
                      <span className="text-ebc-ivory font-semibold">
                        {ans ? options[ans.correctIndex] : '—'}
                      </span>
                    </div>
                  </div>

                  {explanation && (
                    <p className="text-xs text-ebc-ivory/80 leading-relaxed pt-1">
                      {ans?.reference && (
                        <strong className="text-ebc-gold mr-1.5">
                          [{ans.reference}]
                        </strong>
                      )}
                      {explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
};
