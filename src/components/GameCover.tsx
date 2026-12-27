import { useState } from 'react';
import type { GameItem } from '../types';

interface GameCoverProps {
  game: GameItem;
  className?: string;
}

export function GameCover({ game, className = '' }: GameCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (game.coverImage && !imgFailed) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#071228] ${className}`}>
        <img
          src={game.coverImage}
          alt={`${game.title} key art`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050B18]/80 via-[#050B18]/15 to-transparent pointer-events-none" />
      </div>
    );
  }

  // Bespoke blue procedural covers for secondary catalog items and generated games
  if (game.proceduralCover === 'orbit') {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[#061126] ${className}`}
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(37,99,235,0.42) 0%, rgba(11,26,56,0.92) 48%, #040914 100%)',
        }}
      >
        <svg viewBox="0 0 400 225" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="ov-core" cx="42%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="45%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
            <filter id="ov-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <circle cx="200" cy="112" r="96" fill="none" stroke="rgba(147,197,253,0.18)" strokeWidth="1" />
          <circle cx="200" cy="112" r="74" fill="none" stroke="rgba(96,165,250,0.42)" strokeWidth="1.5" strokeDasharray="10 8" />
          <circle cx="200" cy="112" r="52" fill="none" stroke="rgba(191,219,254,0.48)" strokeWidth="1.5" />
          <circle cx="200" cy="112" r="28" fill="url(#ov-core)" filter="url(#ov-glow)" />
          <circle cx="274" cy="112" r="7" fill="#f8fafc" stroke="#2563eb" strokeWidth="2.5" filter="url(#ov-glow)" />
          <circle cx="163" cy="75" r="5.5" fill="#bae6fd" filter="url(#ov-glow)" />
          <rect x="192" y="177" width="16" height="16" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="1.5" transform="rotate(45 200 185)" />
          <circle cx="70" cy="48" r="1.5" fill="#bae6fd" opacity="0.6" />
          <circle cx="332" cy="54" r="1.5" fill="#e0f2fe" opacity="0.7" />
          <circle cx="315" cy="176" r="1.2" fill="#93c5fd" opacity="0.5" />
          <circle cx="88" cy="168" r="1.2" fill="#93c5fd" opacity="0.5" />
        </svg>
        <div className="absolute inset-0 bg-gradient-to-t from-[#050B18]/75 via-transparent to-transparent pointer-events-none" />
      </div>
    );
  }

  if (game.proceduralCover === 'glass') {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[#061126] ${className}`}
        style={{
          background:
            'linear-gradient(145deg, #07132b 0%, #0d2452 52%, #050c1d 100%)',
        }}
      >
        <svg viewBox="0 0 400 225" className="w-full h-full" aria-hidden="true">
          <defs>
            <pattern id="gt-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(147,197,253,0.12)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="400" height="225" fill="url(#gt-grid)" />
          {/* Translucent sapphire tetrominoes */}
          <g stroke="rgba(224,242,254,0.65)" strokeWidth="1.2">
            <rect x="116" y="140" width="26" height="26" fill="rgba(37,99,235,0.72)" />
            <rect x="144" y="140" width="26" height="26" fill="rgba(37,99,235,0.72)" />
            <rect x="172" y="140" width="26" height="26" fill="rgba(56,189,248,0.78)" />
            <rect x="144" y="112" width="26" height="26" fill="rgba(96,165,250,0.82)" />

            <rect x="200" y="168" width="26" height="26" fill="rgba(29,78,216,0.78)" />
            <rect x="228" y="168" width="26" height="26" fill="rgba(29,78,216,0.78)" />
            <rect x="256" y="168" width="26" height="26" fill="rgba(99,102,241,0.72)" />
            <rect x="256" y="140" width="26" height="26" fill="rgba(125,211,252,0.82)" />

            {/* Falling active piece */}
            <rect x="184" y="34" width="26" height="26" fill="rgba(186,230,253,0.88)" />
            <rect x="212" y="34" width="26" height="26" fill="rgba(125,211,252,0.85)" />
            <rect x="212" y="62" width="26" height="26" fill="rgba(59,130,246,0.82)" />
            <rect x="240" y="62" width="26" height="26" fill="rgba(59,130,246,0.82)" />
          </g>
          <rect x="184" y="92" width="82" height="2" fill="rgba(186,230,253,0.35)" />
        </svg>
        <div className="absolute inset-0 bg-gradient-to-t from-[#050B18]/75 via-transparent to-transparent pointer-events-none" />
      </div>
    );
  }

  if (game.proceduralCover === 'prism') {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[#061126] ${className}`}
        style={{
          background:
            'linear-gradient(155deg, #071128 0%, #112456 50%, #050a18 100%)',
        }}
      >
        <svg viewBox="0 0 400 225" className="w-full h-full" aria-hidden="true">
          <g transform="translate(116 28)">
            {[0, 1, 2, 3].map((row) =>
              [0, 1, 2, 3].map((col) => {
                const isBlue = (row + col * 2) % 3 === 0 || (row === 1 && col === 2);
                const isSlate = (row === 3 && col === 3) || (row === 2 && col === 3) || (row === 3 && col === 2);
                const x = col * 42;
                const y = row * 42;
                return (
                  <g key={`${row}-${col}`}>
                    <rect
                      x={x}
                      y={y}
                      width="36"
                      height="36"
                      fill={isBlue ? '#2563eb' : isSlate ? '#1e293b' : '#091632'}
                      stroke={isBlue ? '#93c5fd' : isSlate ? '#64748b' : 'rgba(96,165,250,0.28)'}
                      strokeWidth={isBlue ? 1.8 : 1}
                    />
                    {(isBlue || isSlate) && (
                      <polygon
                        points={`${x + 18},${y + 9} ${x + 27},${y + 18} ${x + 18},${y + 27} ${x + 9},${y + 18}`}
                        fill={isBlue ? '#e0f2fe' : '#94a3b8'}
                      />
                    )}
                  </g>
                );
              })
            )}
          </g>
        </svg>
        <div className="absolute inset-0 bg-gradient-to-t from-[#050B18]/75 via-transparent to-transparent pointer-events-none" />
      </div>
    );
  }

  // Fallback / custom generated game cover
  const accent = game.paletteAccent || '#3B82F6';
  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#061229] flex flex-col justify-between p-5 ${className}`}
      style={{
        background: `radial-gradient(circle at 75% 22%, ${accent}55 0%, rgba(11,22,44,0.92) 48%, #040914 100%)`,
      }}
    >
      <div className="absolute inset-0 studio-blueprint-grid opacity-70 pointer-events-none" />
      <div className="relative z-10 text-xs font-medium text-sky-200/80">
        {game.genre} · Custom Build
      </div>
      <div className="relative z-10 font-display text-2xl font-bold tracking-tight text-white/95 line-clamp-2">
        {game.title}
      </div>
    </div>
  );
}
