import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Camera,
  Clock,
  Crown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Medal,
  RefreshCw,
  Share2,
  ShieldAlert,
  Trophy,
  User,
} from 'lucide-react';
import type { Language, LeaderboardEntry, QuizEvent } from '../types/quiz';
import { fetchPublicLeaderboard } from '../services/quizService';
import {
  formatClosingDeadline,
  formatDuration,
  formatMaskedParticipantLabel,
  isLeaderboardPhotoVisible,
} from '../utils/quizLogic';
import { ElijahChurchMark } from './BrandMark';

interface LeaderboardViewProps {
  event: QuizEvent;
  lang: Language;
  isAdminAuthed: boolean;
  ownAttemptId?: string | null;
  onBackHome: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  event,
  lang,
  isAdminAuthed,
  ownAttemptId = null,
  onBackHome,
}) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [whatsappCaptureMode, setWhatsappCaptureMode] = useState(false);
  const [adminViewFullIdentities, setAdminViewFullIdentities] = useState(false);

  const performanceVisible = event.leaderboardShowPerformance !== false;
  const identitiesRevealedToPublic = Boolean(event.leaderboardShowNames);
  const showNamesInUi = identitiesRevealedToPublic || (isAdminAuthed && adminViewFullIdentities);
  const showPhotosInUi = Boolean(event.leaderboardShowPhotos) && showNamesInUi;

  const loadLeaderboard = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const includeIdentities =
        identitiesRevealedToPublic || (isAdminAuthed && adminViewFullIdentities);
      const list = await fetchPublicLeaderboard(event.id, { includeIdentities });
      setEntries(list);
    } catch {
      setErrorMsg(
        lang === 'fr'
          ? 'Impossible de charger le classement pour le moment.'
          : 'Unable to load the leaderboard right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!performanceVisible && !isAdminAuthed) {
      setLoading(false);
      return;
    }
    void loadLeaderboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    event.id,
    performanceVisible,
    identitiesRevealedToPublic,
    isAdminAuthed,
    adminViewFullIdentities,
  ]);

  const effectiveDeadline = event.closeAt || '2026-12-09T23:59';
  const deadlineShort = formatClosingDeadline(effectiveDeadline, lang, 'short');
  const deadlineFull = formatClosingDeadline(effectiveDeadline, lang, 'full');

  if (!performanceVisible && !isAdminAuthed) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="parchment-card rounded-2xl p-8 sm:p-10 border border-ebc-gold/40 space-y-5">
          <div className="mx-auto w-14 h-14 rounded-full bg-ebc-card-ink/10 flex items-center justify-center text-ebc-red">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-ebc-card-ink">
            {lang === 'fr'
              ? 'Classement disponible à la clôture'
              : 'Leaderboard Available at Closing'}
          </h1>
          <p className="text-sm sm:text-base text-ebc-card-muted leading-relaxed">
            {lang === 'fr'
              ? 'Le classement ne sera visible qu’à la clôture du questionnaire.'
              : 'The leaderboard will only be visible once the quiz closes.'}
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ebc-gold/15 border border-ebc-gold/40 text-xs sm:text-sm font-semibold text-ebc-card-ink">
            <CalendarClock className="w-4 h-4 text-ebc-red shrink-0" />
            <span>
              {lang === 'fr'
                ? `Clôture prévue : ${deadlineShort} (${deadlineFull})`
                : `Scheduled closing: ${deadlineShort} (${deadlineFull})`}
            </span>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={onBackHome}
              className="px-6 py-2.5 rounded-xl bg-ebc-red text-ebc-on-red text-sm font-semibold cursor-pointer"
            >
              {lang === 'fr' ? 'Retour à l’accueil' : 'Back to Home'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const topThree = entries.slice(0, 3);
  const podiumOrder = [topThree[1], topThree[0], topThree[2]].filter(Boolean);

  const getDisplayName = (entry: LeaderboardEntry, rank: number, compact = false) => {
    const isOwn = Boolean(ownAttemptId && entry.attemptId === ownAttemptId);
    if (showNamesInUi && entry.fullName) {
      return entry.fullName;
    }
    if (compact) {
      const padded = String(Math.max(1, rank)).padStart(2, '0');
      if (isOwn) {
        return lang === 'fr' ? `Vous (#${padded})` : `You (#${padded})`;
      }
      return lang === 'fr' ? `Participant #${padded}` : `Participant #${padded}`;
    }
    return formatMaskedParticipantLabel(rank, lang, isOwn);
  };

  const renderAvatar = (entry: LeaderboardEntry, sizeClass: string, rank: number) => {
    const canShowPhoto = isLeaderboardPhotoVisible(
      rank,
      showPhotosInUi,
      entry.photoConsent,
      entry.publicPhotoUrl,
      showNamesInUi
    );
    if (canShowPhoto) {
      return (
        <img
          src={entry.publicPhotoUrl}
          alt={getDisplayName(entry, rank, true)}
          referrerPolicy="no-referrer"
          className={`${sizeClass} rounded-2xl object-cover border-2 border-ebc-gold`}
        />
      );
    }
    return (
      <div
        className={`${sizeClass} rounded-2xl bg-ebc-dark border-2 border-ebc-gold/50 flex items-center justify-center text-ebc-gold`}
        aria-hidden="true"
      >
        {showNamesInUi ? (
          <User className="w-1/2 h-1/2" />
        ) : (
          <Lock className="w-1/2 h-1/2" />
        )}
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Admin status / preview switch banner */}
      {isAdminAuthed && (
        <div className="p-4 rounded-xl bg-ebc-gold/15 border border-ebc-gold/45 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-ebc-ivory">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-ebc-gold shrink-0 mt-0.5" />
            <span>
              {identitiesRevealedToPublic
                ? 'Mode proclamation actif : les noms publics sont actuellement révélés aux participants.'
                : 'Mode anonyme actif pour le public : seuls les scores, temps et rangs sont visibles jusqu’à la proclamation.'}
            </span>
          </div>
          {!identitiesRevealedToPublic && (
            <button
              type="button"
              onClick={() => setAdminViewFullIdentities((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/45 text-xs font-bold text-ebc-gold hover:bg-ebc-gold hover:text-ebc-on-gold transition-colors cursor-pointer"
            >
              {adminViewFullIdentities ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Voir l’aperçu masqué (public)</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Afficher les vrais noms (admin)</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Anonymity notice for participants before Proclamation Day */}
      {!showNamesInUi && (
        <div
          role="status"
          className="p-4 rounded-xl bg-ebc-red/18 border border-ebc-gold/45 flex items-start gap-3 text-xs sm:text-sm text-ebc-ivory"
        >
          <Lock className="w-5 h-5 text-ebc-gold shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold text-ebc-ivory">
              {lang === 'fr'
                ? 'Identités masquées jusqu’au jour de la proclamation'
                : 'Identities Hidden Until Proclamation Day'}
            </p>
            <p className="text-ebc-ivory/85">
              {lang === 'fr'
                ? 'Toutes les participations sont classées en direct du meilleur score au score le plus faible (puis au temps le plus rapide). Les noms et photos restent masqués par l’administrateur jusqu’à la proclamation.'
                : 'All entries are ranked live from highest score to lowest score (tie-broken by fastest time). Participant names and photos remain hidden by the administrator until proclamation day.'}
            </p>
          </div>
        </div>
      )}

      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ebc-gold">
            {lang === 'fr' ? event.programTitleFr : event.programTitleEn}
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-ebc-ivory mt-1">
            {showNamesInUi
              ? lang === 'fr'
                ? 'Classement Officiel'
                : 'Official Standings'
              : lang === 'fr'
                ? 'Classement des Performances'
                : 'Performance Standings'}
          </h1>
          <p className="text-xs text-ebc-ivory/75 mt-1">
            {showNamesInUi
              ? lang === 'fr'
                ? 'Classé par score le plus élevé, puis par temps le plus rapide. Seules les photos des 3 premiers (avec accord) sont affichées.'
                : 'Ranked by highest score, then fastest completion time. Only the Top 3 winners’ photos (with permission) are displayed.'
              : lang === 'fr'
                ? `${entries.length} participation(s) classée(s) du meilleur score au plus faible · Scores et temps visibles, identités protégées.`
                : `${entries.length} entries ranked highest to lowest score · Scores and times visible, identities protected.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setWhatsappCaptureMode((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              whatsappCaptureMode
                ? 'bg-ebc-gold text-ebc-on-gold border-ebc-gold'
                : 'border-ebc-gold/40 text-ebc-ivory hover:bg-white/10'
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>
              {whatsappCaptureMode
                ? lang === 'fr'
                  ? 'Vue standard'
                  : 'Standard View'
                : lang === 'fr'
                  ? 'Mode Capture WhatsApp'
                  : 'WhatsApp Share Card'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void loadLeaderboard()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-ebc-gold/30 text-ebc-ivory hover:bg-white/10 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'fr' ? 'Actualiser' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="dark-parchment-panel rounded-2xl p-12 text-center border border-ebc-gold/25">
          <Loader2 className="w-8 h-8 text-ebc-gold animate-spin mx-auto mb-3" />
          <p className="text-sm text-ebc-ivory/80">
            {lang === 'fr' ? 'Chargement du classement...' : 'Loading standings...'}
          </p>
        </div>
      ) : errorMsg ? (
        <div className="parchment-card rounded-2xl p-8 text-center text-ebc-red">
          {errorMsg}
        </div>
      ) : entries.length === 0 ? (
        <div className="dark-parchment-panel rounded-2xl p-12 text-center border border-ebc-gold/25 space-y-3">
          <Trophy className="w-10 h-10 text-ebc-gold mx-auto" />
          <h2 className="text-xl font-display font-bold text-ebc-ivory">
            {lang === 'fr'
              ? 'Aucun résultat enregistré pour le moment'
              : 'No results recorded yet'}
          </h2>
          <p className="text-sm text-ebc-ivory/70 max-w-md mx-auto">
            {lang === 'fr'
              ? 'Sois le premier détective biblique à terminer le grand quiz récapitulatif !'
              : 'Be the first Bible detective to complete the grand recap quiz!'}
          </p>
        </div>
      ) : whatsappCaptureMode ? (
        /* Dedicated WhatsApp Poster Capture View */
        <div
          className="max-w-lg mx-auto rounded-3xl overflow-hidden border-2 border-ebc-gold shadow-2xl p-6 sm:p-8 space-y-6"
          style={{
            background: `linear-gradient(180deg, ${event.darkBgColor || '#281A15'} 0%, color-mix(in srgb, ${event.secondaryColor || '#4A3025'} 75%, ${event.darkBgColor || '#281A15'}) 50%, color-mix(in srgb, ${event.darkBgColor || '#281A15'} 82%, #000) 100%)`,
          }}
        >
          <div className="flex items-center justify-between border-b border-ebc-gold/30 pb-4">
            <ElijahChurchMark customLogoUrl={event.churchLogoUrl} compact />
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ebc-gold">
              <Camera className="w-3.5 h-3.5" />
              WhatsApp Edition
            </span>
          </div>

          <div className="text-center space-y-1">
            <p className="text-xs uppercase tracking-widest font-bold text-ebc-gold">
              {lang === 'fr' ? event.programTitleFr : event.programTitleEn}
            </p>
            <h2 className="text-2xl font-display font-bold text-ebc-ivory">
              {showNamesInUi
                ? lang === 'fr'
                  ? 'Palmarès Officiel'
                  : 'Official Winners'
                : lang === 'fr'
                  ? 'Aperçu des Performances'
                  : 'Performance Snapshot'}
            </h2>
          </div>

          <div className="space-y-3">
            {entries.slice(0, 8).map((entry, idx) => (
              <div
                key={entry.attemptId}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border ${
                  idx === 0
                    ? 'bg-ebc-gold/20 border-ebc-gold'
                    : idx < 3
                      ? 'bg-ebc-red/20 border-ebc-gold/50'
                      : 'bg-black/25 border-white/10'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-tabular font-bold text-lg w-7 text-center text-ebc-gold">
                    #{idx + 1}
                  </span>
                  {renderAvatar(entry, 'w-11 h-11 shrink-0', idx + 1)}
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-ebc-ivory truncate">
                      {getDisplayName(entry, idx + 1, true)}
                    </p>
                    <p className="text-xs text-ebc-ivory/75 tabular-nums">
                      {entry.correctCount}/{entry.totalQuestions} · {entry.percentage}%
                      {event.leaderboardShowTimes &&
                        ` · ${formatDuration(entry.durationSeconds)}`}
                    </p>
                  </div>
                </div>
                {event.leaderboardShowScores && (
                  <span className="font-mono-tabular font-bold text-base text-ebc-gold shrink-0">
                    {entry.score} pts
                  </span>
                )}
              </div>
            ))}
          </div>

          <p className="text-center text-[11px] text-ebc-ivory/65 pt-2 border-t border-ebc-gold/20">
            Elijah Baptist Church · {event.eventName}
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Special Podium */}
          {topThree.length > 0 && (
            <div
              className={
                topThree.length === 1
                  ? 'max-w-sm mx-auto'
                  : topThree.length === 2
                    ? 'grid grid-cols-1 md:grid-cols-2 max-w-2xl mx-auto gap-4 items-end'
                    : 'grid grid-cols-1 md:grid-cols-3 gap-4 items-end'
              }
            >
              {(topThree.length === 2 ? topThree : podiumOrder).map((entry) => {
                const rank = entries.findIndex((e) => e.attemptId === entry.attemptId) + 1;
                const isFirst = rank === 1;
                const isSecond = rank === 2;
                const isOwn = Boolean(ownAttemptId && entry.attemptId === ownAttemptId);
                const orderClass =
                  topThree.length >= 3
                    ? isFirst
                      ? 'md:order-2 md:-translate-y-2'
                      : isSecond
                        ? 'md:order-1'
                        : 'md:order-3'
                    : '';
                return (
                  <div
                    key={entry.attemptId}
                    className={`rounded-2xl p-6 text-center border transition-transform ${orderClass} ${
                      isFirst
                        ? 'parchment-card border-ebc-gold shadow-2xl'
                        : isSecond
                          ? 'dark-parchment-panel border-ebc-gold/45'
                          : 'dark-parchment-panel border-ebc-gold/30'
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest mb-3">
                      {isFirst ? (
                        <Crown className="w-5 h-5 text-ebc-red" />
                      ) : (
                        <Medal className="w-4 h-4 text-ebc-gold" />
                      )}
                      <span className={isFirst ? 'text-ebc-red' : 'text-ebc-gold'}>
                        {rank === 1
                          ? lang === 'fr'
                            ? '1ère Place'
                            : '1st Place'
                          : rank === 2
                            ? lang === 'fr'
                              ? '2e Place'
                              : '2nd Place'
                            : lang === 'fr'
                              ? '3e Place'
                              : '3rd Place'}
                      </span>
                    </div>

                    <div className="flex justify-center mb-3">
                      {renderAvatar(entry, isFirst ? 'w-20 h-20' : 'w-16 h-16', rank)}
                    </div>

                    <h2
                      className={`text-lg font-display font-bold truncate ${
                        isFirst ? 'text-ebc-card-ink' : 'text-ebc-ivory'
                      }`}
                    >
                      {getDisplayName(entry, rank, true)}
                    </h2>

                    {!showNamesInUi && (
                      <p
                        className={`text-[11px] mt-0.5 ${
                          isFirst ? 'text-ebc-card-muted' : 'text-ebc-ivory/70'
                        }`}
                      >
                        {isOwn
                          ? lang === 'fr'
                            ? 'Votre score (identité masquée)'
                            : 'Your score (identity hidden)'
                          : lang === 'fr'
                            ? 'Nom masqué jusqu’à la proclamation'
                            : 'Name hidden until proclamation'}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-center gap-3 text-sm tabular-nums">
                      {event.leaderboardShowScores && (
                        <span
                          className={`font-mono-tabular font-bold ${
                            isFirst ? 'text-ebc-red' : 'text-ebc-gold'
                          }`}
                        >
                          {entry.score}/{entry.maxPoints} pts
                        </span>
                      )}
                      {event.leaderboardShowTimes && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs ${
                            isFirst ? 'text-ebc-card-muted' : 'text-ebc-ivory/80'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          {formatDuration(entry.durationSeconds)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Standings Table: All Participations Ranked Highest Score -> Lowest Score */}
          <div className="dark-parchment-panel rounded-2xl border border-ebc-gold/25 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-ebc-gold/20 text-xs uppercase tracking-wider text-ebc-gold">
                    <th className="py-3.5 px-4">{lang === 'fr' ? 'Rang' : 'Rank'}</th>
                    <th className="py-3.5 px-4">
                      {lang === 'fr' ? 'Participation' : 'Participant'}
                    </th>
                    {event.leaderboardShowScores && (
                      <th className="py-3.5 px-4 text-right">Score</th>
                    )}
                    {event.leaderboardShowTimes && (
                      <th className="py-3.5 px-4 text-right">
                        {lang === 'fr' ? 'Temps' : 'Time'}
                      </th>
                    )}
                    <th className="py-3.5 px-4 text-right">
                      {lang === 'fr' ? 'Réussite' : 'Accuracy'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ebc-gold/10 text-sm">
                  {entries.map((entry, idx) => {
                    const rank = idx + 1;
                    const isOwn = Boolean(ownAttemptId && entry.attemptId === ownAttemptId);
                    return (
                      <tr
                        key={entry.attemptId}
                        className={`transition-colors ${
                          isOwn ? 'bg-ebc-gold/12 hover:bg-ebc-gold/18' : 'hover:bg-white/5'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono-tabular font-bold text-ebc-gold">
                          #{String(rank).padStart(2, '0')}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            {renderAvatar(entry, 'w-9 h-9 shrink-0', rank)}
                            <span className="font-semibold text-ebc-ivory">
                              {getDisplayName(entry, rank, false)}
                            </span>
                          </div>
                        </td>
                        {event.leaderboardShowScores && (
                          <td className="py-3 px-4 text-right font-mono-tabular font-bold text-ebc-gold whitespace-nowrap">
                            {entry.score}/{entry.maxPoints} pts
                          </td>
                        )}
                        {event.leaderboardShowTimes && (
                          <td className="py-3 px-4 text-right font-mono-tabular text-ebc-ivory/90 whitespace-nowrap">
                            {formatDuration(entry.durationSeconds)}
                          </td>
                        )}
                        <td className="py-3 px-4 text-right font-mono-tabular text-ebc-ivory/80 whitespace-nowrap">
                          {entry.correctCount}/{entry.totalQuestions} ({entry.percentage}%)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
