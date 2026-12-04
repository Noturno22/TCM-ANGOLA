/**
 * Área reservada para anúncios — faixa horizontal neon (chanfro verde,
 * Megaphone dourado, ANÚNCIO + Google Ads, chevron à direita).
 * Placeholder; em produção substituir por AdMob/AdSense nativo.
 */
import { ChevronRight, Megaphone } from 'lucide-react-native';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { NeonFrame } from '@/components/game/NeonFrame';
import { colors, spacing, typography } from '@/theme';

export type AdFormat = 'banner-top' | 'banner-inline' | 'square' | 'responsive';

const HEIGHTS: Record<AdFormat, number> = {
  'banner-top': 90,
  'banner-inline': 100,
  square: 250,
  responsive: 120,
};

const NEON_GREEN = '#2DFF7E';

export interface AdSlotProps {
  format?: AdFormat;
  showLabel?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function AdSlot({ format = 'responsive', showLabel = true, style }: AdSlotProps) {
  return (
    <NeonFrame
      cut={10}
      glow
      accessibilityLabel="Espaço publicitário"
      style={[
        { width: '100%', height: HEIGHTS[format] },
        format === 'square' ? { maxWidth: 300, alignSelf: 'center' } : null,
        style,
      ]}
      contentStyle={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[3],
        paddingHorizontal: spacing[4],
      }}
    >
      <Megaphone size={22} color={colors.gold} />
      <View style={{ flex: 1, minWidth: 0 }}>
        {showLabel ? (
          <>
            <Text
              style={{
                fontSize: 11,
                letterSpacing: 1.2,
                textTransform: 'uppercase',
                fontWeight: typography.fontWeight.semibold,
                color: NEON_GREEN,
                fontFamily: typography.fontFamily.body,
              }}
            >
              Anúncio
            </Text>
            <Text
              style={{
                fontSize: typography.fontSize.xs,
                color: colors.white,
                marginTop: 2,
                fontFamily: typography.fontFamily.body,
              }}
            >
              Google Ads
            </Text>
          </>
        ) : null}
      </View>
      <ChevronRight size={20} color={colors.text} />
    </NeonFrame>
  );
}
