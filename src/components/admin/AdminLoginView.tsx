import React, { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { AlertCircle, ArrowLeft, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { auth } from '../../lib/firebase';
import { verifyAdminAccess } from '../../services/quizService';
import type { Language } from '../../types/quiz';

interface AdminLoginViewProps {
  lang: Language;
  onSuccess: () => void;
  onBackHome: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  lang,
  onSuccess,
  onBackHome,
}) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const credential = await signInWithPopup(auth, provider);
      const allowed = await verifyAdminAccess(credential.user);
      if (!allowed) {
        await signOut(auth);
        setErrorMsg(
          lang === 'fr'
            ? `Le compte ${credential.user.email} n’est pas autorisé dans la liste des administrateurs.`
            : `Account ${credential.user.email} is not authorized in the administrators registry.`
        );
        return;
      }
      onSuccess();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erreur de connexion Firebase Auth.';
      setErrorMsg(
        message.includes('popup-closed-by-user')
          ? lang === 'fr'
            ? 'Fenêtre de connexion fermée avant la validation.'
            : 'Sign-in window was closed before completion.'
          : message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-2 text-sm text-ebc-gold hover:text-ebc-ivory mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{lang === 'fr' ? 'Retour au site public' : 'Back to public site'}</span>
      </button>

      <div className="parchment-card rounded-2xl p-8 sm:p-10 border border-ebc-gold/45 space-y-6">
        <div className="flex items-center gap-3.5 pb-5 border-b border-ebc-card-muted/15">
          <div className="w-12 h-12 rounded-xl bg-[#281A15] text-ebc-gold flex items-center justify-center shrink-0">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-ebc-red">
              Elijah Baptist Church
            </p>
            <h1 className="text-2xl font-display font-bold text-ebc-card-ink">
              {lang === 'fr' ? 'Espace Administrateur' : 'Administrator Sign-In'}
            </h1>
          </div>
        </div>

        <p className="text-sm text-ebc-card-muted leading-relaxed">
          {lang === 'fr'
            ? 'Connectez-vous avec votre compte Google administrateur autorisé pour gérer les visuels, les questions bilingues, les participants et le classement.'
            : 'Sign in with your authorized administrator Google account to manage visual branding, bilingual questions, participants, and standings.'}
        </p>

        <div className="p-4 rounded-xl bg-black/5 border border-ebc-card-muted/15 flex items-start gap-2.5 text-xs text-ebc-card-muted">
          <ShieldCheck className="w-4 h-4 text-ebc-red shrink-0 mt-0.5" />
          <span>
            {lang === 'fr'
              ? 'Accès protégé par Firebase Authentication et les règles de sécurité Cloud Firestore.'
              : 'Access protected by Firebase Authentication and Cloud Firestore security rules.'}
          </span>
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

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleLogin}
          className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#281A15] text-[#FFFDF9] font-bold text-sm hover:bg-[#3A2720] transition-colors disabled:opacity-60 cursor-pointer shadow-lg"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-ebc-gold" />
              <span>{lang === 'fr' ? 'Connexion en cours...' : 'Signing in...'}</span>
            </>
          ) : (
            <span>
              {lang === 'fr'
                ? 'Se connecter avec Google'
                : 'Sign in with Google'}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
