'use client';

import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { playSound } from '@/lib/sound';
import { cn } from '@/lib/utils';
import { TONE, type NeonTone } from './neon';

type IconComponent = ComponentType<{ className?: string; strokeWidth?: number }>;

export interface ActionFanItem {
  icon: IconComponent;
  label: string;
  tone: NeonTone;
  disabled?: boolean;
  onClick: () => void;
}

interface ActionFanProps {
  items: readonly ActionFanItem[];
  placement?: 'bottom' | 'header';
  topInset?: number;
  bottomInset?: number;
  reduceMotion: boolean;
}

function geometry(index: number, count: number, placement: 'bottom' | 'header') {
  if (placement === 'header') {
    const column = index % 2;
    const row = Math.floor(index / 2);
    return { x: -column * 52, y: 52 + row * 52 };
  }
  const start = 205;
  const end = 335;
  const degrees = count <= 1 ? 270 : start + ((end - start) * index) / (count - 1);
  const rad = (degrees * Math.PI) / 180;
  const radius = 106;
  return { x: Math.cos(rad) * radius, y: Math.sin(rad) * radius };
}

export function ActionFan({ items, placement = 'bottom', topInset = 0, bottomInset = 0, reduceMotion }: ActionFanProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const toggle = useCallback(() => {
    playSound('click');
    setOpen((v) => !v);
  }, []);

  const handleItem = useCallback((item: ActionFanItem) => {
    if (item.disabled) return;
    setOpen(false);
    playSound('click');
    item.onClick();
  }, []);

  const triggerSize = placement === 'header' ? 44 : 56;
  const itemSize = 52;
  const duration = reduceMotion ? 0 : 0.22;

  const positions = useMemo(
    () => items.map((_, i) => geometry(i, items.length, placement)),
    [items, placement],
  );

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.button
            type="button"
            aria-label="Fechar menu de ações"
            className="fixed inset-0 z-40 bg-[rgba(3,7,5,0.55)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      <div
        className={cn(
          'pointer-events-none z-50',
          placement === 'header'
            ? 'absolute right-2'
            : 'absolute inset-x-0 flex justify-center',
        )}
        style={
          placement === 'header'
            ? { top: `calc(env(safe-area-inset-top) + ${topInset}px)` }
            : { bottom: `calc(max(0.5rem, env(safe-area-inset-bottom)) + ${bottomInset}px)` }
        }
      >
        <div
          className="pointer-events-auto relative flex items-center justify-center"
          style={{ width: triggerSize, height: triggerSize }}
        >
          {items.map((item, index) => {
            const Icon = item.icon;
            const c = TONE[item.tone];
            const pos = positions[index];
            return (
              <motion.div
                key={item.label}
                className="absolute"
                style={{ width: itemSize, height: itemSize }}
                initial={false}
                animate={
                  open
                    ? { x: pos.x, y: pos.y, scale: 1, opacity: 1 }
                    : { x: 0, y: 0, scale: 0.35, opacity: 0 }
                }
                transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
              >
                <button
                  type="button"
                  aria-label={item.label}
                  disabled={item.disabled || !open}
                  onClick={() => handleItem(item)}
                  className={cn(
                    'flex h-full w-full flex-col items-center justify-center gap-px rounded-full border-[1.5px] transition-opacity',
                    item.disabled ? 'opacity-40' : 'hover:brightness-110 active:scale-95',
                    !open && 'pointer-events-none',
                  )}
                  style={{
                    borderColor: c.border,
                    backgroundColor: c.bg,
                    color: c.text,
                    boxShadow: item.disabled ? 'none' : `0 0 8px ${c.shadow}`,
                  }}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={2.4} />
                  <span className="max-w-[48px] truncate text-[8px] font-bold leading-none">{item.label}</span>
                </button>
              </motion.div>
            );
          })}

          <button
            type="button"
            aria-label={open ? 'Fechar menu de ações' : 'Abrir menu de ações'}
            aria-expanded={open}
            onClick={toggle}
            className="relative flex items-center justify-center rounded-full border-2 border-[rgba(45,255,120,0.9)] bg-[rgba(6,13,9,0.94)] text-white transition active:scale-95"
            style={{
              width: triggerSize,
              height: triggerSize,
              boxShadow: '0 0 14px rgba(45,255,120,0.6)',
            }}
          >
            <motion.span
              className="absolute"
              initial={false}
              animate={{ opacity: open ? 0 : 1, rotate: open ? 45 : 0 }}
              transition={{ duration }}
            >
              <Menu className="h-6 w-6" strokeWidth={2.4} />
            </motion.span>
            <motion.span
              className="absolute"
              initial={false}
              animate={{ opacity: open ? 1 : 0, rotate: open ? 90 : 0 }}
              transition={{ duration }}
            >
              <X className="h-6 w-6" strokeWidth={2.4} />
            </motion.span>
          </button>
        </div>
      </div>
    </>
  );
}
