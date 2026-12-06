import React, { useId } from 'react';

interface ChurchLogoProps {
  customLogoUrl?: string;
  compact?: boolean;
}

export const ElijahChurchMark: React.FC<ChurchLogoProps> = ({
  customLogoUrl,
  compact = false,
}) => {
  if (customLogoUrl) {
    return (
      <div className="flex items-center gap-3 shrink-0">
        <img
          src={customLogoUrl}
          alt="Elijah Baptist Church"
          referrerPolicy="no-referrer"
          className={
            compact
              ? 'h-9 w-auto max-w-[140px] object-contain'
              : 'h-12 w-auto max-w-[180px] object-contain'
          }
        />
        <span className="font-display font-bold tracking-tight text-ebc-ivory whitespace-nowrap">
          Elijah Baptist Church
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <svg
        viewBox="0 0 64 64"
        className={compact ? 'w-8 h-8 shrink-0' : 'w-11 h-11 shrink-0'}
        aria-hidden="true"
      >
        {/* Radiating light rays behind the cross inspired by official EBC emblem */}
        <g stroke="var(--ebc-gold)" strokeWidth="1.6" strokeLinecap="round" opacity="0.85">
          <line x1="32" y1="30" x2="10" y2="14" />
          <line x1="32" y1="30" x2="18" y2="8" />
          <line x1="32" y1="30" x2="46" y2="8" />
          <line x1="32" y1="30" x2="54" y2="14" />
          <line x1="32" y1="30" x2="8" y2="30" />
          <line x1="32" y1="30" x2="56" y2="30" />
          <line x1="32" y1="30" x2="12" y2="44" />
          <line x1="32" y1="30" x2="52" y2="44" />
        </g>
        {/* Bold Crimson Cross */}
        <path
          d="M28 8 H36 V22 H50 V30 H36 V56 H28 V30 H14 V22 H28 Z"
          fill="var(--ebc-red)"
          stroke="var(--ebc-ivory)"
          strokeWidth="1.4"
        />
        {/* Open Bible Base */}
        <path
          d="M16 49 Q24 45 32 49 Q40 45 48 49 L48 56 Q40 52 32 56 Q24 52 16 56 Z"
          fill="var(--ebc-ivory)"
          stroke="var(--ebc-dark)"
          strokeWidth="1.2"
        />
      </svg>
      <div className="leading-none">
        <span className="font-display font-bold tracking-tight text-base sm:text-lg text-ebc-ivory whitespace-nowrap block">
          Elijah Baptist Church
        </span>
        {!compact && (
          <span className="text-[11px] tracking-widest uppercase text-ebc-gold whitespace-nowrap block mt-0.5">
            The Strong Tower Cathedral
          </span>
        )}
      </div>
    </div>
  );
};

interface PuzzlePieceProps {
  className?: string;
  color?: string;
  rotateDeg?: number;
}

export const PuzzlePiece3D: React.FC<PuzzlePieceProps> = ({
  className = 'w-14 h-14',
  color = 'var(--ebc-red)',
  rotateDeg = 0,
}) => {
  const gradientId = useId();
  return (
    <svg
      viewBox="0 0 100 100"
      className={`puzzle-3d-shadow ${className}`}
      style={{ transform: `rotate(${rotateDeg}deg)` }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={`color-mix(in srgb, ${color} 78%, #ffffff)`} />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor={`color-mix(in srgb, ${color} 58%, #000000)`} />
        </linearGradient>
      </defs>
      {/* Classic jigsaw piece with top tab and right socket */}
      <path
        d="M18 24 H40 C40 14 44 10 50 10 C56 10 60 14 60 24 H82 V44 C72 44 68 48 68 54 C68 60 72 64 82 64 V84 H60 C60 74 56 70 50 70 C44 70 40 74 40 84 H18 V64 C8 64 4 60 4 54 C4 48 8 44 18 44 Z"
        fill={`url(#${gradientId})`}
        stroke="var(--ebc-gold)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Specular highlight edge */}
      <path
        d="M22 28 H38 M62 28 H78 M22 42 V28"
        stroke="rgba(243, 233, 217, 0.45)"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
};
