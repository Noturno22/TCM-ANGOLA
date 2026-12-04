/**
 * Salas — globo centrado com marcadores de jogadores online.
 *
 * O catálogo de salas passou para a sala da região (`rooms/[region]`): aqui só
 * ficam o globo e informações curtas. Tocar num marcador abre a sala do país ou
 * província correspondente com as suas salas e torneios.
 */
import { MapPin, MousePointer2, Radio, Users } from 'lucide-react-native';
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { NeonFrame } from '@/components/game/NeonFrame';
import { GlobeMap } from '@/components/rooms/GlobeMap';
import { InsufficientFundsPanel } from '@/components/rooms/InsufficientFundsPanel';
import { TiraScreen, TiraText, alpha } from '@/components/tira';
import { REGIONS, totalOnline } from '@/lib/rooms/regions';
import { useT } from '@/lib/i18n/hook';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useFundsGate } from '@/hooks/use-funds-gate';
import { useOnlineRooms } from '@/store/onlineRooms';
import { colors, radii, spacing, typography } from '@/theme';

const NEON_GREEN = '#2DFF7E';
const NEON_DIM = 'rgba(45, 255, 120, 0.35)';

/**
 * Total online honesto: com Supabase, só contagens reais (0 até haver
 * presença medida); sem backend, a fonte simulada do globo (offline).
 */
function honestTotalOnline(): number {
  return totalOnline(undefined, !isSupabaseConfigured);
}

function Stat({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: radii.lg,
          backgroundColor: alpha(NEON_GREEN, 0.08),
          borderWidth: 1,
          borderColor: NEON_DIM,
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </View>
      <View style={{ gap: 1, flex: 1, minWidth: 0 }}>
        <TiraText size="sm" weight="bold" numberOfLines={1}>{value}</TiraText>
        <TiraText size="xs" variant="muted" numberOfLines={1}>{label}</TiraText>
      </View>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: spacing[3],
        paddingVertical: 6,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: alpha(color, 0.35),
        backgroundColor: alpha(color, 0.08),
      }}
    >
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
      <TiraText size="xs" weight="semibold" style={{ color }}>
        {label}
      </TiraText>
    </View>
  );
}

export default function RoomsScreen() {
  const { t } = useT();
  const loadRooms = useOnlineRooms((s) => s.loadRooms);
  const { coins, blocked, checking } = useFundsGate();

  useEffect(() => {
    if (isSupabaseConfigured && !blocked) void loadRooms();
  }, [loadRooms, blocked]);

  if (blocked && !checking) {
    return (
      <TiraScreen
        showAppHeader={false}
        style={{ paddingHorizontal: 0, gap: spacing[6] }}
      >
        <View style={{ width: '100%', paddingHorizontal: spacing[4] }}>
          <InsufficientFundsPanel coins={coins} />
        </View>
      </TiraScreen>
    );
  }

  return (
    <TiraScreen
      showAppHeader={false}
      style={{ paddingHorizontal: 0, gap: spacing[6] }}
    >
      <View style={{ width: '100%', paddingHorizontal: spacing[4] }}>
        <NeonFrame cut={12} borderColor={NEON_DIM} contentStyle={{ padding: spacing[5] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], flexWrap: 'wrap', rowGap: spacing[2] }}>
            <Stat icon={<MapPin size={15} color={NEON_GREEN} />} value={`${REGIONS.length}`} label="regiões" />
            <View style={{ width: 1, height: 28, backgroundColor: NEON_DIM, flexShrink: 0 }} />
            <Stat icon={<Users size={15} color={colors.gold} />} value={`${honestTotalOnline()}`} label={t('rooms.online')} />
            <View style={{ width: 1, height: 28, backgroundColor: NEON_DIM, flexShrink: 0 }} />
            <View style={{ flexShrink: 0, marginLeft: 'auto', alignItems: 'center', gap: 3 }}>
              <Radio size={15} color={NEON_GREEN} />
              <TiraText
                size="xs"
                weight="bold"
                style={{ color: NEON_GREEN, fontFamily: typography.fontFamily.display, letterSpacing: 1 }}
              >
                LIVE
              </TiraText>
            </View>
          </View>
        </NeonFrame>
      </View>

      <View style={{ width: '100%', alignItems: 'center' }}>
        <GlobeMap
          onSelect={(regionId) =>
            router.push({ pathname: '/rooms/[region]', params: { region: regionId } })
          }
        />
      </View>

      <View style={{ width: '100%', paddingHorizontal: spacing[4], gap: spacing[4] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[3], flexWrap: 'wrap' }}>
          <LegendItem color="#ff3b3b" label="30+" />
          <LegendItem color={NEON_GREEN} label="12+" />
          <LegendItem color="#e8f0f4" label="<12" />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[2] }}>
          <MousePointer2 size={12} color={colors.textMuted} />
          <TiraText size="xs" variant="muted" align="center">
            {`${REGIONS.length} regiões · toca num marcador para abrir a sala`}
          </TiraText>
        </View>

        {!isSupabaseConfigured ? (
          <NeonFrame cut={10} borderColor={alpha(colors.gold, 0.5)} contentStyle={{ padding: spacing[3] }}>
            <TiraText size="xs" variant="gold" align="center">
              {`${t('rooms.soon')} ${t('rooms.soon.desc')}`}
            </TiraText>
          </NeonFrame>
        ) : null}
      </View>
    </TiraScreen>
  );
}
