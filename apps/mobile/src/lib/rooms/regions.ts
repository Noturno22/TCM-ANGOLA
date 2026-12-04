/**
 * Regiões do globo da tela Salas — espelho dos marcadores de
 * `apps/mobile/assets/images/globe.svg` (MKS, linha 292: [lon, lat, players]).
 *
 * `basePlayers` é a fonte SIMULADA usada só quando não há Supabase
 * (modo offline). Com backend, a UI passa contagens reais de presença e
 * nunca deve cair nestes números.
 */
import type { CountryCode } from '@/components/rooms/CountryArt';

export type RegionTint = 'gold' | 'p1' | 'p2' | 'orange' | 'surfaceAlt';

export interface RoomRegion {
  id: string;
  name: string;
  flag: string;
  country: CountryCode;
  lon: number;
  lat: number;
  basePlayers: number;
  roomIds: string[];
  tint: RegionTint;
}

export const REGIONS: readonly RoomRegion[] = [
  { id: 'luanda', name: 'Luanda', flag: '🇦🇴', country: 'AO', lon: 13.2, lat: -8.8, basePlayers: 47, roomIds: ['luanda', 'angola'], tint: 'gold' },
  { id: 'benguela', name: 'Benguela', flag: '🇦🇴', country: 'AO', lon: 13.4, lat: -12.6, basePlayers: 18, roomIds: ['benguela'], tint: 'p1' },
  { id: 'huambo', name: 'Huambo', flag: '🇦🇴', country: 'AO', lon: 15.7, lat: -12.8, basePlayers: 12, roomIds: ['huambo'], tint: 'orange' },
  { id: 'cabinda', name: 'Cabinda', flag: '🇦🇴', country: 'AO', lon: 12.2, lat: -5.6, basePlayers: 8, roomIds: ['cabinda'], tint: 'p1' },
  { id: 'lisboa', name: 'Lisboa', flag: '🇵🇹', country: 'PT', lon: -9.1, lat: 38.7, basePlayers: 24, roomIds: ['portugal'], tint: 'gold' },
  { id: 'porto', name: 'Porto', flag: '🇵🇹', country: 'PT', lon: -8.6, lat: 41.1, basePlayers: 11, roomIds: ['portugal'], tint: 'gold' },
  { id: 'sao-paulo', name: 'São Paulo', flag: '🇧🇷', country: 'BR', lon: -46.6, lat: -23.5, basePlayers: 33, roomIds: ['brasil'], tint: 'p1' },
  { id: 'rio', name: 'Rio de Janeiro', flag: '🇧🇷', country: 'BR', lon: -43.2, lat: -22.9, basePlayers: 19, roomIds: ['brasil'], tint: 'p1' },
  { id: 'paris', name: 'Paris', flag: '🇫🇷', country: 'FR', lon: 2.3, lat: 48.8, basePlayers: 15, roomIds: ['europa'], tint: 'gold' },
  { id: 'nova-york', name: 'Nova York', flag: '🇺🇸', country: 'US', lon: -74.0, lat: 40.7, basePlayers: 9, roomIds: ['america'], tint: 'orange' },
  { id: 'joanesburgo', name: 'Joanesburgo', flag: '🇿🇦', country: 'ZA', lon: 32.6, lat: -25.9, basePlayers: 7, roomIds: ['africa'], tint: 'gold' },
  { id: 'caboverde', name: 'Cabo Verde', flag: '🇨🇻', country: 'CV', lon: -23.5, lat: 14.9, basePlayers: 5, roomIds: ['caboverde'], tint: 'p1' },
  { id: 'cidade-do-cabo', name: 'Cidade do Cabo', flag: '🇿🇦', country: 'ZA', lon: 28.0, lat: -26.2, basePlayers: 13, roomIds: ['africa'], tint: 'gold' },
  { id: 'londres', name: 'Londres', flag: '🇬🇧', country: 'GB', lon: -0.1, lat: 51.5, basePlayers: 8, roomIds: ['europa'], tint: 'p1' },
];

function normalizeId(id: string | string[] | undefined): string {
  const raw = Array.isArray(id) ? id[0] : id;
  return (raw ?? '').trim().toLowerCase();
}

export function getRegion(id: string | string[] | undefined): RoomRegion | undefined {
  const wanted = normalizeId(id);
  return REGIONS.find((r) => r.id === wanted);
}

export function regionForRoomId(roomId: string): RoomRegion | undefined {
  const wanted = roomId.trim().toLowerCase();
  return REGIONS.find((r) => r.roomIds.includes(wanted) || r.id === wanted);
}

/**
 * Contagem "online" de uma região.
 *
 * - `realCount` (presença medida) tem prioridade quando não é `null`.
 * - Sem `realCount` e com `allowSimulated`, usa `basePlayers` (offline).
 * - Com backend e sem dados reais, devolve `0` (não inventa números).
 */
export function onlineForRegion(
  region: RoomRegion,
  realCount?: number | null,
  allowSimulated = false,
): number {
  if (realCount != null) return Math.max(0, realCount);
  if (allowSimulated) return region.basePlayers;
  return 0;
}

/** Total online: soma de contagens reais quando existem; senão simulado/offline. */
export function totalOnline(
  realByRegion?: Record<string, number | null>,
  allowSimulated = false,
): number {
  if (realByRegion) {
    return REGIONS.reduce(
      (sum, region) => sum + onlineForRegion(region, realByRegion[region.id], false),
      0,
    );
  }
  if (allowSimulated) {
    return REGIONS.reduce((sum, region) => sum + region.basePlayers, 0);
  }
  return 0;
}

export function regionTier(count: number): 'high' | 'medium' | 'low' {
  if (count >= 30) return 'high';
  if (count >= 12) return 'medium';
  return 'low';
}
