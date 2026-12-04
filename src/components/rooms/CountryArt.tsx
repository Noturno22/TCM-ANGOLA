'use client';

import { useId } from 'react';
import type { CountryCode } from '@/lib/rooms/regions';

const C = {
  red: '#D22730',
  darkRed: '#C8102E',
  black: '#0B0B0B',
  yellow: '#F7D117',
  gold: '#FFD54A',
  green: '#009C3B',
  darkGreen: '#006600',
  blue: '#002395',
  deepBlue: '#003399',
  capeBlue: '#003893',
  white: '#FFFFFF',
  ocean: '#0C6BA8',
  land: '#39D98A',
} as const;

const EU_STARS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * Math.PI) / 6 - Math.PI / 2;
  return { x: 32 + Math.cos(angle) * 18, y: 32 + Math.sin(angle) * 18 };
});

function FlagArt({ code }: { code: CountryCode }) {
  switch (code) {
    case 'AO':
      return (
        <>
          <rect width={64} height={32} fill={C.red} />
          <rect y={32} width={64} height={32} fill={C.black} />
          <circle cx={32} cy={32} r={11} stroke={C.yellow} strokeWidth={3} fill="none" />
          <path
            d="M32 22 L34.6 29.2 L42 29.2 L36 33.6 L38.3 40.6 L32 36.4 L25.7 40.6 L28 33.6 L22 29.2 L29.4 29.2 Z"
            fill={C.yellow}
          />
        </>
      );
    case 'PT':
      return (
        <>
          <rect width={26} height={64} fill={C.darkGreen} />
          <rect x={26} width={38} height={64} fill={C.red} />
          <circle cx={36} cy={32} r={12} fill={C.yellow} />
          <circle cx={36} cy={32} r={8.5} stroke={C.red} strokeWidth={2} fill="none" />
          <path d="M31 26 L41 26 L40 37 L36 40 L32 37 Z" fill={C.white} stroke={C.red} strokeWidth={1.5} />
          <circle cx={36} cy={31} r={2.4} fill={C.darkGreen} />
        </>
      );
    case 'BR':
      return (
        <>
          <rect width={64} height={64} fill={C.green} />
          <path d="M32 6 L58 32 L32 58 L6 32 Z" fill={C.yellow} />
          <circle cx={32} cy={32} r={13} fill={C.blue} />
          <path d="M20 29 Q32 24 44 30 Q32 28 20 27 Z" fill={C.white} />
          <circle cx={32} cy={36} r={1.6} fill={C.white} />
          <circle cx={27} cy={34} r={1} fill={C.white} />
          <circle cx={37} cy={34} r={1} fill={C.white} />
        </>
      );
    case 'FR':
      return (
        <>
          <rect width={64} height={64} fill={C.white} />
          <rect width={21.5} height={64} fill={C.blue} />
          <rect x={42.5} width={21.5} height={64} fill={C.darkRed} />
        </>
      );
    case 'US':
      return (
        <>
          <rect width={64} height={64} fill={C.white} />
          {Array.from({ length: 13 }, (_, i) => i)
            .filter((i) => i % 2 === 0)
            .map((i) => (
              <rect key={i} y={(i * 64) / 13} width={64} height={64 / 13} fill={C.darkRed} />
            ))}
          <rect width={30} height={35} fill={C.blue} />
          {[0, 1, 2, 3].flatMap((row) =>
            [0, 1, 2, 3].map((col) => (
              <circle key={`${row}-${col}`} cx={5 + col * 7} cy={5 + row * 8} r={1.1} fill={C.white} />
            )),
          )}
        </>
      );
    case 'ZA':
      return (
        <>
          <rect width={64} height={28} fill={C.darkRed} />
          <rect y={36} width={64} height={28} fill={C.blue} />
          <rect y={28} width={64} height={8} fill={C.white} />
          <rect y={30} width={64} height={4} fill={C.gold} />
          <path d="M0 21 L0 43 L13 32 Z" fill={C.green} />
          <path d="M13 30 L64 30 L64 34 L13 34 Z" fill={C.green} />
          <path d="M0 19 L0 45 L15 32 Z" fill={C.gold} opacity={0.5} />
        </>
      );
    case 'CV':
      return (
        <>
          <rect width={64} height={64} fill={C.capeBlue} />
          <rect width={12} height={64} fill={C.darkRed} />
          <circle cx={39} cy={32} r={12} stroke={C.yellow} strokeWidth={2} fill="none" />
          {EU_STARS.slice(0, 10).map((star, i) => (
            <circle
              key={i}
              cx={39 + (star.x - 32) * 0.55}
              cy={32 + (star.y - 32) * 0.55}
              r={1.5}
              fill={C.yellow}
            />
          ))}
        </>
      );
    case 'GB':
      return (
        <>
          <rect width={64} height={64} fill={C.blue} />
          <path d="M0 0 L64 64 M64 0 L0 64" stroke={C.white} strokeWidth={15} />
          <path d="M0 0 L64 64 M64 0 L0 64" stroke={C.darkRed} strokeWidth={7} />
          <rect x={24} width={16} height={64} fill={C.white} />
          <rect y={24} width={64} height={16} fill={C.white} />
          <rect x={27} width={10} height={64} fill={C.darkRed} />
          <rect y={27} width={64} height={10} fill={C.darkRed} />
        </>
      );
    case 'EU':
      return (
        <>
          <rect width={64} height={64} fill={C.deepBlue} />
          {EU_STARS.map((star, i) => (
            <circle key={i} cx={star.x} cy={star.y} r={2.4} fill={C.gold} />
          ))}
        </>
      );
    case 'WORLD':
      return (
        <>
          <rect width={64} height={64} fill={C.ocean} />
          <circle cx={32} cy={32} r={27} fill={C.land} />
          <ellipse cx={32} cy={32} rx={12} ry={27} fill="none" stroke={C.ocean} strokeWidth={1.6} />
          <path d="M5 32 L59 32" stroke={C.ocean} strokeWidth={1.6} />
          <path d="M18 18 Q25 15 28 22 Q25 29 19 27 Z" fill={C.ocean} opacity={0.45} />
          <path d="M36 38 Q48 34 50 44 Q44 52 36 48 Z" fill={C.ocean} opacity={0.45} />
        </>
      );
  }
}

export function CountryArt({
  code,
  size = 48,
  rounded = 12,
}: {
  code: CountryCode;
  size?: number;
  rounded?: number;
}) {
  const rawId = useId();
  const clipId = `country-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const radius = size > 0 ? (rounded * 64) / size : 0;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={0} width={64} height={64} rx={radius} ry={radius} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <FlagArt code={code} />
      </g>
    </svg>
  );
}
