/**
 * Layout raiz — Stack (expo-router) com tema escuro do casino.
 * Inicializa a sessão Supabase, aplica o login obrigatório nas rotas online e
 * o gate 18+ no arranque, e limpa os stores dependentes de sessão ao terminar
 * sessão.
 *
 * Fontes: Inter + Bebas Neue + Geist Mono (mesmas da web). No expo web o
 * @font-face está em global.css; no nativo são carregadas em background com
 * expo-font. A UI monta de imediato — fonts são um progressivo, não um gate.
 */
import '../../global.css';
import { DarkTheme, Stack, ThemeProvider, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Font from 'expo-font';
import { colorScheme, vars } from 'nativewind';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoadingScreen } from '@/components/LoadingScreen';
import { isOnlineRoute } from '@/lib/authRoutes';
import { useAge } from '@/store/age';
import { useAuth } from '@/store/auth';
import { useMatch } from '@/store/match';
import { colors } from '@/theme';
import { darkVars } from '@/theme/tokens';

const FONT_ASSETS = {
  Inter: require('../../assets/fonts/Inter.ttf'),
  'Bebas Neue': require('../../assets/fonts/BebasNeue.ttf'),
  'Geist Mono': require('../../assets/fonts/GeistMono.ttf'),
} as const;

export default function RootLayout() {
  const userId = useAuth((s) => s.user?.id ?? null);
  const initialized = useAuth((s) => s.initialized);
  const initialize = useAuth((s) => s.initialize);
  const themeVars = useMemo(() => vars(darkVars), []);
  const router = useRouter();
  const pathname = usePathname();
  const requiresAuth = isOnlineRoute(pathname);

  useEffect(() => {
    // Nativo (Font.loadAsync) e web (expo-font usa a FontFace API) — o
    // require resolve para um asset do Metro nos dois casos. Falha de fonte
    // não bloqueia a montagem da UI; o sistema usa a fonte fallback.
    void Font.loadAsync(FONT_ASSETS).catch(() => undefined);
  }, []);

  useEffect(() => {
    colorScheme.set('dark');
  }, []);

  useEffect(() => {
    // Falha na sessão não pode prender o LoadingScreen.
    void initialize().catch(() => {
      useAuth.setState({ loading: false, initialized: true });
    });
  }, [initialize]);

  useEffect(() => {
    if (userId) {
      void useAge.getState().load();
    } else {
      useAge.getState().reset();
      useMatch.getState().leave();
    }
  }, [userId]);

  // Login obrigatório para o jogo online: convidados são enviados para /auth
  // e, depois de entrar, voltam à rota pedida (parâmetro `next`).
  useEffect(() => {
    if (!initialized || userId || !requiresAuth) return;
    router.replace({ pathname: '/auth', params: { next: pathname } });
  }, [initialized, userId, requiresAuth, pathname, router]);

  if (!initialized) return <LoadingScreen />;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={DarkTheme}>
        <View style={themeVars} className="flex-1">
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              animation: 'slide_from_right',
            }}
          />
        </View>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
