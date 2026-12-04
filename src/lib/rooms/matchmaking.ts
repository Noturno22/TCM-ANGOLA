export const RATING_BAND = 150;

export interface RatingPlayer {
  userId: string;
  name: string;
  level: number;
  elo: number;
}

export function ratingBand(elo: number, band: number = RATING_BAND): { min: number; max: number } {
  const half = Math.max(0, Math.floor(band));
  return { min: Math.max(0, Math.floor(elo) - half), max: Math.floor(elo) + half };
}

export function inRatingBand(
  player: RatingPlayer,
  myElo: number,
  band: number = RATING_BAND,
): boolean {
  const { min, max } = ratingBand(myElo, band);
  return player.elo >= min && player.elo <= max;
}

const NAME_POOLS: Record<string, readonly string[]> = {
  luanda: ['KwanzaMaster', 'Luanda_Pro', 'Muxima', 'Ngola', 'Soba', 'Kilamba', 'Bicesse', 'Rangel'],
  benguela: ['Benguela_Bull', 'Lobito_Fast', 'Catumbela', 'Ganda', 'Baia_Forte', 'Cocolobo', 'Viana_Jr', 'Morro'],
  huambo: ['Huambo_Pro', 'Bailundo', 'Caála', 'Ecunha', 'Chinjenje', 'Ukuma', 'Sombo', 'Tchinjenje'],
  cabinda: ['Cabinda_Star', 'Futila', 'Buco_Zau', 'Cacongo', 'Landana', 'Miconje', 'Kumi', 'NZeto'],
  lisboa: ['Lisboa_Ace', 'Alfama', 'Belem_Fast', 'Tagus', 'Bairro_Alto', 'Sobado', 'Ribatejo', 'Setubal'],
  porto: ['Porto_Fort', 'Invicta', 'Douro', 'Bonfim', 'Matosinhos', 'Gaia', 'Foz_Nova', 'Trafaria'],
  'sao-paulo': ['SaoPaulo_CC', 'Paulista', 'Vila_Mariana', 'Pinheiros', 'Santana', 'Itaquera', 'Capoeira', 'Tiete'],
  rio: ['Rio_Flow', 'Copacabana', 'Botafogo', 'Flamengo', 'Tijuca', 'Barbacena', 'Zona_Sul', 'Carioca'],
  paris: ['Paris_Pro', 'Montmartre', 'Seine', 'Bastille', 'Le_Marais', 'Rive_Gauche', 'Lyon_Star', 'Toulouse'],
  'nova-york': ['NY_King', 'Harlem', 'Brooklyn', 'Bronx_Pro', 'Manhattan', 'Queens_Ace', 'Uptown', 'Empire'],
  joanesburgo: ['Joburg_Pro', 'Soweto', 'Auckland', 'Orlando', 'Vanderbijl', 'Tshwane', 'Durban_Star', 'Pretoria'],
  caboverde: ['CaboVerde_Ace', 'Praia_Pro', 'Mindelo', 'Assomada', 'Sal_Star', 'Boa_Vista', 'Fogo', 'Brava'],
  'cidade-do-cabo': ['CapeTown_Ace', 'Table_Mountain', 'Khayelitsha', 'Stellenbosch', 'Durban_CC', 'Paarl', 'Saldanha', 'Cape_Flats'],
  londres: ['London_Pro', 'Camden', 'Westminster', 'Hackney', 'Brixton', 'Greenwich', 'Soho_Ace', 'Thames'],
};

const DEFAULT_NAMES: readonly string[] = ['Jogador_1', 'Jogador_2', 'Jogador_3', 'Jogador_4'];

const ELO_OFFSETS: readonly number[] = [0, -35, 40, -80, 90, -120, 125, 60, -10, 110, -140, 145];

export function simulatedPlayers(
  regionId: string,
  count: number,
  myElo: number = 1000,
): RatingPlayer[] {
  if (!Number.isFinite(count) || count <= 0) return [];
  const pool = NAME_POOLS[regionId] ?? DEFAULT_NAMES;
  const total = Math.floor(count);
  const players: RatingPlayer[] = [];
  for (let i = 0; i < total; i++) {
    const cycle = Math.floor(i / pool.length);
    const base = pool[i % pool.length] ?? DEFAULT_NAMES[0];
    players.push({
      userId: `sim:${regionId}:${i}`,
      name: cycle === 0 ? base : `${base}${cycle + 1}`,
      level: 4 + ((i * 3) % 20),
      elo: Math.max(0, Math.floor(myElo) + (ELO_OFFSETS[i % ELO_OFFSETS.length] ?? 0)),
    });
  }
  return players;
}

export function pickOpponent(
  players: readonly RatingPlayer[],
  myElo: number,
  offset: number = 0,
): RatingPlayer | null {
  const candidates = players.filter((p) => inRatingBand(p, myElo));
  if (candidates.length === 0) return null;
  const size = candidates.length;
  const index = ((Math.trunc(offset) % size) + size) % size;
  return candidates[index] ?? candidates[0] ?? null;
}

export function rosterForRegion(
  regionId: string,
  realPlayers: readonly RatingPlayer[],
  myElo: number,
  count: number = 8,
): RatingPlayer[] {
  const target = Number.isFinite(count) && count > 0 ? Math.floor(count) : 8;
  const seen = new Set<string>();
  const roster: RatingPlayer[] = [];
  for (const player of realPlayers) {
    if (!player || seen.has(player.userId)) continue;
    seen.add(player.userId);
    roster.push(player);
  }
  for (const player of simulatedPlayers(regionId, target, myElo)) {
    if (roster.length >= target) break;
    if (seen.has(player.userId)) continue;
    seen.add(player.userId);
    roster.push(player);
  }
  return roster;
}
