/**
 * Sala da região — aberta ao tocar num marcador do globo.
 *
 * Fluxo simplificado: 1 aposta → 1 botão "Jogar" → espera com explicação
 * (emparelhamento por stake exato). Sem escolha manual de adversário — o
 * servidor casa apenas por sala + aposta. Presença e contagens só quando
 * há dados reais (senão não se inventam números).
 */
import { Crown, MapPin, Radio, Trophy, Users } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { NeonFrame } from '@/components/game/NeonFrame';
import { CountryArt } from '@/components/rooms/CountryArt';
import {
  TiraButton,
  TiraCard,
  TiraHeading,
  TiraScreen,
  TiraText,
  alpha,
} from '@/components/tira';
import { AgeGateSheet } from '@/components/tira/AgeGateSheet';
import { InsufficientFundsPanel } from '@/components/rooms/InsufficientFundsPanel';
import {
  MIN_STAKE,
  STAKE_PRESETS,
  isValidStake,
  matchErrorMessage,
  potForStake,
} from '@/lib/online/match';
import type { RoomSummary } from '@/lib/online/rooms';
import type { Tournament } from '@/lib/online/tournaments';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getRegion } from '@/lib/rooms/regions';
import { useAge } from '@/store/age';
import { useAuth } from '@/store/auth';
import { useFundsGate } from '@/hooks/use-funds-gate';
import { useMatch } from '@/store/match';
import { useOnlineRooms } from '@/store/onlineRooms';
import { useOnlineTournaments } from '@/store/onlineTournaments';
import { colors, radii, spacing, typography } from '@/theme';

interface DisplayRoom {
  id: string;
  name: string;
  capacity: number;
  featured?: boolean;
}

const NEON_GREEN = '#2DFF7E';
const NEON_DIM = 'rgba(45, 255, 120, 0.35)';

function toDisplayRoom(r: RoomSummary): DisplayRoom {
  return {
    id: r.id,
    name: r.name,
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

function MiniChip({ children, color }: { children: ReactNode; color: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[2],
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: alpha(color, 0.4),
        backgroundColor: alpha(color, 0.08),
      }}
    >
      {children}
    </View>
  );
}

function SectionHeader({ title, count }: { title: string; count: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
        <View style={{ width: 3, height: 17, borderRadius: 2, backgroundColor: NEON_GREEN }} />
        <TiraHeading level="h3">{title}</TiraHeading>
      </View>
      <View
        style={{
          paddingHorizontal: spacing[3],
          paddingVertical: 5,
          borderRadius: radii.pill,
          borderWidth: 1,
          borderColor: NEON_DIM,
          backgroundColor: alpha(NEON_GREEN, 0.06),
        }}
      >
        <TiraText size="xs" weight="semibold" style={{ color: NEON_GREEN }}>
          {count}
        </TiraText>
      </View>
    </View>
  );
}

export default function RegionRoomScreen() {
  const { region: regionParam } = useLocalSearchParams<{ region: string }>();
  const region = getRegion(regionParam);

  const [ageEntry, setAgeEntry] = useState<{ roomId: string; stake: number } | null>(null);
  const [selectedStake, setSelectedStake] = useState<number>(MIN_STAKE);

  const dbRooms = useOnlineRooms((s) => s.rooms);
  const loadRooms = useOnlineRooms((s) => s.loadRooms);
  const realPlayers = useOnlineRooms((s) => s.players);
  const enterRoom = useOnlineRooms((s) => s.enterRoom);
  const leaveRoom = useOnlineRooms((s) => s.leaveRoom);
  const tournaments = useOnlineTournaments((s) => s.list);
  const loadTournaments = useOnlineTournaments((s) => s.load);
  const tournamentsEnabled = useOnlineTournaments((s) => s.enabled);

  const user = useAuth((s) => s.user);
  const ageKnown = useAge((s) => s.ageKnown);
  const isAdult = useAge((s) => s.isAdult);
  const joinQueue = useMatch((s) => s.joinQueue);
  const { coins, blocked, checking } = useFundsGate();

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void loadRooms();
    if (tournamentsEnabled) void loadTournaments();
  }, [loadRooms, loadTournaments, tournamentsEnabled]);

  const rooms = useMemo<DisplayRoom[]>(() => {
    if (dbRooms.length === 0) return [];
    const matched = dbRooms
      .map(toDisplayRoom)
      .filter((r) => region?.roomIds.includes(r.id));
    if (matched.length > 0) return matched;
    return dbRooms.map(toDisplayRoom).filter((r) => r.id === 'global');
  }, [dbRooms, region]);

  const activeRoomId = useMemo(
    () => (rooms.find((r) => r.featured) ?? rooms[0])?.id ?? null,
    [rooms],
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !user || !activeRoomId || blocked) return;
    void enterRoom(activeRoomId);
    return () => leaveRoom();
  }, [activeRoomId, enterRoom, leaveRoom, user, blocked]);

  const regionTournaments = useMemo(() => {
    if (!region) return [];
    return tournaments.filter(
      (t) => region.roomIds.includes(t.roomId) || t.roomId === 'global',
    );
  }, [region, tournaments]);

  if (!region) {
    return (
      <TiraScreen title="Região indisponível" showBack chrome={false}>
        <NeonFrame cut={14} borderColor={colors.p2} contentStyle={{ padding: spacing[5] }}>
          <View style={{ gap: spacing[4], alignItems: 'center' }}>
            <TiraHeading level="h3">Região indisponível</TiraHeading>
            <TiraText size="sm" variant="muted" align="center">
              Essa região não existe no globo. Volta e escolhe outro marcador.
            </TiraText>
            <TiraButton variant="gold" onPress={() => router.replace('/rooms')}>
              Voltar às salas
            </TiraButton>
          </View>
        </NeonFrame>
      </TiraScreen>
    );
  }

  if (blocked && !checking) {
    return (
      <TiraScreen
        title={`${region.flag} ${region.name}`}
        subtitle="Jogar na região"
        showBack
        chrome={false}
        style={{ gap: spacing[8] }}
      >
        <InsufficientFundsPanel coins={coins} />
      </TiraScreen>
    );
  }

  const proceedPlay = async (roomId: string, stake: number) => {
    if (!isValidStake(stake)) {
      Alert.alert('Aposta inválida', `Escolhe uma aposta de pelo menos ${MIN_STAKE} KZ.`);
      return;
    }

    // Idade conhecida e negativa → sheet antes de gastar chamadas.
    if (ageKnown && !isAdult) {
      setAgeEntry({ roomId, stake });
      return;
    }

    const ok = await joinQueue(roomId, stake);
    if (!ok) {
      const err = useMatch.getState().error;
      // Servidor recusou por idade (ex.: gate ainda não confirmado).
      if (err === 'age_restricted') {
        setAgeEntry({ roomId, stake });
        return;
      }
      Alert.alert('Não foi possível entrar', matchErrorMessage(err));
      return;
    }
    router.push('/match');
  };

  const handlePlay = () => {
    if (!isSupabaseConfigured) {
      Alert.alert('Modo online', 'As salas online ainda não estão disponíveis.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Jogar offline', onPress: () => router.push('/offline') },
      ]);
      return;
    }
    if (!user) {
      Alert.alert('Entrar para jogar', 'Precisas de sessão para jogar online.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Entrar', onPress: () => router.push('/auth') },
      ]);
      return;
    }
    if (!activeRoomId) {
      Alert.alert('Sala indisponível', 'Esta região ainda não tem sala ativa.');
      return;
    }
    void proceedPlay(activeRoomId, selectedStake);
  };

  const presenceCount = isSupabaseConfigured && user ? realPlayers.length : null;

  return (
    <TiraScreen
      title={`${region.flag} ${region.name}`}
      subtitle="Jogar na região"
      showBack
      chrome={false}
      style={{ gap: spacing[8] }}
    >
      <NeonFrame
        cut={16}
        borderColor={colors.gold}
        glowColor={NEON_GREEN}
        glow
        contentStyle={{ padding: spacing[6] }}
      >
        <View style={{ gap: spacing[6] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: NEON_GREEN }} />
              <TiraText
                size="xs"
                weight="bold"
                style={{ color: NEON_GREEN, fontFamily: typography.fontFamily.display, letterSpacing: 2 }}
              >
                SALA REGIONAL
              </TiraText>
            </View>
            <MiniChip color={NEON_GREEN}>
              <Radio size={11} color={NEON_GREEN} />
              <TiraText size="xs" weight="semibold" style={{ color: NEON_GREEN }}>
                AO VIVO
              </TiraText>
            </MiniChip>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
            <View
              style={{
                width: 58,
                height: 58,
                borderRadius: radii.xl,
                borderWidth: 1,
                borderColor: alpha(colors.gold, 0.45),
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CountryArt code={region.country} size={54} rounded={12} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <TiraHeading level="h2" numberOfLines={1}>
                {region.name}
              </TiraHeading>
              <TiraText size="xs" variant="muted" numberOfLines={1}>
                Escolhe a aposta e joga
              </TiraText>
            </View>
          </View>

          <View style={{ height: 1, backgroundColor: alpha(colors.gold, 0.22) }} />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[5] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
              <Users size={14} color={colors.textMuted} />
              {presenceCount !== null ? (
                <>
                  <TiraText size="sm" weight="bold">{presenceCount}</TiraText>
                  <TiraText size="xs" variant="muted">online nesta sala</TiraText>
                </>
              ) : (
                <TiraText size="xs" variant="muted">Presença ao vivo</TiraText>
              )}
            </View>
            <View style={{ width: 1, height: 14, backgroundColor: alpha(colors.gold, 0.22) }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
              <MapPin size={14} color={colors.textMuted} />
              <TiraText size="xs" variant="muted">
                {`${region.roomIds.length} salas ligadas`}
              </TiraText>
            </View>
          </View>
        </View>
      </NeonFrame>

      <TiraCard contentStyle={{ gap: spacing[5], padding: spacing[5] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TiraText
            size="xs"
            weight="bold"
            style={{ color: NEON_GREEN, fontFamily: typography.fontFamily.display, letterSpacing: 2 }}
          >
            APOSTA
          </TiraText>
          <TiraText size="xs" variant="gold">{`Prémio ${potForStake(selectedStake)} KZ`}</TiraText>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing[3] }}>
          {STAKE_PRESETS.map((preset) => {
            const active = preset === selectedStake;
            return (
              <Pressable
                key={preset}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Apostar ${preset} KZ`}
                onPress={() => setSelectedStake(preset)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 44,
                  minWidth: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: spacing[2],
                  borderRadius: radii.md,
                  borderWidth: 1,
                  borderColor: active ? alpha(colors.gold, 0.7) : colors.border,
                  backgroundColor: active
                    ? alpha(colors.gold, 0.14)
                    : alpha(colors.surfaceAlt, 0.7),
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <TiraText size="sm" weight="bold" variant={active ? 'gold' : 'muted'}>
                  {`${preset} KZ`}
                </TiraText>
              </Pressable>
            );
          })}
        </View>

        <TiraText size="xs" variant="muted">
          Emparelhamento global por aposta exata: só jogas com quem escolher o mesmo valor, em
          qualquer sala.
        </TiraText>

        <TiraButton
          variant="gold"
          size="lg"
          fullWidth
          disabled={!activeRoomId}
          onPress={handlePlay}
          accessibilityLabel={`Jogar com aposta de ${selectedStake} KZ`}
        >
          {`Jogar · ${selectedStake} KZ`}
        </TiraButton>
      </TiraCard>

      {rooms.length > 1 ? (
        <View style={{ gap: spacing[4], paddingTop: spacing[2] }}>
          <SectionHeader title="Salas" count={`${rooms.length} disponíveis`} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] }}>
            {rooms.map((room) => (
              <MiniChip
                key={room.id}
                color={room.id === activeRoomId ? colors.gold : NEON_GREEN}
              >
                {room.featured ? <Crown size={11} color={colors.gold} /> : null}
                <TiraText
                  size="xs"
                  weight="semibold"
                  style={{ color: room.id === activeRoomId ? colors.gold : NEON_GREEN }}
                >
                  {room.id === activeRoomId ? `${room.name} · ativa` : room.name}
                </TiraText>
              </MiniChip>
            ))}
          </View>
        </View>
      ) : null}

      {regionTournaments.length > 0 ? (
        <View style={{ gap: spacing[5], paddingTop: spacing[2] }}>
          <SectionHeader
            title="Torneios"
            count={`${regionTournaments.length} evento${regionTournaments.length === 1 ? '' : 's'}`}
          />

          {regionTournaments.map((tournament) => (
            <TiraCard
              key={tournament.id}
              contentStyle={{ gap: spacing[5], padding: spacing[5] }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing[4] }}>
                <View
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: radii.xl,
                    backgroundColor: alpha(colors.gold, 0.12),
                    borderWidth: 1,
                    borderColor: alpha(colors.gold, 0.4),
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trophy size={22} color={colors.gold} />
                </View>
                <View style={{ flex: 1, gap: spacing[2] }}>
                  <TiraText size="sm" weight="bold" numberOfLines={1}>
                    {tournament.name}
                  </TiraText>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], flexWrap: 'wrap' }}>
                    <MiniChip color={tournament.status === 'open' ? NEON_GREEN : colors.textMuted}>
                      <TiraText
                        size="xs"
                        weight="semibold"
                        style={{ color: tournament.status === 'open' ? NEON_GREEN : colors.textMuted }}
                      >
                        {statusLabel(tournament.status)}
                      </TiraText>
                    </MiniChip>
                    <MiniChip color={colors.textMuted}>
                      <Users size={11} color={colors.textMuted} />
                      <TiraText size="xs" variant="muted">{tournament.maxPlayers} jogadores</TiraText>
                    </MiniChip>
                  </View>
                </View>
              </View>

              <View style={{ height: 1, backgroundColor: alpha(colors.gold, 0.2) }} />

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ gap: 2 }}>
                  <TiraText size="xs" variant="muted">Prémio</TiraText>
                  <TiraText size="sm" weight="bold" style={{ color: colors.gold }}>
                    {tournament.prize} KZ
                  </TiraText>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <TiraText size="xs" variant="muted">Inscrição</TiraText>
                  <TiraText size="sm" weight="semibold">{tournament.entryFee} KZ</TiraText>
                </View>
              </View>

              <TiraButton
                variant="outline"
                size="sm"
                fullWidth
                onPress={() => router.push('/tournament')}
                accessibilityLabel={`Abrir torneio ${tournament.name}`}
              >
                Ver torneio
              </TiraButton>
            </TiraCard>
          ))}
        </View>
      ) : null}

      <AgeGateSheet
        visible={ageEntry !== null}
        onClose={() => setAgeEntry(null)}
        onVerified={() => {
          const entry = ageEntry;
          setAgeEntry(null);
          if (entry) void proceedPlay(entry.roomId, entry.stake);
        }}
      />
    </TiraScreen>
  );
}
