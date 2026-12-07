import React from 'react';

interface SankalpLogoProps {
  className?: string;
}

/**
 * Vector emblem faithfully matching the uploaded SANKALP blue lotus + checkmark logo
 * with transparent background for clean rendering on both dark sidebar and light surfaces.
 */
export const SankalpLogo: React.FC<SankalpLogoProps> = ({ className = 'w-9 h-9' }) => {
  return (
    <svg
      viewBox="0 0 120 100"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="SANKALP Lotus Logo"
    >
      <defs>
        <linearGradient id="lotusOuterBase" x1="60" y1="50" x2="60" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="65%" stopColor="#0F297A" />
          <stop offset="100%" stopColor="#09154A" />
        </linearGradient>
        <linearGradient id="lotusInnerPetal" x1="60" y1="20" x2="60" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7CC4FA" />
          <stop offset="60%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="lotusCenterPetal" x1="60" y1="8" x2="60" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="55%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#102572" />
        </linearGradient>
      </defs>

      {/* Left Inner Sky-Blue Petal */}
      <path
        d="M58 78 C36 68 25 46 26 22 C43 26 54 42 58 64 Z"
        fill="url(#lotusInnerPetal)"
      />
      {/* Right Inner Sky-Blue Petal */}
      <path
        d="M62 78 C84 68 95 46 94 22 C77 26 66 42 62 64 Z"
        fill="url(#lotusInnerPetal)"
      />

      {/* Left Outer Deep-Blue Petal */}
      <path
        d="M60 91 C46 80 20 77 7 50 C25 45 43 56 58 78 Z"
        fill="url(#lotusOuterBase)"
      />
      {/* Right Outer Deep-Blue Petal */}
      <path
        d="M60 91 C74 80 100 77 113 50 C95 45 77 56 62 78 Z"
        fill="url(#lotusOuterBase)"
      />

      {/* Crisp White Inner Edge Highlights */}
      <path
        d="M58 78 C40 71 29 58 24 44"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M62 78 C80 71 91 58 96 44"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Center Tall Royal-Blue Petal */}
      <path
        d="M60 8 C75 26 81 48 74 68 C70 77 64 82 60 85 C56 82 50 77 46 68 C39 48 45 26 60 8 Z"
        fill="url(#lotusCenterPetal)"
      />

      {/* Inner Crescent Circle */}
      <path
        d="M68 44.5 A12.5 12.5 0 1 0 70.5 55.5"
        stroke="#DCEEFF"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Central White Checkmark */}
      <path
        d="M52.5 50.5 L58.2 56.5 L72.5 42"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
