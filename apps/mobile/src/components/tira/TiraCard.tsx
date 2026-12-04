/**
 * TiraCard — cartão de superfície (bg-card, border, glow opcional p1/p2/gold).
 * Réplica do GameCard da web.
 */
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { NeonFrame } from '@/components/game/NeonFrame';
import { colors, spacing, type ColorToken } from '@/theme';

export type TiraCardGlow = 'p1' | 'p2' | 'gold';

const GLOW_COLOR: Record<TiraCardGlow, ColorToken> = {
  p1: 'p1',
  p2: 'p2',
  gold: 'gold',
};

const NEON_DIM = 'rgba(45, 255, 120, 0.35)';

export interface TiraCardProps {
  children: ReactNode;
  glow?: TiraCardGlow;
  /** Padding interno (default true, spacing[4]) */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export function TiraCard({ children, glow, padded = true, style, contentStyle }: TiraCardProps) {
  return (
    <NeonFrame
      cut={12}
      fill={colors.card}
      borderColor={glow ? colors[GLOW_COLOR[glow]] : NEON_DIM}
      strokeWidth={glow ? 2 : 1}
      glow={Boolean(glow)}
      style={style}
      contentStyle={[{ padding: padded ? spacing[4] : 0 }, contentStyle]}
    >
      {children}
    </NeonFrame>
  );
}
