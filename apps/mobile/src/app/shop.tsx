import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { alpha, TiraScreen } from '@/components/tira';
import {
  ShopFilters,
  type ShopCategory,
  type ShopTierFilter,
} from '@/components/shop/ShopFilters';
import { ShopHeader } from '@/components/shop/ShopHeader';
import { ShopItemCard } from '@/components/shop/ShopItemCard';
import { SkinPreview } from '@/components/shop/SkinPreview';
import {
  BOARD_SKINS,
  PIECE_SKINS,
  type BoardSkin,
  type PieceSkin,
  type SkinId,
} from '@/lib/boardSkins';
import { toast } from '@/lib/toast';
import { useT } from '@/lib/i18n/hook';
import { useAppearance } from '@/store/appearance';
import { useProfile } from '@/store/profile';
import { colors, radii, spacing, typography } from '@/theme';

export default function ShopScreen() {
  const { t } = useT();
  const [category, setCategory] = useState<ShopCategory>('pieces');
  const [tier, setTier] = useState<ShopTierFilter>('all');

  const coins = useProfile((s) => s.coins);
  const spendCoins = useProfile((s) => s.spendCoins);
  const ownedSkinIds = useAppearance((s) => s.ownedSkinIds);
  const boardSkinId = useAppearance((s) => s.boardSkinId);
  const pieceSkinId = useAppearance((s) => s.pieceSkinId);
  const setBoardSkin = useAppearance((s) => s.setBoardSkin);
  const setPieceSkin = useAppearance((s) => s.setPieceSkin);
  const ownSkin = useAppearance((s) => s.ownSkin);

  const ownedSet = new Set<SkinId>(ownedSkinIds);
  const ownedCount = [...BOARD_SKINS, ...PIECE_SKINS].filter((skin) =>
    ownedSet.has(skin.id),
  ).length;
  const totalCount = BOARD_SKINS.length + PIECE_SKINS.length;

  const visiblePieces = PIECE_SKINS.filter(
    (skin) => tier === 'all' || skin.tier === tier,
  );
  const visibleBoards = BOARD_SKINS.filter(
    (skin) => tier === 'all' || skin.tier === tier,
  );
  const visibleCount = category === 'pieces' ? visiblePieces.length : visibleBoards.length;

  function purchaseAndEquip(id: SkinId, price: number, label: string, equip: () => void) {
    const alreadyOwned = ownedSet.has(id);
    if (price === 0 && !alreadyOwned) ownSkin(id);
    if (alreadyOwned || price === 0) {
      equip();
      toast(t('shop.equipped', { label }));
      return;
    }
    if (!spendCoins(price)) {
      toast(t('shop.insufficient'), {
        description: t('shop.insufficient_desc', { missing: price - coins, label }),
      });
      return;
    }
    ownSkin(id);
    equip();
    toast(t('shop.bought'), { description: `${label} · -${price} KZ` });
  }

  function renderPiece(skin: PieceSkin) {
    return (
      <View key={skin.id} style={{ width: '48%' }}>
        <ShopItemCard
          testID={`shop-piece-${skin.id}`}
          label={skin.label}
          description={skin.description}
          tier={skin.tier}
          price={skin.price}
          coins={coins}
          owned={ownedSet.has(skin.id)}
          equipped={pieceSkinId === skin.id}
          preview={
            <SkinPreview
              kind="piece"
              p1={skin.p1}
              p2={skin.p2}
              aspect={skin.aspect}
            />
          }
          onAction={() =>
            purchaseAndEquip(skin.id, skin.price, skin.label, () => setPieceSkin(skin.id))
          }
        />
      </View>
    );
  }

  function renderBoard(skin: BoardSkin) {
    return (
      <View key={skin.id} style={{ width: '48%' }}>
        <ShopItemCard
          testID={`shop-board-${skin.id}`}
          label={skin.label}
          description={skin.description}
          tier={skin.tier}
          price={skin.price}
          coins={coins}
          owned={ownedSet.has(skin.id)}
          equipped={boardSkinId === skin.id}
          preview={<SkinPreview kind="board" source={skin.thumbnail} />}
          onAction={() =>
            purchaseAndEquip(skin.id, skin.price, skin.label, () => setBoardSkin(skin.id))
          }
        />
      </View>
    );
  }

  return (
    <TiraScreen>
      <View style={{ gap: spacing[5] }}>
        <ShopHeader coins={coins} ownedCount={ownedCount} totalCount={totalCount} />

        <ShopFilters
          category={category}
          tier={tier}
          onCategoryChange={setCategory}
          onTierChange={setTier}
        />

        {visibleCount === 0 ? (
          <View
            testID="shop-empty"
            style={{
              borderRadius: radii.xl,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: colors.border,
              backgroundColor: alpha(colors.surface, 0.4),
              padding: spacing[6],
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                fontFamily: typography.fontFamily.body,
                fontSize: typography.fontSize.sm,
                color: colors.textMuted,
                textAlign: 'center',
              }}
            >
              {t('shop.empty')}
            </Text>
          </View>
        ) : (
          <View style={{ gap: spacing[5] }}>
            {category === 'pieces' ? (
              <>
                {visiblePieces.some((skin) => skin.tier === 'free') ? (
                  <CollectionSection title={t('shop.classic')} count={visiblePieces.filter((s) => s.tier === 'free').length}>
                    {visiblePieces.filter((skin) => skin.tier === 'free').map(renderPiece)}
                  </CollectionSection>
                ) : null}
                {visiblePieces.some((skin) => skin.tier === 'premium') ? (
                  <CollectionSection title={t('shop.premium')} count={visiblePieces.filter((s) => s.tier === 'premium').length}>
                    {visiblePieces.filter((skin) => skin.tier === 'premium').map(renderPiece)}
                  </CollectionSection>
                ) : null}
              </>
            ) : (
              <CollectionSection title={t('shop.boards')} count={visibleBoards.length}>
                {visibleBoards.map(renderBoard)}
              </CollectionSection>
            )}
          </View>
        )}

        <Text
          style={{
            paddingTop: spacing[2],
            fontFamily: typography.fontFamily.body,
            fontSize: 10,
            lineHeight: 16,
            color: colors.textMuted,
            textAlign: 'center',
          }}
        >
          {t('shop.note')}
        </Text>
      </View>
    </TiraScreen>
  );
}

function CollectionSection({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: spacing[3] }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing[2],
        }}
      >
        <Text
          style={{
            fontFamily: typography.fontFamily.display,
            fontSize: typography.fontSize.lg,
            color: colors.text,
          }}
        >
          {title}
        </Text>
        <View
          style={{
            minWidth: 22,
            borderRadius: radii.pill,
            backgroundColor: alpha(colors.gold, 0.14),
            paddingHorizontal: spacing[2],
            paddingVertical: 2,
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontFamily: typography.fontFamily.body,
              fontSize: 10,
              fontWeight: typography.fontWeight.bold,
              color: colors.gold,
            }}
          >
            {count}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] }}>{children}</View>
    </View>
  );
}
