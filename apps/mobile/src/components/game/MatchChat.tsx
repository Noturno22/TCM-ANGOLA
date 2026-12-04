/**
 * MatchChat — chat privado entre os dois jogadores de uma partida online.
 *
 * As mensagens vivem em `match_messages` (RLS: só os participantes) e chegam
 * por Realtime. O botão abre um painel inferior com histórico + campo de
 * envio; mensagens do jogador ficam à direita, do adversário à esquerda.
 */
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TiraButton, TiraCard, TiraText, alpha } from '@/components/tira';
import {
  fetchMatchMessages,
  sendMatchMessage,
  subscribeToMatchMessages,
  unsubscribeChannel,
  type MatchMessage,
} from '@/lib/online/match';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, radii, spacing, typography } from '@/theme';

interface MatchChatProps {
  matchId: string;
  myUserId: string | null;
  opponentName: string;
  /** Partida terminada: permite ler mas não enviar. */
  readOnly?: boolean;
  buttonStyle?: StyleProp<ViewStyle>;
}

export function MatchChat({
  matchId,
  myUserId,
  opponentName,
  readOnly = false,
  buttonStyle,
}: MatchChatProps) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<MatchMessage[]>([]);
  const [unread, setUnread] = useState(0);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openRef = useRef(false);
  const scrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    openRef.current = open;
    if (open) setUnread(0);
  }, [open]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    setMessages([]);
    setUnread(0);

    void fetchMatchMessages(matchId).then((recent) => {
      if (active && recent) setMessages(recent);
    });

    const channel = subscribeToMatchMessages(matchId, (msg) => {
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg].slice(-100),
      );
      if (!openRef.current) setUnread((n) => n + 1);
    });

    return () => {
      active = false;
      unsubscribeChannel(channel);
    };
  }, [matchId]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending || readOnly) return;
    setSending(true);
    setError(null);
    const msg = await sendMatchMessage(matchId, text);
    setSending(false);
    if (!msg) {
      setError('Não foi possível enviar. Tenta novamente.');
      return;
    }
    setDraft('');
    setMessages((prev) =>
      prev.some((m) => m.id === msg.id) ? prev : [...prev, msg].slice(-100),
    );
  };

  return (
    <>
      <TiraButton
        variant="ghost"
        size="sm"
        fullWidth
        onPress={() => setOpen(true)}
        accessibilityLabel="Abrir o chat da partida"
        style={buttonStyle}
      >
        {unread > 0 ? `💬 Chat (${unread})` : '💬 Chat da partida'}
      </TiraButton>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: alpha(colors.bg, 0.85) }}
        >
          <Pressable style={{ flex: 1 }} onPress={() => setOpen(false)} />

          <View
            style={{
              backgroundColor: colors.card,
              borderTopLeftRadius: radii.cardLg,
              borderTopRightRadius: radii.cardLg,
              borderTopWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: spacing[4],
              paddingTop: spacing[4],
              paddingBottom: insets.bottom + spacing[4],
              gap: spacing[3],
              maxHeight: '78%',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
              <View style={{ flex: 1, gap: 2 }}>
                <TiraText size="md" weight="semibold">Chat da partida</TiraText>
                <TiraText size="xs" variant="muted" numberOfLines={1}>
                  {`A falar com ${opponentName}`}
                </TiraText>
              </View>
              <TiraButton variant="ghost" size="sm" onPress={() => setOpen(false)}>
                Fechar
              </TiraButton>
            </View>

            <TiraCard contentStyle={{ padding: spacing[2] }}>
              <ScrollView
                ref={scrollRef}
                style={{ maxHeight: 300, minHeight: 120 }}
                contentContainerStyle={{ gap: spacing[2], padding: spacing[2] }}
                onContentSizeChange={() =>
                  scrollRef.current?.scrollToEnd({ animated: true })
                }
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {messages.length === 0 ? (
                  <TiraText size="xs" variant="muted" align="center" style={{ paddingVertical: spacing[6] }}>
                    Ainda não há mensagens. Diz olá ao adversário!
                  </TiraText>
                ) : (
                  messages.map((msg) => (
                    <MessageBubble key={msg.id} msg={msg} own={msg.userId === myUserId} />
                  ))
                )}
              </ScrollView>
            </TiraCard>

            {error ? (
              <TiraText size="xs" variant="p2">{`⚠️ ${error}`}</TiraText>
            ) : null}

            {readOnly ? (
              <TiraText size="xs" variant="muted" align="center">
                A partida terminou — o chat está fechado.
              </TiraText>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing[2] }}>
                <TextInput
                  value={draft}
                  onChangeText={(v) => {
                    setDraft(v);
                    setError(null);
                  }}
                  placeholder={`Mensagem para ${opponentName}…`}
                  placeholderTextColor={colors.textMuted}
                  maxLength={280}
                  multiline
                  editable={!sending}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    maxHeight: 110,
                    borderRadius: radii.lg,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: alpha(colors.surface, 0.6),
                    paddingHorizontal: spacing[3],
                    paddingTop: spacing[2],
                    paddingBottom: spacing[2],
                    color: colors.text,
                    fontSize: typography.fontSize.sm,
                    fontFamily: typography.fontFamily.body,
                  }}
                />
                <TiraButton
                  variant="gold"
                  size="md"
                  disabled={draft.trim().length === 0 || sending}
                  onPress={() => void send()}
                  accessibilityLabel="Enviar mensagem"
                >
                  {sending ? '…' : 'Enviar'}
                </TiraButton>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

function MessageBubble({ msg, own }: { msg: MatchMessage; own: boolean }) {
  return (
    <View style={{ alignItems: own ? 'flex-end' : 'flex-start' }}>
      <View
        style={{
          maxWidth: '82%',
          paddingHorizontal: spacing[3],
          paddingVertical: spacing[2],
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: own ? alpha(colors.gold, 0.3) : colors.border,
          backgroundColor: own ? alpha(colors.gold, 0.16) : alpha(colors.surfaceAlt, 0.8),
        }}
      >
        <TiraText size="sm" style={{ color: colors.text }}>
          {msg.body}
        </TiraText>
      </View>
    </View>
  );
}
