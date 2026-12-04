import { alpha, Pill, SegmentedControl } from '@/components/tira';
import { useT } from '@/lib/i18n/hook';
import { colors, spacing } from '@/theme';
import { View } from 'react-native';

export type ShopCategory = 'pieces' | 'boards';
export type ShopTierFilter = 'all' | 'free' | 'premium';

export function ShopFilters({
  category,
  tier,
  onCategoryChange,
  onTierChange,
}: {
  category: ShopCategory;
  tier: ShopTierFilter;
  onCategoryChange: (value: ShopCategory) => void;
  onTierChange: (value: ShopTierFilter) => void;
}) {
  const { t } = useT();
  const CATEGORY_OPTIONS = [
    { value: 'pieces', label: t('shop.pieces') },
    { value: 'boards', label: t('shop.boards') },
  ] as const;
  const TIER_OPTIONS: readonly { label: string; value: ShopTierFilter }[] = [
    { label: t('shop.all'), value: 'all' },
    { label: t('shop.free'), value: 'free' },
    { label: 'Premium', value: 'premium' },
  ];
  return (
    <View style={{ gap: spacing[3] }}>
      <SegmentedControl
        options={CATEGORY_OPTIONS}
        value={category}
        onChange={onCategoryChange}
        testID="shop-category"
      />
      <View
        testID="shop-tier-filter"
        style={{
          flexDirection: 'row',
          gap: spacing[2],
          borderRadius: 999,
          borderWidth: 1,
          borderColor: alpha(colors.gold, 0.12),
          backgroundColor: alpha(colors.surface, 0.4),
          padding: spacing[1],
        }}
      >
        {TIER_OPTIONS.map((option) => (
          <View key={option.value} style={{ flex: 1 }}>
            <Pill active={tier === option.value} onPress={() => onTierChange(option.value)}>
              {option.label}
            </Pill>
          </View>
        ))}
      </View>
    </View>
  );
}
