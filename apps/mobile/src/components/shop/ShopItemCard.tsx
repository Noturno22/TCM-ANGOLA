import { Check, Coins, Lock } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { GameButton, GameCard } from '@/components/game/ui';
import { alpha } from '@/components/tira';
import type { SkinTier } from '@/lib/boardSkins';
import { useT } from '@/lib/i18n/hook';
import { colors, radii, spacing, typography } from '@/theme';

export interface ShopItemCardProps {
  testID: string;
  label: string;
  description?: string;
  tier: SkinTier;
  price: number;
  coins: number;
  owned: boolean;
  equipped: boolean;
  preview: ReactNode;
  onAction: () => void;
}

export function ShopItemCard({
  testID,
  label,
  description,
  tier,
  price,
  coins,
  owned,
  equipped,
  preview,
  onAction,
}: ShopItemCardProps) {
  const { t } = useT();
  const canAfford = coins >= price;
  const premium = tier === 'premium';

  return (
    <View testID={testID}>
      <GameCard
        glow={equipped ? 'gold' : null}
        style={{
          padding: spacing[3],
          gap: spacing[3],
          borderColor: equipped ? alpha(colors.gold, 0.55) : alpha(colors.white, 0.05),
        }}
      >
        <View style={{ position: 'relative' }}>
          {preview}
          <View
            style={{
              position: 'absolute',
              left: spacing[2],
              top: spacing[2],
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              borderRadius: radii.pill,
              borderWidth: 1,
              borderColor: premium ? alpha(colors.gold, 0.4) : colors.border,
              backgroundColor: alpha(colors.bg, 0.88),
              paddingHorizontal: spacing[2],
              paddingVertical: 3,
            }}
          >
            <Text
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: 9,
                fontWeight: typography.fontWeight.bold,
                letterSpacing: 0.8,
                color: premium ? colors.gold : colors.textMuted,
              }}
            >
              {premium ? 'PREMIUM' : t('shop.free').toUpperCase()}
            </Text>
          </View>
          {equipped ? (
            <View
              style={{
                position: 'absolute',
                right: -4,
                top: -4,
                width: 24,
                height: 24,
                borderRadius: radii.pill,
                backgroundColor: colors.gold,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Check size={14} color={colors.primaryForeground} />
            </View>
          ) : null}
        </View>

        <View style={{ minHeight: 58, gap: 2 }}>
          <Text
            numberOfLines={1}
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: typography.fontSize.sm,
              fontWeight: typography.fontWeight.semibold,
              color: colors.text,
            }}
          >
            {label}
          </Text>
          <Text
            numberOfLines={2}
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: typography.fontSize.xs,
              lineHeight: 15,
              color: colors.textMuted,
            }}
          >
            {description ?? (premium ? t('shop.premium_desc') : t('shop.free_desc'))}
          </Text>
        </View>

        {equipped ? (
          <View
            style={{
              height: spacing[12],
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing[2],
              borderRadius: radii.xl,
              backgroundColor: alpha(colors.gold, 0.15),
              borderWidth: 1,
              borderColor: alpha(colors.gold, 0.35),
            }}
          >
            <Check size={15} color={colors.gold} />
            <Text
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: typography.fontSize.xs,
                fontWeight: typography.fontWeight.semibold,
                color: colors.gold,
              }}
            >
              {t('shop.equipped_label')}
            </Text>
          </View>
        ) : owned ? (
          <GameButton
            variant="outline"
            onPress={onAction}
            style={{ width: '100%', height: spacing[12] }}
            textStyle={{ fontSize: typography.fontSize.xs }}
          >
            {t('shop.equip')}
          </GameButton>
        ) : (
          <GameButton
            variant={canAfford ? 'primary' : 'ghost'}
            onPress={onAction}
            disabled={!canAfford}
            style={{ width: '100%', height: spacing[12] }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[1] }}>
              {canAfford ? (
                <Coins size={14} color={colors.primaryForeground} />
              ) : (
                <Lock size={14} color={colors.textMuted} />
              )}
              <Text
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: typography.fontSize.xs,
                  fontWeight: typography.fontWeight.semibold,
                  color: canAfford ? colors.primaryForeground : colors.textMuted,
                }}
              >
                {canAfford
                  ? `${price} KZ`
                  : t('shop.missing', { n: price - coins })}
              </Text>
            </View>
          </GameButton>
        )}
      </GameCard>
    </View>
  );
}
