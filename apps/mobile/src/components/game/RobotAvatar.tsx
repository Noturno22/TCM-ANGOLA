/**
 * RobotAvatar — port do componente SVG do website (src/components/game/RobotAvatar.tsx).
 *
 * Avatares do ecrã de jogo:
 *  - `human`: robot claro com viseira e olhos verdes neon (o "Tu")
 *  - `ai`: robot escuro e angular com olhos vermelhos (a IA)
 *
 * Os filtros SVG do DOM (`feGaussianBlur`) não são suportados de forma fiável
 * no react-native-svg nativo — o brilho é aproximado com formas translúcidas
 * maiores atrás dos olhos (mesma técnica usada no ArenaBackground).
 */
import { useId } from 'react';
import { View } from 'react-native';
import { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop, Svg } from 'react-native-svg';

export type RobotVariant = 'human' | 'ai';

export function RobotAvatar({ variant, size = 44 }: { variant: RobotVariant; size?: number }) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '').replace(/[^a-zA-Z0-9]/g, '');

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#f7faf8" />
            <Stop offset="0.55" stopColor="#d7dedb" />
            <Stop offset="1" stopColor="#aab4b0" />
          </LinearGradient>
          <LinearGradient id={`${uid}-dark`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#2a2f33" />
            <Stop offset="0.55" stopColor="#15181b" />
            <Stop offset="1" stopColor="#08090b" />
          </LinearGradient>
          <RadialGradient id={`${uid}-eyeG`} cx="0.5" cy="0.4" r="0.6">
            <Stop offset="0" stopColor="#eafff2" />
            <Stop offset="0.45" stopColor="#45ff95" />
            <Stop offset="1" stopColor="#0fae4f" />
          </RadialGradient>
          <RadialGradient id={`${uid}-eyeR`} cx="0.5" cy="0.4" r="0.6">
            <Stop offset="0" stopColor="#ffd9d9" />
            <Stop offset="0.4" stopColor="#ff3b3b" />
            <Stop offset="1" stopColor="#a30f0f" />
          </RadialGradient>
        </Defs>

        {variant === 'human' ? (
          <>
            {/* antena */}
            <Path d="M32 13 L32 7" stroke="#8b9591" strokeWidth={2.4} strokeLinecap="round" />
            <Circle cx={32} cy={5} r={4.6} fill="#45ff95" fillOpacity={0.35} />
            <Circle cx={32} cy={5} r={2.2} fill="#45ff95" />

            {/* orelhas */}
            <Rect x={7} y={22} width={7} height={16} rx={3.5} fill={`url(#${uid}-metal)`} stroke="#7d8783" strokeWidth={1.2} />
            <Rect x={50} y={22} width={7} height={16} rx={3.5} fill={`url(#${uid}-metal)`} stroke="#7d8783" strokeWidth={1.2} />

            {/* corpo */}
            <Path d="M15 56 C15 49 22 46 32 46 C42 46 49 49 49 56 Z" fill={`url(#${uid}-metal)`} stroke="#7d8783" strokeWidth={1.2} />
            <Circle cx={32} cy={52} r={4.6} fill="#45ff95" fillOpacity={0.3} />
            <Circle cx={32} cy={52} r={3} fill="#45ff95" fillOpacity={0.9} />

            {/* cabeça */}
            <Rect x={13} y={12} width={38} height={33} rx={11} fill={`url(#${uid}-metal)`} stroke="#7d8783" strokeWidth={1.4} />
            <Rect x={16.5} y={15} width={31} height={9} rx={4.5} fill="#ffffff" fillOpacity={0.55} />

            {/* viseira + olhos */}
            <Rect x={18.5} y={20.5} width={27} height={16} rx={8} fill="#04100a" />
            <Rect x={20.5} y={22.5} width={11} height={13} rx={5.5} fill="#45ff95" fillOpacity={0.25} />
            <Rect x={33.5} y={22.5} width={11} height={13} rx={5.5} fill="#45ff95" fillOpacity={0.25} />
            <Rect x={21.5} y={23.5} width={8} height={9} rx={4} fill={`url(#${uid}-eyeG)`} />
            <Rect x={34.5} y={23.5} width={8} height={9} rx={4} fill={`url(#${uid}-eyeG)`} />
            <Rect x={22.8} y={24.8} width={5.4} height={6.4} rx={2.7} fill="#8dffc0" />
            <Rect x={35.8} y={24.8} width={5.4} height={6.4} rx={2.7} fill="#8dffc0" />

            {/* boca */}
            <Path d="M27 39.5 Q32 42 37 39.5" stroke="#0fae4f" strokeWidth={1.8} strokeLinecap="round" fill="none" />
          </>
        ) : (
          <>
            {/* crista vermelha */}
            <Path d="M32 4 L37 13 L27 13 Z" fill="#ff3b3b" />
            <Path d="M32 7.5 L34.6 12.4 L29.4 12.4 Z" fill="#ffd9d9" fillOpacity={0.85} />

            {/* chifres laterais */}
            <Path d="M12 18 L4 14 L9 24 Z" fill={`url(#${uid}-dark)`} stroke="#3a4045" strokeWidth={1.2} />
            <Path d="M52 18 L60 14 L55 24 Z" fill={`url(#${uid}-dark)`} stroke="#3a4045" strokeWidth={1.2} />

            {/* corpo escuro */}
            <Path d="M14 57 C14 50 21 46.5 32 46.5 C43 46.5 50 50 50 57 Z" fill={`url(#${uid}-dark)`} stroke="#3a4045" strokeWidth={1.2} />
            <Path d="M26 50 L32 56 L38 50" fill="none" stroke="#ff3b3b" strokeWidth={1.6} strokeLinecap="round" fillOpacity={0.85} />

            {/* cabeça angular */}
            <Path
              d="M13 20 L24 9 L40 9 L51 20 L49 40 L32 51 L15 40 Z"
              fill={`url(#${uid}-dark)`}
              stroke="#454c51"
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
            <Path d="M24.5 12 L39.5 12 L47.5 20 L16.5 20 Z" fill="#ffffff" fillOpacity={0.07} />

            {/* olhos vermelhos com halo */}
            <Path d="M14.5 24 L30.5 27.8 L28.9 36 L13.5 31.8 Z" fill="#ff3b3b" fillOpacity={0.22} />
            <Path d="M49.5 24 L33.5 27.8 L35.1 36 L50.5 31.8 Z" fill="#ff3b3b" fillOpacity={0.22} />
            <Path d="M17.5 25.5 L29.5 28.8 L28.2 35.4 L16.4 32 Z" fill={`url(#${uid}-eyeR)`} />
            <Path d="M46.5 25.5 L34.5 28.8 L35.8 35.4 L47.6 32 Z" fill={`url(#${uid}-eyeR)`} />
            <Path d="M18.6 27 L28.4 29.7 L27.7 33.4 L18 30.8 Z" fill="#ffe3e3" fillOpacity={0.9} />
            <Path d="M45.4 27 L35.6 29.7 L36.3 33.4 L46 30.8 Z" fill="#ffe3e3" fillOpacity={0.9} />

            {/* grelha da boca */}
            <Path d="M25 41 L39 41 M26.5 44 L37.5 44 M28.5 47 L35.5 47" stroke="#ff3b3b" strokeWidth={1.4} strokeLinecap="round" fillOpacity={0.8} />
          </>
        )}
      </Svg>
    </View>
  );
}
