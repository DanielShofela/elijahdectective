import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Award, BookOpen, CalendarClock, Clock, Globe, HelpCircle, Lock, ShieldAlert } from 'lucide-react';
import type { Language, QuizEvent } from '../types/quiz';
import type { CachedParticipationRecord } from '../utils/deviceParticipationCache';
import { formatClosingDeadline, formatDuration, isEventWindowOpen } from '../utils/quizLogic';
import { PuzzlePiece3D } from './BrandMark';

interface HomeViewProps {
  event: QuizEvent;
  lang: Language;
  questionCount: number;
  totalPoints: number;
  cachedParticipation: CachedParticipationRecord | null;
  onChangeLang: (lang: Language) => void;
  onStartQuiz: () => void;
  onViewMyResult: () => void;
  onOpenLeaderboard: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  event,
  lang,
  questionCount,
  totalPoints,
  cachedParticipation,
  onChangeLang,
  onStartQuiz,
  onViewMyResult,
  onOpenLeaderboard,
}) => {
  const windowStatus = isEventWindowOpen(event);
  const effectiveDeadline = event.closeAt || '2026-12-09T23:59';
  const deadlineShort = formatClosingDeadline(effectiveDeadline, lang, 'short');
  const deadlineFull = formatClosingDeadline(effectiveDeadline, lang, 'full');
  const title = lang === 'fr' ? event.titleFr : event.titleEn;
  const subtitle = lang === 'fr' ? event.subtitleFr : event.subtitleEn;
  const programTitle = lang === 'fr' ? event.programTitleFr : event.programTitleEn;
  const description = lang === 'fr' ? event.descriptionFr : event.descriptionEn;

  return (
    <div className="relative overflow-hidden">
      {/* Main Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-14 lg:pt-12 lg:pb-20">
        {/* Top contextual program & language selector bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-4 border-b border-ebc-gold/20">
          <div className="flex items-center gap-3">
            {event.programLogoUrl ? (
              <img
                src={event.programLogoUrl}
                alt={programTitle}
                referrerPolicy="no-referrer"
                className="h-9 w-auto object-contain rounded"
              />
            ) : (
              <PuzzlePiece3D className="w-7 h-7 shrink-0" rotateDeg={-8} />
            )}
            <div className="leading-tight">
              <p className="text-xs font-bold uppercase tracking-widest text-ebc-gold">
                {programTitle}
              </p>
              <p className="text-xs text-ebc-ivory/75">
                {lang === 'fr'
                  ? 'The Strong Tower Cathedral · Communauté des Jeunes'
                  : 'The Strong Tower Cathedral · Youth Community'}
              </p>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg border border-ebc-gold/35 dark-parchment-panel"
            role="group"
            aria-label={lang === 'fr' ? 'Choix de langue' : 'Language selector'}
          >
            <span className="px-2 text-ebc-gold" aria-hidden="true">
              <Globe className="w-4 h-4" />
            </span>
            <button
              type="button"
              onClick={() => onChangeLang('fr')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'fr'
                  ? 'bg-ebc-gold text-ebc-on-gold'
                  : 'text-ebc-ivory/80 hover:text-ebc-ivory'
              }`}
            >
              Français
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-ebc-gold text-ebc-on-gold'
                  : 'text-ebc-ivory/80 hover:text-ebc-ivory'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* 2-Column Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: Editorial Presentation & Primary CTA */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col justify-between dark-parchment-panel rounded-2xl p-6 sm:p-9 border border-ebc-gold/30 relative overflow-hidden"
          >
            <div>
              {/* Clean two-line kicker (no dangling middot on wrap) */}
              <div className="mb-3 space-y-1">
                <p className="text-xs font-bold tracking-widest uppercase text-ebc-gold">
                  {programTitle}
                </p>
                <p className="text-xs font-semibold tracking-wider uppercase text-ebc-ivory/75">
                  {subtitle}
                </p>
              </div>

              <h1 className="text-3xl sm:text-5xl font-display font-bold text-ebc-ivory leading-[1.12] tracking-tight text-balance mb-5">
                {title}
              </h1>

              {/* Bilingual tagline block */}
              <div className="mb-6 space-y-1.5 pb-5 border-b border-ebc-gold/20">
                <p className="text-lg sm:text-xl font-display italic text-ebc-ivory leading-snug">
                  « {event.taglineFr} »
                </p>
                <p className="text-sm text-ebc-gold/90 italic">
                  “{event.taglineEn}”
                </p>
              </div>

              <p className="text-sm sm:text-base text-ebc-ivory/85 leading-relaxed mb-8 max-w-2xl">
                {description}
              </p>
            </div>

            <div>
              {/* Closing Deadline Notice (e.g. Wednesday at 23:59) */}
              {windowStatus.allowed && (
                <div className="mb-5 p-3.5 rounded-xl bg-ebc-gold/15 border border-ebc-gold/40 flex items-start gap-2.5 text-xs sm:text-sm text-ebc-ivory">
                  <CalendarClock className="w-4 h-4 text-ebc-gold shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">
                      {lang === 'fr'
                        ? `Fin du questionnaire : ${deadlineShort}`
                        : `Quiz closes: ${deadlineShort}`}
                    </span>
                    <span className="text-ebc-ivory/75 ml-1.5">
                      ({deadlineFull})
                    </span>
                  </div>
                </div>
              )}

              {/* Closed / Paused notice if applicable */}
              {!windowStatus.allowed && (
                <div className="mb-5 p-4 rounded-xl bg-ebc-red/20 border border-ebc-red/50 text-sm text-ebc-ivory">
                  {lang === 'fr' ? windowStatus.reasonFr : windowStatus.reasonEn}
                </div>
              )}

              {/* Device already completed notice */}
              {cachedParticipation && (
                <div
                  role="status"
                  className="mb-5 p-4 rounded-xl bg-ebc-red/20 border border-ebc-gold/55 text-sm text-ebc-ivory flex items-start gap-3"
                >
                  <ShieldAlert className="w-5 h-5 text-ebc-gold shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-ebc-ivory">
                      {lang === 'fr'
                        ? `Participation déjà enregistrée sur cet appareil (${cachedParticipation.summary.fullName})`
                        : `Participation already recorded on this device (${cachedParticipation.summary.fullName})`}
                    </p>
                    <p className="text-xs sm:text-sm text-ebc-ivory/85">
                      {lang === 'fr'
                        ? 'Pour éviter les participations multiples, une seule tentative est autorisée par appareil. Vous pouvez néanmoins consulter votre résultat personnel ci-dessous.'
                        : 'To prevent multiple entries, only one attempt is allowed per device. You can still view your personal result below.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Primary CTA & Secondary Leaderboard / Result links */}
              <div className="flex flex-wrap items-center gap-4">
                {cachedParticipation ? (
                  <>
                    <button
                      type="button"
                      onClick={onViewMyResult}
                      className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl text-base font-bold bg-ebc-red text-ebc-on-red shadow-xl transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer whitespace-nowrap"
                      style={{
                        boxShadow: '0 12px 28px -8px color-mix(in srgb, var(--ebc-red) 60%, transparent)',
                      }}
                    >
                      <Award className="w-5 h-5" />
                      <span>
                        {lang === 'fr' ? 'VOIR MON RÉSULTAT' : 'VIEW MY RESULT'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!windowStatus.allowed || questionCount === 0}
                      onClick={onStartQuiz}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold text-ebc-ivory/80 border border-ebc-ivory/30 hover:bg-ebc-red/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    >
                      <Lock className="w-4 h-4 text-ebc-gold" />
                      <span>
                        {lang === 'fr' ? 'COMMENCER LE QUIZ' : 'START THE QUIZ'}
                      </span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={!windowStatus.allowed || questionCount === 0}
                    onClick={onStartQuiz}
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl text-base font-bold bg-ebc-red text-ebc-on-red shadow-xl transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    style={{
                      boxShadow: '0 12px 28px -8px color-mix(in srgb, var(--ebc-red) 60%, transparent)',
                    }}
                  >
                    <span>
                      {lang === 'fr' ? 'COMMENCER LE QUIZ' : 'START THE QUIZ'}
                    </span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold text-ebc-ivory border border-ebc-gold/40 hover:bg-ebc-gold/15 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {event.leaderboardShowPerformance !== false ? (
                    <Award className="w-4 h-4 text-ebc-gold" />
                  ) : (
                    <Lock className="w-4 h-4 text-ebc-gold" />
                  )}
                  <span>
                    {lang === 'fr' ? 'Voir le classement' : 'View Leaderboard'}
                  </span>
                </button>
              </div>

              {event.leaderboardShowPerformance === false ? (
                <p className="mt-3 text-xs text-ebc-ivory/75 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-ebc-gold shrink-0" />
                  <span>
                    {lang === 'fr'
                      ? 'Le classement ne sera visible qu’à la clôture du questionnaire.'
                      : 'The leaderboard will only be visible once the quiz closes.'}
                  </span>
                </p>
              ) : !event.leaderboardShowNames ? (
                <p className="mt-3 text-xs text-ebc-ivory/75 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-ebc-gold shrink-0" />
                  <span>
                    {lang === 'fr'
                      ? 'Scores et temps visibles en direct · Noms et photos masqués jusqu’à la proclamation.'
                      : 'Scores and times visible live · Names and photos hidden until proclamation.'}
                  </span>
                </p>
              ) : null}
            </div>
          </motion.div>

          {/* Right Column: Uncropped Official Bible Detective Week Poster + 3D Puzzle Pieces */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 relative flex flex-col justify-between rounded-2xl overflow-hidden border border-ebc-gold/35 dark-parchment-panel"
          >
            <div className="relative aspect-square w-full overflow-hidden">
              <img
                src={event.heroPosterUrl}
                alt="Bible Detective Week — Elijah Baptist Church"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />

              {/* Subtle 3D puzzle emblem tucked cleanly in upper corner */}
              <motion.div
                initial={{ opacity: 0, y: -10, rotate: -14 }}
                animate={{ opacity: 1, y: 0, rotate: -8 }}
                transition={{ duration: 0.55, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-3 right-3 pointer-events-none"
              >
                <PuzzlePiece3D className="w-11 h-11 sm:w-12 sm:h-12" />
              </motion.div>
            </div>

            {/* Structured caption bar below artwork so poster typography is never covered */}
            <div className="p-4 sm:p-5 border-t border-ebc-gold/25 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-widest font-semibold text-ebc-gold">
                  {lang === 'fr' ? '7 Jours · 7 Énigmes' : '7 Days · 7 Puzzles'}
                </p>
                <p className="text-sm font-medium text-ebc-ivory mt-0.5">
                  {lang === 'fr'
                    ? 'Saurez-vous résoudre les mystères de la Bible ?'
                    : 'Can you solve the mysteries of the Bible?'}
                </p>
              </div>
              <PuzzlePiece3D className="w-10 h-10 shrink-0" rotateDeg={10} />
            </div>
          </motion.div>
        </div>

        {/* Full-Width 4-Column KPI / Challenge Overview Strip */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="dark-parchment-panel rounded-xl p-5 border border-ebc-gold/25">
            <div className="flex items-center gap-2 text-xs text-ebc-gold font-semibold uppercase tracking-wider mb-1.5">
              <HelpCircle className="w-4 h-4" />
              <span>{lang === 'fr' ? 'Questions' : 'Questions'}</span>
            </div>
            <p className="text-2xl sm:text-3xl font-display font-bold text-ebc-ivory tabular-nums">
              {String(questionCount).padStart(2, '0')}
            </p>
            <p className="text-xs text-ebc-ivory/70 mt-1">
              {lang === 'fr' ? 'Une par une' : 'One at a time'}
            </p>
          </div>

          <div className="dark-parchment-panel rounded-xl p-5 border border-ebc-gold/25">
            <div className="flex items-center gap-2 text-xs text-ebc-gold font-semibold uppercase tracking-wider mb-1.5">
              <Award className="w-4 h-4" />
              <span>{lang === 'fr' ? 'Points possibles' : 'Max Points'}</span>
            </div>
            <p className="text-2xl sm:text-3xl font-display font-bold text-ebc-ivory tabular-nums">
              {totalPoints} pts
            </p>
            <p className="text-xs text-ebc-ivory/70 mt-1">
              {lang === 'fr' ? 'Score + rapidité' : 'Score + speed tie-break'}
            </p>
          </div>

          <div className="dark-parchment-panel rounded-xl p-5 border border-ebc-gold/25">
            <div className="flex items-center gap-2 text-xs text-ebc-gold font-semibold uppercase tracking-wider mb-1.5">
              <Clock className="w-4 h-4" />
              <span>{lang === 'fr' ? 'Chronomètre' : 'Timer'}</span>
            </div>
            <p className="text-2xl sm:text-3xl font-display font-bold text-ebc-ivory tabular-nums">
              {event.timerEnabled ? formatDuration(event.timerDurationSeconds) : lang === 'fr' ? 'Libre' : 'Untimed'}
            </p>
            <p className="text-xs text-ebc-ivory/70 mt-1">
              {event.timerEnabled
                ? event.timerMode === 'total'
                  ? lang === 'fr'
                    ? 'Durée globale'
                    : 'Total quiz duration'
                  : lang === 'fr'
                    ? 'Par question'
                    : 'Per question'
                : lang === 'fr'
                  ? 'Sans limite'
                  : 'No limit'}
            </p>
          </div>

          <div className="dark-parchment-panel rounded-xl p-5 border border-ebc-gold/25">
            <div className="flex items-center gap-2 text-xs text-ebc-gold font-semibold uppercase tracking-wider mb-1.5">
              <BookOpen className="w-4 h-4" />
              <span>{lang === 'fr' ? 'Personnages' : 'Characters'}</span>
            </div>
            <p className="text-2xl sm:text-3xl font-display font-bold text-ebc-ivory tabular-nums">
              06
            </p>
            <p className="text-xs text-ebc-ivory/70 mt-1">
              {lang === 'fr'
                ? 'Moïse · Ruth · David · Daniel · Esther · Paul'
                : 'Moses · Ruth · David · Daniel · Esther · Paul'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
