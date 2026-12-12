import React from 'react';

export const BotanicalHeaderArt: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 360 160"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Warm sun / butter botanical orb */}
    <circle cx="292" cy="48" r="28" fill="#EBD58D" fillOpacity="0.30" />
    <circle cx="236" cy="96" r="18" fill="#D98268" fillOpacity="0.28" />
    {/* Rolling botanical hills */}
    <path
      d="M40 160C102 114 176 116 244 134C294 148 332 130 360 112V160H40Z"
      fill="#789B83"
      fillOpacity="0.28"
    />
    <path
      d="M120 160C180 128 242 132 302 146C330 152 346 142 360 132V160H120Z"
      fill="#C8D9A9"
      fillOpacity="0.24"
    />
    {/* Stylized eucalyptus & pistachio stems */}
    <path
      d="M270 150C268 110 278 72 308 38"
      stroke="#C8D9A9"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M274 114C254 102 246 82 250 64C266 76 276 94 274 114Z"
      fill="#C8D9A9"
      fillOpacity="0.55"
    />
    <path
      d="M282 92C298 84 316 88 326 102C310 108 292 104 282 92Z"
      fill="#789B83"
      fillOpacity="0.75"
    />
    <path
      d="M294 64C280 54 274 38 278 24C290 34 298 48 294 64Z"
      fill="#E9B9B8"
      fillOpacity="0.45"
    />
  </svg>
);

export const BotanicalCornerSprig: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 120 80"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M16 72C34 46 64 26 104 16"
      stroke="#789B83"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    <path
      d="M42 48C32 34 32 18 42 8C52 18 52 34 42 48Z"
      fill="#C8D9A9"
      fillOpacity="0.75"
    />
    <path
      d="M66 32C68 18 80 10 94 10C90 24 78 32 66 32Z"
      fill="#789B83"
      fillOpacity="0.45"
    />
    <circle cx="88" cy="54" r="10" fill="#EBD58D" fillOpacity="0.45" />
  </svg>
);

export const GentleCompassIcon: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
    <rect width="40" height="40" rx="12" fill="#C8D9A9" />
    <circle cx="20" cy="20" r="10.5" stroke="#234B3C" strokeWidth="1.75" />
    <path
      d="M24.8 15.2L22 22L15.2 24.8L18 18L24.8 15.2Z"
      fill="#D98268"
      fillOpacity="0.85"
      stroke="#182E25"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <circle cx="20" cy="20" r="1.6" fill="#182E25" />
  </svg>
);
