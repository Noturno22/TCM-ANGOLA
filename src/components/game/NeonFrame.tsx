'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * NeonFrame — painel chanfrado (cantos cortados em oitogonal) com borda neon.
 * Espelho web da primitiva `apps/mobile/src/components/game/NeonFrame.tsx`.
 * O chanfro é feito com `clip-path`; a borda é a camada de fundo exterior e o
 * preenchimento é a camada interior recuada de `strokeWidth`.
 */
export interface NeonFrameProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'children' | 'className' | 'style' | 'onClick'
  > {
  children: React.ReactNode;
  cut?: number;
  pad?: number;
  borderColor?: string;
  glowColor?: string;
  fill?: string;
  strokeWidth?: number;
  glow?: boolean;
  className?: string;
  style?: React.CSSProperties;
  contentClassName?: string;
  'data-testid'?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

export function NeonFrame({
  children,
  cut = 14,
  pad = cut,
  borderColor = '#2DFF7E',
  glowColor,
  fill = 'rgba(5, 12, 8, 0.88)',
  strokeWidth = 2,
  glow = false,
  className,
  style,
  contentClassName,
  onClick,
  disabled = false,
  type = 'button',
  id,
  title,
  tabIndex,
  role,
  'aria-label': ariaLabel,
  'aria-hidden': ariaHidden,
  'data-testid': dataTestId,
  ...rest
}: NeonFrameProps) {
  const frameStyle = {
    ...style,
    '--neon-cut': `${cut}px`,
    '--neon-stroke': `${strokeWidth}px`,
    '--neon-pad': `${pad}px`,
    '--neon-border': borderColor,
    '--neon-frame-fill': fill,
    '--neon-glow': glowColor ?? borderColor,
  } as React.CSSProperties;

  const inner = (
    <div className={cn('neon-frame__inner', contentClassName)}>{children}</div>
  );

  const frameClass = cn(
    'neon-frame',
    glow && 'neon-frame--glow',
    disabled && 'opacity-40 pointer-events-none',
    className,
  );

  const commonProps = {
    id,
    title,
    tabIndex,
    role,
    'aria-label': ariaLabel,
    'aria-hidden': ariaHidden,
    'data-testid': dataTestId,
    className: frameClass,
    style: frameStyle,
  };

  if (onClick) {
    return (
      <button
        {...commonProps}
        {...rest}
        type={type}
        disabled={disabled}
        onClick={onClick}
      >
        {inner}
      </button>
    );
  }

  return <div {...commonProps}>{inner}</div>;
}
