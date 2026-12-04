/**
 * Auth — entrar/criar conta com Google ou email e palavra-passe (Supabase Auth).
 *
 * Ao autenticar, o layout raiz passa a reconhecer a sessão e o perfil sincroniza
 * os números do servidor. Sem backend/config Google, mostramos um aviso.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { TiraButton, TiraCard, TiraHeading, TiraScreen, TiraText, alpha } from '@/components/tira';
import { isOnlineRoute } from '@/lib/authRoutes';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useT } from '@/lib/i18n/hook';
import { useAuth } from '@/store/auth';
import { colors, radii, spacing } from '@/theme';

type Mode = 'signin' | 'signup';

function goBack(): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

export default function AuthScreen() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { user, pending, error, info, signInWithEmail, signInWithGoogle, signUpWithEmail, clearError } =
    useAuth();
  const { t } = useT();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  /** Depois de autenticar, retoma a rota online pedida (ou vai para as salas). */
  const finishAuth = () => {
    if (typeof next === 'string' && isOnlineRoute(next)) {
      router.replace(next as never);
      return;
    }
    router.replace('/rooms');
  };

  /** Retoma a rota online quando a sessão aparece após um redirect externo. */
  useEffect(() => {
    if (!user) return;
    if (typeof next === 'string' && isOnlineRoute(next)) {
      router.replace(next as never);
    }
  }, [user, next]);

  const submit = async () => {
    if (!email.trim() || !password || pending) return;
    const ok =
      mode === 'signin'
        ? await signInWithEmail(email.trim(), password)
        : await signUpWithEmail(email.trim(), password);
    if (ok) finishAuth();
  };

  const switchMode = () => {
    clearError();
    setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
  };

  const googleSignIn = async () => {
    const ok = await signInWithGoogle();
    if (ok) finishAuth();
  };

  if (user) {
    return (
      <TiraScreen title={t('settings.account')} showBack>
        <TiraCard glow="p1">
          <View style={{ alignItems: 'center', gap: spacing[3] }}>
            <TiraText style={{ fontSize: 44 }}>✅</TiraText>
            <TiraHeading level="h3">{t('auth.signed_in')}</TiraHeading>
            <TiraText size="xs" variant="muted" align="center">
              {user.email ?? user.phone ?? user.id}
            </TiraText>
            <TiraButton variant="gold" fullWidth onPress={finishAuth}>
              {t('auth.continue')}
            </TiraButton>
            <TiraButton variant="outline" fullWidth onPress={() => void useAuth.getState().signOut()}>
              {t('auth.sign_out')}
            </TiraButton>
          </View>
        </TiraCard>
      </TiraScreen>
    );
  }

  return (
    <TiraScreen title={t('settings.account')} subtitle={t('auth.online')} showBack>
      {next ? (
        <View
          style={{
            flexDirection: 'row',
            gap: spacing[3],
            padding: spacing[3],
            borderRadius: radii.xl,
            borderWidth: 1,
            borderColor: alpha(colors.gold, 0.3),
            backgroundColor: alpha(colors.gold, 0.1),
          }}
        >
          <TiraText size="sm" variant="gold">
            🔒
          </TiraText>
          <TiraText size="xs" variant="gold" style={{ flex: 1 }}>
            {t('auth.online_requires')}
          </TiraText>
        </View>
      ) : null}

      {!isSupabaseConfigured ? (
        <View
          style={{
            flexDirection: 'row',
            gap: spacing[3],
            padding: spacing[3],
            borderRadius: radii.xl,
            borderWidth: 1,
            borderColor: alpha(colors.orange, 0.3),
            backgroundColor: alpha(colors.orange, 0.1),
          }}
        >
          <TiraText size="sm" variant="orange">
            ℹ️
          </TiraText>
          <TiraText size="xs" variant="orange" style={{ flex: 1 }}>
            {t('auth.backend_off')}
          </TiraText>
        </View>
      ) : null}

      <TiraCard>
        <View style={{ gap: spacing[4] }}>
          <View style={{ gap: 2 }}>
            <TiraHeading level="display" style={{ letterSpacing: 0.844, lineHeight: 40.5 }}>{mode === 'signin' ? t('welcome.login') : t('welcome.create')}</TiraHeading>
            <TiraText size="xs" variant="muted">
              {mode === 'signin' ? t('auth.signin_hint') : t('auth.signup_hint')}
            </TiraText>
          </View>

          <TiraButton
            variant="outline"
            fullWidth
            disabled={pending || !isSupabaseConfigured}
            onPress={() => void googleSignIn()}
          >
            {pending ? t('auth.processing') : t('auth.google')}
          </TiraButton>

          <TiraText size="xs" variant="muted" align="center">
            {t('auth.or')}
          </TiraText>

          <Field
            label={t('auth.email')}
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              clearError();
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            placeholder={t('auth.email_ph')}
          />
          <Field
            label={t('auth.password')}
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              clearError();
            }}
            secureTextEntry
            autoCapitalize="none"
            placeholder={t('auth.password_ph')}
          />

          {error ? (
            <TiraText size="xs" variant="p2">
              {`⚠️ ${error}`}
            </TiraText>
          ) : null}
          {info ? (
            <TiraText size="xs" variant="p1">
              {`✉️ ${info}`}
            </TiraText>
          ) : null}

          <TiraButton
            variant="gold"
            fullWidth
            disabled={!email.trim() || !password || pending || !isSupabaseConfigured}
            onPress={() => void submit()}
          >
            {pending ? t('auth.processing') : mode === 'signin' ? t('welcome.login') : t('welcome.create')}
          </TiraButton>

          <TiraButton variant="ghost" fullWidth onPress={switchMode}>
            {mode === 'signin' ? t('auth.to_signup') : t('auth.to_signin')}
          </TiraButton>
        </View>
      </TiraCard>

      <TiraButton variant="outline" fullWidth onPress={goBack}>
        {t('auth.offline')}
      </TiraButton>

      <TiraText size="xs" variant="muted" align="center">
        {t('auth.virtual_note')}
      </TiraText>
    </TiraScreen>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  autoComplete,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'sentences';
  autoComplete?: 'email' | 'password' | 'off';
}) {
  return (
    <View style={{ gap: spacing[2] }}>
      <TiraText
        size="xs"
        weight="semibold"
        variant="muted"
        style={{ textTransform: 'uppercase', letterSpacing: 1 }}
      >
        {label}
      </TiraText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        autoCorrect={false}
        style={{
          height: 44,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: alpha(colors.surface, 0.6),
          paddingHorizontal: spacing[3],
          color: colors.text,
          fontSize: 15.75,
        }}
      />
    </View>
  );
}
