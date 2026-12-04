/**
 * AgeGateSheet — verificação 18+ para salas com aposta (moeda virtual KZ).
 *
 * Confirmação simples de maioridade. A elegibilidade final é sempre validada
 * no servidor; aqui só registamos a confirmação do utilizador.
 */
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { TiraButton, TiraCard, TiraHeading, TiraText, alpha } from '@/components/tira';
import { maxBirthdateForAdult } from '@/lib/online/age';
import { useAge } from '@/store/age';
import { colors, radii, spacing } from '@/theme';

interface AgeGateSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Chamado quando o utilizador passa a ser adulto (18+). */
  onVerified?: () => void;
}

export function AgeGateSheet({ visible, onClose, onVerified }: AgeGateSheetProps) {
  const save = useAge((s) => s.save);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const close = () => {
    setConfirmed(false);
    setError(null);
    setSaveFailed(false);
    onClose();
  };

  const submit = async () => {
    if (!confirmed || busy) return;
    setBusy(true);
    setError(null);
    setSaveFailed(false);
    const isAdult = await save(maxBirthdateForAdult());
    setBusy(false);
    if (isAdult) {
      setConfirmed(false);
      onClose();
      onVerified?.();
    } else {
      setSaveFailed(true);
      setError(
        'Não foi possível confirmar a idade no servidor. Podes tentar jogar mesmo assim — o servidor volta a validar.',
      );
    }
  };

  /** Em erro de save, deixa avançar: `join_matchmaking` revalida 18+. */
  const continueAnyway = () => {
    setConfirmed(false);
    setError(null);
    setSaveFailed(false);
    onClose();
    onVerified?.();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View
        style={{
          flex: 1,
          backgroundColor: alpha(colors.bg, 0.85),
          alignItems: 'center',
          justifyContent: 'center',
          padding: spacing[6],
        }}
      >
        <TiraCard style={{ width: '100%', maxWidth: 400 }}>
          <View style={{ gap: spacing[4] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: radii.lg,
                  backgroundColor: alpha(colors.gold, 0.15),
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <TiraText style={{ fontSize: 22 }}>🛡️</TiraText>
              </View>
              <View style={{ flex: 1 }}>
                <TiraHeading level="h3" style={{ fontSize: 22.5, letterSpacing: 0.5625, lineHeight: 31.5 }}>
                  Verificação de idade
                </TiraHeading>
                <TiraText size="xs" variant="muted">
                  Salas com aposta são só para maiores de 18 anos.
                </TiraText>
              </View>
            </View>

            <TiraText size="xs" variant="muted">
              A aposta é em <TiraText size="xs" weight="semibold">moeda virtual (KZ)</TiraText> — nunca
              dinheiro real. Confirma a tua idade para continuar.
            </TiraText>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: confirmed }}
              accessibilityLabel="Confirmo que tenho 18 anos ou mais"
              onPress={() => {
                setConfirmed((v) => !v);
                setError(null);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing[3],
                minHeight: 48,
                paddingHorizontal: spacing[3],
                borderRadius: radii.lg,
                borderWidth: 1,
                borderColor: confirmed ? alpha(colors.gold, 0.5) : colors.border,
                backgroundColor: alpha(colors.surface, 0.6),
              }}
            >
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: radii.sm,
                  borderWidth: 2,
                  borderColor: confirmed ? colors.gold : colors.border,
                  backgroundColor: confirmed ? colors.gold : colors.transparent,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {confirmed ? <Check width={14} height={14} color={colors.primaryForeground} /> : null}
              </View>
              <TiraText size="sm" style={{ flex: 1 }}>
                Confirmo que tenho 18 anos ou mais
              </TiraText>
            </Pressable>

            {error ? (
              <TiraText size="xs" variant="p2">
                {`⚠️ ${error}`}
              </TiraText>
            ) : null}

            <View style={{ flexDirection: 'row', gap: spacing[2] }}>
              <TiraButton variant="outline" style={{ flex: 1 }} onPress={close} disabled={busy}>
                Cancelar
              </TiraButton>
              {saveFailed ? (
                <TiraButton variant="gold" style={{ flex: 1 }} onPress={continueAnyway} disabled={busy}>
                  Continuar
                </TiraButton>
              ) : (
                <TiraButton
                  variant="gold"
                  style={{ flex: 1 }}
                  onPress={() => void submit()}
                  disabled={!confirmed || busy}
                >
                  {busy ? 'A confirmar…' : 'Confirmar'}
                </TiraButton>
              )}
            </View>
          </View>
        </TiraCard>
      </View>
    </Modal>
  );
}
