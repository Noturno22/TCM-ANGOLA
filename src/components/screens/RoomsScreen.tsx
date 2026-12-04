'use client';

import { useCallback, useEffect, type ReactNode } from 'react';
import { MapPin, MousePointer2, Radio, Users } from 'lucide-react';
import { useApp } from '@/store/app';
import { useOnline } from '@/store/online';
import { useI18n } from '@/lib/i18n/hook';
import { useFundsGate } from '@/hooks/use-funds-gate';
import { GlobeMap } from '@/components/rooms/GlobeMap';
import { InsufficientFundsPanel } from '@/components/rooms/InsufficientFundsPanel';
import { NeonFrame } from '@/components/game/NeonFrame';
import { REGIONS, totalOnline } from '@/lib/rooms/regions';

const NEON_GREEN = '#2DFF7E';
const NEON_DIM = 'rgba(45, 255, 120, 0.35)';
const GOLD_DIM = 'rgba(255, 213, 74, 0.5)';

function Stat({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5">
      <div
        className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border border-[rgba(45,255,120,0.35)] bg-[rgba(45,255,120,0.08)]"
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15.75px] font-bold">{value}</p>
        <p className="truncate text-[13.5px] text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold"
      style={{ borderColor: `${color}59`, backgroundColor: `${color}14`, color }}
    >
      <span className="h-[7px] w-[7px] rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

export function RoomsScreen() {
  const openRegion = useApp((s) => s.openRegion);
  const onlineEnabled = useOnline((s) => s.enabled);
  const loadRooms = useOnline((s) => s.loadRooms);
  const { t } = useI18n();
  const { coins, blocked, checking } = useFundsGate();

  useEffect(() => {
    if (onlineEnabled && !blocked) void loadRooms();
  }, [onlineEnabled, loadRooms, blocked]);

  const handleSelect = useCallback(
    (regionId: string) => openRegion(regionId),
    [openRegion],
  );

  if (blocked && !checking) return <InsufficientFundsPanel coins={coins} />;

  return (
    <div className="space-y-6 animate-slide-up pb-6">
      <div className="w-full px-1 sm:px-2">
        <NeonFrame
          cut={12}
          pad={0}
          borderColor={NEON_DIM}
          contentClassName="flex flex-wrap items-center gap-x-2 gap-y-2 p-5"
        >
          <Stat
            icon={<MapPin size={15} color={NEON_GREEN} />}
            value={`${REGIONS.length}`}
            label="regiões"
          />
          <span className="h-7 w-px shrink-0 bg-[rgba(45,255,120,0.35)]" />
          <Stat
            icon={<Users size={15} className="text-gold" />}
            value={`${totalOnline()}`}
            label={t('rooms.online')}
          />
          <span className="h-7 w-px shrink-0 bg-[rgba(45,255,120,0.35)]" />
          <div className="ml-auto flex shrink-0 flex-col items-center gap-0.5">
            <Radio size={15} color={NEON_GREEN} />
            <span className="font-display text-[13.5px] font-bold tracking-widest text-[#2DFF7E]">
              LIVE
            </span>
          </div>
        </NeonFrame>
      </div>

      <div className="flex w-full justify-center">
        <GlobeMap onSelect={handleSelect} />
      </div>

      <div className="w-full space-y-4 px-1 sm:px-2">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <LegendItem color="#ff3b3b" label="30+" />
          <LegendItem color={NEON_GREEN} label="12+" />
          <LegendItem color="#e8f0f4" label="<12" />
        </div>

        <p className="flex items-center justify-center gap-2 text-center text-[13.5px] text-muted-foreground">
          <MousePointer2 size={12} />
          {`${REGIONS.length} regiões · toca num marcador para abrir a sala`}
        </p>

        {!onlineEnabled && (
          <NeonFrame
            cut={10}
            pad={0}
            borderColor={GOLD_DIM}
            contentClassName="px-4 py-3 text-center text-[13.5px] text-gold"
          >
            {`${t('rooms.soon')} ${t('rooms.soon.desc')}`}
          </NeonFrame>
        )}
      </div>
    </div>
  );
}
