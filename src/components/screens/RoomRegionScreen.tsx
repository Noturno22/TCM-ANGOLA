'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Check, Coins, Crown, MapPin, Radio, Swords, Trophy, Users, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/store/app';
import { useOnline } from '@/store/online';
import { useOnlineTournaments } from '@/store/onlineTournaments';
import { useAge } from '@/store/age';
import { useAuth } from '@/store/auth';
import { useMatch } from '@/store/match';
import { useProfile } from '@/store/profile';
import { AgeGateDialog } from '@/components/game/AgeGateDialog';
import { NeonFrame } from '@/components/game/NeonFrame';
import { GameButton, LevelAvatar } from '@/components/game/ui';
import { CountryArt } from '@/components/rooms/CountryArt';
import { InsufficientFundsPanel } from '@/components/rooms/InsufficientFundsPanel';
import { useFundsGate } from '@/hooks/use-funds-gate';
import {
  MIN_STAKE,
  STAKE_PRESETS,
  isValidStake,
  matchErrorMessage,
  potForStake,
} from '@/lib/online/match';
import type { RoomSummary } from '@/lib/online/rooms';
import type { Tournament } from '@/lib/online/tournaments';
import {
  inRatingBand,
  pickOpponent,
  ratingBand,
  rosterForRegion,
  type RatingPlayer,
} from '@/lib/rooms/matchmaking';
import {
  getRegion,
  onlineForRegion,
  regionForRoomId,
  type CountryCode,
} from '@/lib/rooms/regions';
import { cn } from '@/lib/utils';

interface DisplayRoom {
  id: string;
  name: string;
  players: number;
  capacity: number;
  featured?: boolean;
}

const FALLBACK_ROOMS: readonly DisplayRoom[] = [
  { id: 'angola', name: 'Angola', players: 47, capacity: 50, featured: true },
  { id: 'luanda', name: 'Luanda', players: 32, capacity: 50 },
  { id: 'benguela', name: 'Benguela', players: 18, capacity: 40 },
  { id: 'huambo', name: 'Huambo', players: 12, capacity: 30 },
  { id: 'cabinda', name: 'Cabinda', players: 8, capacity: 20 },
  { id: 'portugal', name: 'Portugal', players: 24, capacity: 40 },
  { id: 'brasil', name: 'Brasil', players: 38, capacity: 60 },
  { id: 'africa', name: 'África', players: 41, capacity: 60 },
  { id: 'europa', name: 'Europa', players: 27, capacity: 50 },
  { id: 'america', name: 'América', players: 22, capacity: 40 },
  { id: 'caboverde', name: 'Cabo Verde', players: 9, capacity: 20 },
  { id: 'global', name: 'Global', players: 64, capacity: 100 },
];

const NEON_GREEN = '#2DFF7E';

function toDisplayRoom(r: RoomSummary): DisplayRoom {
  const matched = regionForRoomId(r.id);
  return {
    id: r.id,
    name: r.name,
    players: matched?.basePlayers ?? 0,
    capacity: r.capacity,
    featured: r.isFeatured,
  };
}

function statusLabel(status: Tournament['status']): string {
  switch (status) {
    case 'open':
      return 'Aberta';
    case 'in_progress':
      return 'Em curso';
    case 'completed':
      return 'Concluída';
    case 'cancelled':
      return 'Cancelada';
  }
}

function roomStatus(pct: number): { label: string; color: string } {
  if (pct >= 100) return { label: 'Lotada', color: 'var(--p2)' };
  if (pct >= 75) return { label: 'Quase cheia', color: 'var(--orange)' };
  if (pct >= 40) return { label: 'A jogar', color: NEON_GREEN };
  return { label: 'Disponível', color: 'var(--p1)' };
}

function MiniChip({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13.5px] font-semibold"
      style={{
        borderColor: `color-mix(in srgb, ${color} 40%, transparent)`,
        backgroundColor: `color-mix(in srgb, ${color} 8%, transparent)`,
        color,
      }}
    >
      {children}
    </span>
  );
}

function Panel({
  children,
  glow,
  className,
}: {
  children: ReactNode;
  glow?: 'p1' | 'gold';
  className?: string;
}) {
  return (
    <NeonFrame
      cut={12}
      pad={0}
      borderColor={glow ? `var(--${glow})` : 'var(--neon-quiet)'}
      glowColor={glow ? `var(--${glow})` : NEON_GREEN}
      glow={Boolean(glow)}
      className="w-full max-w-full"
      contentClassName={cn('space-y-5 p-5', className)}
    >
      {children}
    </NeonFrame>
  );
}

function SectionHeader({ title, count }: { title: string; count: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="h-[17px] w-[3px] rounded-sm bg-[#2DFF7E]" />
        <h3 className="font-display text-[15.75px] font-semibold tracking-wide">{title}</h3>
      </div>
      <span className="rounded-full border border-[rgba(45,255,120,0.35)] bg-[rgba(45,255,120,0.06)] px-3 py-1 text-[13.5px] font-semibold text-[#2DFF7E]">
        {count}
      </span>
    </div>
  );
}

export function RoomRegionScreen() {
  const navigate = useApp((s) => s.navigate);
  const regionId = useApp((s) => s.regionId);
  const region = getRegion(regionId ?? undefined);

  const [ageEntry, setAgeEntry] = useState<{ room: DisplayRoom; stake: number } | null>(null);
  const [opponentOffset, setOpponentOffset] = useState(0);
  const [selectedOpponentId, setSelectedOpponentId] = useState<string | null>(null);
  const [selectedStake, setSelectedStake] = useState<number>(MIN_STAKE);

  const onlineEnabled = useOnline((s) => s.enabled);
  const dbRooms = useOnline((s) => s.rooms);
  const loadRooms = useOnline((s) => s.loadRooms);
  const realPlayers = useOnline((s) => s.players);
  const enterRoom = useOnline((s) => s.enterRoom);
  const leaveRoom = useOnline((s) => s.leaveRoom);
  const tournaments = useOnlineTournaments((s) => s.list);
  const loadTournaments = useOnlineTournaments((s) => s.load);
  const tournamentsEnabled = useOnlineTournaments((s) => s.enabled);

  const user = useAuth((s) => s.user);
  const isAdult = useAge((s) => s.isAdult);
  const loadAge = useAge((s) => s.load);
  const coins = useProfile((s) => s.coins);
  const myElo = useProfile((s) => s.elo);
  const joinQueue = useMatch((s) => s.joinQueue);
  const { blocked, checking } = useFundsGate();

  useEffect(() => {
    if (!onlineEnabled) return;
    void loadRooms();
    if (tournamentsEnabled) void loadTournaments();
  }, [onlineEnabled, loadRooms, loadTournaments, tournamentsEnabled]);

  useEffect(() => {
    if (onlineEnabled && user) void loadAge();
  }, [onlineEnabled, user, loadAge]);

  const rooms = useMemo<DisplayRoom[]>(() => {
    const source = dbRooms.length > 0 ? dbRooms.map(toDisplayRoom) : [...FALLBACK_ROOMS];
    const matched = source.filter((r) => region?.roomIds.includes(r.id));
    if (matched.length > 0) return matched;
    return source.filter((r) => r.id === 'global');
  }, [dbRooms, region]);

  const activeRoomId = useMemo(
    () => (rooms.find((r) => r.featured) ?? rooms[0])?.id ?? null,
    [rooms],
  );

  useEffect(() => {
    if (!onlineEnabled || !user || !activeRoomId || blocked) return;
    void enterRoom(activeRoomId);
    return () => leaveRoom();
  }, [activeRoomId, enterRoom, leaveRoom, onlineEnabled, user, blocked]);

  const roster = useMemo<RatingPlayer[]>(
    () => rosterForRegion(region?.id ?? 'global', realPlayers, myElo, 8),
    [region?.id, realPlayers, myElo],
  );

  const suggestedOpponent = useMemo(
    () => pickOpponent(roster, myElo, opponentOffset),
    [roster, myElo, opponentOffset],
  );

  const eligibleCount = useMemo(
    () => roster.filter((p) => inRatingBand(p, myElo)).length,
    [roster, myElo],
  );

  const selectedOpponent = useMemo(
    () => roster.find((p) => p.userId === selectedOpponentId) ?? suggestedOpponent,
    [roster, selectedOpponentId, suggestedOpponent],
  );

  const regionTournaments = useMemo(() => {
    if (!region) return [];
    return tournaments.filter((t) => region.roomIds.includes(t.roomId) || t.roomId === 'global');
  }, [region, tournaments]);

  if (!region) {
    return (
      <div className="animate-slide-up pb-6">
        <NeonFrame
          cut={14}
          pad={0}
          borderColor="var(--p2)"
          contentClassName="flex flex-col items-center gap-4 p-5 text-center"
        >
          <h3 className="font-display text-[15.75px] font-semibold">Região indisponível</h3>
          <p className="text-[15.75px] text-muted-foreground">
            Essa região não existe no globo. Volta e escolhe outro marcador.
          </p>
          <GameButton variant="gold" className="h-12 w-full" onClick={() => navigate('rooms')}>
            Voltar às salas
          </GameButton>
        </NeonFrame>
      </div>
    );
  }

  if (blocked && !checking) return <InsufficientFundsPanel coins={coins} />;

  const proceedPlay = async (room: DisplayRoom, stake: number) => {
    if (!isValidStake(stake)) {
      toast.error('Aposta inválida', {
        description: `Escolhe uma aposta de pelo menos ${MIN_STAKE} KZ.`,
      });
      return;
    }
    if (!isAdult) {
      setAgeEntry({ room, stake });
      return;
    }
    if (coins < stake) {
      toast.error('Moedas insuficientes', {
        description: `Precisas de ${stake} KZ para apostar nesta sala.`,
      });
      return;
    }
    // Só navega para a fila depois de o servidor confirmar a entrada.
    await joinQueue(room.id, stake);
    const queueError = useMatch.getState().error;
    if (queueError) {
      toast.error('Não foi possível entrar na fila', {
        description: matchErrorMessage(queueError),
      });
      return;
    }
    navigate('match');
  };

  const handlePlay = (room: DisplayRoom) => {
    if (!onlineEnabled) {
      navigate('offline-select');
      return;
    }
    if (!user) {
      navigate('auth');
      return;
    }
    void proceedPlay(room, selectedStake);
  };

  return (
    <div className="space-y-8 animate-slide-up pb-6">
      <NeonFrame
        cut={16}
        pad={0}
        borderColor="var(--gold)"
        glowColor={NEON_GREEN}
        glow
        contentClassName="space-y-6 p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2DFF7E]" />
            <span className="font-display text-[13.5px] font-bold tracking-[2px] text-[#2DFF7E]">
              SALA REGIONAL
            </span>
          </div>
          <MiniChip color={NEON_GREEN}>
            <Radio size={11} color={NEON_GREEN} />
            AO VIVO
          </MiniChip>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-xl border border-[rgba(255,213,74,0.45)]">
            <CountryArt code={region.country} size={54} rounded={12} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-2xl tracking-wide">{region.name}</h2>
            <p className="truncate text-[13.5px] text-muted-foreground">
              Salas e torneios da região
            </p>
          </div>
        </div>

        <div className="h-px bg-[rgba(255,213,74,0.22)]" />

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex items-center gap-2">
            <Users size={14} className="text-muted-foreground" />
            <span className="text-[15.75px] font-bold">{onlineForRegion(region)}</span>
            <span className="text-[13.5px] text-muted-foreground">online agora</span>
          </div>
          <span className="h-3.5 w-px bg-[rgba(255,213,74,0.22)]" />
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-muted-foreground" />
            <span className="text-[13.5px] text-muted-foreground">
              {`${region.roomIds.length} salas ligadas`}
            </span>
          </div>
        </div>
      </NeonFrame>

      <OnlineRoster
        roster={roster}
        myElo={myElo}
        selected={selectedOpponent}
        eligibleCount={eligibleCount}
        onSelect={(userId) => setSelectedOpponentId(userId)}
        onReroll={() => {
          setSelectedOpponentId(null);
          setOpponentOffset((value) => value + 1);
        }}
      />

      <Panel>
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-[13.5px] font-bold tracking-[2px] text-[#2DFF7E]">
            APOSTA
          </span>
          <span className="text-[13.5px] text-gold">{`Prémio ${potForStake(selectedStake)} KZ`}</span>
        </div>

        <div className="flex gap-3">
          {STAKE_PRESETS.map((preset) => {
            const active = preset === selectedStake;
            return (
              <button
                key={preset}
                type="button"
                aria-pressed={active}
                aria-label={`Apostar ${preset} KZ`}
                onClick={() => setSelectedStake(preset)}
                className={cn(
                  'flex h-11 min-w-0 flex-1 items-center justify-center rounded-lg border text-[15.75px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70',
                  active
                    ? 'border-gold bg-gold/15 text-gold'
                    : 'border-border bg-surface-2/70 text-muted-foreground',
                )}
              >
                {`${preset} KZ`}
              </button>
            );
          })}
        </div>

        <p className="text-[13.5px] text-muted-foreground">
          Emparelhamento por aposta exata: só jogas com quem escolher o mesmo valor.
        </p>
      </Panel>

      <section className="space-y-5 pt-2">
        <SectionHeader title="Salas" count={`${rooms.length} disponíveis`} />
        {rooms.map((room) => (
          <RoomRow
            key={room.id}
            room={room}
            country={region.country}
            stake={selectedStake}
            onPlay={() => handlePlay(room)}
          />
        ))}
      </section>

      <section className="space-y-5 pt-2">
        <SectionHeader title="Torneios" count={`${regionTournaments.length + 1} eventos`} />

        {regionTournaments.map((tournament) => (
          <Panel key={tournament.id}>
            <div className="flex items-start gap-4">
              <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-[rgba(255,213,74,0.4)] bg-[rgba(255,213,74,0.12)]">
                <Trophy size={22} className="text-gold" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="truncate text-[15.75px] font-bold">{tournament.name}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <MiniChip
                    color={tournament.status === 'open' ? NEON_GREEN : 'var(--muted-foreground)'}
                  >
                    <span
                      className={
                        tournament.status === 'open' ? 'text-[#2DFF7E]' : 'text-muted-foreground'
                      }
                    >
                      {statusLabel(tournament.status)}
                    </span>
                  </MiniChip>
                  <MiniChip color="var(--muted-foreground)">
                    <Users size={11} className="text-muted-foreground" />
                    <span className="text-muted-foreground">{tournament.maxPlayers} jogadores</span>
                  </MiniChip>
                </div>
              </div>
            </div>

            <div className="h-px bg-[rgba(255,213,74,0.2)]" />

            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[13.5px] text-muted-foreground">Prémio</p>
                <p className="text-[15.75px] font-bold text-gold">{tournament.prize} KZ</p>
              </div>
              <div className="text-right">
                <p className="text-[13.5px] text-muted-foreground">Inscrição</p>
                <p className="text-[15.75px] font-semibold">{tournament.entryFee} KZ</p>
              </div>
            </div>

            <GameButton
              variant="outline"
              className="h-10 w-full text-[13.5px]"
              aria-label={`Abrir torneio ${tournament.name}`}
              onClick={() => navigate('tournament')}
            >
              Ver torneio
            </GameButton>
          </Panel>
        ))}

        <Panel>
          <div className="flex items-center gap-4">
            <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-[rgba(45,255,120,0.35)] bg-[rgba(45,255,120,0.12)]">
              <Zap size={22} className="text-p1" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15.75px] font-bold">Torneio Semanal</p>
              <p className="text-[13.5px] text-muted-foreground">Chave de 8 jogadores · sem taxa</p>
            </div>
            <MiniChip color={NEON_GREEN}>GRÁTIS</MiniChip>
          </div>
          <GameButton
            variant="p1"
            className="h-10 w-full text-[13.5px]"
            aria-label="Abrir Torneio Semanal"
            onClick={() => navigate('tournament')}
          >
            Participar
          </GameButton>
        </Panel>
      </section>

      <AgeGateDialog
        open={ageEntry !== null}
        onOpenChange={(open) => {
          if (!open) setAgeEntry(null);
        }}
        onVerified={() => {
          const entry = ageEntry;
          setAgeEntry(null);
          if (entry) void proceedPlay(entry.room, entry.stake);
        }}
      />
    </div>
  );
}

function OnlineRoster({
  roster,
  myElo,
  selected,
  eligibleCount,
  onSelect,
  onReroll,
}: {
  roster: readonly RatingPlayer[];
  myElo: number;
  selected: RatingPlayer | null;
  eligibleCount: number;
  onSelect: (userId: string) => void;
  onReroll: () => void;
}) {
  const band = ratingBand(myElo);

  return (
    <Panel glow={selected ? 'p1' : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2DFF7E]" />
          <span className="font-display text-[13.5px] font-bold tracking-[2px] text-[#2DFF7E]">
            JOGADORES ONLINE
          </span>
        </div>
        <MiniChip color={NEON_GREEN}>
          {`${eligibleCount} na faixa · ${band.min}-${band.max} Elo`}
        </MiniChip>
      </div>

      {roster.length === 0 ? (
        <p className="py-3 text-center text-[13.5px] text-muted-foreground">
          Ninguém na sala agora. Sê o primeiro!
        </p>
      ) : (
        <div className="space-y-3">
          {roster.map((player) => (
            <PlayerCard
              key={player.userId}
              player={player}
              eligible={inRatingBand(player, myElo)}
              selected={selected?.userId === player.userId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}

      <div className="h-px bg-[rgba(255,213,74,0.2)]" />

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[13.5px] text-muted-foreground">
            <Swords size={12} className="text-[#2DFF7E]" />
            Adversário escolhido
          </p>
          <p
            className={cn(
              'truncate text-[15.75px] font-bold',
              selected ? 'text-[#2DFF7E]' : 'text-muted-foreground',
            )}
          >
            {selected ? `${selected.name} · ${selected.elo} Elo` : 'Sem adversário nesta faixa'}
          </p>
        </div>
        <GameButton
          variant="outline"
          className="h-9 px-4 text-[13.5px]"
          disabled={eligibleCount < 2}
          aria-label="Escolher outro adversário"
          onClick={onReroll}
        >
          Escolher
        </GameButton>
      </div>

      <p className="text-[13.5px] text-muted-foreground">
        Toca num jogador da tua faixa para o escolher. O servidor confirma o adversário final ao
        entrares na sala.
      </p>
    </Panel>
  );
}

function PlayerCard({
  player,
  eligible,
  selected,
  onSelect,
}: {
  player: RatingPlayer;
  eligible: boolean;
  selected: boolean;
  onSelect: (userId: string) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${player.name}, nível ${player.level}, ${player.elo} Elo${eligible ? '' : ', fora da faixa'}`}
      disabled={!eligible}
      onClick={() => onSelect(player.userId)}
      className={cn(
        'flex min-h-[68px] w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors',
        selected
          ? 'border-2 border-[#2DFF7E] bg-[rgba(45,255,120,0.12)]'
          : eligible
            ? 'border-[rgba(45,255,120,0.35)] bg-surface/75'
            : 'border-border opacity-45',
      )}
    >
      <LevelAvatar name={player.name} level={player.level} size="sm" online />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-[15.75px] font-bold">{player.name}</p>
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[13.5px] text-muted-foreground">{`Nv ${player.level}`}</span>
          <span className="h-[3px] w-[3px] rounded-full bg-border" />
          <span
            className={cn(
              'truncate text-[13.5px] font-semibold',
              eligible ? 'text-[#2DFF7E]' : 'text-muted-foreground',
            )}
          >
            {`${player.elo} Elo`}
          </span>
        </div>
      </div>
      {selected && <Check size={14} className="text-[#2DFF7E]" />}
    </button>
  );
}

function RoomRow({
  room,
  country,
  stake,
  onPlay,
}: {
  room: DisplayRoom;
  country: CountryCode;
  stake: number;
  onPlay: () => void;
}) {
  const pct = Math.min(100, Math.round((room.players / room.capacity) * 100));
  const full = room.players >= room.capacity;
  const status = roomStatus(pct);

  return (
    <Panel glow={room.featured ? 'gold' : undefined} className="space-y-5">
      <div className="flex items-center gap-4">
        <div
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border',
            room.featured ? 'border-[rgba(255,213,74,0.45)]' : 'border-[rgba(45,255,120,0.35)]',
          )}
        >
          <CountryArt code={country} size={44} rounded={10} />
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 flex-1 truncate text-[15.75px] font-bold">{room.name}</p>
            {room.featured && (
              <MiniChip color="var(--gold)">
                <Crown size={11} className="text-gold" />
                DESTAQUE
              </MiniChip>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <MiniChip color={status.color}>
              <Users size={11} />
              {`${room.players}/${room.capacity}`}
            </MiniChip>
            <MiniChip color={stake === 0 ? 'var(--muted-foreground)' : 'var(--gold)'}>
              <Coins size={11} />
              {stake === 0 ? 'Grátis' : `${stake} KZ`}
            </MiniChip>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <p className="font-display text-[20.25px] font-bold" style={{ color: status.color }}>
            {`${pct}%`}
          </p>
          <p className="truncate text-[13.5px] text-muted-foreground">{status.label}</p>
        </div>
      </div>

      <div className="h-[5px] w-full overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: status.color }}
        />
      </div>

      <GameButton
        variant={room.featured ? 'gold' : 'p1'}
        className="h-11 w-full text-[15.75px]"
        disabled={full}
        aria-label={`Jogar agora em ${room.name}`}
        onClick={onPlay}
      >
        {full ? 'Sala lotada' : `Jogar agora · ${stake} KZ`}
      </GameButton>
    </Panel>
  );
}
