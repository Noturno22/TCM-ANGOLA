import { router } from 'expo-router';
import { View } from 'react-native';
import { NeonFrame } from '@/components/game/NeonFrame';
import { TiraButton, TiraHeading, TiraText } from '@/components/tira';
import { MIN_STAKE } from '@/lib/online/match';
import { colors, spacing } from '@/theme';

/**
 * Painel de bloqueio por saldo insuficiente: substitui globo/sala/lobby
 * quando `profiles.coins` < `MIN_STAKE`.
 */
export function InsufficientFundsPanel({ coins }: { coins: number }) {
  return (
    <NeonFrame cut={14} borderColor={colors.p2} contentStyle={{ padding: spacing[5] }}>
      <View style={{ gap: spacing[4], alignItems: 'center' }}>
        <TiraHeading level="h3">Saldo insuficiente</TiraHeading>
        <TiraText size="sm" variant="muted" align="center">
          {`Precisas de pelo menos ${MIN_STAKE} KZ para entrar nas salas online.`}
        </TiraText>
        <TiraText size="sm" weight="bold" variant="gold">{`Saldo atual: ${coins} KZ`}</TiraText>
        <TiraButton variant="gold" fullWidth onPress={() => router.push('/wallet')}>
          Ir para a carteira
        </TiraButton>
        <TiraButton variant="outline" fullWidth onPress={() => router.push('/offline')}>
          Jogar offline
        </TiraButton>
      </View>
    </NeonFrame>
  );
}
