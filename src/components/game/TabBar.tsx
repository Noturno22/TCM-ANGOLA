'use client';

import { Home, Users, ShoppingBag, Trophy, User } from 'lucide-react';
import { useApp, type Screen } from '@/store/app';
import { useI18n } from '@/lib/i18n/hook';
import { cn } from '@/lib/utils';
import { NeonFrame } from '@/components/game/NeonFrame';

interface Tab {
  id: Screen;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
}

const REAL_TABS: Tab[] = [
  { id: 'home', labelKey: 'nav.home', icon: Home },
  { id: 'rooms', labelKey: 'nav.rooms', icon: Users },
  { id: 'shop', labelKey: 'nav.shop', icon: ShoppingBag },
  { id: 'rankings', labelKey: 'nav.rankings', icon: Trophy },
  { id: 'profile', labelKey: 'nav.profile', icon: User },
];

export function TabBar({ active }: { active: string }) {
  const navigate = useApp((s) => s.navigate);
  const { t } = useI18n();

  return (
    <nav
      className="sticky bottom-0 z-30 w-full bg-background/95 backdrop-blur-sm border-t border-[#2DFF7E]/25 lg:hidden"
      aria-label="Navegação principal"
    >
      <div className="mx-auto grid w-full max-w-[420px] grid-cols-5 gap-1 px-1 pt-1.5 sm:max-w-[760px] pb-[max(0.25rem,env(safe-area-inset-bottom))]">
        {REAL_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.id;
          const label = t(tab.labelKey);
          return (
            <button
              key={tab.labelKey}
              type="button"
              onClick={() => navigate(tab.id)}
              className="relative min-h-12"
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
            >
              <NeonFrame
                cut={8}
                pad={8}
                glow={isActive}
                borderColor={isActive ? '#2DFF7E' : 'rgba(45, 255, 120, 0.22)'}
                fill={isActive ? 'rgba(5, 12, 8, 0.92)' : 'rgba(5, 12, 8, 0.45)'}
                strokeWidth={isActive ? 2 : 1}
                aria-hidden
                contentClassName="flex w-full min-h-12 flex-col items-center justify-center gap-0.5 py-2"
              >
                <Icon className={cn('w-5 h-5', isActive ? 'text-[#2DFF7E]' : 'text-gold')} />
                <span className="text-[11px] leading-tight text-center text-white font-medium max-w-full truncate">
                  {label}
                </span>
              </NeonFrame>
              {isActive && (
                <span className="absolute -top-1 left-1/2 z-10 h-[9px] w-[9px] -translate-x-1/2 rotate-45 bg-[#2DFF7E]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
