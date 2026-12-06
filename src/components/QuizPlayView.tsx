import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from 'lucide-react';
import type {
  AttemptAnswerRecord,
  Language,
  ParticipantDraft,
  QuizAttemptSummary,
  QuizEvent,
  QuizQuestion,
} from '../types/quiz';
import {
  completeQuizAttempt,
  fetchQuestionSolution,
  recordQuestionAnswer,
} from '../services/quizService';
import { computeQuizResults, formatDuration } from '../utils/quizLogic';

interface QuizPlayViewProps {
  event: QuizEvent;
  lang: Language;
  isSeededInDb: boolean;
  attemptId: string;
  draft: ParticipantDraft;
  questions: QuizQuestion[];
  onCompleted: (
    summary: QuizAttemptSummary,
    answers: Record<string, AttemptAnswerRecord>
  ) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuizPlayView: React.FC<QuizPlayViewProps> = ({
  event,
  lang,
  isSeededInDb,
  attemptId,
  draft,
  questions,
  onCompleted,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [validating, setValidating] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [revealedRecord, setRevealedRecord] = useState<AttemptAnswerRecord | null>(
    null
  );
  const [answersMap, setAnswersMap] = useState<Record<string, AttemptAnswerRecord>>(
    {}
  );
  const [provisionalScore, setProvisionalScore] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    event.timerEnabled ? event.timerDurationSeconds : 0
  );
  const [timeExpired, setTimeExpired] = useState(false);
  const [autoCountdown, setAutoCountdown] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const quizStartedAtMs = useRef<number>(Date.now());
  const answersRef = useRef<Record<string, AttemptAnswerRecord>>({});
  const finalizingRef = useRef(false);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const progressPercent =
    totalQuestions > 0
      ? Math.round(
          ((currentIndex + (revealedRecord ? 1 : 0)) / totalQuestions) * 100
        )
      : 0;

  const finalizeQuiz = useCallback(
    async (finalAnswers: Record<string, AttemptAnswerRecord>) => {
      if (finalizingRef.current) return;
      finalizingRef.current = true;
      setFinishing(true);

      const elapsedSeconds = Math.max(
        1,
        Math.round((Date.now() - quizStartedAtMs.current) / 1000)
      );

      // Ensure solutions exist for any unanswered questions (e.g. if total timer expired)
      const completeAnswers: Record<string, AttemptAnswerRecord> = {
        ...finalAnswers,
      };
      for (const q of questions) {
        if (!completeAnswers[q.id]) {
          try {
            const sol = await fetchQuestionSolution(q.id, isSeededInDb);
            completeAnswers[q.id] = {
              questionId: q.id,
              selectedIndex: -1,
              isCorrect: false,
              pointsEarned: 0,
              correctIndex: sol.correctIndex,
              explanationFr: sol.explanationFr,
              explanationEn: sol.explanationEn,
              reference: sol.reference,
            };
          } catch {
            completeAnswers[q.id] = {
              questionId: q.id,
              selectedIndex: -1,
              isCorrect: false,
              pointsEarned: 0,
              correctIndex: 0,
              explanationFr: '',
              explanationEn: '',
              reference: '',
            };
          }
        }
      }

      const results = computeQuizResults(questions, completeAnswers, elapsedSeconds);

      try {
        await completeQuizAttempt({
          attemptId,
          eventId: event.id,
          fullName: draft.fullName,
          photoUrl: draft.photoUrl,
          photoConsent: draft.photoConsent,
          score: results.score,
          maxPoints: results.maxPoints,
          correctCount: results.correctCount,
          wrongCount: results.wrongCount,
          totalQuestions: results.totalQuestions,
          percentage: results.percentage,
          durationSeconds: results.durationSeconds,
        });
      } catch (err) {
        console.error('Error saving final attempt:', err);
      }

      const summary: QuizAttemptSummary = {
        id: attemptId,
        eventId: event.id,
        fullName: draft.fullName,
        normalizedName: draft.fullName.trim().toLowerCase(),
        photoUrl: draft.photoUrl,
        photoConsent: draft.photoConsent,
        language: lang,
        status: 'completed',
        score: results.score,
        maxPoints: results.maxPoints,
        correctCount: results.correctCount,
        wrongCount: results.wrongCount,
        totalQuestions: results.totalQuestions,
        percentage: results.percentage,
        durationSeconds: results.durationSeconds,
        startedAtIso: new Date(quizStartedAtMs.current).toISOString(),
        finishedAtIso: new Date().toISOString(),
      };

      onCompleted(summary, completeAnswers);
    },
    [attemptId, draft, event.id, isSeededInDb, lang, onCompleted, questions]
  );

  // Main Timer Interval
  useEffect(() => {
    if (!event.timerEnabled || finishing || timeExpired) return;

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [event.timerEnabled, finishing, timeExpired, currentIndex]);

  // Handle Timer Reaching Zero
  useEffect(() => {
    if (!event.timerEnabled || remainingSeconds > 0 || finalizingRef.current) return;

    if (event.timerMode === 'total') {
      setTimeExpired(true);
      void finalizeQuiz(answersRef.current);
      return;
    }

    // Per-question expiration
    if (!revealedRecord && currentQuestion) {
      setTimeExpired(true);
      void (async () => {
        try {
          const sol = await fetchQuestionSolution(currentQuestion.id, isSeededInDb);
          const timeoutRecord: AttemptAnswerRecord = {
            questionId: currentQuestion.id,
            selectedIndex: -1,
            isCorrect: false,
            pointsEarned: 0,
            correctIndex: sol.correctIndex,
            explanationFr: sol.explanationFr,
            explanationEn: sol.explanationEn,
            reference: sol.reference,
          };
          await recordQuestionAnswer(attemptId, {
            questionId: currentQuestion.id,
            selectedIndex: -1,
            isCorrect: false,
            pointsEarned: 0,
          });
          const nextMap = { ...answersRef.current, [currentQuestion.id]: timeoutRecord };
          answersRef.current = nextMap;
          setAnswersMap(nextMap);

          if (currentIndex + 1 < totalQuestions) {
            setCurrentIndex((i) => i + 1);
            setSelectedOption(null);
            setRevealedRecord(null);
            setTimeExpired(false);
            setRemainingSeconds(event.timerDurationSeconds);
          } else {
            await finalizeQuiz(nextMap);
          }
        } catch {
          await finalizeQuiz(answersRef.current);
        }
      })();
    }
  }, [
    attemptId,
    currentIndex,
    currentQuestion,
    event.timerDurationSeconds,
    event.timerEnabled,
    event.timerMode,
    finalizeQuiz,
    isSeededInDb,
    remainingSeconds,
    revealedRecord,
    totalQuestions,
  ]);

  const handleNextQuestion = useCallback(() => {
    setAutoCountdown(null);
    if (currentIndex + 1 < totalQuestions) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setRevealedRecord(null);
      setErrorMsg(null);
      if (event.timerEnabled && event.timerMode === 'per_question') {
        setRemainingSeconds(event.timerDurationSeconds);
        setTimeExpired(false);
      }
    } else {
      void finalizeQuiz(answersRef.current);
    }
  }, [
    currentIndex,
    event.timerDurationSeconds,
    event.timerEnabled,
    event.timerMode,
    finalizeQuiz,
    totalQuestions,
  ]);

  // Optional Auto-Advance Countdown after validation
  useEffect(() => {
    if (!revealedRecord || event.autoAdvanceSeconds <= 0) return;

    setAutoCountdown(event.autoAdvanceSeconds);
    const interval = window.setInterval(() => {
      setAutoCountdown((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(interval);
          handleNextQuestion();
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [revealedRecord, event.autoAdvanceSeconds, handleNextQuestion]);

  const handleValidateAnswer = async () => {
    if (
      selectedOption === null ||
      !currentQuestion ||
      validating ||
      revealedRecord ||
      timeExpired
    ) {
      return;
    }

    setValidating(true);
    setErrorMsg(null);

    try {
      const sol = await fetchQuestionSolution(currentQuestion.id, isSeededInDb);
      const isCorrect = selectedOption === sol.correctIndex;
      const pointsEarned = isCorrect ? currentQuestion.points : 0;

      await recordQuestionAnswer(attemptId, {
        questionId: currentQuestion.id,
        selectedIndex: selectedOption,
        isCorrect,
        pointsEarned,
      });

      const record: AttemptAnswerRecord = {
        questionId: currentQuestion.id,
        selectedIndex: selectedOption,
        isCorrect,
        pointsEarned,
        correctIndex: sol.correctIndex,
        explanationFr: sol.explanationFr,
        explanationEn: sol.explanationEn,
        reference: sol.reference,
      };

      const updatedMap = { ...answersRef.current, [currentQuestion.id]: record };
      answersRef.current = updatedMap;
      setAnswersMap(updatedMap);
      setProvisionalScore((prev) => prev + pointsEarned);
      setRevealedRecord(record);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'fr'
            ? 'Erreur lors de la validation de la réponse.'
            : 'Error validating your answer.'
      );
    } finally {
      setValidating(false);
    }
  };

  if (!currentQuestion || finishing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="dark-parchment-panel rounded-2xl p-10 border border-ebc-gold/30 inline-flex flex-col items-center gap-4">
          <Loader2 className="w-9 h-9 text-ebc-gold animate-spin" />
          <p className="text-lg font-display font-bold text-ebc-ivory">
            {lang === 'fr'
              ? 'Calcul et enregistrement de vos résultats...'
              : 'Calculating and saving your results...'}
          </p>
        </div>
      </div>
    );
  }

  const questionPrompt =
    lang === 'fr' ? currentQuestion.questionFr : currentQuestion.questionEn;
  const options =
    lang === 'fr' ? currentQuestion.optionsFr : currentQuestion.optionsEn;
  const isLastQuestion = currentIndex + 1 === totalQuestions;
  const isTimerLow = event.timerEnabled && remainingSeconds <= 20;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Top Quiz HUD: Question Counter, Score, Progress %, Timer */}
      <div className="dark-parchment-panel rounded-2xl p-4 sm:p-5 border border-ebc-gold/30 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3.5">
          <div className="flex items-center gap-3">
            <span className="font-mono-tabular text-sm sm:text-base font-semibold tracking-wider text-ebc-gold">
              QUESTION {String(currentIndex + 1).padStart(2, '0')} /{' '}
              {String(totalQuestions).padStart(2, '0')}
            </span>
            {currentQuestion.characterTag && (
              <>
                <span className="text-ebc-gold/40" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs sm:text-sm text-ebc-ivory/80">
                  {currentQuestion.characterTag}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-5 text-sm">
            <div className="flex items-center gap-1.5">
              <span className="text-ebc-ivory/70 text-xs uppercase tracking-wider">
                {lang === 'fr' ? 'Score' : 'Score'}
              </span>
              <span className="font-mono-tabular font-bold text-ebc-gold">
                {provisionalScore} pts
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-ebc-ivory/70 text-xs uppercase tracking-wider">
                {lang === 'fr' ? 'Progrès' : 'Progress'}
              </span>
              <span className="font-mono-tabular font-bold text-ebc-ivory">
                {progressPercent}%
              </span>
            </div>

            {event.timerEnabled && (
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono-tabular font-bold ${
                  isTimerLow
                    ? 'bg-ebc-red/30 border-ebc-red text-ebc-ivory'
                    : 'bg-black/25 border-ebc-gold/30 text-ebc-gold'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{formatDuration(remainingSeconds)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Animated Progress Bar */}
        <div
          className="h-2.5 w-full rounded-full bg-black/30 overflow-hidden border border-ebc-gold/20"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <motion.div
            className="h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${event.primaryColor || '#B50912'} 0%, ${event.goldColor || '#D6A354'} 100%)`,
            }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(4, progressPercent)}%` }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      {/* Single Question Interactive Stage */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentQuestion.id}
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -18 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="parchment-card rounded-2xl p-6 sm:p-9 border border-ebc-gold/45"
        >
          <div className="flex items-center justify-between gap-4 text-xs font-semibold text-ebc-card-muted/85 mb-3">
            <span>
              {lang === 'fr' ? 'Énigme en cours' : 'Current Clue'} ·{' '}
              {currentQuestion.points} pts
            </span>
            <span>
              {Object.keys(answersMap).length} / {totalQuestions}{' '}
              {lang === 'fr' ? 'validées' : 'answered'}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl lg:text-3xl font-display font-bold text-ebc-card-ink leading-snug mb-6">
            {questionPrompt}
          </h2>

          {currentQuestion.imageUrl && (
            <div className="mb-6 rounded-xl overflow-hidden border border-ebc-card-muted/20 max-h-64 bg-black/5">
              <img
                src={currentQuestion.imageUrl}
                alt={questionPrompt}
                referrerPolicy="no-referrer"
                className="w-full h-full max-h-64 object-cover"
              />
            </div>
          )}

          {/* 4 Large Interactive Answer Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 mb-6">
            {options.map((optionText, idx) => {
              const isSelected = selectedOption === idx;
              const isRevealed = Boolean(revealedRecord);
              const showCorrectness = isRevealed && event.immediateCorrections;
              const isThisCorrectOption =
                showCorrectness && revealedRecord?.correctIndex === idx;
              const isThisWrongSelected =
                showCorrectness &&
                isSelected &&
                revealedRecord &&
                !revealedRecord.isCorrect;

              let cardClasses =
                'bg-white/90 border-[#4A3025]/20 text-[#1A110E] hover:border-ebc-red/60 hover:bg-white';
              if (isSelected && !isRevealed) {
                cardClasses =
                  'bg-[#281A15] border-ebc-red text-[#FFFDF9] shadow-lg ring-2 ring-ebc-red/40';
              } else if (isThisCorrectOption) {
                cardClasses =
                  'bg-emerald-950 border-emerald-500 text-emerald-50 shadow-md ring-2 ring-emerald-500/35';
              } else if (isThisWrongSelected) {
                cardClasses =
                  'bg-[#7D050B] border-ebc-red text-[#FFFDF9] shadow-md';
              } else if (isRevealed) {
                cardClasses =
                  'bg-white/55 border-[#4A3025]/15 text-[#4A3025]/70';
              }

              return (
                <motion.button
                  key={`${currentQuestion.id}-opt-${idx}`}
                  type="button"
                  disabled={isRevealed || validating || timeExpired}
                  onClick={() => setSelectedOption(idx)}
                  animate={
                    isThisWrongSelected
                      ? { x: [0, -6, 6, -4, 4, 0] }
                      : isThisCorrectOption
                        ? { scale: [1, 1.02, 1] }
                        : {}
                  }
                  transition={{ duration: 0.3 }}
                  className={`group relative flex items-start gap-3.5 p-4 sm:p-5 rounded-xl border-2 text-left transition-all cursor-pointer disabled:cursor-default min-h-[76px] ${cardClasses}`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono-tabular font-bold text-sm shrink-0 transition-colors ${
                      isSelected && !isRevealed
                        ? 'bg-ebc-red text-ebc-on-red'
                        : isThisCorrectOption
                          ? 'bg-emerald-500 text-emerald-950'
                          : isThisWrongSelected
                            ? 'bg-ebc-red text-ebc-on-red'
                            : 'bg-[#281A15]/10 text-[#1A110E] group-hover:bg-ebc-red/15'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="text-sm sm:text-base font-medium leading-snug pt-0.5 flex-1">
                    {optionText}
                  </span>
                  {isThisCorrectOption && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                  )}
                  {isThisWrongSelected && (
                    <XCircle className="w-5 h-5 text-red-200 shrink-0 mt-0.5" />
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Immediate Feedback & Biblical Explanation Panel */}
          {revealedRecord && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={`mb-6 p-5 rounded-xl border ${
                !event.immediateCorrections
                  ? 'bg-black/5 border-ebc-card-muted/25 text-ebc-card-ink'
                  : revealedRecord.isCorrect
                    ? 'bg-emerald-950/10 border-emerald-700/35 text-[#143326]'
                    : 'bg-ebc-red/10 border-ebc-red/35 text-ebc-red'
              }`}
            >
              {event.immediateCorrections ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-base">
                      {revealedRecord.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                          <span>
                            {lang === 'fr'
                              ? `Bonne réponse ! +${revealedRecord.pointsEarned} pts`
                              : `Correct answer! +${revealedRecord.pointsEarned} pts`}
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-5 h-5 text-ebc-red" />
                          <span>
                            {lang === 'fr'
                              ? 'Réponse incorrecte'
                              : 'Incorrect answer'}
                          </span>
                        </>
                      )}
                    </div>
                    {revealedRecord.reference && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ebc-card-muted">
                        <BookOpen className="w-3.5 h-3.5 text-ebc-red" />
                        {revealedRecord.reference}
                      </span>
                    )}
                  </div>
                  {(lang === 'fr'
                    ? revealedRecord.explanationFr
                    : revealedRecord.explanationEn) && (
                    <p className="text-sm leading-relaxed text-ebc-card-ink">
                      {lang === 'fr'
                        ? revealedRecord.explanationFr
                        : revealedRecord.explanationEn}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-ebc-card-ink" />
                  <span>
                    {lang === 'fr'
                      ? 'Votre réponse a bien été enregistrée.'
                      : 'Your answer has been recorded.'}
                  </span>
                </div>
              )}
            </motion.div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-ebc-red/12 border border-ebc-red/40 text-sm text-ebc-red"
            >
              {errorMsg}
            </div>
          )}

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-ebc-card-muted/15">
            <p className="text-xs text-ebc-card-muted/80">
              {autoCountdown !== null
                ? lang === 'fr'
                  ? `Question suivante dans ${autoCountdown} s...`
                  : `Next question in ${autoCountdown}s...`
                : lang === 'fr'
                  ? `Participant : ${draft.fullName}`
                  : `Participant: ${draft.fullName}`}
            </p>

            {!revealedRecord ? (
              <button
                type="button"
                disabled={selectedOption === null || validating || timeExpired}
                onClick={handleValidateAnswer}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold bg-ebc-red text-ebc-on-red shadow-lg transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                {validating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{lang === 'fr' ? 'Validation...' : 'Validating...'}</span>
                  </>
                ) : (
                  <span>
                    {lang === 'fr' ? 'VALIDER MA RÉPONSE' : 'VALIDATE MY ANSWER'}
                  </span>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold bg-[#281A15] text-[#FFFDF9] shadow-lg hover:bg-[#3A2720] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>
                  {isLastQuestion
                    ? lang === 'fr'
                      ? 'VOIR MES RÉSULTATS'
                      : 'VIEW MY RESULTS'
                    : lang === 'fr'
                      ? 'QUESTION SUIVANTE'
                      : 'NEXT QUESTION'}
                </span>
                <ArrowRight className="w-4 h-4 text-ebc-gold" />
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
