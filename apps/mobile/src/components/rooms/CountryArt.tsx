/**
 * CountryArt — imagem/ícone SVG por país para as salas regionais.
 *
 * Desenhado apenas com react-native-svg (sem assets binários, sem dependências
 * novas). Cada bandeira é simplificada, mas reconhecível, e é recortada por um
 * rectângulo com cantos arredondados igual ao resto do kit TIRA.
 */
import { useId } from 'react';
import { View } from 'react-native';
import { Circle, ClipPath, Defs, Ellipse, G, Path, Rect, Svg } from 'react-native-svg';

export type CountryCode = 'AO' | 'PT' | 'BR' | 'FR' | 'US' | 'ZA' | 'CV' | 'GB' | 'EU' | 'WORLD';

export interface CountryArtProps {
  code: CountryCode;
  size?: number;
  rounded?: number;
}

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

const US_STRIPES = Array.from({ length: 13 }, (_, i) => i);

function FlagArt({ code }: { code: CountryCode }) {
  switch (code) {
    case 'AO':
      return (
        <>
          <Rect width={64} height={32} fill={C.red} />
          <Rect y={32} width={64} height={32} fill={C.black} />
          {/* emblema amarelo estilizado (meia-roda dentada + estrela) */}
          <Circle cx={32} cy={32} r={11} stroke={C.yellow} strokeWidth={3} fill="none" />
          <Path
            d="M32 22 L34.6 29.2 L42 29.2 L36 33.6 L38.3 40.6 L32 36.4 L25.7 40.6 L28 33.6 L22 29.2 L29.4 29.2 Z"
            fill={C.yellow}
          />
        </>
      );
    case 'PT':
      return (
        <>
          <Rect width={26} height={64} fill={C.darkGreen} />
          <Rect x={26} width={38} height={64} fill={C.red} />
          <Circle cx={36} cy={32} r={12} fill={C.yellow} />
          <Circle cx={36} cy={32} r={8.5} stroke={C.red} strokeWidth={2} fill="none" />
          <Path d="M31 26 L41 26 L40 37 L36 40 L32 37 Z" fill={C.white} stroke={C.red} strokeWidth={1.5} />
          <Circle cx={36} cy={31} r={2.4} fill={C.darkGreen} />
        </>
      );
    case 'BR':
      return (
        <>
          <Rect width={64} height={64} fill={C.green} />
          <Path d="M32 6 L58 32 L32 58 L6 32 Z" fill={C.yellow} />
          <Circle cx={32} cy={32} r={13} fill={C.blue} />
          <Path d="M20 29 Q32 24 44 30 Q32 28 20 27 Z" fill={C.white} />
          <Circle cx={32} cy={36} r={1.6} fill={C.white} />
          <Circle cx={27} cy={34} r={1} fill={C.white} />
          <Circle cx={37} cy={34} r={1} fill={C.white} />
        </>
      );
    case 'FR':
      return (
        <>
          <Rect width={64} height={64} fill={C.white} />
          <Rect width={21.5} height={64} fill={C.blue} />
          <Rect x={42.5} width={21.5} height={64} fill={C.darkRed} />
        </>
      );
    case 'US':
      return (
        <>
          <Rect width={64} height={64} fill={C.white} />
          {US_STRIPES.filter((i) => i % 2 === 0).map((i) => (
            <Rect
              key={i}
              y={(i * 64) / 13}
              width={64}
              height={64 / 13}
              fill={C.darkRed}
            />
          ))}
          <Rect width={30} height={35} fill={C.blue} />
          {[0, 1, 2, 3].flatMap((row) =>
            [0, 1, 2, 3].map((col) => (
              <Circle
                key={`${row}-${col}`}
                cx={5 + col * 7}
                cy={5 + row * 8}
                r={1.1}
                fill={C.white}
              />
            )),
          )}
        </>
      );
    case 'ZA':
      return (
        <>
          <Rect width={64} height={28} fill={C.darkRed} />
          <Rect y={36} width={64} height={28} fill={C.blue} />
          <Rect y={28} width={64} height={8} fill={C.white} />
          <Rect y={30} width={64} height={4} fill={C.gold} />
          <Path d="M0 21 L0 43 L13 32 Z" fill={C.green} />
          <Path d="M13 30 L64 30 L64 34 L13 34 Z" fill={C.green} />
          <Path d="M0 19 L0 45 L15 32 Z" fill={C.gold} opacity={0.5} />
        </>
      );
    case 'CV':
      return (
        <>
          <Rect width={64} height={64} fill={C.capeBlue} />
          <Rect width={12} height={64} fill={C.darkRed} />
          <Circle cx={39} cy={32} r={12} stroke={C.yellow} strokeWidth={2} fill="none" />
          {EU_STARS.slice(0, 10).map((star, i) => (
            <Circle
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
          <Rect width={64} height={64} fill={C.blue} />
          <Path d="M0 0 L64 64 M64 0 L0 64" stroke={C.white} strokeWidth={15} />
          <Path d="M0 0 L64 64 M64 0 L0 64" stroke={C.darkRed} strokeWidth={7} />
          <Rect x={24} width={16} height={64} fill={C.white} />
          <Rect y={24} width={64} height={16} fill={C.white} />
          <Rect x={27} width={10} height={64} fill={C.darkRed} />
          <Rect y={27} width={64} height={10} fill={C.darkRed} />
        </>
      );
    case 'EU':
      return (
        <>
          <Rect width={64} height={64} fill={C.deepBlue} />
          {EU_STARS.map((star, i) => (
            <Circle key={i} cx={star.x} cy={star.y} r={2.4} fill={C.gold} />
          ))}
        </>
      );
    case 'WORLD':
      return (
        <>
          <Rect width={64} height={64} fill={C.ocean} />
          <Circle cx={32} cy={32} r={27} fill={C.land} />
          <Ellipse cx={32} cy={32} rx={12} ry={27} fill="none" stroke={C.ocean} strokeWidth={1.6} />
          <Path d="M5 32 L59 32" stroke={C.ocean} strokeWidth={1.6} />
          <Path d="M18 18 Q25 15 28 22 Q25 29 19 27 Z" fill={C.ocean} opacity={0.45} />
          <Path d="M36 38 Q48 34 50 44 Q44 52 36 48 Z" fill={C.ocean} opacity={0.45} />
        </>
      );
  }
}

export function CountryArt({ code, size = 48, rounded = 12 }: CountryArtProps) {
  const rawId = useId();
  const clipId = `country-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const radius = size > 0 ? Math.max(0, (rounded * 64) / size) : 0;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <ClipPath id={clipId}>
            <Rect x={0} y={0} width={64} height={64} rx={radius} ry={radius} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${clipId})`}>
          <FlagArt code={code} />
        </G>
      </Svg>
    </View>
  );
}
