'use client';

import { useState, type ReactNode } from 'react';
import {
  Bell,
  ChevronDown,
  Eye,
  FileText,
  Globe,
  HelpCircle,
  Info,
  Languages,
  LogOut,
  Minus,
  Music,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sun,
  Triangle,
  Vibrate,
  Volume2,
  type LucideIcon,
} from 'lucide-react';
import { useSettings } from '@/store/settings';
import { useProfile } from '@/store/profile';
import { useAuth } from '@/store/auth';
import { useApp } from '@/store/app';
import { AppearancePicker } from '@/components/appearance/AppearancePicker';
import { GameCard, GameButton, SectionTitle } from '@/components/game/ui';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { LANGUAGES } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const ADMIN_EMAILS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const APPEARANCE_TOGGLES: {
  key: 'colorblindMode' | 'symbolsOnPieces' | 'reduceMotion';
  icon: LucideIcon;
  label: string;
  description: string;
}[] = [
  {
    key: 'colorblindMode',
    icon: Eye,
    label: 'Modo daltonismo',
    description: 'Ajusta as cores para maior contraste',
  },
  {
    key: 'symbolsOnPieces',
    icon: Triangle,
    label: 'Símbolos nas peças',
    description: 'Mostra triângulos no P1 e círculos no P2 (acessibilidade)',
  },
  {
    key: 'reduceMotion',
    icon: RotateCcw,
    label: 'Reduzir animações',
    description: 'Desativa animações para maior clareza',
  },
];

const SOUND_TOGGLES: {
  key: 'soundEnabled' | 'musicEnabled' | 'vibration';
  icon: LucideIcon;
  label: string;
  description: string;
}[] = [
  {
    key: 'soundEnabled',
    icon: Volume2,
    label: 'Efeitos sonoros',
    description: 'Sons de seleção, movimento, vitória',
  },
  {
    key: 'musicEnabled',
    icon: Music,
    label: 'Música de fundo',
    description: 'Música ambiente discreta',
  },
  {
    key: 'vibration',
    icon: Vibrate,
    label: 'Vibração',
    description: 'Feedback háptico no mobile',
  },
];

export function SettingsScreen() {
  const navigate = useApp((s) => s.navigate);
  const settings = useSettings();
  const resetProfile = useProfile((s) => s.resetProfile);
  const elo = useProfile((s) => s.elo);
  const email = useAuth((s) => s.user?.email?.toLowerCase() ?? null);
  const [languageOpen, setLanguageOpen] = useState(false);

  const isAdmin = email !== null && ADMIN_EMAILS.includes(email);

  return (
    <div className="space-y-[20px] animate-slide-up pb-[16px]">
      <section>
        <SectionTitle title="Conta" />
        <GameCard pad={0} className="divide-y divide-border/40">
          <Row icon={<Info className="h-[16px] w-[16px]" />} label="Nome de utilizador" value="Jogador" />
          <Row icon={<Globe className="h-[16px] w-[16px]" />} label="Elo" value={`${elo}`} />
          <Row
            icon={<Bell className="h-[16px] w-[16px]" />}
            label="Notificações"
            checked={settings.notificationsEnabled}
            onChange={(v) => settings.set('notificationsEnabled', v)}
          />
        </GameCard>
      </section>

      <section>
        <SectionTitle title="Apariência" />
        <GameCard pad={0} className="divide-y divide-border/40">
          {APPEARANCE_TOGGLES.map((item) => (
            <ToggleRow
              key={item.key}
              icon={<item.icon className="h-[16px] w-[16px]" />}
              label={item.label}
              description={item.description}
              checked={settings[item.key]}
              onChange={(v) => settings.set(item.key, v)}
            />
          ))}
          <ToggleRow
            icon={<Sun className="h-[16px] w-[16px]" />}
            label="Modo claro"
            description="Interface clara em vez do tema escuro"
            checked={settings.theme === 'light'}
            onChange={(v) => settings.set('theme', v ? 'light' : 'dark')}
          />
        </GameCard>
        <GameCard pad={0} className="p-[16px]">
          <SectionTitle title="Tabuleiro e peças" />
          <AppearancePicker />
        </GameCard>
      </section>

      <section>
        <SectionTitle title="Som e Háptico" />
        <GameCard pad={0} className="divide-y divide-border/40">
          {SOUND_TOGGLES.map((item) => (
            <ToggleRow
              key={item.key}
              icon={<item.icon className="h-[16px] w-[16px]" />}
              label={item.label}
              description={item.description}
              checked={settings[item.key]}
              onChange={(v) => settings.set(item.key, v)}
            />
          ))}
        </GameCard>
      </section>

      <section>
        <SectionTitle title="Inteligência Artificial" />
        <GameCard pad={0} className="p-[16px]">
          <div className="mb-[12px] flex items-center gap-[12px]">
            <div className="flex h-[32px] w-[32px] items-center justify-center rounded-lg bg-p1/15 text-p1">
              <Info className="h-[16px] w-[16px]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15.75px] font-medium">Atraso de pensamento da IA</p>
              <p className="text-[11px] text-muted-foreground">
                Tempo que a IA &quot;pensa&quot; antes de jogar
              </p>
            </div>
          </div>
          <AiDelayControl
            value={settings.aiThinkingDelay}
            onChange={(v) => settings.set('aiThinkingDelay', v)}
          />
        </GameCard>
      </section>

      <section>
        <SectionTitle title="Idioma" />
        <GameCard pad={0} className="p-[16px]">
          <div className="flex items-center gap-[12px]">
            <Languages className="h-[16px] w-[16px] text-muted-foreground" />
            <span className="flex-1 text-[15.75px]">Idioma da interface</span>
            <button
              type="button"
              aria-label="Idioma da interface"
              onClick={() => setLanguageOpen(true)}
              className="flex h-[48px] w-[144px] items-center justify-between rounded-xl border border-border bg-surface-2 px-[12px] hover:bg-surface"
            >
              <span className="text-[15.75px]">
                {LANGUAGES.find((language) => language.id === settings.language)?.label ??
                  settings.language}
              </span>
              <ChevronDown className="h-[16px] w-[16px] text-muted-foreground" />
            </button>
          </div>
        </GameCard>
      </section>

      {isAdmin && (
        <section>
          <SectionTitle title="Administração" />
          <GameCard pad={0} className="divide-y divide-border/40">
            <LinkRow
              icon={<ShieldCheck className="h-[16px] w-[16px]" />}
              label="Depósitos e levantamentos"
              onClick={() => navigate('admin')}
            />
          </GameCard>
        </section>
      )}

      <section>
        <SectionTitle title="Ajuda e Informação" />
        <GameCard pad={0} className="divide-y divide-border/40">
          <LinkRow
            icon={<HelpCircle className="h-[16px] w-[16px]" />}
            label="Como jogar"
            onClick={() => navigate('how-to-play')}
          />
          <LinkRow
            icon={<FileText className="h-[16px] w-[16px]" />}
            label="Termos e Privacidade"
            onClick={() => toast('Documento em preparação.')}
          />
          <LinkRow
            icon={<Info className="h-[16px] w-[16px]" />}
            label="Sobre o jogo"
            onClick={() => navigate('about')}
          />
        </GameCard>
      </section>

      <section>
        <SectionTitle title="Conta" />
        <div className="space-y-[8px]">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <GameButton variant="p2" className="w-full">
                <LogOut className="h-[16px] w-[16px]" />
                Sair da conta
              </GameButton>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Sair da conta?</AlertDialogTitle>
                <AlertDialogDescription>
                  Podes continuar a jogar como convidado. O teu progresso local será mantido.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-p2 text-white hover:bg-p2/90"
                  onClick={() => {
                    void useAuth.getState().signOut();
                    navigate('welcome');
                  }}
                >
                  Sair
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <GameButton variant="outline" className="w-full">
                <RotateCcw className="h-[16px] w-[16px]" />
                Reiniciar progresso
              </GameButton>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reiniciar todo o progresso?</AlertDialogTitle>
                <AlertDialogDescription>
                  Isto apaga permanentemente o teu histórico, estatísticas, XP e conquistas. A ação
                  não pode ser desfeita.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-p2 text-white hover:bg-p2/90"
                  onClick={() => {
                    resetProfile();
                    toast.success('Progresso reiniciado.');
                  }}
                >
                  Sim, reiniciar tudo
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </section>

      <p className="pt-[8px] text-center text-[10px] text-muted-foreground">
        Tira o Cocó do Meio • Versão 1.0
      </p>

      {languageOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Idioma da interface"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-[24px]"
        >
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => setLanguageOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default"
          />
          <div className="relative z-10 w-full max-w-[420px] overflow-hidden rounded-[23.5px] border border-border bg-card">
            <div className="scrollbar-custom max-h-[420px] overflow-y-auto">
              {LANGUAGES.map((option, index) => {
                const active = settings.language === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      settings.set('language', option.id);
                      setLanguageOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between px-[16px] py-[12px] text-left transition-colors',
                      index > 0 && 'border-t border-border',
                      active ? 'bg-gold/10' : 'hover:bg-surface-2',
                    )}
                  >
                    <span
                      className={cn(
                        'text-[15.75px]',
                        active ? 'font-semibold text-gold' : 'font-medium text-foreground',
                      )}
                    >
                      {option.flag} {option.label}
                    </span>
                    {active ? <span className="h-[8px] w-[8px] shrink-0 rounded-full bg-gold" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AiDelayControl({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const min = 200;
  const max = 1200;
  const step = 100;
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  const atMin = value <= min;
  const atMax = value >= max;

  return (
    <div className="flex items-center gap-[12px]">
      <button
        type="button"
        aria-label="Diminuir atraso da IA"
        disabled={atMin}
        onClick={() => onChange(Math.max(min, value - step))}
        className={cn(
          'flex h-[32px] w-[32px] items-center justify-center rounded-full border border-border bg-surface-2 disabled:cursor-not-allowed',
          atMin ? 'opacity-40' : 'active:opacity-70',
        )}
      >
        <Minus className="h-[14px] w-[14px]" />
      </button>

      <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
      </div>

      <button
        type="button"
        aria-label="Aumentar atraso da IA"
        disabled={atMax}
        onClick={() => onChange(Math.min(max, value + step))}
        className={cn(
          'flex h-[32px] w-[32px] items-center justify-center rounded-full border border-border bg-surface-2 disabled:cursor-not-allowed',
          atMax ? 'opacity-40' : 'active:opacity-70',
        )}
      >
        <Plus className="h-[14px] w-[14px]" />
      </button>

      <span className="w-[56px] text-right font-display text-[15.75px] text-gold">
        {(value / 1000).toFixed(1)}s
      </span>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
  checked,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  value?: string;
  checked?: boolean;
  onChange?: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-[12px] p-[16px]">
      <span className="text-muted-foreground">{icon}</span>
      <span className="flex-1 text-[15.75px]">{label}</span>
      {value !== undefined ? <span className="text-[15.75px] text-muted-foreground">{value}</span> : null}
      {checked !== undefined && onChange ? (
        <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
      ) : null}
    </div>
  );
}

function ToggleRow({
  icon,
  label,
  description,
  checked,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-[12px] p-[16px]">
      <span className="text-muted-foreground">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[15.75px] font-medium leading-tight">{label}</p>
        {description ? (
          <p className="mt-[2px] text-[11px] leading-tight text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

function LinkRow({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-[12px] p-[16px] text-left transition-colors hover:bg-accent/30"
    >
      <span className="text-muted-foreground">{icon}</span>
      <span className="flex-1 text-[15.75px]">{label}</span>
      <span className="text-[18px] leading-[18px] text-muted-foreground">›</span>
    </button>
  );
}
