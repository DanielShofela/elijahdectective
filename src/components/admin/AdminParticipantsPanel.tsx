import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  Eye,
  EyeOff,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Unlock,
  User,
} from 'lucide-react';
import type { LeaderboardEntry, QuizAttemptSummary, QuizEvent } from '../../types/quiz';
import {
  formatDuration,
  formatLeaderboardCsv,
  sortLeaderboardEntries,
} from '../../utils/quizLogic';

interface AdminParticipantsPanelProps {
  event: QuizEvent;
  attempts: QuizAttemptSummary[];
  onRefresh: () => Promise<void>;
  onDeleteAttempt: (attempt: QuizAttemptSummary) => Promise<void>;
  onClearAllAttempts: () => Promise<void>;
  onUpdateEventVisibility: (updated: QuizEvent) => Promise<void>;
}

export const AdminParticipantsPanel: React.FC<AdminParticipantsPanelProps> = ({
  event,
  attempts,
  onRefresh,
  onDeleteAttempt,
  onClearAllAttempts,
  onUpdateEventVisibility,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'consent'>('all');
  const [sortBy, setSortBy] = useState<'score' | 'time' | 'date'>('score');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  const filteredAttempts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = attempts.filter((a) => {
      if (q && !a.fullName.toLowerCase().includes(q)) return false;
      if (statusFilter === 'completed' && a.status !== 'completed') return false;
      if (statusFilter === 'consent' && !a.photoConsent) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'score') {
        if (b.score !== a.score) return b.score - a.score;
        return a.durationSeconds - b.durationSeconds;
      }
      if (sortBy === 'time') {
        return a.durationSeconds - b.durationSeconds;
      }
      return b.startedAtIso.localeCompare(a.startedAtIso);
    });
  }, [attempts, searchQuery, statusFilter, sortBy]);

  const rankedCompleted: LeaderboardEntry[] = useMemo(() => {
    const completed = attempts
      .filter((a) => a.status === 'completed')
      .map((a) => ({
        attemptId: a.id,
        eventId: a.eventId,
        fullName: a.fullName,
        publicPhotoUrl: a.photoConsent ? a.photoUrl : '',
        photoConsent: a.photoConsent,
        score: a.score,
        maxPoints: a.maxPoints,
        correctCount: a.correctCount,
        totalQuestions: a.totalQuestions,
        percentage: a.percentage,
        durationSeconds: a.durationSeconds,
        completedAtIso: a.finishedAtIso || a.startedAtIso,
      }));
    return sortLeaderboardEntries(completed);
  }, [attempts]);

  const handleExportCsv = () => {
    const csv = formatLeaderboardCsv(rankedCompleted, 'fr');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `classement-${event.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const togglePublicField = async (
    field:
      | 'leaderboardShowPerformance'
      | 'leaderboardShowNames'
      | 'leaderboardShowPhotos'
      | 'leaderboardShowScores'
      | 'leaderboardShowTimes'
  ) => {
    setErrorMsg(null);
    const nextVal = !event[field];
    try {
      await onUpdateEventVisibility({
        ...event,
        [field]: nextVal,
        ...(field === 'leaderboardShowPerformance' ? { leaderboardPublic: nextVal } : {}),
        ...(field === 'leaderboardShowNames' ? { leaderboardUnlocked: nextVal } : {}),
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Impossible de mettre à jour la visibilité du classement.'
      );
    }
  };

  const handleToggleProclamationIdentities = async (reveal: boolean) => {
    setErrorMsg(null);
    try {
      await onUpdateEventVisibility({
        ...event,
        leaderboardShowPerformance: true,
        leaderboardPublic: true,
        leaderboardShowNames: reveal,
        leaderboardUnlocked: reveal,
        leaderboardShowPhotos: reveal,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Impossible de mettre à jour le mode proclamation.'
      );
    }
  };

  const handleRefresh = async () => {
    setErrorMsg(null);
    try {
      await onRefresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Impossible d’actualiser les participants.'
      );
    }
  };

  const handleDelete = async (attempt: QuizAttemptSummary) => {
    setErrorMsg(null);
    try {
      await onDeleteAttempt(attempt);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Impossible de supprimer la tentative.'
      );
    }
  };

  const handleConfirmClearAll = async () => {
    setErrorMsg(null);
    setClearingAll(true);
    try {
      await onClearAllAttempts();
      setConfirmClearAll(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Impossible de supprimer les participations.'
      );
    } finally {
      setClearingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-ebc-gold/20">
        <div>
          <h2 className="text-2xl font-display font-bold text-ebc-ivory">
            Participants & Classement ({attempts.length})
          </h2>
          <p className="text-xs text-ebc-ivory/70 mt-1">
            Recherchez, filtrez, vérifiez les consentements photo Top 3 / WhatsApp et exportez le palmarès.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rankedCompleted.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ebc-gold text-ebc-on-gold text-xs font-bold hover:brightness-105 cursor-pointer disabled:opacity-45"
          >
            <Download className="w-4 h-4" />
            <span>Exporter CSV</span>
          </button>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-ebc-gold/30 text-xs font-semibold text-ebc-ivory hover:bg-white/10 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Actualiser</span>
          </button>

          {attempts.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-950/85 border border-red-400/50 text-xs font-semibold text-red-100 hover:bg-red-900 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Supprimer les données de test</span>
            </button>
          )}
        </div>
      </div>

      {confirmClearAll && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-red-950/70 border border-red-400/50 text-xs sm:text-sm text-red-100"
        >
          <span>
            Confirmer la suppression définitive des {attempts.length} participation(s), du classement public et des compteurs associés ?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={clearingAll}
              onClick={() => setConfirmClearAll(false)}
              className="px-3 py-1.5 rounded-lg border border-white/20 text-xs font-semibold hover:bg-white/10 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={clearingAll}
              onClick={() => void handleConfirmClearAll()}
              className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-500 cursor-pointer disabled:opacity-60"
            >
              {clearingAll ? 'Suppression...' : 'Oui, tout supprimer'}
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-xl bg-red-950/75 border border-red-400/50 text-sm text-red-100"
        >
          <AlertCircle className="w-5 h-5 text-red-300 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Public Leaderboard Privacy & Columns Config */}
      <div className="dark-parchment-panel rounded-2xl p-5 border border-ebc-gold/25 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ebc-gold">
              Visibilité du classement & Jour de proclamation
            </p>
            <p className="text-xs text-ebc-ivory/70 mt-0.5">
              Par défaut, seuls les scores, le temps et les rangs sont visibles ; les noms et photos sont masqués jusqu’à la proclamation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold ${
                event.leaderboardShowNames
                  ? 'bg-emerald-900/80 text-emerald-200 border border-emerald-500/40'
                  : 'bg-[#1B100C] text-[#D6A354] border border-ebc-gold/35'
              }`}
            >
              {event.leaderboardShowNames ? (
                <>
                  <Unlock className="w-3 h-3" />
                  Noms révélés (Proclamation)
                </>
              ) : (
                <>
                  <Lock className="w-3 h-3" />
                  Noms & photos masqués
                </>
              )}
            </span>

            <button
              type="button"
              onClick={() =>
                void handleToggleProclamationIdentities(!event.leaderboardShowNames)
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                event.leaderboardShowNames
                  ? 'bg-red-950/85 border border-red-400/45 text-red-100 hover:bg-red-900'
                  : 'bg-ebc-gold text-ebc-on-gold hover:brightness-105'
              }`}
            >
              {event.leaderboardShowNames ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Masquer noms & photos</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Révéler noms & photos (Proclamation)</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2.5 text-xs text-ebc-ivory pt-1 border-t border-ebc-gold/15">
          {(
            [
              ['leaderboardShowPerformance', 'Afficher le classement des performances (toutes participations)'],
              ['leaderboardShowNames', 'Afficher les noms des participants'],
              ['leaderboardShowPhotos', 'Afficher les photos du Top 3 (si consentement & noms révélés)'],
              ['leaderboardShowScores', 'Afficher colonne Score'],
              ['leaderboardShowTimes', 'Afficher colonne Temps'],
            ] as const
          ).map(([field, label]) => (
            <label key={field} className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={event[field]}
                onChange={() => void togglePublicField(field)}
                className="accent-ebc-gold w-4 h-4"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-ebc-gold absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par nom ou prénom..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#1B100C] border border-ebc-gold/20">
          {(
            [
              ['all', 'Tous'],
              ['completed', 'Terminés'],
              ['consent', 'Photo WhatsApp OK'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                statusFilter === key
                  ? 'bg-ebc-gold text-ebc-on-gold'
                  : 'text-[#F3E9D9]/75 hover:text-[#F3E9D9]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          aria-label="Trier les participants"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'score' | 'time' | 'date')}
          className="px-3 py-2 rounded-xl bg-[#1B100C] border border-ebc-gold/25 text-xs font-semibold text-[#F3E9D9]"
        >
          <option value="score">Trier : Score décroissant</option>
          <option value="time">Trier : Temps le plus court</option>
          <option value="date">Trier : Plus récent</option>
        </select>
      </div>

      {/* Participants Table */}
      <div className="dark-parchment-panel rounded-2xl border border-ebc-gold/25 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-ebc-gold/20 text-xs uppercase tracking-wider text-ebc-gold">
                <th className="py-3 px-4">Participant</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4 text-right">Score</th>
                <th className="py-3 px-4 text-right">Bonnes rép.</th>
                <th className="py-3 px-4 text-right">Temps</th>
                <th className="py-3 px-4">Consent. WhatsApp</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ebc-gold/10 text-xs sm:text-sm">
              {filteredAttempts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-ebc-ivory/65">
                    Aucun participant ne correspond à ces critères.
                  </td>
                </tr>
              ) : (
                filteredAttempts.map((a) => (
                  <tr key={a.id} className="hover:bg-white/5">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {a.photoUrl ? (
                          <img
                            src={a.photoUrl}
                            alt={a.fullName}
                            className="w-8 h-8 rounded-lg object-cover border border-ebc-gold/40 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-[#1B100C] flex items-center justify-center text-ebc-gold shrink-0">
                            <User className="w-4 h-4" />
                          </div>
                        )}
                        <span className="font-semibold text-ebc-ivory">{a.fullName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={
                          a.status === 'completed' ? 'text-emerald-400' : 'text-amber-300'
                        }
                      >
                        {a.status === 'completed' ? 'Terminé' : 'En cours'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold text-ebc-gold">
                      {a.score}/{a.maxPoints}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-ebc-ivory/85">
                      {a.correctCount}/{a.totalQuestions} ({a.percentage}%)
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-ebc-ivory/85">
                      {formatDuration(a.durationSeconds)}
                    </td>
                    <td className="py-3 px-4">
                      {a.photoConsent ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 text-xs">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Autorisé
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-ebc-ivory/60 text-xs">
                          <ShieldOff className="w-3.5 h-3.5" />
                          Privé
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-ebc-ivory/70 font-mono-tabular whitespace-nowrap">
                      {new Date(a.startedAtIso).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(a)}
                        aria-label={`Supprimer la tentative de ${a.fullName}`}
                        className="p-1.5 rounded-lg text-red-300 hover:bg-red-950/50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
