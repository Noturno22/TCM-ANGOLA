/**
 * Online — Fase 2 (mobile): matchmaking e partida autoritativa (Supabase).
 *
 * Port de `src/lib/online/match.ts` (web). O cliente NUNCA escreve no estado
 * da partida: envia movimentos para a Edge Function `submit-move` e recebe o
 * novo estado; se indisponível, cai para a RPC SQL `submit_move`.
 * Sem backend/sessão, tudo devolve `null`/`{ ok: false }`.
 */
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import {
  DEFAULT_CONFIG,
  type Cell,
  type GameState,
  type Line,
  type PlayerId,
  type Square,
} from '@tira/engine';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

export type MatchSide = 'P1' | 'P2';
export type MatchStatus = 'active' | 'finished' | 'aborted';
export type MatchWinner = MatchSide | 'draw' | null;

export const MIN_STAKE = 100;
export const STAKE_PRESETS = [100, 250, 500, 1000] as const;
export const RESULT_REASONS = [
  'LINE',
  'REPETITION',
  'NO_MOVES',
  'RESIGN',
  'TIMEOUT',
  'DISCONNECT',
] as const;
export type ResultReason = (typeof RESULT_REASONS)[number];

export function isValidStake(stake: number): boolean {
  return Number.isInteger(stake) && stake >= MIN_STAKE;
}

/**
 * Gate de entrada à secção online (globo, sala da região, lobby).
 * Saldo abaixo da aposta mínima bloqueia tudo no cliente; o servidor
 * recusa na mesma com `not_enough_coins`.
 */
export function canEnterOnlineRooms(coins: number): boolean {
  return coins >= MIN_STAKE;
}

export function parseResultReason(value: unknown): ResultReason | null {
  for (const reason of RESULT_REASONS) {
    if (value === reason) return reason;
  }
  return null;
}

export interface MatchMessage {
  id: number;
  matchId: string;
  userId: string;
  body: string;
  createdAt: string;
}

export interface OnlineMatch {
  id: string;
  roomId: string;
  stake: number;
  stakesHeld: boolean;
  resultReason: ResultReason | null;
  status: MatchStatus;
  p1Id: string;
  p2Id: string;
  turn: MatchSide;
  board: number[];
  moveCount: number;
  winner: MatchWinner;
  winLine: number[] | null;
  timePerTurn: number;
  turnStartedAt: string;
  settled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MoveErrorCode =
  | 'not_authenticated'
  | 'match_not_active'
  | 'not_a_participant'
  | 'not_your_turn'
  | 'turn_expired'
  | 'invalid_square'
  | 'not_your_piece'
  | 'destination_occupied'
  | 'path_blocked'
  | 'unknown_match'
  | 'unknown_room'
  | 'not_enough_coins'
  | 'invalid_stake'
  | 'stake_mismatch'
  | 'age_restricted';

const KNOWN_ERROR_CODES: MoveErrorCode[] = [
  'not_authenticated',
  'match_not_active',
  'not_a_participant',
  'not_your_turn',
  'turn_expired',
  'invalid_square',
  'not_your_piece',
  'destination_occupied',
  'path_blocked',
  'unknown_match',
  'unknown_room',
  'not_enough_coins',
  'invalid_stake',
  'stake_mismatch',
  'age_restricted',
];

/** Extrai um código de erro conhecido da mensagem (ou null). */
export function parseErrorCode(message: string | null | undefined): MoveErrorCode | null {
  if (!message) return null;
  const m = message.toLowerCase();
  for (const code of KNOWN_ERROR_CODES) {
    if (m.includes(code)) return code;
  }
  return null;
}

/** Mensagem em português para um código de erro (matchmaking/movimento). */
export function matchErrorMessage(code: MoveErrorCode | 'unknown' | null | undefined): string {
  switch (code) {
    case 'not_authenticated':
      return 'Precisas de sessão para jogar online.';
    case 'not_enough_coins':
      return 'Moedas insuficientes para esta aposta.';
    case 'invalid_stake':
      return `A aposta mínima é ${MIN_STAKE} KZ.`;
    case 'stake_mismatch':
      return 'A aposta já não coincide. Tenta novamente.';
    case 'age_restricted':
      return 'Confirma que tens 18 anos ou mais para apostar.';
    case 'unknown_room':
      return 'Esta sala não está disponível.';
    case 'unknown_match':
      return 'Esta partida já não está disponível.';
    case 'match_not_active':
      return 'Esta partida já terminou.';
    case 'not_a_participant':
      return 'Não participas nesta partida.';
    case 'not_your_turn':
      return 'Não é a tua vez.';
    case 'turn_expired':
      return 'O teu tempo esgotou.';
    case 'invalid_square':
      return 'Casa inválida.';
    case 'destination_occupied':
      return 'Casa ocupada.';
    case 'path_blocked':
      return 'Caminho bloqueado.';
    case 'not_your_piece':
      return 'Essa peça não é tua.';
    default:
      return 'Não foi possível concluir. Tenta novamente.';
  }
}

/** Valor numérico de cada lado no tabuleiro (1 / -1). */
export const SIDE_VALUE: Record<MatchSide, number> = { P1: 1, P2: -1 };

/** Normaliza o tabuleiro (aceita array ou string Postgres "{1,1,...}"). */
export function normalizeBoard(raw: unknown): number[] {
  if (Array.isArray(raw)) return raw.map((n) => Number(n));
  if (typeof raw === 'string') {
    return raw
      .replace(/[{}]/g, '')
      .split(',')
      .filter((s) => s.length > 0)
      .map((s) => Number(s));
  }
  return [];
}

/** Converte o tabuleiro numérico em células do motor. */
export function toCells(raw: unknown): Cell[] {
  const board = normalizeBoard(raw);
  const cells: Cell[] = [];
  for (let i = 0; i < 9; i++) {
    const v = board[i];
    cells.push(v === 1 ? 'P1' : v === -1 ? 'P2' : null);
  }
  return cells;
}

/** Reconstrói um `GameState` do motor a partir de uma partida online. */
export function matchToGameState(m: OnlineMatch): GameState {
  const board = toCells(m.board);
  let status: GameState['status'];
  let winner: PlayerId | null = null;

  if (m.winner === 'P1' || m.winner === 'P2') {
    winner = m.winner;
    status = m.winner === 'P1' ? 'WIN_P1' : 'WIN_P2';
  } else if (m.winner === 'draw') {
    status = 'DRAW';
  } else {
    status = m.turn === 'P1' ? 'PLAYER_1_TURN' : 'PLAYER_2_TURN';
  }

  const winningLine: Line | null =
    m.winLine && m.winLine.length === 3
      ? ([m.winLine[0], m.winLine[1], m.winLine[2]] as unknown as Line)
      : null;

  return {
    board,
    currentPlayer: m.turn,
    status,
    winner,
    winningLine,
    moveCount: m.moveCount,
    history: [],
    positionCounts: {},
    config: DEFAULT_CONFIG,
  };
}

/** Lado do utilizador na partida (ou null se não participa). */
export function sideForUser(m: OnlineMatch, userId: string | null | undefined): MatchSide | null {
  if (!userId) return null;
  if (m.p1Id === userId) return 'P1';
  if (m.p2Id === userId) return 'P2';
  return null;
}

/** Segundos restantes no turno (nunca negativo). 0 = sem limite. */
export function timeLeftSeconds(m: OnlineMatch, nowMs: number = Date.now()): number {
  if (m.timePerTurn <= 0) return 0;
  const started = Date.parse(m.turnStartedAt);
  if (Number.isNaN(started)) return m.timePerTurn;
  const elapsed = (nowMs - started) / 1000;
  return Math.max(0, Math.ceil(m.timePerTurn - elapsed));
}

/** Converte a linha de `matches` num `OnlineMatch`. Função pura (testável). */
export function mapMatchRow(row: Record<string, unknown>): OnlineMatch {
  return {
    id: row.id as string,
    roomId: row.room_id as string,
    stake: (row.stake as number) ?? 0,
    stakesHeld: row.stakes_held === true,
    resultReason: parseResultReason(row.result_reason),
    status: row.status as MatchStatus,
    p1Id: row.p1_id as string,
    p2Id: row.p2_id as string,
    turn: row.turn as MatchSide,
    board: normalizeBoard(row.board),
    moveCount: (row.move_count as number) ?? 0,
    winner: (row.winner as MatchWinner) ?? null,
    winLine: row.win_line ? normalizeBoard(row.win_line) : null,
    timePerTurn: (row.time_per_turn as number) ?? 0,
    turnStartedAt: row.turn_started_at as string,
    settled: (row.settled as boolean) ?? false,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Converte uma linha de `match_messages` numa `MatchMessage`. Função pura. */
export function mapMatchMessageRow(row: Record<string, unknown>): MatchMessage {
  return {
    id: row.id as number,
    matchId: row.match_id as string,
    userId: row.user_id as string,
    body: row.body as string,
    createdAt: row.created_at as string,
  };
}

function client(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  return getSupabase();
}

const MATCH_COLUMNS =
  'id, room_id, stake, stakes_held, status, p1_id, p2_id, turn, board, move_count, winner, win_line, result_reason, time_per_turn, turn_started_at, settled, created_at, updated_at';

const MATCH_MESSAGE_COLUMNS = 'id, match_id, user_id, body, created_at';

export type MatchmakingResult =
  | { status: 'queued' }
  | { status: 'matched'; matchId: string; side: MatchSide }
  | { status: 'error'; code: MoveErrorCode | 'unknown' }
  | null;

/** Entra na fila da sala (ou emparelha imediatamente). */
export async function joinMatchmaking(roomId: string, stake = MIN_STAKE): Promise<MatchmakingResult> {
  if (!isValidStake(stake)) return { status: 'error', code: 'invalid_stake' };
  const sb = client();
  if (!sb) return null;
  const { data, error } = await sb.rpc('join_matchmaking', { p_room_id: roomId, p_stake: stake });
  if (error) return { status: 'error', code: parseErrorCode(error.message) ?? 'unknown' };
  if (!data) return { status: 'error', code: 'unknown' };
  const res = data as { status: string; match_id?: string; side?: MatchSide };
  if (res.status === 'matched' && res.match_id) {
    return { status: 'matched', matchId: res.match_id, side: res.side ?? 'P2' };
  }
  if (res.status === 'queued') return { status: 'queued' };
  return { status: 'error', code: 'unknown' };
}

/** Pot apostado numa partida (o que o vencedor leva). 0 = sem aposta. */
export function potForStake(stake: number): number {
  return stake > 0 ? stake * 2 : 0;
}

/** Sai da fila. */
export async function cancelMatchmaking(): Promise<void> {
  const sb = client();
  if (!sb) return;
  await sb.rpc('cancel_matchmaking');
}

/** Partida por id. `null` em erro. */
export async function fetchMatch(matchId: string): Promise<OnlineMatch | null> {
  const sb = client();
  if (!sb) return null;
  const { data, error } = await sb
    .from('matches')
    .select(MATCH_COLUMNS)
    .eq('id', matchId)
    .maybeSingle();
  if (error || !data) return null;
  return mapMatchRow(data);
}

/** Estatísticas do perfil do próprio (após liquidação online). `null` em erro. */
export async function fetchMyProfileStats(): Promise<{
  elo: number;
  level: number;
  xp: number;
  coins: number;
} | null> {
  const sb = client();
  if (!sb) return null;
  const { data: auth } = await sb.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return null;
  const { data, error } = await sb
    .from('profiles')
    .select('elo, level, xp, coins')
    .eq('id', uid)
    .maybeSingle();
  if (error || !data) return null;
  return {
    elo: (data.elo as number) ?? 1000,
    level: (data.level as number) ?? 1,
    xp: (data.xp as number) ?? 0,
    coins: (data.coins as number) ?? 0,
  };
}

export type SettlementStatus = 'LOCK' | 'REFUND' | 'PAYOUT';

export interface Settlement {
  id: number;
  matchId: string | null;
  status: SettlementStatus;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reason: string;
  verification: string;
  createdAt: string;
}

const SETTLEMENT_COLUMNS =
  'id, match_id, status, amount, balance_before, balance_after, reason, verification, created_at';

/** Converte uma linha de `match_settlements` num `Settlement`. Função pura. */
export function mapSettlementRow(row: Record<string, unknown>): Settlement {
  const status = row.status === 'REFUND' || row.status === 'PAYOUT' ? row.status : 'LOCK';
  return {
    id: Number(row.id),
    matchId: (row.match_id as string | null) ?? null,
    status,
    amount: (row.amount as number) ?? 0,
    balanceBefore: (row.balance_before as number) ?? 0,
    balanceAfter: (row.balance_after as number) ?? 0,
    reason: (row.reason as string) ?? '',
    verification: (row.verification as string) ?? 'PENDING',
    createdAt: row.created_at as string,
  };
}

/** Movimentos reais da carteira (`match_settlements`, RLS: só os meus). */
export async function fetchMySettlements(limit = 50): Promise<Settlement[] | null> {
  const sb = client();
  if (!sb) return null;
  const { data, error } = await sb
    .from('match_settlements')
    .select(SETTLEMENT_COLUMNS)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit);
  if (error || !data) return null;
  return data.map((r) => mapSettlementRow(r as Record<string, unknown>));
}

/** Data civil no fuso do bónus diário (Africa/Luanda, UTC+1 sem DST). */
export function bonusDayKey(nowMs: number = Date.now()): string | null {
  const shifted = new Date(nowMs + 60 * 60 * 1000);
  if (Number.isNaN(shifted.getTime())) return null;
  return shifted.toISOString().slice(0, 10);
}

/** Já foi reclamado o bónus de hoje (pela leitura do histórico)? */
export function hasClaimedDailyBonus(settlements: Settlement[] | null): boolean {
  if (!settlements) return false;
  const today = bonusDayKey();
  if (!today) return false;
  return settlements.some((s) => {
    if (s.reason !== 'daily_bonus') return false;
    const day = bonusDayKey(Date.parse(s.createdAt));
    return day !== null && day === today;
  });
}

export type DailyBonusResult =
  | { status: 'claimed'; amount: number; balance: number }
  | { status: 'already_claimed'; amount: 0; balance: number }
  | { status: 'error'; code: MoveErrorCode | 'unknown' };

/** Bónus diário (1x/dia, fuso Africa/Luanda) via RPC autoritativa. */
export async function claimDailyBonus(): Promise<DailyBonusResult | null> {
  const sb = client();
  if (!sb) return null;
  const { data, error } = await sb.rpc('claim_daily_bonus');
  if (error) return { status: 'error', code: parseErrorCode(error.message) ?? 'unknown' };
  if (!data) return { status: 'error', code: 'unknown' };
  const res = data as { status: string; amount?: number; balance?: number };
  if (res.status === 'claimed') {
    return { status: 'claimed', amount: res.amount ?? 500, balance: res.balance ?? 0 };
  }
  if (res.status === 'already_claimed') {
    return { status: 'already_claimed', amount: 0, balance: res.balance ?? 0 };
  }
  return { status: 'error', code: 'unknown' };
}

/** Partida ativa mais recente do utilizador. `null` se não houver. */
export async function fetchActiveMatchForUser(): Promise<OnlineMatch | null> {
  const sb = client();
  if (!sb) return null;
  const { data: auth } = await sb.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return null;
  const { data, error } = await sb
    .from('matches')
    .select(MATCH_COLUMNS)
    .eq('status', 'active')
    .or(`p1_id.eq.${uid},p2_id.eq.${uid}`)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return mapMatchRow(data);
}

export type SubmitMoveResult =
  | { ok: true; match: OnlineMatch }
  | { ok: false; code: MoveErrorCode | 'unknown' };

/** Envia um movimento ao servidor (autoritativo). */
export async function submitMove(
  matchId: string,
  from: Square,
  to: Square,
): Promise<SubmitMoveResult> {
  const sb = client();
  if (!sb) return { ok: false, code: 'unknown' };

  // Autoridade preferida: Edge Function `submit-move` (usa o motor real).
  try {
    const { data, error } = await sb.functions.invoke('submit-move', {
      body: { match_id: matchId, from, to },
    });
    if (!error && data) {
      const payload = data as { match?: Record<string, unknown> };
      const row = payload.match ?? (data as Record<string, unknown>);
      if (row.id) return { ok: true, match: mapMatchRow(row) };
    }
  } catch {
    // Função indisponível → recorre à RPC SQL abaixo.
  }

  // Fallback: RPC SQL `submit_move` (as mesmas regras, em PL/pgSQL).
  const { data, error } = await sb.rpc('submit_move', {
    p_match_id: matchId,
    p_from: from,
    p_to: to,
  });
  if (error) return { ok: false, code: parseErrorCode(error.message) ?? 'unknown' };
  if (!data) return { ok: false, code: 'unknown' };
  const fresh = await fetchMatch(matchId);
  if (!fresh) return { ok: false, code: 'unknown' };
  return { ok: true, match: fresh };
}

/** Desiste da partida (o adversário vence). */
export async function resignMatch(matchId: string): Promise<OnlineMatch | null> {
  const sb = client();
  if (!sb) return null;
  const { error } = await sb.rpc('resign_match', { p_match_id: matchId });
  if (error) return null;
  return fetchMatch(matchId);
}

/** Reclama vitória se o adversário deixou o relógio expirar. */
export async function claimTimeout(matchId: string): Promise<OnlineMatch | null> {
  const sb = client();
  if (!sb) return null;
  const { error } = await sb.rpc('claim_timeout', { p_match_id: matchId });
  if (error) return null;
  return fetchMatch(matchId);
}

/** Subscreve alterações a uma partida (UPDATE). */
export function subscribeToMatch(
  matchId: string,
  onUpdate: (match: OnlineMatch) => void,
): RealtimeChannel | null {
  const sb = client();
  if (!sb) return null;
  return sb
    .channel(`match:${matchId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'matches', filter: `id=eq.${matchId}` },
      (payload) => onUpdate(mapMatchRow(payload.new as Record<string, unknown>)),
    )
    .subscribe();
}

/** Subscreve novas partidas em que o utilizador entra (RLS limita as linhas visíveis). */
export function subscribeToMyMatches(onNew: (match: OnlineMatch) => void): RealtimeChannel | null {
  const sb = client();
  if (!sb) return null;
  return sb
    .channel('my-matches')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'matches' },
      (payload) => onNew(mapMatchRow(payload.new as Record<string, unknown>)),
    )
    .subscribe();
}

/** Últimas mensagens de uma partida, da mais antiga para a mais nova. */
export async function fetchMatchMessages(
  matchId: string,
  limit = 50,
): Promise<MatchMessage[] | null> {
  const sb = client();
  if (!sb) return null;
  const { data, error } = await sb
    .from('match_messages')
    .select(MATCH_MESSAGE_COLUMNS)
    .eq('match_id', matchId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit);
  if (error || !data) return null;
  return [...data].reverse().map((r) => mapMatchMessageRow(r as Record<string, unknown>));
}

/** Envia uma mensagem na partida (RPC autoritativa). `null` em caso de erro. */
export async function sendMatchMessage(
  matchId: string,
  body: string,
): Promise<MatchMessage | null> {
  const text = body.trim();
  if (text.length === 0 || text.length > 280) return null;
  const sb = client();
  if (!sb) return null;
  const { data, error } = await sb.rpc('send_match_message', {
    p_match_id: matchId,
    p_body: text,
  });
  if (error || !data) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return mapMatchMessageRow(row as Record<string, unknown>);
}

/** Subscreve as novas mensagens de uma partida (INSERT). */
export function subscribeToMatchMessages(
  matchId: string,
  onInsert: (msg: MatchMessage) => void,
): RealtimeChannel | null {
  const sb = client();
  if (!sb) return null;
  return sb
    .channel(`match-chat:${matchId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'match_messages', filter: `match_id=eq.${matchId}` },
      (payload) => onInsert(mapMatchMessageRow(payload.new as Record<string, unknown>)),
    )
    .subscribe();
}

/** Remove um canal com segurança. */
export function unsubscribeChannel(channel: RealtimeChannel | null): void {
  if (channel) void channel.unsubscribe();
}
