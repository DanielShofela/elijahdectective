import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { Language, QuizEvent, RouteView } from '../types/quiz';
import { ElijahChurchMark } from './BrandMark';

interface HeaderNavProps {
  event: QuizEvent;
  lang: Language;
  currentView: RouteView;
  isAdminAuthed: boolean;
  onNavigate: (view: RouteView) => void;
  onStartQuiz: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  event,
  lang,
  currentView,
  isAdminAuthed,
  onNavigate,
  onStartQuiz,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { view: RouteView; label: string }[] = [
    { view: 'home', label: lang === 'fr' ? 'Accueil' : 'Home' },
    ...(event.leaderboardPublic || isAdminAuthed
      ? [{ view: 'leaderboard' as RouteView, label: lang === 'fr' ? 'Classement' : 'Leaderboard' }]
      : []),
    {
      view: isAdminAuthed ? 'admin_dashboard' : 'admin_login',
      label: lang === 'fr' ? 'Administration' : 'Admin',
    },
  ];

  const handleLinkClick = (view: RouteView) => {
    setMobileMenuOpen(false);
    onNavigate(view);
  };

  return (
    <header
      className="sticky top-0 z-40 border-b border-ebc-gold/20 backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--ebc-dark) 92%, transparent)',
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ebc-gold rounded cursor-pointer shrink-0"
        >
          <ElijahChurchMark customLogoUrl={event.churchLogoUrl} compact />
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label={lang === 'fr' ? 'Navigation principale' : 'Primary navigation'}
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleLinkClick(item.view)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-ebc-gold border-ebc-gold'
                    : 'text-ebc-ivory/85 border-transparent hover:text-ebc-ivory hover:border-ebc-gold/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onStartQuiz();
            }}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold bg-ebc-red text-ebc-on-red transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer shadow-md"
          >
            {lang === 'fr' ? 'Commencer le quiz' : 'Start Quiz'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={
              mobileMenuOpen
                ? lang === 'fr'
                  ? 'Fermer le menu'
                  : 'Close menu'
                : lang === 'fr'
                  ? 'Ouvrir le menu'
                  : 'Open menu'
            }
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 rounded-lg text-ebc-ivory hover:bg-white/10 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-ebc-gold/20 bg-ebc-dark px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.view}
              type="button"
              onClick={() => handleLinkClick(item.view)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-ebc-ivory hover:bg-white/10 transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onStartQuiz();
            }}
            className="w-full px-4 py-2.5 rounded-lg text-sm font-semibold bg-ebc-red text-ebc-on-red text-center cursor-pointer"
          >
            {lang === 'fr' ? 'Commencer le quiz' : 'Start Quiz'}
          </button>
        </div>
      )}
    </header>
  );
};
