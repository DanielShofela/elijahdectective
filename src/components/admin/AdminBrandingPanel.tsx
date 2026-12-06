import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Eye,
  ImagePlus,
  Loader2,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { DEFAULT_EVENT } from '../../data/defaultEventData';
import { uploadAssetWithFallback } from '../../services/quizService';
import type { Language, QuizEvent } from '../../types/quiz';
import { getContrastInk, normalizeHexColor } from '../../utils/quizLogic';

interface AdminBrandingPanelProps {
  event: QuizEvent;
  lang: Language;
  onSaveEvent: (updated: QuizEvent) => Promise<void>;
}

export const AdminBrandingPanel: React.FC<AdminBrandingPanelProps> = ({
  event,
  lang,
  onSaveEvent,
}) => {
  const [draft, setDraft] = useState<QuizEvent>(event);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewLang, setPreviewLang] = useState<Language>(lang);

  useEffect(() => {
    setDraft(event);
  }, [event]);

  const handleFileUpload = async (
    field: 'churchLogoUrl' | 'programLogoUrl' | 'backgroundImageUrl' | 'heroPosterUrl',
    file?: File
  ) => {
    if (!file) return;
    setErrorMsg(null);
    setUploadingField(field);
    try {
      const url = await uploadAssetWithFallback(file, `branding/${event.id}`, 900);
      setDraft((prev) => ({ ...prev, [field]: url }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Impossible d’importer cette image. Essayez un fichier plus léger (JPG/PNG).'
      );
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavedNotice(false);

    if (draft.titleFr.trim().length < 2 || draft.titleEn.trim().length < 2) {
      setErrorMsg(
        'Le titre principal (FR et EN) doit contenir au moins 2 caractères.'
      );
      return;
    }

    const mergedEvent: QuizEvent = {
      ...event,
      programTitleFr: draft.programTitleFr,
      programTitleEn: draft.programTitleEn,
      titleFr: draft.titleFr,
      titleEn: draft.titleEn,
      subtitleFr: draft.subtitleFr,
      subtitleEn: draft.subtitleEn,
      taglineFr: draft.taglineFr,
      taglineEn: draft.taglineEn,
      descriptionFr: draft.descriptionFr,
      descriptionEn: draft.descriptionEn,
      primaryColor: normalizeHexColor(draft.primaryColor, DEFAULT_EVENT.primaryColor),
      secondaryColor: normalizeHexColor(
        draft.secondaryColor,
        DEFAULT_EVENT.secondaryColor
      ),
      darkBgColor: normalizeHexColor(draft.darkBgColor, DEFAULT_EVENT.darkBgColor),
      goldColor: normalizeHexColor(draft.goldColor, DEFAULT_EVENT.goldColor),
      ivoryColor: normalizeHexColor(draft.ivoryColor, DEFAULT_EVENT.ivoryColor),
      churchLogoUrl: draft.churchLogoUrl,
      programLogoUrl: draft.programLogoUrl,
      backgroundImageUrl: draft.backgroundImageUrl,
      heroPosterUrl: draft.heroPosterUrl,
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
          : 'Échec de l’enregistrement dans Cloud Firestore.'
      );
    } finally {
      setSaving(false);
    }
  };

  const resetColors = () => {
    setDraft((prev) => ({
      ...prev,
      primaryColor: DEFAULT_EVENT.primaryColor,
      secondaryColor: DEFAULT_EVENT.secondaryColor,
      darkBgColor: DEFAULT_EVENT.darkBgColor,
      goldColor: DEFAULT_EVENT.goldColor,
      ivoryColor: DEFAULT_EVENT.ivoryColor,
    }));
  };

  const safePrimary = normalizeHexColor(draft.primaryColor, DEFAULT_EVENT.primaryColor);
  const safeDark = normalizeHexColor(draft.darkBgColor, DEFAULT_EVENT.darkBgColor);
  const safeGold = normalizeHexColor(draft.goldColor, DEFAULT_EVENT.goldColor);
  const safeIvory = normalizeHexColor(draft.ivoryColor, DEFAULT_EVENT.ivoryColor);

  const mediaSlots: {
    key: 'churchLogoUrl' | 'programLogoUrl' | 'backgroundImageUrl' | 'heroPosterUrl';
    label: string;
    hint: string;
  }[] = [
    {
      key: 'churchLogoUrl',
      label: 'Logo d’Elijah Baptist Church',
      hint: 'Affiché dans l’en-tête et sur l’accueil',
    },
    {
      key: 'programLogoUrl',
      label: 'Logo du programme (Bible Detective Week)',
      hint: 'Badge visuel sur la carte d’accueil',
    },
    {
      key: 'heroPosterUrl',
      label: 'Visuel principal d’accueil (Affiche)',
      hint: 'Image éditoriale à droite du titre principal',
    },
    {
      key: 'backgroundImageUrl',
      label: 'Image d’arrière-plan globale (optionnel)',
      hint: 'Texture de fond subtile derrière les pages',
    },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-ebc-gold/20">
        <div>
          <h2 className="text-2xl font-display font-bold text-ebc-ivory">
            Direction Artistique & Accueil
          </h2>
          <p className="text-xs text-ebc-ivory/70 mt-1">
            Personnalisez les logos, visuels, couleurs et textes bilingues avec publication en direct.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving || uploadingField !== null}
          style={{ backgroundColor: safePrimary, color: getContrastInk(safePrimary) }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold hover:brightness-110 transition-all cursor-pointer disabled:opacity-60 shadow-lg"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : savedNotice ? (
            <Check className="w-4 h-4 text-emerald-300" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{savedNotice ? 'Publié sur le site !' : 'Enregistrer et publier'}</span>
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Editor Form Column */}
        <div className="xl:col-span-7 space-y-6">
          {/* Palette Controls */}
          <div className="dark-parchment-panel rounded-2xl p-6 border border-ebc-gold/25 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold text-ebc-ivory">
                Palette chromatique
              </h3>
              <button
                type="button"
                onClick={resetColors}
                className="inline-flex items-center gap-1.5 text-xs text-ebc-gold hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Réinitialiser palette
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {(
                [
                  ['primaryColor', 'Rouge principal', DEFAULT_EVENT.primaryColor],
                  ['secondaryColor', 'Brun parchemin', DEFAULT_EVENT.secondaryColor],
                  ['darkBgColor', 'Brun foncé', DEFAULT_EVENT.darkBgColor],
                  ['goldColor', 'Doré', DEFAULT_EVENT.goldColor],
                  ['ivoryColor', 'Ivoire', DEFAULT_EVENT.ivoryColor],
                ] as const
              ).map(([field, label, fallback]) => (
                <label key={field} className="block space-y-1.5">
                  <span className="text-xs text-ebc-ivory/80 block">{label}</span>
                  <div className="flex items-center gap-2 bg-[#1B100C] p-1.5 rounded-lg border border-ebc-gold/25">
                    <input
                      type="color"
                      value={normalizeHexColor(draft[field], fallback)}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, [field]: e.target.value }))
                      }
                      className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <input
                      type="text"
                      value={draft[field]}
                      maxLength={7}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, [field]: e.target.value }))
                      }
                      className="w-full bg-transparent font-mono-tabular text-xs text-[#F3E9D9] focus:outline-none"
                    />
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Copywriting FR & EN */}
          <div className="dark-parchment-panel rounded-2xl p-6 border border-ebc-gold/25 space-y-4">
            <h3 className="text-base font-display font-bold text-ebc-ivory">
              Textes de la page d’accueil (FR / EN)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Programme (FR)</span>
                <input
                  type="text"
                  maxLength={120}
                  value={draft.programTitleFr}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, programTitleFr: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Program (EN)</span>
                <input
                  type="text"
                  maxLength={120}
                  value={draft.programTitleEn}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, programTitleEn: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Titre principal (FR) *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={140}
                  value={draft.titleFr}
                  onChange={(e) => setDraft((p) => ({ ...p, titleFr: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Main Title (EN) *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={140}
                  value={draft.titleEn}
                  onChange={(e) => setDraft((p) => ({ ...p, titleEn: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Sous-titre (FR)</span>
                <input
                  type="text"
                  maxLength={200}
                  value={draft.subtitleFr}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, subtitleFr: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Subtitle (EN)</span>
                <input
                  type="text"
                  maxLength={200}
                  value={draft.subtitleEn}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, subtitleEn: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Accroche (FR)</span>
                <input
                  type="text"
                  maxLength={240}
                  value={draft.taglineFr}
                  onChange={(e) => setDraft((p) => ({ ...p, taglineFr: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Tagline (EN)</span>
                <input
                  type="text"
                  maxLength={240}
                  value={draft.taglineEn}
                  onChange={(e) => setDraft((p) => ({ ...p, taglineEn: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Présentation (FR)</span>
                <textarea
                  rows={3}
                  maxLength={1200}
                  value={draft.descriptionFr}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, descriptionFr: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-ebc-ivory/80">Description (EN)</span>
                <textarea
                  rows={3}
                  maxLength={1200}
                  value={draft.descriptionEn}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, descriptionEn: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#1B100C] border border-ebc-gold/25 text-sm text-[#F3E9D9]"
                />
              </label>
            </div>
          </div>

          {/* Media Assets Upload */}
          <div className="dark-parchment-panel rounded-2xl p-6 border border-ebc-gold/25 space-y-4">
            <h3 className="text-base font-display font-bold text-ebc-ivory">
              Logos et visuels de l’événement
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {mediaSlots.map((slot) => (
                <div
                  key={slot.key}
                  className="p-4 rounded-xl bg-[#1B100C] border border-ebc-gold/20 space-y-2.5"
                >
                  <p className="text-xs font-bold text-[#F3E9D9]">{slot.label}</p>
                  <p className="text-[11px] text-[#F3E9D9]/65">{slot.hint}</p>

                  {draft[slot.key] && (
                    <div
                      className="h-24 rounded-lg overflow-hidden border border-white/10 p-2"
                      style={{
                        backgroundColor: 'transparent',
                        backgroundImage:
                          slot.key === 'churchLogoUrl' || slot.key === 'programLogoUrl'
                            ? 'radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)'
                            : undefined,
                        backgroundSize: '12px 12px',
                      }}
                    >
                      <img
                        src={draft[slot.key]}
                        alt={slot.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                  {(slot.key === 'churchLogoUrl' || slot.key === 'programLogoUrl') &&
                    draft[slot.key]?.startsWith('data:image/jpeg') && (
                      <p className="text-[11px] text-amber-300 leading-snug">
                        Ce logo a été enregistré en JPEG (fond opaque). Ré-importez votre SVG ou PNG sans fond puis publiez.
                      </p>
                    )}

                  <div className="flex items-center gap-2 pt-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ebc-brown text-ebc-ivory text-xs font-semibold hover:brightness-110 cursor-pointer">
                      {uploadingField === slot.key ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5 text-ebc-gold" />
                      )}
                      <span>Importer</span>
                      <input
                        type="file"
                        accept=".svg,image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleFileUpload(slot.key, e.target.files?.[0])
                        }
                      />
                    </label>

                    {draft[slot.key] && (
                      <button
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, [slot.key]: '' }))}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-300 hover:bg-red-950/50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Retirer
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Visual Preview Column */}
        <div className="xl:col-span-5">
          <div className="sticky top-24 dark-parchment-panel rounded-2xl p-5 border border-ebc-gold/35 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ebc-gold">
                <Eye className="w-4 h-4" />
                Aperçu avant publication
              </span>
              <div className="flex gap-1 bg-[#1B100C] p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPreviewLang('fr')}
                  className={`px-2 py-1 text-xs rounded cursor-pointer ${
                    previewLang === 'fr' ? 'bg-ebc-gold text-ebc-on-gold font-bold' : 'text-[#F3E9D9]/75'
                  }`}
                >
                  FR
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLang('en')}
                  className={`px-2 py-1 text-xs rounded cursor-pointer ${
                    previewLang === 'en' ? 'bg-ebc-gold text-ebc-on-gold font-bold' : 'text-[#F3E9D9]/75'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <div
              className="rounded-xl p-5 border border-white/15 space-y-4 overflow-hidden"
              style={{
                backgroundColor: safeDark,
                color: safeIvory,
                backgroundImage: draft.backgroundImageUrl
                  ? `linear-gradient(color-mix(in srgb, ${safeDark} 85%, transparent), color-mix(in srgb, ${safeDark} 92%, transparent)), url(${draft.backgroundImageUrl})`
                  : undefined,
                backgroundSize: 'cover',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                {draft.churchLogoUrl ? (
                  <img
                    src={draft.churchLogoUrl}
                    alt="Logo église"
                    className="h-8 w-auto max-w-[140px] object-contain"
                  />
                ) : (
                  <span className="text-xs font-display font-bold">
                    Elijah Baptist Church
                  </span>
                )}
                {draft.programLogoUrl && (
                  <img
                    src={draft.programLogoUrl}
                    alt="Logo programme"
                    className="h-8 w-auto max-w-[120px] object-contain"
                  />
                )}
              </div>

              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-widest mb-1"
                  style={{ color: safeGold }}
                >
                  {previewLang === 'fr' ? draft.programTitleFr : draft.programTitleEn}
                </p>
                <h4 className="text-xl font-display font-bold leading-tight">
                  {previewLang === 'fr' ? draft.titleFr : draft.titleEn}
                </h4>
                <p className="text-xs italic opacity-90 mt-1.5">
                  « {previewLang === 'fr' ? draft.taglineFr : draft.taglineEn} »
                </p>
                <p className="text-xs opacity-75 mt-2 line-clamp-3">
                  {previewLang === 'fr' ? draft.descriptionFr : draft.descriptionEn}
                </p>
              </div>

              {draft.heroPosterUrl && (
                <div className="aspect-square max-h-48 mx-auto rounded-lg overflow-hidden border border-white/15 bg-black/25">
                  <img
                    src={draft.heroPosterUrl}
                    alt="Aperçu affiche"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}

              <div
                className="inline-block px-4 py-2 rounded-lg text-xs font-bold"
                style={{
                  backgroundColor: safePrimary,
                  color: getContrastInk(safePrimary),
                }}
              >
                {previewLang === 'fr' ? 'COMMENCER LE QUIZ' : 'START THE QUIZ'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
