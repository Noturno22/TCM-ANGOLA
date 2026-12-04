'use client';

import { ChevronRight, Megaphone } from 'lucide-react';
import { NeonFrame } from '@/components/game/NeonFrame';
import { cn } from '@/lib/utils';

interface AdSlotProps {
  format?: 'banner-top' | 'banner-inline' | 'square' | 'responsive';
  className?: string;
  showLabel?: boolean;
}

const HEIGHTS: Record<NonNullable<AdSlotProps['format']>, string> = {
  'banner-top': 'h-[90px] min-h-[90px]',
  'banner-inline': 'h-[100px] min-h-[100px]',
  square: 'h-[250px] min-h-[250px] max-w-[300px] mx-auto',
  responsive: 'h-[120px] min-h-[120px]',
};

export function AdSlot({ format = 'responsive', className, showLabel = true }: AdSlotProps) {
  return (
    <NeonFrame
      cut={10}
      pad={16}
      glow
      aria-label="Espaço publicitário"
      className={cn('w-full', HEIGHTS[format], className)}
      contentClassName="flex w-full flex-row items-center gap-3 px-4"
    >
      <Megaphone className="w-[22px] h-[22px] text-gold shrink-0" />
      <div className="flex-1 min-w-0">
        {showLabel && (
          <>
            <span className="block text-[11px] uppercase tracking-[1.2px] font-semibold text-[#2DFF7E]">
              Anúncio
            </span>
            <span className="block text-[13.5px] text-white mt-0.5">Google Ads</span>
          </>
        )}
      </div>
      <ChevronRight className="w-5 h-5 text-foreground shrink-0" />
    </NeonFrame>
  );
}
