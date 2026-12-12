import React from 'react';

export type BreathPhase = 'idle' | 'inhale' | 'exhale';

interface BreathingFigureProps {
  phase: BreathPhase;
  className?: string;
}

const INHALE_S = 4;
const EXHALE_S = 6;

/**
 * A calm seated figure that breathes with the guide: chest and belly expand and the shoulders lift
 * over 4 seconds on the inhale, then settle over 6 seconds on the exhale. Decorative only: the
 * phase and countdown are announced as text elsewhere. With prefers-reduced-motion the global CSS
 * rule removes the transitions, so the figure simply switches between the two poses.
 */
export const BreathingFigure: React.FC<BreathingFigureProps> = ({ phase, className }) => {
  const inhaling = phase === 'inhale';
  const exhaling = phase === 'exhale';
  const running = inhaling || exhaling;
  const seconds = inhaling ? INHALE_S : EXHALE_S;
  const ease = `${seconds}s ease-in-out`;

  const torsoStyle: React.CSSProperties = {
    transformOrigin: '100px 150px',
    transform: inhaling ? 'scale(1.1, 1.07)' : 'scale(1, 1)',
    transition: `transform ${ease}`,
  };
  const chestStyle: React.CSSProperties = {
    transformOrigin: '100px 148px',
    transform: inhaling ? 'scale(1.4, 1.28)' : 'scale(1, 1)',
    transition: `transform ${ease}`,
  };
  const shouldersStyle: React.CSSProperties = {
    transform: inhaling ? 'translateY(-6px)' : 'translateY(0)',
    transition: `transform ${ease}`,
  };
  const headStyle: React.CSSProperties = {
    transform: inhaling ? 'translateY(-3px)' : 'translateY(0)',
    transition: `transform ${ease}`,
  };
  // Breath wisps: drift away from the nose while breathing out, and are hidden otherwise.
  const wispStyle: React.CSSProperties = {
    opacity: exhaling ? 0.85 : 0,
    transform: exhaling ? 'translateY(12px)' : 'translateY(-2px)',
    transition: exhaling
      ? `opacity ${EXHALE_S / 2}s ease-out, transform ${EXHALE_S}s ease-out`
      : 'opacity 0.8s ease-in, transform 0.8s ease-in',
  };

  return (
    <svg
      viewBox="0 0 200 220"
      className={className}
      aria-hidden="true"
      focusable="false"
      role="presentation"
    >
      {/* Crossed legs */}
      <path
        d="M24 192 Q100 158 176 192 Q178 214 100 216 Q22 214 24 192 Z"
        fill="#2F5E4C"
      />
      <path d="M44 196 Q100 176 156 196" fill="none" stroke="#234B3C" strokeWidth="3" strokeLinecap="round" />

      {/* Torso, chest and shoulders move together */}
      <g style={torsoStyle}>
        <path
          d="M60 104 Q100 90 140 104 Q154 152 142 192 L58 192 Q46 152 60 104 Z"
          fill="#234B3C"
        />
        <g style={chestStyle}>
          <ellipse cx="100" cy="148" rx="24" ry="30" fill="#3C7A62" opacity="0.55" />
        </g>
      </g>

      {/* Arms resting on the knees, lifting slightly with the shoulders */}
      <g style={shouldersStyle}>
        <path d="M62 108 Q38 138 46 178" fill="none" stroke="#234B3C" strokeWidth="17" strokeLinecap="round" />
        <path d="M138 108 Q162 138 154 178" fill="none" stroke="#234B3C" strokeWidth="17" strokeLinecap="round" />
        <circle cx="46" cy="184" r="9" fill="#C98F6B" />
        <circle cx="154" cy="184" r="9" fill="#C98F6B" />
      </g>

      {/* Neck and head */}
      <g style={headStyle}>
        <rect x="91" y="80" width="18" height="22" rx="8" fill="#B87D5A" />
        <circle cx="100" cy="60" r="25" fill="#C98F6B" />
        {/* Hair */}
        <path
          d="M75 58 Q76 33 100 33 Q125 33 125 58 Q118 46 100 46 Q82 46 75 58 Z"
          fill="#3A2A22"
        />
        {/* Eyes: closed while breathing, open and soft at rest */}
        {running ? (
          <>
            <path d="M88 62 Q93 66 98 62" fill="none" stroke="#3A2A22" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M102 62 Q107 66 112 62" fill="none" stroke="#3A2A22" strokeWidth="2.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="93" cy="62" r="2.3" fill="#3A2A22" />
            <circle cx="107" cy="62" r="2.3" fill="#3A2A22" />
          </>
        )}
        {/* Gentle smile */}
        <path d="M93 73 Q100 78 107 73" fill="none" stroke="#7A4A33" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Breath wisps */}
      <g style={wispStyle} fill="none" stroke="#789B83" strokeWidth="2.4" strokeLinecap="round">
        <path d="M92 82 Q96 88 92 94" />
        <path d="M100 84 Q104 90 100 96" />
        <path d="M108 82 Q112 88 108 94" />
      </g>
    </svg>
  );
};

