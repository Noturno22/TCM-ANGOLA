'use client';

import {
  Home,
  Users,
  Trophy,
  Award,
  User,
  Wallet,
  Bell,
  Settings as SettingsIcon,
  ShoppingBag,
  Flag,
  Eye,
} from 'lucide-react';
import { useApp, type Screen } from '@/store/app';
import { useProfile } from '@/store/profile';
import { useNotifications } from '@/store/notifications';
import { useI18n } from '@/lib/i18n/hook';
import { cn } from '@/lib/utils';
import { BalancePill, GameLogo } from './ui';

type NavItem = {
  id: Screen;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
};

const MAIN_ITEMS: NavItem[] = [
  { id: 'home', labelKey: 'nav.home', icon: Home },
  { id: 'rooms', labelKey: 'nav.rooms', icon: Users },
  { id: 'rankings', labelKey: 'nav.rankings', icon: Trophy },
  { id: 'achievements', labelKey: 'nav.prizes', icon: Award },
  { id: 'profile', labelKey: 'nav.profile', icon: User },
  { id: 'shop', labelKey: 'nav.shop', icon: ShoppingBag },
  { id: 'campaign', labelKey: 'nav.campaign', icon: Flag },
  { id: 'watch', labelKey: 'nav.watch', icon: Eye },
];

const UTILITY_ITEMS: NavItem[] = [
  { id: 'wallet', labelKey: 'nav.wallet', icon: Wallet },
  { id: 'notifications', labelKey: 'nav.notifications', icon: Bell },
  { id: 'settings', labelKey: 'settings.account', icon: SettingsIcon },
];

function NavButton({ item, active }: { item: NavItem; active: boolean }) {
  const navigate = useApp((s) => s.navigate);
  const { t } = useI18n();
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={() => navigate(item.id)}
      aria-label={t(item.labelKey)}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full min-h-11 items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors',
        active
          ? 'border-[#2DFF7E]/60 bg-[rgba(45,255,120,0.12)] text-[#2DFF7E]'
          : 'border-transparent text-muted-foreground hover:bg-surface/70 hover:text-foreground',
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{t(item.labelKey)}</span>
    </button>
  );
}

export function Sidebar({ active }: { active: string }) {
  const coins = useProfile((s) => s.coins);
  const navigate = useApp((s) => s.navigate);
  const unread = useNotifications((s) => s.unread);

  return (
    <aside
      className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-[#2DFF7E]/25 bg-background/95 backdrop-blur-sm lg:flex"
      aria-label="Menu lateral"
    >
      <div className="flex items-center gap-2.5 px-5 pb-3 pt-5">
        <GameLogo size="md" />
        <div className="min-w-0">
          <p className="font-display text-lg leading-none text-[#2DFF7E]">TIRA O COCO</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">do meio</p>
        </div>
      </div>

      <div className="px-4 pb-3">
        <BalancePill coins={coins} onClick={() => navigate('wallet')} compact frame="neon" />
      </div>

      <nav className="scrollbar-custom flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Navegação principal">
        {MAIN_ITEMS.map((item) => (
          <NavButton key={item.id} item={item} active={active === item.id} />
        ))}
      </nav>

      <div className="space-y-1 border-t border-[#2DFF7E]/20 px-3 py-3">
        {UTILITY_ITEMS.map((item) => (
          <div key={item.id} className="relative">
            <NavButton item={item} active={active === item.id} />
            {item.id === 'notifications' && unread > 0 && (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-p2 px-1.5 text-[10px] font-bold text-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
