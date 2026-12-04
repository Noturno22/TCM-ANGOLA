/**
 * Store da partida online (mobile) — matchmaking + partida autoritativa.
 *
 * Port de `src/store/match.ts` (web). O estado do jogo chega sempre do servidor
 * (via Realtime/`fetchMatch`); este store mantém a fila, a partida ativa e os
 * canais. Sem backend/sessão, `enabled` é `false` e a UI não oferece online.
 */
import { create } from 'zustand';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Square } from '@tira/engine';
import { fetchMyAgeGate } from '@/lib/online/age';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/store/auth';
import { useProfile } from '@/store/profile';
import {
  cancelMatchmaking,
  claimTimeout as requestClaimTimeout,
  fetchActiveMatchForUser,
  fetchMyProfileStats,
  joinMatchmaking,
  MIN_STAKE,
  resignMatch,
  sideForUser,
  subscribeToMatch,
  subscribeToMyMatches,
  submitMove,
  unsubscribeChannel,
  isValidStake,
  type MoveErrorCode,
  type OnlineMatch,
} from '@/lib/online/match';

interface MatchStore {
  enabled: boolean;
  /** Sala em que estamos à procura / a jogar. */
  roomId: string | null;
  /** Aposta (KZ) da sala em que estamos à espera (retida no servidor). */
  queuedStake: number;
  /** À espera de adversário. */
  queued: boolean;
  match: OnlineMatch | null;
  loading: boolean;
  error: MoveErrorCode | 'unknown' | null;

  joinQueue: (roomId: string, stake?: number) => Promise<boolean>;
  cancelQueue: () => Promise<void>;
  loadActiveMatch: () => Promise<void>;
  playMove: (from: Square, to: Square) => Promise<void>;
  resign: () => Promise<void>;
  claimTimeout: () => Promise<void>;
  leave: () => void;
}

/** Canais Realtime fora do estado (não serializáveis). */
let matchChannel: RealtimeChannel | null = null;
let myMatchesChannel: RealtimeChannel | null = null;

/**
 * Claims de timeout em voo, chaveados por `${match.id}:${match.turnStartedAt}`:
 * o mesmo turno só pode ser reclamado uma vez, por mais efeitos/timers que
 * disparem. Limpo em `finally` e em `leave()`.
 */
const pendingTimeoutClaims = new Set<string>();

function currentUserId(): string | null {
  return useAuth.getState().user?.id ?? null;
}

/**
 * `next` substitui `current` apenas se for mais novo: `moveCount` manda; em
 * empate, `Date.parse(updatedAt)` (datas inválidas contam como 0); em empate
 * total, só mudanças de `status`/`settled`/`winner` contam (ex.: timeout que
 * não mexe no `moveCount`). Rejeita updates Realtime/RPC fora de ordem que
 * rebobinariam a partida.
 */
function isNewerMatch(next: OnlineMatch, current: OnlineMatch): boolean {
  if (next.moveCount !== current.moveCount) return next.moveCount > current.moveCount;
  const nextTime = Date.parse(next.updatedAt);
  const currentTime = Date.parse(current.updatedAt);
  const nextMs = Number.isNaN(nextTime) ? 0 : nextTime;
  const currentMs = Number.isNaN(currentTime) ? 0 : currentTime;
  if (nextMs !== currentMs) return nextMs > currentMs;
  return (
    next.status !== current.status ||
    next.settled !== current.settled ||
    next.winner !== current.winner
  );
}

export const useMatch = create<MatchStore>((set, get) => ({
  enabled: isSupabaseConfigured,
  roomId: null,
  queuedStake: 0,
  queued: false,
  match: null,
  loading: false,
  error: null,

  joinQueue: async (roomId, stake = MIN_STAKE) => {
    if (!isSupabaseConfigured) return false;
    if (!isValidStake(stake)) {
      set({ error: 'invalid_stake', loading: false });
      return false;
    }

    // Sincroniza a verdade do servidor e falha cedo, antes de entrar na fila.
    const stats = await fetchMyProfileStats();
    if (stats) {
      useProfile.getState().applyServerStats(stats);
      if (stats.coins < stake) {
        set({ queued: false, loading: false, error: 'not_enough_coins', queuedStake: 0, roomId: null });
        return false;
      }
    }
    const gate = await fetchMyAgeGate();
    if (gate && !gate.isAdult) {
      set({ queued: false, loading: false, error: 'age_restricted', queuedStake: 0, roomId: null });
      return false;
    }

    get().leave();
    set({ roomId, queuedStake: stake, queued: false, loading: true, error: null });

    // Escuta novas partidas (caso o emparelhamento aconteça depois).
    unsubscribeChannel(myMatchesChannel);
    myMatchesChannel = subscribeToMyMatches((m) => {
      const uid = currentUserId();
      if (sideForUser(m, uid)) void get().loadActiveMatch();
    });

    const res = await joinMatchmaking(roomId, stake);
    if (!res) {
      set({ queued: false, loading: false, error: 'unknown' });
      return false;
    }
    if (res.status === 'error') {
      set({ queued: false, loading: false, error: res.code, queuedStake: 0 });
      return false;
    }
    if (res.status === 'matched') {
      set({ queued: false });
      await get().loadActiveMatch();
      void syncProfileFromServer();
      return true;
    }
    // A aposta (se houver) ficou retida no servidor → sincroniza as moedas.
    if (stake > 0) void syncProfileFromServer();
    set({ queued: true, loading: false });
    return true;
  },

  cancelQueue: async () => {
    const stake = get().queuedStake;
    await cancelMatchmaking();
    unsubscribeChannel(myMatchesChannel);
    myMatchesChannel = null;
    set({ queued: false, loading: false, roomId: null, queuedStake: 0 });
    // A aposta retida é reembolsada no servidor → sincroniza as moedas.
    if (stake > 0) void syncProfileFromServer();
  },

  loadActiveMatch: async () => {
    const uid = currentUserId();
    if (!uid) return;
    const m = await fetchActiveMatchForUser();
    if (!m) {
      set({ loading: false });
      return;
    }
    applyMatch(set, get, m);
  },

  playMove: async (from, to) => {
    const m = get().match;
    if (!m || m.status !== 'active') return;
    set({ error: null });
    const res = await submitMove(m.id, from, to);
    if (!res.ok) {
      set({ error: res.code });
      return;
    }
    applyMatch(set, get, res.match);
  },

  resign: async () => {
    const m = get().match;
    if (!m) return;
    const updated = await resignMatch(m.id);
    if (updated) applyMatch(set, get, updated);
  },

  claimTimeout: async () => {
    const m = get().match;
    if (!m) return;
    const claimKey = `${m.id}:${m.turnStartedAt}`;
    if (pendingTimeoutClaims.has(claimKey)) return;
    pendingTimeoutClaims.add(claimKey);
    try {
      const updated = await requestClaimTimeout(m.id);
      if (updated) applyMatch(set, get, updated);
    } finally {
      pendingTimeoutClaims.delete(claimKey);
    }
  },

  leave: () => {
    unsubscribeChannel(matchChannel);
    unsubscribeChannel(myMatchesChannel);
    matchChannel = null;
    myMatchesChannel = null;
    pendingTimeoutClaims.clear();
    set({ roomId: null, queuedStake: 0, queued: false, match: null, loading: false, error: null });
  },
}));

/**
 * Atualiza a partida ativa e (re)liga a subscrição Realtime.
 *
 * Rejeita `m` se for mais antigo que a atual (mesmo id); resubscreve só quando
 * o `match.id` muda, para não perder eventos com updates repetidos do mesmo id.
 */
function applyMatch(
  set: (partial: Partial<MatchStore>) => void,
  get: () => MatchStore,
  m: OnlineMatch,
): void {
  const current = get().match;
  if (current && current.id === m.id && !isNewerMatch(m, current)) return;

  if (!current || current.id !== m.id) {
    unsubscribeChannel(matchChannel);
    matchChannel = subscribeToMatch(m.id, (updated) => {
      const latest = get().match;
      if (!latest || latest.id !== updated.id) return;
      if (!isNewerMatch(updated, latest)) return;
      set({ match: updated });
    });
  }
  set({ match: m, queued: false, loading: false });

  // Sincroniza o perfil local com os prémios liquidados pelo servidor.
  if (m.status === 'finished' && m.settled) {
    void syncProfileFromServer();
  }
}

/** Recarrega os números do perfil (elo/xp/moedas) a partir do servidor. */
async function syncProfileFromServer(): Promise<void> {
  const stats = await fetchMyProfileStats();
  if (!stats) return;
  useProfile.getState().applyServerStats(stats);
}
