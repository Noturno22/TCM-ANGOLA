/** Paleta neon da arena e tons partilhados entre o ecrã de jogo e o leque de ações. */

export const NEON = {
  green: '#2DFF7E',
  greenSoft: '#45FF95',
  red: '#FF3B3B',
  redSoft: '#FF6B6B',
  gold: '#F5B426',
  goldSoft: '#FFE9A3',
} as const;

export type NeonTone = 'green' | 'gold' | 'red' | 'outline';

export const TONE: Record<NeonTone, { border: string; bg: string; text: string; shadow: string }> = {
  green: {
    border: 'rgba(45,255,120,0.85)',
    bg: 'rgba(6,13,9,0.85)',
    text: '#FFFFFF',
    shadow: 'rgba(45,255,120,0.45)',
  },
  gold: {
    border: 'rgba(245,180,38,0.85)',
    bg: 'rgba(6,13,9,0.85)',
    text: '#FFFFFF',
    shadow: 'rgba(245,180,38,0.45)',
  },
  red: {
    border: 'rgba(255,128,128,0.6)',
    bg: '#cf1414',
    text: '#FFFFFF',
    shadow: 'rgba(255,60,60,0.5)',
  },
  outline: {
    border: 'rgba(255,255,255,0.25)',
    bg: 'rgba(0,0,0,0.55)',
    text: '#FFFFFF',
    shadow: 'rgba(255,255,255,0.12)',
  },
};
