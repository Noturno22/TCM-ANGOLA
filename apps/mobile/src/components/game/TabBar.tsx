/**
 * Barra de navegação inferior — espelho de `TabBar.tsx` (web), com a tab
 * Prémios substituída por Loja (a tela de prémios passa a ser acedida pelo
 * Perfil). Visível no Home, Salas, Loja, Rankings e Perfil. Cada tab é um
 * chanfro neon pequeno (cut 8): ativa = borda verde brilhante + glow +
 * losango + ícone verde; inativas = borda esmaecida + ícone dourado;
 * labels sempre brancas.
 */
import { router, useIsFocused, usePathname } from 'expo-router';
import { Home, ShoppingBag, Trophy, User, Users } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NeonFrame } from '@/components/game/NeonFrame';
import { alpha } from '@/components/tira/alpha';
import { useT } from '@/lib/i18n/hook';
import { colors, typography } from '@/theme';

const TABS = [
  { route: '/', labelKey: 'nav.home', icon: Home },
  { route: '/rooms', labelKey: 'nav.rooms', icon: Users },
  { route: '/shop', labelKey: 'nav.shop', icon: ShoppingBag },
  { route: '/rankings', labelKey: 'nav.rankings', icon: Trophy },
  { route: '/profile', labelKey: 'nav.profile', icon: User },
] as const;

const TAB_ROUTES = new Set(['/', '/rooms', '/shop', '/rankings', '/profile']);

const NEON_GREEN = '#2DFF7E';
const NEON_QUIET = 'rgba(45, 255, 120, 0.22)';

export function TabBar() {
  const pathname = usePathname();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { t } = useT();

  if (!isFocused || !TAB_ROUTES.has(pathname)) return null;

  return (
    <View
      accessibilityLabel="Navegação principal"
      style={{
        backgroundColor: alpha(colors.bg, 0.95), // web: bg-background/95
        borderTopWidth: 1,
        borderTopColor: 'rgba(45, 255, 120, 0.25)',
        paddingHorizontal: 4,
        paddingTop: 6,
        paddingBottom: Math.max(insets.bottom, 4.5), // pb max(0.25rem@18px, safe-area)
        flexDirection: 'row',
      }}
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = pathname === tab.route;
        const iconColor = isActive ? NEON_GREEN : colors.gold;
        const label = t(tab.labelKey);
        return (
          <Pressable
            key={tab.route}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: isActive }}
            onPress={() => {
              if (pathname !== tab.route) router.navigate(tab.route);
            }}
            style={({ pressed }) => ({
              flex: 1,
              marginHorizontal: 2,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <NeonFrame
              cut={8}
              glow={isActive}
              borderColor={isActive ? NEON_GREEN : NEON_QUIET}
              fill={isActive ? 'rgba(5, 12, 8, 0.92)' : 'rgba(5, 12, 8, 0.45)'}
              strokeWidth={isActive ? 2 : 1}
              style={{ width: '100%' }}
              contentStyle={{
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                paddingVertical: 8,
                minHeight: 48,
              }}
            >
              <Icon size={20} color={iconColor} />
              <Text
                style={{
                  fontSize: 11,
                  color: colors.white,
                  fontWeight: isActive
                    ? typography.fontWeight.semibold
                    : typography.fontWeight.medium,
                  fontFamily: typography.fontFamily.body,
                }}
              >
                {label}
              </Text>
            </NeonFrame>
            {isActive ? (
              <View
                style={{
                  position: 'absolute',
                  top: -4,
                  left: '50%',
                  marginLeft: -4.5,
                  width: 9,
                  height: 9,
                  backgroundColor: NEON_GREEN,
                  transform: [{ rotate: '45deg' }],
                  zIndex: 2,
                }}
              />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
