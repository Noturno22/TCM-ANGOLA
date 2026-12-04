import { Coins, Sparkles } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { alpha } from '@/components/tira';
import { useT } from '@/lib/i18n/hook';
import { colors, radii, spacing, typography } from '@/theme';

export function ShopHeader({
  coins,
  ownedCount,
  totalCount,
}: {
  coins: number;
  ownedCount: number;
  totalCount: number;
}) {
  const { t, lang } = useT();
  return (
    <View
      testID="shop-header"
      style={{
        borderRadius: radii.cardXl,
        borderWidth: 1,
        borderColor: alpha(colors.gold, 0.28),
        backgroundColor: colors.card,
        padding: spacing[5],
        overflow: 'hidden',
        gap: spacing[4],
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 220,
          height: 220,
          borderRadius: 999,
          right: -90,
          top: -110,
          backgroundColor: alpha(colors.gold, 0.12),
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 140,
          height: 140,
          borderRadius: 999,
          right: 10,
          top: -40,
          backgroundColor: alpha(colors.gold, 0.06),
        }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] }}>
        <View style={{ flex: 1, minWidth: 0, gap: spacing[1] }}>
          <Text
            style={{
              fontFamily: typography.fontFamily.display,
              fontSize: typography.fontSize['5xl'],
              lineHeight: typography.fontSize['5xl'],
              letterSpacing: typography.letterSpacing.display * 2,
              color: colors.text,
              includeFontPadding: false,
            }}
          >
            {t('nav.shop').toUpperCase()}
          </Text>
          <Text
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: typography.fontSize.sm,
              color: colors.textMuted,
              lineHeight: 22,
            }}
          >
            {t('shop.subtitle')}
          </Text>
        </View>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: radii.xl,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: alpha(colors.gold, 0.14),
            borderWidth: 1,
            borderColor: alpha(colors.gold, 0.35),
          }}
        >
          <Sparkles size={20} color={colors.gold} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing[2] }}>
        <View
          testID="shop-balance"
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing[2],
            borderRadius: radii.xl,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: alpha(colors.bg, 0.55),
            paddingHorizontal: spacing[3],
            paddingVertical: spacing[3],
          }}
        >
          <Coins size={20} color={colors.gold} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 10,
                letterSpacing: 1,
                color: colors.textMuted,
                textTransform: 'uppercase',
              }}
            >
               {t('wallet.balance')}
            </Text>
            <Text
              style={{
                fontFamily: typography.fontFamily.display,
                fontSize: typography.fontSize.xl,
                color: colors.gold,
                fontVariant: ['tabular-nums'],
              }}
            >
              {coins.toLocaleString(lang)} KZ
            </Text>
          </View>
        </View>
        <View
          testID="shop-collection-progress"
          style={{
            width: 96,
            borderRadius: radii.xl,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: alpha(colors.bg, 0.55),
            paddingHorizontal: spacing[3],
            paddingVertical: spacing[3],
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: 10,
              letterSpacing: 1,
              color: colors.textMuted,
              textTransform: 'uppercase',
            }}
          >
            {t('shop.collection')}
          </Text>
          <Text
            style={{
              fontFamily: typography.fontFamily.display,
              fontSize: typography.fontSize.xl,
              color: colors.text,
            }}
          >
            {ownedCount}/{totalCount}
          </Text>
        </View>
      </View>
    </View>
  );
}
