/**
 * GlobeMap (native) — fallback sem WebView.
 *
 * O SVG interativo depende de JS/DOM (indisponível no RN sem WebView). Para
 * manter compatibilidade em plataformas onde WebView não está disponível, usamos
 * o frame frontal estático e uma grelha de marcadores tocáveis posicionados pela
 * mesma projeção do globo.
 */
import { Image } from 'expo-image';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { onlineForRegion, regionTier, REGIONS, type RoomRegion } from '@/lib/rooms/regions';
import { isSupabaseConfigured } from '@/lib/supabase';
import { typography } from '@/theme';

const DEG = Math.PI / 180;
const START_LON = 11.18;
const VIEW_LAT = 17.37;
const SPHERE_RATIO = 168 / 400;

const PIN_COLORS = {
  high: '#ff3b3b',
  medium: '#39ff14',
  low: '#e8f0f4',
} as const;

export interface GlobeMapProps {
  onSelect: (regionId: string) => void;
  size?: number;
  onlineByRegion?: Record<string, number>;
}

function projectPin(region: RoomRegion, size: number) {
  const lat = region.lat * DEG;
  const lon = region.lon * DEG;
  const viewLon = START_LON * DEG;
  const viewLat = VIEW_LAT * DEG;

  const vx = Math.cos(lat) * Math.cos(lon);
  const vy = Math.cos(lat) * Math.sin(lon);
  const vz = Math.sin(lat);

  const ax = -Math.sin(viewLon);
  const ay = Math.cos(viewLon);
  const nx = -Math.sin(viewLat) * Math.cos(viewLon);
  const ny = -Math.sin(viewLat) * Math.sin(viewLon);
  const nz = Math.cos(viewLat);
  const fx = Math.cos(viewLat) * Math.cos(viewLon);
  const fy = Math.cos(viewLat) * Math.sin(viewLon);
  const fz = Math.sin(viewLat);

  const a = vx * ax + vy * ay;
  const b = vx * nx + vy * ny + vz * nz;
  const z = vx * fx + vy * fy + vz * fz;

  const center = size / 2;
  const radius = size * SPHERE_RATIO;
  return { x: center + radius * a, y: center - radius * b, z };
}

export function GlobeMap({ onSelect, size, onlineByRegion }: GlobeMapProps) {
  const { width } = useWindowDimensions();
  const globeSize = Math.max(220, Math.min(size ?? width - 24, width - 24, 560));
  const pinScale = Math.max(0.72, Math.min(1, globeSize / 360));

  const pins = REGIONS.map((region) => {
    // Com backend: só presença real (`onlineByRegion`); sem → 0 (não inventa).
    // Offline: fonte simulada `basePlayers`.
    const count = onlineByRegion
      ? (onlineByRegion[region.id] ?? 0)
      : onlineForRegion(region, null, !isSupabaseConfigured);
    return { region, count, pos: projectPin(region, globeSize) };
  }).filter((p) => p.pos.z > 0.02);

  return (
    <View style={{ width: globeSize, height: globeSize, alignSelf: 'center', position: 'relative' }}>
      <Image
        source={require('@/assets/images/globe-front.webp')}
        style={{ width: globeSize, height: globeSize, backgroundColor: 'transparent' }}
        contentFit="contain"
      />
      {pins.map(({ region, count, pos }) => {
        const color = PIN_COLORS[regionTier(count)];
        return (
          <Pressable
            key={region.id}
            accessibilityRole="button"
            accessibilityLabel={`${region.name}, ${count} jogadores online`}
            onPress={() => onSelect(region.id)}
            hitSlop={8}
            style={{
              position: 'absolute',
              left: pos.x - 22 * pinScale,
              top: pos.y - 22 * pinScale,
              width: 44 * pinScale,
              height: 44 * pinScale,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                position: 'absolute',
                width: 26 * pinScale,
                height: 26 * pinScale,
                borderRadius: 13 * pinScale,
                borderWidth: 1,
                borderColor: color,
                opacity: 0.55,
              }}
            />
            <View
              style={{
                width: 14 * pinScale,
                height: 14 * pinScale,
                borderRadius: 7 * pinScale,
                backgroundColor: color,
                borderWidth: 2,
                borderColor: '#ffffff',
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: -8 * pinScale,
                minWidth: 26 * pinScale,
                height: 17 * pinScale,
                paddingHorizontal: 4 * pinScale,
                borderRadius: 9 * pinScale,
                backgroundColor: '#021a07',
                borderWidth: 1,
                borderColor: '#ffd51f',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: '#ffe45c', fontSize: Math.max(8, 10 * pinScale), fontWeight: '700', fontFamily: typography.fontFamily.body }}>
                {count}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
