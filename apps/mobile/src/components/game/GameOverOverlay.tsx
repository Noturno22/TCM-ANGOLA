import { Frown, Handshake, Trophy } from 'lucide-react-native';
import type { ComponentType, ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { NEON } from '@/components/game/neon';
import { GameButton, GameCard } from '@/components/game/ui';
import { alpha } from '@/components/tira/alpha';
import { useT } from '@/lib/i18n/hook';
import { colors, radii, spacing, typography } from '@/theme';

const useNativeDriver = Platform.OS !== 'web';

export type EndVariant = 'win' | 'loss' | 'draw';

export interface EndStat {
  label: string;
  value: string;
}

export interface EndReward {
  kind: 'xp' | 'elo' | 'coins';
  label: string;
  amount: number;
}

export interface EndAction {
  label: string;
  onPress: () => void;
  tone: 'primary' | 'outline' | 'gold';
}

export interface GameOverOverlayProps {
  variant: EndVariant;
  title: string;
  subtitle?: string;
  stats?: EndStat[];
  rewards?: EndReward[];
  levelUp?: boolean;
  achievement?: { icon: string; title: string };
  boardLabel: string;
  board: ReactNode;
  note?: string;
  actions: EndAction[];
  reduceMotion?: boolean;
  confetti?: boolean;
  primaryIcon?: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
}

const PALETTE: Record<
  EndVariant,
  { accent: string; soft: string; border: string; glow: string; title: string }
> = {
  win: {
    accent: NEON.gold,
    soft: NEON.goldSoft,
    border: alpha(NEON.gold, 0.45),
    glow: NEON.gold,
    title: NEON.goldSoft,
  },
  loss: {
    accent: NEON.red,
    soft: NEON.redSoft,
    border: alpha(NEON.red, 0.32),
    glow: NEON.red,
    title: NEON.redSoft,
  },
  draw: {
    accent: alpha(colors.white, 0.55),
    soft: alpha(colors.white, 0.7),
    border: alpha(colors.white, 0.14),
    glow: 'transparent',
    title: alpha(colors.white, 0.7),
  },
};

const REWARD_COLOR: Record<EndReward['kind'], string> = {
  xp: NEON.green,
  elo: NEON.gold,
  coins: colors.orange,
};

export function GameOverOverlay({
  variant,
  title,
  subtitle,
  stats,
  rewards,
  levelUp,
  achievement,
  boardLabel,
  board,
  note,
  actions,
  reduceMotion = false,
  confetti = false,
  primaryIcon,
}: GameOverOverlayProps) {
  const { t } = useT();
  const palette = PALETTE[variant];
  const [fade] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [cardScale] = useState(() => new Animated.Value(reduceMotion ? 1 : 0.86));
  const [cardY] = useState(() => new Animated.Value(reduceMotion ? 0 : 18));
  const [iconScale] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const entrance = useStagger(reduceMotion, 140);
  const rewardsAnim = useStagger(reduceMotion, 340);
  const boardAnim = useStagger(reduceMotion, 430);
  const actionsAnim = useStagger(reduceMotion, 520);

  useEffect(() => {
    if (reduceMotion) {
      fade.setValue(1);
      cardScale.setValue(1);
      cardY.setValue(0);
      iconScale.setValue(1);
      return;
    }
    const backdrop = Animated.timing(fade, {
      toValue: 1,
      duration: 260,
      useNativeDriver,
    });
    const card = Animated.parallel([
      Animated.spring(cardScale, {
        toValue: 1,
        stiffness: 280,
        damping: 22,
        useNativeDriver,
      }),
      Animated.spring(cardY, { toValue: 0, stiffness: 280, damping: 22, useNativeDriver }),
    ]);
    const icon = Animated.spring(iconScale, {
      toValue: 1,
      stiffness: 320,
      damping: 13,
      delay: 90,
      useNativeDriver,
    });
    backdrop.start();
    card.start();
    icon.start();
    return () => {
      backdrop.stop();
      card.stop();
      icon.stop();
    };
  }, [reduceMotion, fade, cardScale, cardY, iconScale]);

  const Icon = primaryIcon ?? (variant === 'draw' ? Handshake : variant === 'loss' ? Frown : Trophy);
  const showCelebration = variant === 'win' && !reduceMotion;

  return (
    <Animated.View
      accessibilityViewIsModal
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        opacity: fade,
        backgroundColor: alpha(colors.bg, 0.95),
      }}
    >
      {showCelebration ? <VictoryHalo color={palette.accent} /> : null}
      {showCelebration && confetti ? <Confetti /> : null}

      <ScrollView
        style={{ flex: 1, zIndex: 2 }}
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: spacing[4],
        }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            width: '100%',
            maxWidth: 420,
            transform: [{ scale: cardScale }, { translateY: cardY }],
          }}
        >
          <GameCard
            glow={variant === 'win' ? 'gold' : variant === 'loss' ? 'p2' : null}
            style={{
              padding: spacing[5],
              borderColor: palette.border,
              backgroundColor: alpha(colors.bg, 0.92),
              shadowColor: palette.glow,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: variant === 'draw' ? 0 : 0.3,
              shadowRadius: 24,
              elevation: 12,
            }}
          >
            <Animated.View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing[3],
                transform: [{ scale: iconScale }],
              }}
            >
              <View
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: radii.cardLg,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: alpha(palette.accent, 0.14),
                  borderWidth: 1,
                  borderColor: palette.border,
                  shadowColor: palette.glow,
                  shadowOffset: { width: 0, height: 0 },
                  shadowRadius: 16,
                  elevation: 8,
                }}
              >
                <Icon size={30} color={palette.soft} strokeWidth={2} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  accessibilityRole="header"
                  style={{
                    color: palette.title,
                    fontFamily: typography.fontFamily.display,
                    fontSize: 38,
                    letterSpacing: typography.letterSpacing.display,
                    lineHeight: 40,
                    textShadowColor: variant === 'draw' ? 'transparent' : palette.glow,
                    textShadowOffset: { width: 0, height: 0 },
                    textShadowRadius: 14,
                  }}
                >
                  {title}
                </Text>
                {subtitle ? (
                  <Text
                    style={{
                      marginTop: spacing[1],
                      color: alpha(colors.white, 0.62),
                      fontFamily: typography.fontFamily.body,
                      fontSize: typography.fontSize.xs,
                    }}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>
            </Animated.View>

            {stats && stats.length > 0 ? (
              <Animated.View
                style={[
                  {
                    flexDirection: 'row',
                    gap: spacing[2],
                    marginTop: spacing[4],
                  },
                  entrance,
                ]}
              >
                {stats.map((stat) => (
                  <View
                    key={stat.label}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      borderRadius: radii.xl,
                      borderWidth: 1,
                      borderColor: alpha(colors.white, 0.08),
                      backgroundColor: alpha(colors.surfaceAlt, 0.7),
                      paddingVertical: spacing[2],
                      paddingHorizontal: spacing[2],
                      alignItems: 'center',
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        color: colors.textMuted,
                        fontFamily: typography.fontFamily.body,
                        fontSize: 9,
                        fontWeight: typography.fontWeight.bold,
                        letterSpacing: 1,
                        textTransform: 'uppercase',
                      }}
                    >
                      {stat.label}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        marginTop: 3,
                        color: colors.text,
                        fontFamily: typography.fontFamily.display,
                        fontSize: typography.fontSize.lg,
                        letterSpacing: typography.letterSpacing.display,
                      }}
                    >
                      {stat.value}
                    </Text>
                  </View>
                ))}
              </Animated.View>
            ) : null}

            {rewards && rewards.length > 0 ? (
              <Animated.View
                style={[
                  {
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: spacing[2],
                    marginTop: spacing[3],
                  },
                  rewardsAnim,
                ]}
              >
                {rewards.map((reward) => {
                  const tint = REWARD_COLOR[reward.kind];
                  return (
                    <View
                      key={reward.kind}
                      style={{
                        flexGrow: 1,
                        flexBasis: 80,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: spacing[1],
                        borderRadius: radii.pill,
                        borderWidth: 1,
                        borderColor: alpha(tint, 0.45),
                        backgroundColor: alpha(tint, 0.1),
                        paddingVertical: spacing[2],
                        paddingHorizontal: spacing[2],
                      }}
                    >
                      <Text style={{ color: tint, fontFamily: typography.fontFamily.body, fontSize: 9, fontWeight: typography.fontWeight.bold, letterSpacing: 1 }}>
                        {reward.label}
                      </Text>
                      <Text style={{ color: tint, fontFamily: typography.fontFamily.display, fontSize: typography.fontSize.base, letterSpacing: typography.letterSpacing.display }}>
                        {reward.amount >= 0 ? `+${reward.amount}` : reward.amount}
                      </Text>
                    </View>
                  );
                })}
              </Animated.View>
            ) : null}

            {levelUp || achievement ? (
              <Animated.View style={[styles.callout, rewardsAnim]}>
                {levelUp ? (
                  <Text style={[styles.calloutText, { color: NEON.green }]}>
                    ✨ {t('game.end.level_up')}
                  </Text>
                ) : null}
                {achievement ? (
                  <Text style={styles.calloutText} numberOfLines={2}>
                    {t('game.end.achievement')}: {achievement.icon} {achievement.title}
                  </Text>
                ) : null}
              </Animated.View>
            ) : null}

            <Animated.View
              style={[
                {
                  marginTop: spacing[4],
                  borderRadius: radii.xl,
                  borderWidth: 1,
                  borderColor: alpha(colors.white, 0.1),
                  backgroundColor: alpha(colors.surfaceAlt, 0.6),
                  padding: spacing[3],
                },
                boardAnim,
              ]}
            >
              <Text
                style={{
                  color: colors.textMuted,
                  fontFamily: typography.fontFamily.body,
                  fontSize: 10,
                  fontWeight: typography.fontWeight.bold,
                  letterSpacing: 1.4,
                  textTransform: 'uppercase',
                  marginBottom: spacing[2],
                }}
              >
                {boardLabel}
              </Text>
              <View style={{ alignItems: 'center' }}>{board}</View>
            </Animated.View>

            {note ? (
              <Text
                style={{
                  marginTop: spacing[3],
                  color: alpha(colors.white, 0.6),
                  fontFamily: typography.fontFamily.body,
                  fontSize: typography.fontSize.xs,
                  textAlign: 'center',
                }}
              >
                {note}
              </Text>
            ) : null}

            <Animated.View style={{ gap: spacing[2], marginTop: spacing[4], ...actionsAnim }}>
              {actions.map((action) => (
                <GameButton
                  key={action.label}
                  variant={action.tone}
                  style={{ width: '100%' }}
                  onPress={action.onPress}
                >
                  {action.label}
                </GameButton>
              ))}
            </Animated.View>
          </GameCard>
        </Animated.View>
      </ScrollView>
    </Animated.View>
  );
}

const styles = {
  callout: {
    marginTop: spacing[3],
    gap: spacing[1],
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: alpha(NEON.gold, 0.3),
    backgroundColor: alpha(NEON.gold, 0.07),
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
  },
  calloutText: {
    color: colors.text,
    fontFamily: typography.fontFamily.body,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    textAlign: 'center' as const,
  },
};

function useStagger(reduceMotion: boolean, delay: number) {
  const [opacity] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [y] = useState(() => new Animated.Value(reduceMotion ? 0 : 14));

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      y.setValue(0);
      return;
    }
    const anim = Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 300, delay, useNativeDriver }),
      Animated.timing(y, {
        toValue: 0,
        duration: 380,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, reduceMotion, opacity, y]);

  return { opacity, transform: [{ translateY: y }] };
}

function VictoryHalo({ color }: { color: string }) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver }),
        Animated.timing(progress, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const opacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.4] });
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.15] });

  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          width: 360,
          height: 360,
          borderRadius: radii.full,
          backgroundColor: color,
          opacity,
          transform: [{ scale }],
        }}
      />
    </View>
  );
}

function Confetti() {
  const { width, height } = useWindowDimensions();
  const pieces = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        id: i,
        angle: (i / 34) * Math.PI * 2 + Math.random() * 0.5,
        spread: 90 + Math.random() * 160,
        delay: Math.random() * 180,
        duration: 1700 + Math.random() * 1200,
        color: [NEON.green, NEON.gold, colors.orange, colors.white, NEON.redSoft][i % 5],
        size: 5 + Math.random() * 8,
        spin: Math.random() * 720 - 360,
      })),
    [],
  );

  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1, overflow: 'hidden' }}>
      {pieces.map((piece) => (
        <ConfettiPiece key={piece.id} piece={piece} centerX={width / 2} screenH={height} />
      ))}
    </View>
  );
}

function ConfettiPiece({
  piece,
  centerX,
  screenH,
}: {
  piece: {
    angle: number;
    spread: number;
    delay: number;
    duration: number;
    color: string;
    size: number;
    spin: number;
  };
  centerX: number;
  screenH: number;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.delay(piece.delay),
      Animated.parallel([
        Animated.timing(progress, { toValue: 1, duration: piece.duration, easing: Easing.out(Easing.quad), useNativeDriver }),
        Animated.timing(opacity, { toValue: 0, duration: piece.duration, useNativeDriver }),
      ]),
    ]);
    anim.start();
    return () => anim.stop();
  }, [opacity, piece.delay, piece.duration, progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.cos(piece.angle) * piece.spread],
  });
  const translateY = progress.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, Math.sin(piece.angle) * piece.spread * 0.6, screenH * 0.75],
  });
  const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${piece.spin}deg`] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: 0,
        left: centerX,
        width: piece.size,
        height: piece.size * 1.6,
        borderRadius: piece.size / 3,
        backgroundColor: piece.color,
        opacity,
        transform: [{ translateX }, { translateY }, { rotate }],
      }}
    />
  );
}
