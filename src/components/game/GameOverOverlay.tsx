'use client';

import { Frown, Handshake, Trophy } from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { NEON } from '@/components/game/neon';
import { GameButton, GameCard } from '@/components/game/ui';
import { Confetti } from '@/components/game/Confetti';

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
  onClick: () => void;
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
  primaryIcon?: ComponentType<{ className?: string }>;
}

const PALETTE: Record<EndVariant, { accent: string; soft: string; border: string; glow: string; title: string }> = {
  win: {
    accent: NEON.gold,
    soft: NEON.goldSoft,
    border: 'rgba(245,180,38,0.45)',
    glow: NEON.gold,
    title: NEON.goldSoft,
  },
  loss: {
    accent: NEON.red,
    soft: NEON.redSoft,
    border: 'rgba(255,59,59,0.32)',
    glow: NEON.red,
    title: NEON.redSoft,
  },
  draw: {
    accent: 'rgba(255,255,255,0.55)',
    soft: 'rgba(255,255,255,0.7)',
    border: 'rgba(255,255,255,0.14)',
    glow: 'transparent',
    title: 'rgba(255,255,255,0.7)',
  },
};

const REWARD_COLOR: Record<EndReward['kind'], string> = {
  xp: NEON.green,
  elo: NEON.gold,
  coins: '#f97316',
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
  const palette = PALETTE[variant];
  const Icon = primaryIcon ?? (variant === 'draw' ? Handshake : variant === 'loss' ? Frown : Trophy);
  const showCelebration = variant === 'win' && !reduceMotion;
  const duration = reduceMotion ? 0 : 0.26;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex items-start justify-center overflow-y-auto overflow-x-hidden bg-[rgba(6,13,9,0.95)] p-3 backdrop-blur-sm sm:items-center sm:p-4"
    >
      {showCelebration && confetti ? <Confetti count={50} /> : null}
      {showCelebration ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden" aria-hidden>
          <motion.div
            className="h-[min(24rem,90vw)] w-[min(24rem,90vw)] rounded-full"
            style={{
              background: `conic-gradient(from 0deg, transparent, ${palette.accent} 20%, transparent 25%, ${palette.accent} 45%, transparent 50%, ${palette.accent} 70%, transparent 75%, ${palette.accent} 95%, transparent)`,
              opacity: 0.15,
            }}
            animate={reduceMotion ? undefined : { rotate: 360 }}
            transition={reduceMotion ? undefined : { duration: 18, repeat: Infinity, ease: 'linear' }}
          />
        </div>
      ) : null}

      <motion.div
        initial={reduceMotion ? false : { scale: 0.86, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 22 }}
        className="relative z-10 my-auto w-full max-w-[420px]"
      >
        <GameCard
          glow={variant === 'win' ? 'gold' : variant === 'loss' ? 'p2' : null}
          className="p-5"
          style={{
            borderColor: palette.border,
            backgroundColor: 'rgba(6,13,9,0.92)',
            boxShadow: variant === 'draw' ? undefined : `0 0 24px ${palette.glow}30`,
          }}
        >
          <div className="flex items-center gap-3">
            <motion.div
              initial={reduceMotion ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 13, delay: reduceMotion ? 0 : 0.09 }}
              className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-[1rem] border"
              style={{
                backgroundColor: `${palette.accent}24`,
                borderColor: palette.border,
                boxShadow: variant === 'draw' ? undefined : `0 0 16px ${palette.glow}40`,
              }}
            >
              <Icon className="h-[30px] w-[30px]" style={{ color: palette.soft }} />
            </motion.div>
            <div className="min-w-0 flex-1">
              <h2
                className="font-display text-[38px] leading-[40px] tracking-wide"
                style={{
                  color: palette.title,
                  textShadow: variant === 'draw' ? 'none' : `0 0 14px ${palette.glow}`,
                }}
              >
                {title}
              </h2>
              {subtitle ? <p className="mt-1 text-xs text-white/60">{subtitle}</p> : null}
            </div>
          </div>

          {stats && stats.length > 0 ? (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration, delay: reduceMotion ? 0 : 0.14 }}
              className="mt-4 flex gap-2"
            >
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[rgba(14,20,17,0.7)] px-2 py-2 text-center"
                >
                  <div className="truncate text-[9px] font-bold uppercase tracking-[0.08em] text-white/55">{stat.label}</div>
                  <div className="mt-0.5 font-display text-lg tracking-wide text-white">{stat.value}</div>
                </div>
              ))}
            </motion.div>
          ) : null}

          {rewards && rewards.length > 0 ? (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration, delay: reduceMotion ? 0 : 0.34 }}
              className="mt-3 flex flex-wrap gap-2"
            >
              {rewards.map((reward) => {
                const tint = REWARD_COLOR[reward.kind];
                return (
                  <div
                    key={reward.kind}
                    className="flex min-w-[80px] flex-1 items-center justify-center gap-1 rounded-full border px-2 py-2"
                    style={{ borderColor: `${tint}73`, backgroundColor: `${tint}1a` }}
                  >
                    <span className="text-[9px] font-bold uppercase tracking-[0.08em]" style={{ color: tint }}>
                      {reward.label}
                    </span>
                    <span className="font-display text-base tracking-wide" style={{ color: tint }}>
                      {reward.amount >= 0 ? `+${reward.amount}` : reward.amount}
                    </span>
                  </div>
                );
              })}
            </motion.div>
          ) : null}

          {levelUp || achievement ? (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration, delay: reduceMotion ? 0 : 0.34 }}
              className="mt-3 space-y-1 rounded-xl border border-[rgba(245,180,38,0.3)] bg-[rgba(245,180,38,0.07)] px-3 py-2 text-center"
            >
              {levelUp ? <div className="text-xs font-semibold text-[#45ff95]">✨ Subiste de nível!</div> : null}
              {achievement ? (
                <div className="text-xs font-semibold text-white">
                  Conquista desbloqueada: {achievement.icon} {achievement.title}
                </div>
              ) : null}
            </motion.div>
          ) : null}

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration, delay: reduceMotion ? 0 : 0.43 }}
            className="mt-4 rounded-xl border border-white/10 bg-[rgba(14,20,17,0.6)] p-3"
          >
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">{boardLabel}</p>
            <div className="flex justify-center">{board}</div>
          </motion.div>

          {note ? <p className="mt-3 text-center text-xs text-white/60">{note}</p> : null}

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration, delay: reduceMotion ? 0 : 0.52 }}
            className="mt-4 space-y-2"
          >
            {actions.map((action) => (
              <GameButton
                key={action.label}
                variant={action.tone}
                className="h-12 w-full"
                onClick={action.onClick}
              >
                {action.label}
              </GameButton>
            ))}
          </motion.div>
        </GameCard>
      </motion.div>
    </motion.div>
  );
}
