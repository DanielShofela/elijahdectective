import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  Eye,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { uploadAssetWithFallback } from '../../services/quizService';
import type { Language, QuestionWithSolution, QuizEvent } from '../../types/quiz';
import { reorderQuestionsList } from '../../utils/quizLogic';

interface AdminQuestionsPanelProps {
  event: QuizEvent;
  questions: QuestionWithSolution[];
  onSaveQuestion: (
    q: QuestionWithSolution,
    updatedList: QuestionWithSolution[]
  ) => Promise<void>;
  onDeleteQuestion: (
    questionId: string,
    remaining: QuestionWithSolution[]
  ) => Promise<void>;
  onReorderQuestions: (reordered: QuestionWithSolution[]) => Promise<void>;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

function createEmptyQuestion(eventId: string, nextOrder: number): QuestionWithSolution {
  const id = `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    eventId,
    order: nextOrder,
    published: true,
    characterTag: '',
    questionFr: '',
    questionEn: '',
    optionsFr: ['', '', '', ''],
    optionsEn: ['', '', '', ''],
    points: 10,
    correctIndex: 0,
    explanationFr: '',
    explanationEn: '',
    reference: '',
  };
}

export const AdminQuestionsPanel: React.FC<AdminQuestionsPanelProps> = ({
  event,
  questions,
  onSaveQuestion,
  onDeleteQuestion,
  onReorderQuestions,
}) => {
  const [editing, setEditing] = useState<QuestionWithSolution | null>(null);
  const [previewLang, setPreviewLang] = useState<Language>('fr');
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const openNew = () => {
    setFormError(null);
    setListError(null);
    setEditing(createEmptyQuestion(event.id, questions.length + 1));
  };

  const handleDuplicate = async (source: QuestionWithSolution) => {
    setListError(null);
    try {
      const duplicated: QuestionWithSolution = {
        ...source,
        id: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        order: questions.length + 1,
        questionFr: `${source.questionFr} (Copie)`,
        questionEn: `${source.questionEn} (Copy)`,
        optionsFr: [...source.optionsFr] as [string, string, string, string],
        optionsEn: [...source.optionsEn] as [string, string, string, string],
      };
      await onSaveQuestion(duplicated, [...questions, duplicated]);
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Erreur lors de la duplication.'
      );
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    setListError(null);
    try {
      const reordered = reorderQuestionsList(questions, index, direction);
      await onReorderQuestions(reordered);
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Erreur lors du réordonnancement.'
      );
    }
  };

  const handleDelete = async (questionId: string) => {
    setListError(null);
    try {
      await onDeleteQuestion(
        questionId,
        questions
          .filter((item) => item.id !== questionId)
          .map((item, i) => ({ ...item, order: i + 1 }))
      );
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Erreur lors de la suppression.'
      );
    }
  };

  const handleUploadImage = async (file?: File) => {
    if (!file || !editing) return;
    setFormError(null);
    setUploadingImg(true);
    try {
      const url = await uploadAssetWithFallback(file, `questions/${event.id}`, 720);
      setEditing((prev) => (prev ? { ...prev, imageUrl: url } : null));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Impossible d’importer l’image.'
      );
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError(null);

    if (editing.questionFr.trim().length < 3 || editing.questionEn.trim().length < 3) {
      setFormError('Veuillez saisir la question en français et en anglais (min 3 caractères).');
      return;
    }
    if (
      editing.optionsFr.some((o) => o.trim().length === 0) ||
      editing.optionsEn.some((o) => o.trim().length === 0)
    ) {
      setFormError('Les 4 propositions doivent être remplies en français et en anglais.');
      return;
    }

    setSaving(true);
    try {
      const exists = questions.some((q) => q.id === editing.id);
      const updatedList = exists
        ? questions.map((q) => (q.id === editing.id ? editing : q))
        : [...questions, editing];
      await onSaveQuestion(editing, updatedList);
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-ebc-gold/20">
        <div>
          <h2 className="text-2xl font-display font-bold text-ebc-ivory">
            Éditeur de Questions ({questions.length})
          </h2>
          <p className="text-xs text-ebc-ivory/70 mt-1">
            Créez, dupliquez, réorganisez et prévisualisez chaque question bilingue avant publication.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ebc-red text-ebc-ivory text-sm font-bold hover:brightness-110 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter une question</span>
        </button>
      </div>

      {listError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-xl bg-red-950/75 border border-red-400/50 text-sm text-red-100"
        >
          <AlertCircle className="w-5 h-5 text-red-300 shrink-0 mt-0.5" />
          <span>{listError}</span>
        </div>
      )}

      {/* Editor Modal / Inline Drawer with Live Preview */}
      {editing && (
        <div className="dark-parchment-panel rounded-2xl p-6 border-2 border-[#D6A354]/60 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-[#D6A354]/20">
            <h3 className="text-lg font-display font-bold text-[#F3E9D9]">
              {questions.some((q) => q.id === editing.id)
                ? `Modifier la question #${editing.order}`
                : 'Nouvelle question'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Fermer l’éditeur"
              className="p-1.5 rounded-lg text-[#F3E9D9]/70 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveEditor} className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs text-[#F3E9D9]/80">Personnage / Jour</span>
                  <input
                    type="text"
                    maxLength={60}
                    value={editing.characterTag}
                    onChange={(e) =>
                      setEditing({ ...editing, characterTag: e.target.value })
                    }
                    placeholder="Ex. Esther · Jour 5"
                    className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-[#D6A354]/25 text-sm text-[#F3E9D9]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#F3E9D9]/80">Points</span>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={editing.points}
                    onChange={(e) =>
                      setEditing({ ...editing, points: Number(e.target.value) || 10 })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-[#D6A354]/25 text-sm text-[#F3E9D9] font-mono-tabular"
                  />
                </label>
                <label className="flex items-center gap-2.5 pt-6 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.published}
                    onChange={(e) =>
                      setEditing({ ...editing, published: e.target.checked })
                    }
                    className="accent-[#D6A354] w-4 h-4"
                  />
                  <span className="text-sm font-semibold text-[#F3E9D9]">
                    Question publiée
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs text-[#F3E9D9]/80">Énoncé (Français) *</span>
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={editing.questionFr}
                    onChange={(e) =>
                      setEditing({ ...editing, questionFr: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-[#D6A354]/25 text-sm text-[#F3E9D9]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#F3E9D9]/80">Prompt (English) *</span>
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={editing.questionEn}
                    onChange={(e) =>
                      setEditing({ ...editing, questionEn: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-[#D6A354]/25 text-sm text-[#F3E9D9]"
                  />
                </label>
              </div>

              {/* 4 Options FR / EN + Correct Answer Selector */}
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#D6A354]">
                  4 Propositions & Bonne Réponse
                </p>
                {LETTERS.map((letter, idx) => (
                  <div
                    key={letter}
                    className={`p-3 rounded-xl border grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center ${
                      editing.correctIndex === idx
                        ? 'bg-emerald-950/35 border-emerald-500/60'
                        : 'bg-[#1B100C] border-[#D6A354]/20'
                    }`}
                  >
                    <label className="sm:col-span-2 flex items-center gap-2 cursor-pointer text-xs font-bold text-[#F3E9D9]">
                      <input
                        type="radio"
                        name="correctOption"
                        checked={editing.correctIndex === idx}
                        onChange={() => setEditing({ ...editing, correctIndex: idx })}
                        className="accent-emerald-500 w-4 h-4"
                      />
                      <span>
                        {letter}{' '}
                        {editing.correctIndex === idx && (
                          <span className="text-emerald-400">(Juste)</span>
                        )}
                      </span>
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      placeholder={`Option ${letter} (FR)`}
                      value={editing.optionsFr[idx]}
                      onChange={(e) => {
                        const next = [...editing.optionsFr] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setEditing({ ...editing, optionsFr: next });
                      }}
                      className="sm:col-span-5 px-3 py-1.5 rounded-lg bg-[#281A15] border border-white/10 text-xs text-[#F3E9D9]"
                    />
                    <input
                      type="text"
                      maxLength={240}
                      placeholder={`Option ${letter} (EN)`}
                      value={editing.optionsEn[idx]}
                      onChange={(e) => {
                        const next = [...editing.optionsEn] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setEditing({ ...editing, optionsEn: next });
                      }}
                      className="sm:col-span-5 px-3 py-1.5 rounded-lg bg-[#281A15] border border-white/10 text-xs text-[#F3E9D9]"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs text-[#F3E9D9]/80">Référence biblique</span>
                  <input
                    type="text"
                    maxLength={120}
                    value={editing.reference}
                    onChange={(e) =>
                      setEditing({ ...editing, reference: e.target.value })
                    }
                    placeholder="Ex. Esther 4:15-16"
                    className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-[#D6A354]/25 text-sm text-[#F3E9D9]"
                  />
                </label>
                <div className="sm:col-span-2 flex items-end gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#4A3025] text-[#F3E9D9] text-xs font-semibold cursor-pointer">
                    {uploadingImg ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4 text-[#D6A354]" />
                    )}
                    <span>Illustration (optionnelle)</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleUploadImage(e.target.files?.[0])}
                    />
                  </label>
                  {editing.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, imageUrl: undefined })}
                      className="text-xs text-red-300 hover:underline cursor-pointer py-2"
                    >
                      Retirer l’image
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs text-[#F3E9D9]/80">Explication biblique (FR)</span>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={editing.explanationFr}
                    onChange={(e) =>
                      setEditing({ ...editing, explanationFr: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-[#D6A354]/25 text-sm text-[#F3E9D9]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#F3E9D9]/80">Biblical Explanation (EN)</span>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={editing.explanationEn}
                    onChange={(e) =>
                      setEditing({ ...editing, explanationEn: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-[#D6A354]/25 text-sm text-[#F3E9D9]"
                  />
                </label>
              </div>

              {formError && (
                <p className="text-sm text-red-300 bg-red-950/40 p-3 rounded-lg border border-red-500/40">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#F3E9D9]/80 hover:bg-white/10 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ebc-red text-ebc-on-red text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Enregistrer la question</span>
                </button>
              </div>
            </div>

            {/* Live Question Render Preview */}
            <div className="xl:col-span-5">
              <div className="parchment-card rounded-2xl p-5 border border-[#D6A354]/40 space-y-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#4A3025]">
                  <span className="inline-flex items-center gap-1.5 text-[#B50912]">
                    <Eye className="w-4 h-4" />
                    Aperçu participant
                  </span>
                  <div className="flex gap-1 bg-[#281A15]/10 p-0.5 rounded">
                    <button
                      type="button"
                      onClick={() => setPreviewLang('fr')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        previewLang === 'fr' ? 'bg-[#281A15] text-[#F3E9D9]' : ''
                      }`}
                    >
                      FR
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewLang('en')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        previewLang === 'en' ? 'bg-[#281A15] text-[#F3E9D9]' : ''
                      }`}
                    >
                      EN
                    </button>
                  </div>
                </div>

                <p className="text-xs text-[#4A3025]/80">
                  {editing.characterTag || 'Détective'} · {editing.points} pts
                </p>

                <h4 className="text-lg font-display font-bold text-[#281A15]">
                  {(previewLang === 'fr' ? editing.questionFr : editing.questionEn) ||
                    'Aperçu de la question...'}
                </h4>

                {editing.imageUrl && (
                  <img
                    src={editing.imageUrl}
                    alt="Illustration"
                    className="w-full h-36 object-cover rounded-lg border border-[#4A3025]/20"
                  />
                )}

                <div className="space-y-2">
                  {(previewLang === 'fr' ? editing.optionsFr : editing.optionsEn).map(
                    (opt, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs ${
                          editing.correctIndex === idx
                            ? 'bg-emerald-950 text-emerald-50 border-emerald-600'
                            : 'bg-white/80 text-[#281A15] border-[#4A3025]/20'
                        }`}
                      >
                        <span className="font-mono-tabular font-bold">{LETTERS[idx]}.</span>
                        <span>{opt || `Proposition ${LETTERS[idx]}`}</span>
                      </div>
                    )
                  )}
                </div>

                {editing.reference && (
                  <p className="text-xs text-[#4A3025]">
                    <strong className="text-[#B50912]">[{editing.reference}]</strong>{' '}
                    {previewLang === 'fr' ? editing.explanationFr : editing.explanationEn}
                  </p>
                )}
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Existing Questions List */}
      <div className="space-y-3">
        {questions.map((q, index) => (
          <div
            key={q.id}
            className="dark-parchment-panel rounded-xl p-4 sm:p-5 border border-[#D6A354]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#D6A354] font-semibold">
                <span className="font-mono-tabular">Q{String(index + 1).padStart(2, '0')}</span>
                <span>·</span>
                <span>{q.points} pts</span>
                {q.characterTag && (
                  <>
                    <span>·</span>
                    <span>{q.characterTag}</span>
                  </>
                )}
                <span>·</span>
                <span className={q.published ? 'text-emerald-400' : 'text-amber-300'}>
                  {q.published ? 'Publiée' : 'Brouillon'}
                </span>
              </div>
              <p className="text-sm sm:text-base font-medium text-[#F3E9D9] truncate">
                {q.questionFr}
              </p>
              <p className="text-xs text-[#F3E9D9]/65 truncate">
                {q.reference} · Réponse : {LETTERS[q.correctIndex]} ({q.optionsFr[q.correctIndex]})
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => void handleMove(index, 'up')}
                aria-label={`Monter la question ${index + 1}`}
                className="p-2 rounded-lg text-[#F3E9D9]/80 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={index === questions.length - 1}
                onClick={() => void handleMove(index, 'down')}
                aria-label={`Descendre la question ${index + 1}`}
                className="p-2 rounded-lg text-[#F3E9D9]/80 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setEditing(q);
                }}
                aria-label={`Modifier la question ${index + 1}`}
                className="p-2 rounded-lg text-[#D6A354] hover:bg-white/10 cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => void handleDuplicate(q)}
                aria-label={`Dupliquer la question ${index + 1}`}
                className="p-2 rounded-lg text-[#F3E9D9]/80 hover:bg-white/10 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(q.id)}
                aria-label={`Supprimer la question ${index + 1}`}
                className="p-2 rounded-lg text-red-300 hover:bg-red-950/50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
