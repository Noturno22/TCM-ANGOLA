'use client';

import * as React from 'react';
import { NeonFrame } from '@/components/game/NeonFrame';
import { cn } from '@/lib/utils';
import { Crown, Coins, User, Bot } from 'lucide-react';
import { playSound } from '@/lib/sound';

// ============ Botões ============
// `gold` é o acento de marca. `p1`/`p2` são semânticos das peças do jogo.
type GameVariant = 'primary' | 'p1' | 'p2' | 'gold' | 'orange' | 'outline' | 'ghost';

const frameVariants: Record<GameVariant, { border: string; fill: string; glow: boolean }> = {
  primary: { border: 'var(--gold)', fill: 'var(--gold)', glow: true },
  gold: { border: 'var(--gold)', fill: 'var(--gold)', glow: true },
  p1: { border: 'var(--p1)', fill: 'var(--p1)', glow: true },
  p2: { border: 'var(--p2)', fill: 'var(--p2)', glow: true },
  orange: { border: 'var(--orange)', fill: 'var(--orange)', glow: true },
  outline: { border: 'var(--neon-dim)', fill: 'var(--neon-fill)', glow: false },
  ghost: { border: 'var(--neon-dim)', fill: 'var(--surface-2)', glow: false },
};

const textVariants: Record<GameVariant, string> = {
  primary: 'text-primary-foreground',
  gold: 'text-primary-foreground',
  p1: 'text-white',
  p2: 'text-white',
  orange: 'text-primary-foreground',
  outline: 'text-foreground',
  ghost: 'text-foreground',
};

type GameButtonProps = React.ComponentProps<'button'> & {
  variant?: GameVariant;
};

export function GameButton({
  variant = 'outline',
  className,
  children,
  onClick,
  disabled,
  type,
  ...props
}: GameButtonProps) {
  const frame = frameVariants[variant];
  return (
    <NeonFrame
      {...props}
      type={type}
      cut={10}
      pad={0}
      borderColor={frame.border}
      fill={frame.fill}
      glow={frame.glow}
      disabled={disabled}
      className={cn('w-fit max-w-full transition-transform active:scale-[0.98] hover:brightness-110', className)}
      contentClassName={cn(
        'flex h-full w-full items-center justify-center gap-2 px-6 font-semibold text-[15.75px]',
        textVariants[variant],
      )}
      onClick={(event) => {
        if (disabled) return;
        playSound('click');
        onClick?.(event);
      }}
    >
      {children}
    </NeonFrame>
  );
}

// ============ Card ============
export function GameCard({
  className,
  children,
  glow,
  id,
  title,
  tabIndex,
  role,
  'aria-label': ariaLabel,
  'aria-hidden': ariaHidden,
  'data-testid': dataTestId,
  pad = 16,
}: React.HTMLAttributes<HTMLDivElement> & {
  glow?: 'p1' | 'p2' | 'gold' | null;
  pad?: number;
  'data-testid'?: string;
}) {
  const border = glow ? `var(--${glow})` : 'var(--neon-quiet)';
  return (
    <NeonFrame
      id={id}
      title={title}
      tabIndex={tabIndex}
      role={role}
      aria-label={ariaLabel}
      aria-hidden={ariaHidden}
      data-testid={dataTestId}
      cut={12}
      pad={pad}
      borderColor={border}
      glow={Boolean(glow)}
      className="w-full max-w-full"
      contentClassName={className}
    >
      {children}
    </NeonFrame>
  );
}

// ============ Pill de saldo ============
export function BalancePill({
  coins,
  onClick,
  compact = false,
  frame = 'rounded',
}: {
  coins: number;
  onClick?: () => void;
  compact?: boolean;
  frame?: 'rounded' | 'neon';
}) {
  const label = `Saldo: ${coins} Kwanza. Abrir carteira.`;
  const content = (
    <>
      <Coins className="w-4 h-4 text-gold shrink-0" />
      <span className={cn('font-semibold text-foreground tabular-nums truncate min-w-0', compact ? 'text-xs sm:text-sm' : 'text-sm')}>
        {coins.toLocaleString('pt-PT')}
      </span>
      <span className={cn('text-muted-foreground font-medium shrink-0', compact ? 'text-[11px] sm:text-[12px]' : 'text-[12px]')}>KZ</span>
      <span className="ml-0.5 w-6 h-6 rounded-full bg-gold text-primary-foreground flex items-center justify-center text-base font-bold leading-none shrink-0">
        +
      </span>
    </>
  );

  if (frame === 'neon') {
    return (
      <NeonFrame
        cut={10}
        pad={0}
        onClick={onClick}
        aria-label={label}
        className="w-fit max-w-full"
        contentClassName={cn(
          'flex items-center gap-2 pl-3 pr-1.5 py-1.5 min-h-11',
          compact && 'gap-1.5 pl-2.5 py-1',
        )}
      >
        {content}
      </NeonFrame>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center rounded-full bg-surface-2 border border-border hover:bg-surface transition-colors min-h-11 sm:min-h-12 max-w-full',
        compact ? 'gap-1.5 pl-2.5 pr-1 py-1.5 sm:gap-2 sm:pl-3 sm:pr-1.5 sm:py-2' : 'gap-2 pl-3 pr-1.5 py-2',
      )}
      aria-label={label}
    >
      {content}
    </button>
  );
}

// ============ Avatar com badge de nível (SVG, sem emoji) ============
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
  /** @deprecated usar `name`. Mantido só para compatibilidade de tipos. */
  emoji?: string;
  level: number;
  size?: 'sm' | 'md' | 'lg';
  isTop?: boolean;
  online?: boolean;
}) {
  const dims = {
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
  };
  const icon = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
  };
  const text = {
    sm: 'text-sm',
    md: 'text-lg',
    lg: 'text-2xl',
  };
  const badge = {
    sm: 'w-4 h-4 text-[11px]',
    md: 'w-5 h-5 text-[12px]',
    lg: 'w-6 h-6 text-sm',
  };
  const initial = name?.trim().charAt(0).toUpperCase();

  return (
    <div className="relative inline-block">
      <div
        className={cn(
          'rounded-full bg-surface-2 border border-gold/40 flex items-center justify-center text-gold',
          dims[size],
        )}
      >
        {isTop && (
          <Crown className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 text-gold fill-gold" />
        )}
        {kind === 'ai' ? (
          <Bot className={icon[size]} />
        ) : initial ? (
          <span className={cn('font-display leading-none', text[size])}>{initial}</span>
        ) : (
          <User className={icon[size]} />
        )}
      </div>
      <div
        className={cn(
          'absolute -bottom-1 -right-1 rounded-full bg-gold text-primary-foreground font-bold flex items-center justify-center border-2 border-card',
          badge[size],
        )}
      >
        {level}
      </div>
      {online !== undefined && (
        <span
          className={cn(
            'absolute top-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-card',
            online ? 'bg-p1' : 'bg-muted-foreground',
          )}
        />
      )}
    </div>
  );
}

// ============ Barra de XP ============
export function XpBar({ xp, level }: { xp: number; level: number }) {
  const needed = 500 + level * 250;
  let cumulative = 0;
  for (let l = 1; l < level; l++) cumulative += 500 + l * 250;
  const current = xp - cumulative;
  const pct = Math.min(100, (current / needed) * 100);
  return (
    <div className="w-full">
      <div className="flex justify-between text-[12px] text-muted-foreground mb-1.5 font-medium">
        <span>Nível {level}</span>
        <span className="tabular-nums">
          {current.toLocaleString('pt-PT')} / {needed.toLocaleString('pt-PT')} XP
        </span>
      </div>
      <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
        <div
          className="h-full bg-gold rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ============ Chip de filtro ============
export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'px-4 py-2.5 rounded-full text-[14px] font-medium transition-all whitespace-nowrap border min-h-12',
        active
          ? 'bg-gold text-primary-foreground border-gold'
          : 'bg-surface-2 text-muted-foreground border-transparent hover:text-foreground hover:bg-surface',
      )}
    >
      {children}
    </button>
  );
}

// ============ Badge de resultado ============
export function ResultBadge({ result }: { result: 'P1' | 'P2' | 'DRAW' }) {
  const cfg = {
    P1: { label: 'Vitória', cls: 'bg-p1/15 text-p1 border-p1/30' },
    P2: { label: 'Derrota', cls: 'bg-p2/15 text-p2 border-p2/30' },
    DRAW: { label: 'Empate', cls: 'bg-surface-2 text-muted-foreground border-border' },
  };
  const c = cfg[result];
  return (
    <span className={cn('px-2 py-0.5 rounded-md text-[12px] font-semibold border', c.cls)}>
      {c.label}
    </span>
  );
}

// ============ Logo do jogo ============
export function GameLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dims = {
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-20 h-20',
  };
  return (
    <div className={cn('relative rounded-xl overflow-hidden border border-gold/50 shadow-md-clean', dims[size])}>
      <div className="w-full h-full grid grid-cols-3 grid-rows-3 gap-px bg-border">
        {/* P1 (verde) no topo */}
        <div className="bg-p1" />
        <div className="bg-p1" />
        <div className="bg-p1" />
        {/* Centro */}
        <div className="bg-surface-2" />
        <div className="bg-surface-2 flex items-center justify-center">
          <div className="w-1/2 h-1/2 rounded-full border-2 border-gold flex items-center justify-center">
            <div className="w-1/3 h-1/3 rounded-full bg-gold" />
          </div>
        </div>
        <div className="bg-surface-2" />
        {/* P2 (vermelho) na base */}
        <div className="bg-p2" />
        <div className="bg-p2" />
        <div className="bg-p2" />
      </div>
    </div>
  );
}

// ============ Secção com título ============
export function SectionTitle({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="text-[16px] font-semibold tracking-tight text-foreground">{title}</h3>
      {action}
    </div>
  );
}
