/**
 * Gate de fundos da secção online (mobile).
 *
 * Port de `src/hooks/use-funds-gate.ts` (web). Com sessão, sincroniza o saldo
 * do servidor no mount (a verdade do saldo manda); se a sincronização falhar,
 * mantém o saldo local. Devolve `blocked` quando o saldo fica abaixo da aposta
 * mínima.
 */
import { useEffect, useState } from 'react';
import { canEnterOnlineRooms, fetchMyProfileStats } from '@/lib/online/match';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/store/auth';
import { useProfile } from '@/store/profile';

export interface FundsGate {
  /** Saldo atual (local, sincronizado com o servidor quando há sessão). */
  coins: number;
  /** Saldo < MIN_STAKE → não abre globo, sala da região nem lobby. */
  blocked: boolean;
  /** Sincronização com o servidor em curso (ainda não decide). */
  checking: boolean;
}

export function useFundsGate(): FundsGate {
  const coins = useProfile((s) => s.coins);
  const user = useAuth((s) => s.user);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !user) return;
    let cancelled = false;
    setChecking(true);
    void (async () => {
      try {
        const stats = await fetchMyProfileStats();
        if (!cancelled && stats) useProfile.getState().applyServerStats(stats);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  return { coins, blocked: !canEnterOnlineRooms(coins), checking };
}
