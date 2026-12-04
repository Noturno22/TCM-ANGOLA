'use client';

import Image from 'next/image';
import {
  Trophy,
  Zap,
  X,
  ChevronRight,
  Bot,
  Users,
  Gamepad2,
  Target,
  Check,
  Share2,
  Eye,
  Flag,
  Building2,
  Waves,
  Mountain,
  ShoppingBag,
  UserPlus,
  Bell,
  Play,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/store/app';
import { useProfile } from '@/store/profile';
import { useNotifications } from '@/store/notifications';
import { useChallenge } from '@/store/challenge';
import { getTodayPuzzle } from '@/lib/puzzles';
import { playSound } from '@/lib/sound';
import { AdSlot } from '@/components/game/AdSlot';
import { NeonFrame } from '@/components/game/NeonFrame';
import {
  LevelAvatar,
  XpBar,
  BalancePill,
  SectionTitle,
} from '@/components/game/ui';

interface FeaturedRoom {
  name: string;
  players: string;
  stake: number;
  icon: LucideIcon;
}

const NEON = '#2DFF7E';
const NEON_DIM = 'rgba(45, 255, 120, 0.35)';
const NEON_QUIET = 'rgba(45, 255, 120, 0.20)';
const FILL_QUIET = 'rgba(5, 12, 8, 0.75)';
const GOLD = 'var(--gold)';
const FEATURED_ROOMS: FeaturedRoom[] = [
  { name: 'Luanda', players: '32/50', stake: 100, icon: Building2 },
  { name: 'Benguela', players: '18/40', stake: 50, icon: Waves },
  { name: 'Huambo', players: '12/30', stake: 25, icon: Mountain },
];

export function HomeScreen() {
  const navigate = useApp((s) => s.navigate);
  const profile = useProfile();
  const unread = useNotifications((s) => s.unread);
  const [showTournamentBanner, setShowTournamentBanner] = useState(true);

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center justify-center pt-0.5 sm:justify-between">
        <Image
          src="/images/logoh.png"
          alt="Tira o Coco do Meio"
          width={156}
          height={52}
          className="h-[52px] w-[156px] object-contain"
          priority
        />
        <div className="hidden items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={() => navigate('notifications')}
            className="relative w-12 h-12 rounded-full border-2 border-[#2DFF7E] bg-[rgba(5,12,8,0.88)] flex items-center justify-center text-foreground hover:bg-[rgba(45,255,120,0.14)] transition-colors"
            aria-label="Notificações"
          >
            <Bell className="w-5 h-5" />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-p2 text-white text-[10px] font-bold flex items-center justify-center leading-none border-2 border-background">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
          <BalancePill coins={profile.coins} onClick={() => navigate('wallet')} frame="neon" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <NeonFrame cut={14} pad={16} glow className="w-full" contentClassName="p-4">
        <div className="flex items-center gap-4">
          <LevelAvatar level={profile.level} size="lg" isTop online />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base font-semibold text-foreground truncate">Jogador</span>
              <span className="text-[11px] px-2 py-0.5 rounded-md bg-p1/15 text-p1 font-medium">
                Online
              </span>
            </div>
            <p className="text-[13.5px] text-muted-foreground mb-2.5">
              Nível {profile.level} · Elo {profile.elo}
            </p>
            <XpBar xp={profile.xp} level={profile.level} />
          </div>
        </div>
      </NeonFrame>

      {showTournamentBanner && (
        <NeonFrame
          cut={16}
          pad={16}
          glow
          borderColor={GOLD}
          glowColor={NEON}
          className="w-full"
          contentClassName="relative flex flex-col gap-3 p-4 lg:flex-row lg:items-center"
        >
          <button
            type="button"
            onClick={() => setShowTournamentBanner(false)}
            className="absolute top-2 right-2 z-10 w-12 h-12 rounded-full bg-background/60 flex items-center justify-center text-muted-foreground hover:text-foreground"
            aria-label="Fechar banner"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-3">
            <Trophy className="w-8 h-8 text-gold shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-gold font-semibold">
                Torneio Semanal
              </p>
              <h3 className="font-display text-[30px] leading-[34px] tracking-wide text-white truncate">
                PRÉMIO: 50.000 KZ
              </h3>
              <p className="text-[13.5px] text-muted-foreground mt-1">
                Inscrições abertas • Eliminatória simples
              </p>
            </div>
            <Trophy className="w-20 h-20 text-gold shrink-0" />
          </div>
          <div className="flex justify-center lg:justify-end lg:pr-6">
            <NeonFrame
              cut={10}
              pad={0}
              glow
              borderColor={GOLD}
              fill={GOLD}
              onClick={() => {
                playSound('click');
                navigate('rooms');
              }}
              aria-label="Participar agora"
              contentClassName="flex items-center gap-2 px-5 py-3 text-primary-foreground"
            >
              <Play className="w-[18px] h-[18px] fill-current" />
              <span className="font-display text-lg tracking-wide">Participar agora</span>
            </NeonFrame>
          </div>
        </NeonFrame>
      )}

      </div>

      <AdSlot format="banner-top" />

      <div className="grid grid-cols-2 gap-3">
        <NeonFrame
          cut={14}
          pad={16}
          glow
          borderColor={GOLD}
          fill={GOLD}
          className="h-[160px]"
          onClick={() => {
            playSound('click');
            navigate('rooms');
          }}
          aria-label="Jogar online"
          contentClassName="flex h-full w-full flex-col justify-between p-4"
        >
          <span className="w-10 h-10 rounded-xl bg-black/20 flex items-center justify-center">
            <Gamepad2 className="w-5 h-5 text-primary-foreground" />
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className="min-w-0">
              <span className="block font-display text-[22.5px] leading-6 tracking-wide text-primary-foreground truncate">
                JOGAR ONLINE
              </span>
              <span className="block text-[13.5px] text-primary-foreground/85 mt-1">
                Jogadores em tempo real
              </span>
            </span>
            <ChevronRight className="w-5 h-5 text-white shrink-0" />
          </span>
        </NeonFrame>

        <NeonFrame
          cut={14}
          pad={16}
          glow
          className="h-[160px]"
          onClick={() => {
            playSound('click');
            navigate('offline-select');
          }}
          aria-label="Jogar offline"
          contentClassName="flex h-full w-full flex-col justify-between p-4"
        >
          <span className="w-10 h-10 rounded-xl bg-surface-2 flex items-center justify-center">
            <Bot className="w-5 h-5 text-gold" />
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className="min-w-0">
              <span className="block font-display text-[22.5px] leading-6 tracking-wide text-white truncate">
                JOGAR OFFLINE
              </span>
              <span className="block text-[13.5px] text-white mt-1">
                Contra a IA ou um amigo
              </span>
            </span>
            <ChevronRight className="w-5 h-5 text-foreground shrink-0" />
          </span>
        </NeonFrame>
      </div>

      <DailyChallengeCard />

      <div className="space-y-4">
        <div className="grid grid-cols-5 gap-2">
          <Shortcut icon={Users} label="Salas" onClick={() => navigate('rooms')} />
          <Shortcut icon={UserPlus} label="Amigos" onClick={() => navigate('friends')} />
          <Shortcut icon={ShoppingBag} label="Loja" onClick={() => navigate('shop')} />
          <Shortcut icon={Zap} label="Apostas" onClick={() => navigate('wallet')} />
          <Shortcut icon={Share2} label="Partilhar" onClick={() => navigate('share')} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FeatureCard
            icon={Flag}
            eyebrow="Modo História"
            title="Campanha"
            description="8 níveis progressivos"
            onClick={() => navigate('campaign')}
          />
          <FeatureCard
            icon={Eye}
            eyebrow="Modo Espetador"
            title="Assistir IA vs IA"
            description="Competição com comentário"
            onClick={() => navigate('watch')}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] lg:items-start">
        <div>
          <SectionTitle
            title="Salas em destaque"
            action={
              <button
                type="button"
                onClick={() => navigate('rooms')}
                className="text-[13.5px] text-gold hover:underline"
              >
                Ver todas
              </button>
            }
          />
          <div className="space-y-2.5 lg:grid lg:grid-cols-3 lg:gap-3 lg:space-y-0">
            {FEATURED_ROOMS.map((room) => {
              const Icon = room.icon;
              return (
                <NeonFrame
                  key={room.name}
                  cut={12}
                  pad={14}
                  borderColor={NEON_QUIET}
                  fill={FILL_QUIET}
                  strokeWidth={1}
                  className="w-full"
                  contentClassName="flex items-center gap-3.5 p-3.5"
                >
                  <span className="w-11 h-11 rounded-xl bg-surface-2 flex items-center justify-center text-gold shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground truncate">
                        Sala {room.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground">{room.players}</span>
                    </span>
                    <span className="block text-xs text-gold font-medium mt-0.5">
                      Aposta: {room.stake} KZ
                    </span>
                  </span>
                  <NeonFrame
                    cut={10}
                    pad={0}
                    borderColor={NEON_DIM}
                    strokeWidth={1}
                    onClick={() => navigate('rooms')}
                    aria-label={`Entrar na sala ${room.name}`}
                    contentClassName="px-3.5 py-2 text-xs text-foreground"
                  >
                    Entrar
                  </NeonFrame>
                </NeonFrame>
              );
            })}
          </div>
        </div>

        <NeonFrame
          cut={12}
          pad={16}
          borderColor={NEON_QUIET}
          fill={FILL_QUIET}
          strokeWidth={1}
          className="w-full"
          contentClassName="p-4"
        >
          <SectionTitle title="As tuas estatísticas" />
          <div className="grid grid-cols-3 text-center">
            <Stat label="Vitórias" value={profile.wins} color="text-p1" />
            <Stat label="Derrotas" value={profile.losses} color="text-p2" />
            <Stat label="Empates" value={profile.draws} color="text-muted-foreground" />
          </div>
        </NeonFrame>
        </div>

        {profile.totalMatches < 3 && (
          <NeonFrame
            cut={10}
            pad={0}
            borderColor={NEON_DIM}
            strokeWidth={1}
            className="w-full"
            onClick={() => navigate('tutorial')}
            aria-label="Aprender a jogar (Tutorial)"
            contentClassName="flex w-full items-center justify-center gap-2 px-6 py-3 text-[15.75px] font-semibold text-foreground"
          >
            <Gamepad2 className="w-4 h-4" />
            Aprender a jogar (Tutorial)
          </NeonFrame>
        )}
      </div>
    </div>
  );
}

function Shortcut({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <NeonFrame
      cut={10}
      pad={12}
      borderColor={NEON_DIM}
      fill={FILL_QUIET}
      strokeWidth={1}
      onClick={onClick}
      aria-label={label}
      contentClassName="flex min-h-[76px] w-full flex-col items-center justify-center gap-1.5 p-3"
    >
      <span className="opacity-60">
        <Icon className="w-5 h-5 text-gold" />
      </span>
      <span className="hidden text-xs font-semibold text-foreground/80 lg:block">{label}</span>
    </NeonFrame>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex-1 text-center">
      <div className={`font-display text-[33.75px] leading-none tracking-wide ${color}`}>{value}</div>
      <div className="text-[13.5px] text-muted-foreground mt-1">{label}</div>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  eyebrow,
  title,
  description,
  onClick,
}: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <NeonFrame
      cut={12}
      pad={16}
      borderColor={NEON_QUIET}
      fill={FILL_QUIET}
      strokeWidth={1}
      onClick={onClick}
      aria-label={title}
      contentClassName="flex w-full flex-col items-start gap-3 p-4"
    >
      <span className="w-10 h-10 rounded-xl bg-surface-2 flex items-center justify-center text-gold">
        <Icon className="w-5 h-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
          {eyebrow}
        </span>
        <span className="block font-display text-[20.25px] leading-tight mt-0.5 text-foreground">
          {title}
        </span>
        <span className="block text-[13.5px] text-muted-foreground mt-1">{description}</span>
      </span>
    </NeonFrame>
  );
}

function DailyChallengeCard() {
  const navigate = useApp((s) => s.navigate);
  const isSolved = useChallenge((s) => s.isSolved);
  const puzzle = getTodayPuzzle();
  const solved = isSolved(puzzle.id);

  return (
    <NeonFrame
      cut={14}
      pad={16}
      glow
      onClick={() => navigate('challenge')}
      aria-label="Desafio Diário"
      className="w-full max-w-full"
      contentClassName="w-full p-4"
    >
      <div className="flex items-center gap-3">
        <span className="w-12 h-12 rounded-full border-2 border-[#2DFF7E] bg-background flex items-center justify-center shrink-0">
          <Target className="w-6 h-6 text-gold" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] uppercase tracking-wider text-[#2DFF7E] font-semibold">
              Desafio Diário
            </span>
            {solved && (
              <span className="text-[11px] px-2 py-0.5 rounded-md bg-p1/20 text-p1 font-semibold flex items-center gap-1">
                <Check className="w-3 h-3" />
                Resolvido
              </span>
            )}
          </div>
          <h3 className="font-display text-[22.5px] leading-tight truncate">{puzzle.title}</h3>
          <p className="text-[13.5px] text-muted-foreground mt-0.5">
            {puzzle.difficulty} • +200 KZ • {solved ? 'Já resolvido' : 'Por resolver'}
          </p>
        </div>
        <Image
          src="/images/table/Egyptian.png"
          alt=""
          width={110}
          height={90}
          className="h-[64px] w-[80px] object-contain shrink-0 sm:h-[90px] sm:w-[110px]"
        />
        <ChevronRight className="w-5 h-5 text-foreground shrink-0" />
      </div>
    </NeonFrame>
  );
}
