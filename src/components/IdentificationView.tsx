import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarClock,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import type { Language, ParticipantDraft, QuizEvent } from '../types/quiz';
import type { CachedParticipationRecord } from '../utils/deviceParticipationCache';
import { checkParticipantEligibility, uploadAssetWithFallback } from '../services/quizService';
import { formatClosingDeadline, isEventWindowOpen, validateParticipantInput } from '../utils/quizLogic';

interface IdentificationViewProps {
  event: QuizEvent;
  lang: Language;
  initialDraft: ParticipantDraft;
  cachedParticipation: CachedParticipationRecord | null;
  onBack: () => void;
  onViewMyResult: () => void;
  onContinue: (draft: ParticipantDraft) => void;
}

export const IdentificationView: React.FC<IdentificationViewProps> = ({
  event,
  lang,
  initialDraft,
  cachedParticipation,
  onBack,
  onViewMyResult,
  onContinue,
}) => {
  const [fullName, setFullName] = useState(initialDraft.fullName);
  const [photoUrl, setPhotoUrl] = useState(initialDraft.photoUrl);
  const [photoConsent, setPhotoConsent] = useState(initialDraft.photoConsent);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [checkingEligibility, setCheckingEligibility] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadingPhoto(true);
    try {
      const uploadedUrl = await uploadAssetWithFallback(
        file,
        `participants/${event.id}`,
        420
      );
      setPhotoUrl(uploadedUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'fr'
            ? 'Impossible de charger la photo.'
            : 'Unable to load the photo.'
      );
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validation = validateParticipantInput(fullName, lang);
    if (!validation.valid) {
      setErrorMsg(validation.error || 'Nom invalide');
      return;
    }

    setCheckingEligibility(true);
    try {
      const eligibility = await checkParticipantEligibility(
        event.id,
        validation.trimmed,
        event.maxAttemptsPerName
      );

      if (!eligibility.allowed) {
        setErrorMsg(
          lang === 'fr'
            ? `Ce nom a déjà atteint le nombre maximal de tentatives autorisées (${event.maxAttemptsPerName}). Contactez un responsable si besoin.`
            : `This name has already reached the maximum allowed attempts (${event.maxAttemptsPerName}). Please contact an organizer if needed.`
        );
        return;
      }

      onContinue({
        fullName: validation.trimmed,
        photoUrl,
        photoConsent,
      });
    } catch {
      setErrorMsg(
        lang === 'fr'
          ? 'Impossible de vérifier votre inscription pour le moment. Réessayez.'
          : 'Unable to verify your registration right now. Please try again.'
      );
    } finally {
      setCheckingEligibility(false);
    }
  };

  const windowStatus = isEventWindowOpen(event);
  const deadlineShort = formatClosingDeadline(
    event.closeAt || '2026-12-09T23:59',
    lang,
    'short'
  );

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
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {cachedParticipation && (
              <button
                type="button"
                onClick={onViewMyResult}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ebc-red text-ebc-on-red text-sm font-semibold cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>{lang === 'fr' ? 'Consulter mon résultat' : 'View My Result'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                cachedParticipation
                  ? 'border border-ebc-card-muted/30 text-ebc-card-ink hover:bg-white/75'
                  : 'bg-ebc-red text-ebc-on-red'
              }`}
            >
              {lang === 'fr' ? 'Retour à l’accueil' : 'Back to Home'}
            </button>
          </div>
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
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-ebc-red">
              {lang === 'fr' ? 'Participation unique par appareil' : 'One Attempt Per Device'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-ebc-card-ink">
              {lang === 'fr'
                ? 'Participation déjà enregistrée sur cet appareil'
                : 'Quiz Already Completed on This Device'}
            </h1>
          </div>
          <p className="text-sm sm:text-base text-ebc-card-muted leading-relaxed">
            {lang === 'fr'
              ? `Cet appareil a déjà terminé le quiz au nom de « ${cachedParticipation.summary.fullName} ». Pour éviter les participations multiples, vous ne pouvez pas relancer le questionnaire.`
              : `This device has already completed the quiz under “${cachedParticipation.summary.fullName}”. To prevent multiple entries, restarting the quiz is not allowed.`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onViewMyResult}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-ebc-red text-ebc-on-red text-sm font-bold shadow-md hover:brightness-110 transition-all cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>{lang === 'fr' ? 'Consulter mon résultat' : 'View My Result'}</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-3 rounded-xl border border-ebc-card-muted/30 text-ebc-card-ink text-sm font-semibold hover:bg-white/75 transition-colors cursor-pointer"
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
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-ebc-gold hover:text-ebc-ivory mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{lang === 'fr' ? 'Retour à l’accueil' : 'Back to Home'}</span>
      </button>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="parchment-card rounded-2xl p-6 sm:p-10 border border-ebc-gold/40"
      >
        <div className="mb-7 pb-5 border-b border-ebc-card-muted/15">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-ebc-red">
              {lang === 'fr' ? 'Étape 1 sur 2 · Identification' : 'Step 1 of 2 · Identification'}
            </p>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ebc-card-muted">
              <CalendarClock className="w-3.5 h-3.5 text-ebc-red" />
              {lang === 'fr' ? `Clôture : ${deadlineShort}` : `Closes: ${deadlineShort}`}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-ebc-card-ink">
            {lang === 'fr' ? 'Qui mène l’enquête aujourd’hui ?' : 'Who is joining the challenge?'}
          </h1>
          <p className="text-sm text-ebc-card-muted mt-1.5">
            {lang === 'fr'
              ? 'Ton nom complet est indispensable pour enregistrer ton score et établir le classement de la communauté.'
              : 'Your full name is required to record your score and build the community leaderboard.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Mandatory Full Name */}
          <div>
            <label
              htmlFor="participant-fullname"
              className="block text-sm font-bold text-ebc-card-ink mb-2"
            >
              {lang === 'fr' ? 'Nom et prénom' : 'Full name'}{' '}
              <span className="text-ebc-red">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#4A3025]/65 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="participant-fullname"
                type="text"
                required
                maxLength={80}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={
                  lang === 'fr' ? 'Ex. Marie-Claire Kouassi' : 'e.g. Grace Mensah'
                }
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/95 border border-[#4A3025]/25 text-[#1A110E] placeholder:text-[#4A3025]/55 focus:outline-none focus:ring-2 focus:ring-ebc-red text-base"
              />
            </div>
          </div>

          {/* Optional Profile Photo */}
          <div className="pt-2 border-t border-ebc-card-muted/15">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <span className="block text-sm font-bold text-ebc-card-ink">
                  {lang === 'fr' ? 'Photo de profil' : 'Profile photo'}{' '}
                  <span className="text-xs font-normal text-ebc-card-muted/80">
                    ({lang === 'fr' ? 'Facultatif' : 'Optional'})
                  </span>
                </span>
                <p className="text-xs text-ebc-card-muted/85 mt-0.5">
                  {lang === 'fr'
                    ? 'Prends un selfie ou choisis une photo dans ta galerie. Seules les photos des 3 premiers du classement seront affichées.'
                    : 'Take a selfie or choose a picture from your gallery. Only the Top 3 winners’ photos will be displayed.'}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              {/* Photo Preview Avatar */}
              <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-[#4A3025]/30 bg-black/5 flex items-center justify-center overflow-hidden shrink-0">
                {uploadingPhoto ? (
                  <Loader2 className="w-6 h-6 text-ebc-red animate-spin" />
                ) : photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={fullName || 'Aperçu du participant'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-9 h-9 text-[#4A3025]/45" />
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                {/* Hidden Camera & Gallery inputs */}
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handlePhotoFile}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFile}
                  className="hidden"
                />

                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#281A15] text-[#FFFDF9] text-xs font-semibold hover:bg-[#3A2720] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-4 h-4 text-ebc-gold" />
                  <span>{lang === 'fr' ? 'Prendre une photo' : 'Take a photo'}</span>
                </button>

                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#4A3025]/30 bg-white/90 text-[#1A110E] text-xs font-semibold hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ImagePlus className="w-4 h-4 text-ebc-red" />
                  <span>
                    {lang === 'fr' ? 'Importer depuis la galerie' : 'Upload from gallery'}
                  </span>
                </button>

                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('')}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-ebc-red hover:bg-ebc-red/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{lang === 'fr' ? 'Retirer' : 'Remove'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Explicit Top 3 & WhatsApp Photo Consent */}
          <div className="p-4 rounded-xl bg-black/5 border border-[#4A3025]/20 space-y-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-ebc-red shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-ebc-card-ink">
                  {lang === 'fr'
                    ? 'Autorisation d’affichage de photo (Top 3 & WhatsApp)'
                    : 'Photo Display Permission (Top 3 & WhatsApp)'}
                </p>
                <p className="text-xs text-ebc-card-muted/90 mt-0.5 leading-relaxed">
                  {lang === 'fr'
                    ? 'Seules les photos des trois meilleurs participants (Top 3) seront affichées publiquement et dans les visuels WhatsApp, uniquement avec ton accord. Les autres participants ne verront pas leur photo affichée (nom uniquement).'
                    : 'Only the photos of the top 3 participants on the leaderboard will be shown publicly and in WhatsApp ranking cards, and only with your consent. Other participants will appear by name only.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label
                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                  photoConsent
                    ? 'bg-white border-ebc-red text-[#1A110E] shadow-sm'
                    : 'bg-white/65 border-[#4A3025]/20 text-[#4A3025]'
                }`}
              >
                <input
                  type="radio"
                  name="photoConsent"
                  checked={photoConsent === true}
                  onChange={() => setPhotoConsent(true)}
                  className="accent-ebc-red w-4 h-4"
                />
                <span className="text-xs font-semibold">
                  {lang === 'fr'
                    ? 'J’autorise l’affichage de ma photo si je suis parmi les 3 premiers'
                    : 'I allow my photo to be shown if I finish in the Top 3'}
                </span>
              </label>

              <label
                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                  !photoConsent
                    ? 'bg-white border-[#1A110E] text-[#1A110E] shadow-sm'
                    : 'bg-white/65 border-[#4A3025]/20 text-[#4A3025]'
                }`}
              >
                <input
                  type="radio"
                  name="photoConsent"
                  checked={photoConsent === false}
                  onChange={() => setPhotoConsent(false)}
                  className="accent-[#1A110E] w-4 h-4"
                />
                <span className="text-xs font-semibold">
                  {lang === 'fr'
                    ? 'Je préfère garder ma photo privée (nom uniquement)'
                    : 'Keep my photo private (display name only)'}
                </span>
              </label>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-ebc-red/12 border border-ebc-red/40 text-sm text-ebc-red"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-ebc-red" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-4">
            <button
              type="submit"
              disabled={uploadingPhoto || checkingEligibility}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold bg-ebc-red text-ebc-on-red shadow-lg transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {checkingEligibility ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{lang === 'fr' ? 'Vérification...' : 'Checking...'}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{lang === 'fr' ? 'CONTINUER' : 'CONTINUE'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
