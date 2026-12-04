'use client';

import { Coins } from 'lucide-react';
import { useApp } from '@/store/app';
import { NeonFrame } from '@/components/game/NeonFrame';
import { GameButton } from '@/components/game/ui';
import { MIN_STAKE } from '@/lib/online/match';

/**
 * Painel de bloqueio por saldo insuficiente: substitui globo/sala/lobby
 * quando `profiles.coins` < `MIN_STAKE`.
 */
export function InsufficientFundsPanel({ coins }: { coins: number }) {
  const navigate = useApp((s) => s.navigate);

  return (
    <div className="animate-slide-up pb-6">
      <NeonFrame
        cut={14}
        pad={0}
        borderColor="var(--p2)"
        contentClassName="flex flex-col items-center gap-4 p-5 text-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[rgba(255,59,59,0.4)] bg-[rgba(255,59,59,0.12)]">
          <Coins size={22} className="text-p2" />
        </div>
        <h3 className="font-display text-[15.75px] font-semibold">Saldo insuficiente</h3>
        <p className="text-[15.75px] text-muted-foreground">
          {`Precisas de pelo menos ${MIN_STAKE} KZ para entrar nas salas online.`}
        </p>
        <p className="text-[13.5px] text-muted-foreground">
          Saldo atual: <span className="font-bold text-gold">{`${coins} KZ`}</span>
        </p>
        <GameButton variant="gold" className="h-12 w-full" onClick={() => navigate('wallet')}>
          Ir para a carteira
        </GameButton>
        <GameButton
          variant="outline"
          className="h-11 w-full"
          onClick={() => navigate('offline-select')}
        >
          Jogar offline
        </GameButton>
      </NeonFrame>
    </div>
  );
}
