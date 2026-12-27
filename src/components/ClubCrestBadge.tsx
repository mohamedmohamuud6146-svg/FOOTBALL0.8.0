import type { ClubCrestShape } from '../types/game';

interface ClubCrestBadgeProps {
  primary: string;
  secondary: string;
  accent?: string;
  shortName: string;
  shape?: ClubCrestShape;
  size?: 'sm' | 'md' | 'lg';
}

export function ClubCrestBadge({
  primary,
  secondary,
  accent = '#10b981',
  shortName,
  shape = 'SHIELD',
  size = 'md',
}: ClubCrestBadgeProps) {
  const dims =
    size === 'lg' ? 'w-14 h-14' : size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
  const fontCls =
    size === 'lg' ? 'text-[11px]' : size === 'sm' ? 'text-[8px]' : 'text-[9px]';

  return (
    <div className={`relative ${dims} shrink-0 flex items-center justify-center select-none`}>
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]" aria-hidden="true">
        {shape === 'SHIELD' && (
          <>
            <path
              d="M12 10 L52 10 L52 34 C52 46 32 56 32 56 C32 56 12 46 12 34 Z"
              fill={primary}
              stroke={secondary}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M32 10 L52 10 L52 34 C52 46 32 56 32 56 Z"
              fill={secondary}
              fillOpacity="0.16"
            />
            <path d="M18 22 L46 22" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {shape === 'CROWN' && (
          <>
            <path
              d="M10 18 L20 26 L32 10 L44 26 L54 18 L50 42 C48 49 32 56 32 56 C32 56 16 49 14 42 Z"
              fill={primary}
              stroke={secondary}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="14" r="2.6" fill={accent} />
          </>
        )}
        {shape === 'STAR' && (
          <>
            <polygon
              points="32,6 39,22 57,24 44,36 47,54 32,45 17,54 20,36 7,24 25,22"
              fill={primary}
              stroke={secondary}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="32" r="12" fill={secondary} fillOpacity="0.2" stroke={accent} strokeWidth="1.5" />
          </>
        )}
        {shape === 'HEX' && (
          <>
            <polygon
              points="32,6 54,18 54,46 32,58 10,46 10,18"
              fill={primary}
              stroke={secondary}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <polygon
              points="32,14 47,22 47,42 32,50 17,42 17,22"
              fill="none"
              stroke={accent}
              strokeOpacity="0.7"
              strokeWidth="1.5"
            />
          </>
        )}
      </svg>
      <span
        className={`absolute font-black tracking-wider text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] ${fontCls}`}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {shortName.slice(0, 3).toUpperCase()}
      </span>
    </div>
  );
}
