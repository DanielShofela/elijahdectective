import React, { useEffect, useState } from 'react';
import { AlertCircle, CalendarClock, Check, Loader2, Lock, Save, Unlock } from 'lucide-react';
import type { QuizEvent, TimerMode } from '../../types/quiz';
import {
  formatClosingDeadline,
  getUpcomingWednesdayEndIso,
  isEventWindowOpen,
} from '../../utils/quizLogic';

interface AdminSettingsPanelProps {
  event: QuizEvent;
  onSaveEvent: (updated: QuizEvent) => Promise<void>;
}

export const AdminSettingsPanel: React.FC<AdminSettingsPanelProps> = ({
  event,
  onSaveEvent,
}) => {
  const [draft, setDraft] = useState<QuizEvent>(event);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraft(event);
  }, [event]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavedNotice(false);

    if (draft.eventName.trim().length < 2) {
      setErrorMsg('Le nom de l’événement doit contenir au moins 2 caractères.');
      return;
    }

    const mergedEvent: QuizEvent = {
      ...event,
      eventName: draft.eventName.trim(),
      openAt: draft.openAt,
      closeAt: draft.closeAt,
      closeOnEndDate: Boolean(draft.closeOnEndDate),
      registrationsOpen: draft.registrationsOpen,
      quizActive: draft.quizActive,
      immediateCorrections: draft.immediateCorrections,
      publishCorrections: draft.publishCorrections,
      leaderboardShowPerformance: draft.leaderboardShowPerformance,
      leaderboardShowNames: draft.leaderboardShowNames,
      leaderboardShowPhotos: draft.leaderboardShowPhotos,
      leaderboardPublic: Boolean(draft.leaderboardShowPerformance),
      leaderboardUnlocked: Boolean(draft.leaderboardShowNames),
      maxAttemptsPerName: draft.maxAttemptsPerName,
      autoAdvanceSeconds: draft.autoAdvanceSeconds,
      timerEnabled: draft.timerEnabled,
      timerMode: draft.timerMode,
      timerDurationSeconds: draft.timerDurationSeconds,
      confirmationMessageFr: draft.confirmationMessageFr,
      confirmationMessageEn: draft.confirmationMessageEn,
    };

    setSaving(true);
    try {
      await onSaveEvent(mergedEvent);
      setDraft(mergedEvent);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3500);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Impossible d’enregistrer les paramètres dans Cloud Firestore.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-ebc-gold/20">
        <div>
          <h2 className="text-2xl font-display font-bold text-ebc-ivory">
            Paramètres de l’événement
          </h2>
          <p className="text-xs text-ebc-ivory/70 mt-1">
            Contrôlez les dates, inscriptions, tentatives autorisées, corrections et chronométrage.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ebc-red text-ebc-on-red text-sm font-bold hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : savedNotice ? (
            <Check className="w-4 h-4 text-emerald-300" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{savedNotice ? 'Enregistré !' : 'Enregistrer les paramètres'}</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-xl bg-red-950/75 border border-red-400/50 text-sm text-red-100"
        >
          <AlertCircle className="w-5 h-5 text-red-300 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General & Access Schedule */}
        <div className="dark-parchment-panel rounded-2xl p-6 border border-ebc-gold/25 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-display font-bold text-ebc-ivory">
              Événement, Clôture & Classement
            </h3>
            {(() => {
              const status = isEventWindowOpen(draft);
              return (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    status.allowed
                      ? 'bg-emerald-900/80 text-emerald-200 border border-emerald-500/40'
                      : 'bg-red-950/85 text-red-100 border border-red-400/45'
                  }`}
                >
                  {status.allowed ? 'Ouvert aux participants' : status.closedByEndDate ? 'Clôturé (date de fin)' : 'Fermé'}
                </span>
              );
            })()}
          </div>

          <label className="block space-y-1">
            <span className="text-xs text-ebc-ivory/80">Nom de l’événement</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={140}
              value={draft.eventName}
              onChange={(e) => setDraft({ ...draft, eventName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs text-ebc-ivory/80">Ouverture (optionnel)</span>
              <input
                type="datetime-local"
                value={draft.openAt}
                onChange={(e) => setDraft({ ...draft, openAt: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
              />
            </label>
            <div className="space-y-1">
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Date et heure de fin</span>
                <input
                  type="datetime-local"
                  value={draft.closeAt}
                  onChange={(e) => setDraft({ ...draft, closeAt: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      closeAt: getUpcomingWednesdayEndIso(),
                      closeOnEndDate: true,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-ebc-gold text-ebc-on-gold text-[11px] font-bold hover:brightness-105 cursor-pointer"
                >
                  <CalendarClock className="w-3 h-3" />
                  Mercredi 23h59
                </button>
                {draft.closeAt && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, closeAt: '' })}
                    className="text-[11px] text-ebc-ivory/70 hover:text-ebc-ivory underline cursor-pointer"
                  >
                    Effacer
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#1B100C] border border-ebc-gold/25 space-y-2">
            <label className="flex items-start gap-3 cursor-pointer text-sm text-[#F3E9D9]">
              <input
                type="checkbox"
                checked={draft.closeOnEndDate}
                onChange={(e) =>
                  setDraft({ ...draft, closeOnEndDate: e.target.checked })
                }
                className="accent-ebc-gold w-4 h-4 mt-0.5 shrink-0"
              />
              <span>
                <strong className="block text-xs sm:text-sm">
                  Fermer automatiquement le questionnaire à partir de la date de fin
                </strong>
                <span className="block text-xs text-[#F3E9D9]/70 mt-0.5">
                  {draft.closeAt
                    ? `Clôture affichée aux utilisateurs : ${formatClosingDeadline(draft.closeAt, 'fr', 'full')}.`
                    : 'Définissez une date de fin (ex. mercredi 23h59) pour activer la fermeture automatique.'}
                </span>
              </span>
            </label>
          </div>

          <div className="p-3.5 rounded-xl bg-[#1B100C] border border-ebc-gold/35 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer text-sm text-[#F3E9D9]">
              <input
                type="checkbox"
                checked={draft.leaderboardShowPerformance}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    leaderboardShowPerformance: e.target.checked,
                    leaderboardPublic: e.target.checked,
                  })
                }
                className="accent-ebc-gold w-4 h-4 mt-0.5 shrink-0"
              />
              <span>
                <span className="inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm">
                  {draft.leaderboardShowPerformance ? (
                    <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#D6A354]" />
                  )}
                  Afficher le classement des performances (scores & temps)
                </span>
                <span className="block text-xs text-[#F3E9D9]/75 mt-0.5">
                  Affiche toutes les participations classées du meilleur score au plus faible (score et temps visibles).
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer text-sm text-[#F3E9D9] pt-2 border-t border-ebc-gold/15">
              <input
                type="checkbox"
                checked={draft.leaderboardShowNames}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    leaderboardShowNames: e.target.checked,
                    leaderboardUnlocked: e.target.checked,
                    leaderboardShowPhotos: e.target.checked ? draft.leaderboardShowPhotos : false,
                  })
                }
                className="accent-ebc-gold w-4 h-4 mt-0.5 shrink-0"
              />
              <span>
                <span className="inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm">
                  {draft.leaderboardShowNames ? (
                    <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#D6A354]" />
                  )}
                  Révéler les noms des participants (Jour de proclamation)
                </span>
                <span className="block text-xs text-[#F3E9D9]/75 mt-0.5">
                  {draft.leaderboardShowNames
                    ? 'Activé : les noms sont visibles sur le classement.'
                    : 'Masqué jusqu’à la proclamation : les identités sont remplacées par « Participant #01 · Identité masquée ».'}
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer text-sm text-[#F3E9D9] pt-2 border-t border-ebc-gold/15">
              <input
                type="checkbox"
                checked={draft.leaderboardShowPhotos}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    leaderboardShowPhotos: e.target.checked,
                  })
                }
                className="accent-ebc-gold w-4 h-4 mt-0.5 shrink-0"
              />
              <span>
                <span className="font-bold text-xs sm:text-sm block">
                  Afficher les photos du Top 3 (si consentement & noms révélés)
                </span>
                <span className="block text-xs text-[#F3E9D9]/75 mt-0.5">
                  Laissez décoché jusqu’au jour de la proclamation pour garder les photos totalement masquées.
                </span>
              </span>
            </label>
          </div>

          <div className="space-y-3 pt-1">
            {(
              [
                ['registrationsOpen', 'Inscriptions des participants ouvertes'],
                ['quizActive', 'Quiz actif et jouable (décocher pour fermer immédiatement)'],
                ['immediateCorrections', 'Afficher la correction immédiatement après chaque question'],
                ['publishCorrections', 'Autoriser la consultation des corrections sur la page résultats'],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="flex items-center gap-3 cursor-pointer text-sm text-ebc-ivory">
                <input
                  type="checkbox"
                  checked={draft[field]}
                  onChange={(e) => setDraft({ ...draft, [field]: e.target.checked })}
                  className="accent-ebc-gold w-4 h-4"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Attempts, Timer & Confirmation Messages */}
        <div className="dark-parchment-panel rounded-2xl p-6 border border-ebc-gold/25 space-y-4">
          <h3 className="text-base font-display font-bold text-ebc-ivory">
            Chronomètre & Tentatives
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs text-ebc-ivory/80">Tentatives max par nom</span>
              <input
                type="number"
                min={1}
                max={50}
                value={draft.maxAttemptsPerName}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    maxAttemptsPerName: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9] font-mono-tabular"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-ebc-ivory/80">
                Passage auto après validation (sec, 0 = manuel)
              </span>
              <input
                type="number"
                min={0}
                max={30}
                value={draft.autoAdvanceSeconds}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    autoAdvanceSeconds: Math.max(0, Math.min(30, Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9] font-mono-tabular"
              />
            </label>
          </div>

          <label className="flex items-center gap-3 cursor-pointer text-sm text-ebc-ivory pt-1">
            <input
              type="checkbox"
              checked={draft.timerEnabled}
              onChange={(e) => setDraft({ ...draft, timerEnabled: e.target.checked })}
              className="accent-ebc-gold w-4 h-4"
            />
            <span>Activer le chronomètre</span>
          </label>

          {draft.timerEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#1B100C] border border-ebc-gold/20">
              <label className="block space-y-1">
                <span className="text-xs text-[#F3E9D9]/80">Mode de minuterie</span>
                <select
                  value={draft.timerMode}
                  onChange={(e) =>
                    setDraft({ ...draft, timerMode: e.target.value as TimerMode })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#281A15] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                >
                  <option value="total">Durée totale du quiz</option>
                  <option value="per_question">Durée par question</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[#F3E9D9]/80">Durée (en secondes)</span>
                <input
                  type="number"
                  min={5}
                  max={7200}
                  value={draft.timerDurationSeconds}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      timerDurationSeconds: Math.max(5, Number(e.target.value) || 60),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#281A15] border border-ebc-gold/25 text-sm text-[#F3E9D9] font-mono-tabular"
                />
              </label>
            </div>
          )}

          <label className="block space-y-1">
            <span className="text-xs text-ebc-ivory/80">Message de confirmation (FR)</span>
            <textarea
              rows={2}
              maxLength={500}
              value={draft.confirmationMessageFr}
              onChange={(e) =>
                setDraft({ ...draft, confirmationMessageFr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs text-ebc-ivory/80">Confirmation Message (EN)</span>
            <textarea
              rows={2}
              maxLength={500}
              value={draft.confirmationMessageEn}
              onChange={(e) =>
                setDraft({ ...draft, confirmationMessageEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
            />
          </label>
        </div>
      </div>
    </form>
  );
};
