/**
 * Kit de UI do jogo — espelho 1:1 de `src/components/game/ui.tsx` (web),
 * adaptado a React Native. Mantém as mesmas variantes, dimensões, cores e
 * ícones (lucide) para paridade visual entre web e mobile.
 */
import { Bot, Coins, Crown, Eye, EyeOff, User } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  Pressable,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { NeonFrame } from '@/components/game/NeonFrame';
import { alpha } from '@/components/tira/alpha';
import { playSound } from '@/lib/sound';
import { xpProgress } from '@/store/profile';
import { useSettings } from '@/store/settings';
import { colors, radii, spacing, typography } from '@/theme';

export type GameVariant = 'primary' | 'p1' | 'p2' | 'gold' | 'orange' | 'outline' | 'ghost';

const VARIANT: Record<
  GameVariant,
  { background: string; foreground: string; border: string | null; borderWidth: number }
> = {
  primary: {
    background: colors.gold,
    foreground: colors.primaryForeground,
    border: null,
    borderWidth: 0,
  },
  gold: {
    background: colors.gold,
    foreground: colors.primaryForeground,
    border: null,
    borderWidth: 0,
  },
  p1: { background: colors.p1, foreground: colors.white, border: null, borderWidth: 0 },
  p2: { background: colors.p2, foreground: colors.white, border: null, borderWidth: 0 },
  orange: {
    background: colors.orange,
    foreground: colors.primaryForeground,
    border: null,
    borderWidth: 0,
  },
  outline: {
    background: colors.surface,
    foreground: colors.text,
    border: alpha(colors.gold, 0.6),
    borderWidth: 2,
  },
  ghost: {
    background: colors.surfaceAlt,
    foreground: colors.text,
    border: colors.border,
    borderWidth: 1,
  },
};

const NEON_DIM = 'rgba(45, 255, 120, 0.35)';

export interface GameButtonProps {
  children: ReactNode;
  onPress?: () => void;
  variant?: GameVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

export function GameButton({
  children,
  onPress,
  variant = 'outline',
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
}: GameButtonProps) {
  const v = VARIANT[variant];
  const handlePress = () => {
    if (disabled) return;
    playSound('click');
    onPress?.();
  };

  return (
    <NeonFrame
      cut={10}
      fill={v.background}
      borderColor={v.border ?? colors.transparent}
      strokeWidth={v.borderWidth}
      disabled={disabled}
      onPress={handlePress}
      accessibilityLabel={accessibilityLabel}
      style={[{ height: spacing[12] }, style]}
      contentStyle={{
        padding: 0,
        paddingHorizontal: spacing[6],
        minHeight: spacing[12],
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing[2],
      }}
    >
      {typeof children === 'string' ? (
        <Text
          style={[
            {
              color: v.foreground,
              fontSize: typography.fontSize.sm, // web: text-base-sm = 0.875rem @ 18px
              lineHeight: typography.fontSize.sm * 1.5,
              fontWeight: typography.fontWeight.semibold,
              fontFamily: typography.fontFamily.body,
            },
            textStyle,
          ]}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </NeonFrame>
  );
}

export interface GameCardProps {
  children: ReactNode;
  glow?: 'p1' | 'p2' | 'gold' | null;
  style?: StyleProp<ViewStyle>;
  /** 'neon' = card chanfrada NeonFrame (default); 'rounded' = look antigo arredondado (rankings). */
  frame?: 'rounded' | 'neon';
}

export function GameCard({ children, glow, style, frame = 'neon' }: GameCardProps) {
  if (frame === 'rounded') {
    return (
      <View
        style={[
          {
            position: 'relative',
            backgroundColor: colors.card,
            borderRadius: radii.cardLg,
            borderWidth: 1,
            borderColor: glow ? alpha(colors[glow], 0.35) : colors.border,
            overflow: 'hidden',
          },
          style,
        ]}
      >
        {children}
      </View>
    );
  }

  return (
    <NeonFrame
      cut={12}
      fill={colors.card}
      borderColor={glow ? colors[glow] : NEON_DIM}
      strokeWidth={glow ? 2 : 1}
      glow={Boolean(glow)}
      style={style}
      contentStyle={{ padding: 0 }}
    >
      {children}
    </NeonFrame>
  );
}

export function BalancePill({
  coins,
  compact = false,
  onClick,
}: {
  coins: number;
  compact?: boolean;
  onClick?: () => void;
}) {
  const balanceHidden = useSettings((s) => s.balanceHidden);
  const setSetting = useSettings((s) => s.set);
  const label = balanceHidden
    ? 'Saldo oculto. Abrir carteira.'
    : `Saldo: ${coins} Kwanza. Abrir carteira.`;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: compact ? spacing[1] : spacing[2],
        borderRadius: radii.pill,
        backgroundColor: colors.surfaceAlt,
        borderWidth: 1,
        borderColor: colors.border,
        paddingLeft: compact ? spacing[2] : spacing[3],
        paddingRight: 6,
        paddingVertical: spacing[2],
        minHeight: spacing[12],
        flexShrink: 1,
        minWidth: 0,
        maxWidth: '100%',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onClick}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: compact ? spacing[1] : spacing[2],
          flex: 1,
          minWidth: 0,
          backgroundColor: pressed ? colors.surface : 'transparent',
          borderRadius: radii.pill,
          paddingVertical: 2,
        })}
      >
        <Coins width={16} height={16} color={colors.gold} />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={{
            flexShrink: 1,
            fontSize: typography.fontSize.sm,
            fontWeight: typography.fontWeight.semibold,
            color: colors.text,
            fontVariant: ['tabular-nums'],
            fontFamily: typography.fontFamily.body,
          }}
        >
          {balanceHidden ? '••••' : coins.toLocaleString('pt-PT')}
        </Text>
        {compact ? null : (
          <Text
            style={{
              fontSize: 12,
              fontWeight: typography.fontWeight.medium,
              color: colors.textMuted,
              fontFamily: typography.fontFamily.body,
            }}
          >
            KZ
          </Text>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={balanceHidden ? 'Mostrar saldo' : 'Ocultar saldo'}
        hitSlop={8}
        onPress={() => setSetting('balanceHidden', !balanceHidden)}
        style={({ pressed }) => ({
          width: compact ? 20 : 24,
          height: compact ? 20 : 24,
          borderRadius: radii.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? alpha(colors.gold, 0.25) : 'transparent',
        })}
      >
        {balanceHidden ? (
          <EyeOff width={14} height={14} color={colors.textMuted} />
        ) : (
          <Eye width={14} height={14} color={colors.textMuted} />
        )}
      </Pressable>
      <View
        style={{
          marginLeft: 2,
          width: compact ? 20 : 24,
          height: compact ? 20 : 24,
          borderRadius: radii.pill,
          backgroundColor: colors.gold,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            fontSize: compact ? typography.fontSize.sm : typography.fontSize.base,
            fontWeight: typography.fontWeight.bold,
            color: colors.primaryForeground,
            lineHeight: compact ? typography.fontSize.sm : typography.fontSize.base,
            fontFamily: typography.fontFamily.body,
          }}
        >
          +
        </Text>
      </View>
    </View>
  );
}

// web: text-sm (15.75) / text-lg (20.25) / text-2xl (27) @ base 18px
const AVATAR_DIMS = { sm: 36, md: 48, lg: 64 } as const;
const AVATAR_ICON = { sm: 16, md: 20, lg: 28 } as const;
const AVATAR_TEXT = { sm: 15.75, md: 20.25, lg: 27 } as const;
const AVATAR_BADGE = { sm: 16, md: 20, lg: 24 } as const;
const AVATAR_BADGE_TEXT = { sm: 11, md: 12, lg: 15.75 } as const;

export function LevelAvatar({
  name,
  kind = 'human',
  level,
  size = 'md',
  isTop = false,
  online,
}: {
  name?: string;
  kind?: 'human' | 'ai';
  level: number;
  size?: 'sm' | 'md' | 'lg';
  isTop?: boolean;
  online?: boolean;
}) {
  const dim = AVATAR_DIMS[size];
  const initial = name?.trim().charAt(0).toUpperCase();
  return (
    <View style={{ position: 'relative' }}>
      <View
        style={{
          width: dim,
          height: dim,
          borderRadius: radii.pill,
          backgroundColor: colors.surfaceAlt,
          borderWidth: 1,
          borderColor: alpha(colors.gold, 0.4),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isTop ? (
          <View style={{ position: 'absolute', top: -8, left: '50%', marginLeft: -8 }}>
            <Crown width={16} height={16} color={colors.gold} fill={colors.gold} />
          </View>
        ) : null}
        {kind === 'ai' ? (
          <Bot width={AVATAR_ICON[size]} height={AVATAR_ICON[size]} color={colors.gold} />
        ) : initial ? (
          <Text
            style={{
              fontFamily: typography.fontFamily.display,
              fontSize: AVATAR_TEXT[size],
              lineHeight: AVATAR_TEXT[size],
              color: colors.gold,
            }}
          >
            {initial}
          </Text>
        ) : (
          <User width={AVATAR_ICON[size]} height={AVATAR_ICON[size]} color={colors.gold} />
        )}
      </View>
      <View
        style={{
          position: 'absolute',
          bottom: -4,
          right: -4,
          minWidth: AVATAR_BADGE[size],
          height: AVATAR_BADGE[size],
          borderRadius: radii.pill,
          backgroundColor: colors.gold,
          borderWidth: 2,
          borderColor: colors.card,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 2,
        }}
      >
        <Text
          style={{
            fontSize: AVATAR_BADGE_TEXT[size],
            fontWeight: typography.fontWeight.bold,
            color: colors.primaryForeground,
            fontFamily: typography.fontFamily.body,
          }}
        >
          {level}
        </Text>
      </View>
      {online !== undefined ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: 10,
            height: 10,
            borderRadius: radii.pill,
            borderWidth: 2,
            borderColor: colors.card,
            backgroundColor: online ? colors.p1 : colors.textMuted,
          }}
        />
      ) : null}
    </View>
  );
}

export function XpBar({ xp, level }: { xp: number; level: number }) {
  const { current, needed, pct } = xpProgress(xp, level);
  return (
    <View style={{ width: '100%' }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: 6,
        }}
      >
        <Text style={XP_LABEL}>Nível {level}</Text>
        <Text style={[XP_LABEL, { fontVariant: ['tabular-nums'] }]}>
          {current.toLocaleString('pt-PT')} / {needed.toLocaleString('pt-PT')} XP
        </Text>
      </View>
      <View
        style={{
          height: spacing[2],
          borderRadius: radii.pill,
          backgroundColor: colors.surfaceAlt,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${pct}%`,
            height: '100%',
            backgroundColor: colors.gold,
            borderRadius: radii.pill,
          }}
        />
      </View>
    </View>
  );
}

const XP_LABEL: TextStyle = {
  fontSize: 12,
  fontWeight: typography.fontWeight.medium,
  color: colors.textMuted,
  fontFamily: typography.fontFamily.body,
};

export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onClick}
      style={{
        paddingHorizontal: spacing[4],
        paddingVertical: 10,
        borderRadius: radii.pill,
        minHeight: spacing[12],
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: active ? colors.gold : colors.transparent,
        backgroundColor: active ? colors.gold : colors.surfaceAlt,
      }}
    >
      <Text
        style={{
          fontSize: 14,
          fontWeight: typography.fontWeight.medium,
          color: active ? colors.primaryForeground : colors.textMuted,
          fontFamily: typography.fontFamily.body,
        }}
      >
        {children}
      </Text>
    </Pressable>
  );
}

export function ResultBadge({
  result,
  playerSide: _playerSide,
}: {
  result: 'P1' | 'P2' | 'DRAW';
  playerSide?: 'P1' | 'P2';
}) {
  const cfg = {
    P1: { label: 'Vitória', bg: alpha(colors.p1, 0.15), fg: colors.p1, border: alpha(colors.p1, 0.3) },
    P2: { label: 'Derrota', bg: alpha(colors.p2, 0.15), fg: colors.p2, border: alpha(colors.p2, 0.3) },
    DRAW: {
      label: 'Empate',
      bg: colors.surfaceAlt,
      fg: colors.textMuted,
      border: colors.border,
    },
  }[result];
  return (
    <View
      style={{
        paddingHorizontal: spacing[2],
        paddingVertical: 2,
        borderRadius: radii.md,
        borderWidth: 1,
        borderColor: cfg.border,
        backgroundColor: cfg.bg,
      }}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: typography.fontWeight.semibold,
          color: cfg.fg,
          fontFamily: typography.fontFamily.body,
        }}
      >
        {cfg.label}
      </Text>
    </View>
  );
}

export function GameLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim = { sm: 36, md: 48, lg: 80 }[size];
  const rows = [0, 1, 2];
  return (
    <View
      style={{
        width: dim,
        height: dim,
        borderRadius: radii.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: alpha(colors.gold, 0.5),
        backgroundColor: colors.border,
      }}
    >
      <View style={{ flex: 1, gap: 1 }}>
        {rows.map((row) => (
          <View key={row} style={{ flex: 1, flexDirection: 'row', gap: 1 }}>
            {rows.map((col) => {
              const center = row === 1 && col === 1;
              const bg = row === 0 ? colors.p1 : row === 2 ? colors.p2 : colors.surfaceAlt;
              return (
                <View
                  key={col}
                  style={{
                    flex: 1,
                    backgroundColor: bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {center ? (
                    <View
                      style={{
                        width: '50%',
                        height: '50%',
                        borderRadius: radii.pill,
                        borderWidth: 2,
                        borderColor: colors.gold,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <View
                        style={{
                          width: '33%',
                          height: '33%',
                          borderRadius: radii.pill,
                          backgroundColor: colors.gold,
                        }}
                      />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing[3],
      }}
    >
      <Text
        style={{
          fontSize: 16,
          fontWeight: typography.fontWeight.semibold,
          letterSpacing: typography.letterSpacing.tight,
          color: colors.text,
          fontFamily: typography.fontFamily.body,
        }}
      >
        {title}
      </Text>
      {action}
    </View>
  );
}
