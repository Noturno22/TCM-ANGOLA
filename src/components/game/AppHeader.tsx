'use client';

import { ChevronLeft, Bell, Settings as SettingsIcon } from 'lucide-react';
import { useApp } from '@/store/app';
import { useProfile } from '@/store/profile';
import { useNotifications } from '@/store/notifications';
import { BalancePill, GameLogo } from './ui';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n/hook';
import { getRegion } from '@/lib/rooms/regions';

const SCREEN_TITLES: Record<string, string> = {
  'offline-select': 'mode.title',
  tutorial: 'nav.tutorial',
  'how-to-play': 'settings.how_to_play',
  about: 'settings.about',
  settings: 'settings.account',
  wallet: 'nav.wallet',
  replay: 'nav.replay',
  achievements: 'profile.achievements',
  challenge: 'nav.challenge',
  stats: 'profile.stats',
  share: 'nav.share',
  'import-match': 'nav.import',
  lightning: 'nav.lightning',
  watch: 'nav.watch',
  campaign: 'nav.campaign',
  'campaign-play': 'nav.campaign',
  notifications: 'nav.notifications',
};

export function AppHeader() {
  const screen = useApp((s) => s.screen);
  const back = useApp((s) => s.back);
  const navigate = useApp((s) => s.navigate);
  const coins = useProfile((s) => s.coins);
  const unread = useNotifications((s) => s.unread);
  const regionId = useApp((s) => s.regionId);
  const { t } = useI18n();

  const titleKey = SCREEN_TITLES[screen] ?? '';
  const title = titleKey ? t(titleKey) : '';

  if (screen === 'room-region') {
    const region = getRegion(regionId ?? '');
    return (
      <header className="sticky top-0 z-30 w-full border-b border-[#2DFF7E]/25 bg-background/60 safe-top">
        <div className="mx-auto flex min-h-12 w-full max-w-[420px] items-center gap-3 px-4 py-2 sm:max-w-[760px] lg:max-w-[1120px]">
          <Button
            variant="ghost"
            size="icon"
            onClick={back}
            className="h-9 w-9 shrink-0 rounded-lg bg-muted text-[22px] font-medium leading-none"
            aria-label={t('nav.back')}
          >
            ‹
          </Button>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="truncate text-sm font-semibold sm:text-base">
              {region ? `${region.flag} ${region.name}` : 'Região indisponível'}
            </h1>
            {region ? (
              <p className="truncate text-[13.5px] text-muted-foreground">
                Salas e torneios da região
              </p>
            ) : null}
          </div>
          <div className="min-w-9 shrink-0" />
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 w-full bg-background/95 backdrop-blur-sm border-b border-[#2DFF7E]/25 safe-top">
      <div className="mx-auto w-full max-w-[420px] sm:max-w-[760px] lg:max-w-[1120px] px-2.5 sm:px-5 lg:px-8 py-2 sm:py-2.5 flex items-center justify-between gap-1.5 sm:gap-3">
        <div className="flex items-center gap-1 sm:gap-2.5 min-w-0 flex-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={back}
            className="rounded-full h-11 w-11 sm:h-12 sm:w-12 shrink-0 border-2 border-[#2DFF7E] bg-[rgba(5,12,8,0.88)] hover:bg-[rgba(45,255,120,0.14)]"
            aria-label={t('nav.back')}
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          {screen === 'home' ? <GameLogo size="sm" /> : null}
          <h1 className="text-sm xs:text-base sm:text-lg font-semibold truncate min-w-0">{title}</h1>
        </div>
        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          <div className="min-w-0 max-w-[116px] sm:max-w-none">
            <BalancePill coins={coins} onClick={() => navigate('wallet')} compact frame="neon" />
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('notifications')}
            className="rounded-full h-11 w-11 sm:h-12 sm:w-12 relative shrink-0 border-2 border-[#2DFF7E] bg-[rgba(5,12,8,0.88)] hover:bg-[rgba(45,255,120,0.14)]"
            aria-label="Notificações"
          >
            <Bell className="w-4 h-4" />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-p2 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('settings')}
            className="rounded-full h-11 w-11 sm:h-12 sm:w-12 shrink-0 border-2 border-[#2DFF7E] bg-[rgba(5,12,8,0.88)] hover:bg-[rgba(45,255,120,0.14)]"
            aria-label={t('settings.account')}
          >
            <SettingsIcon className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
