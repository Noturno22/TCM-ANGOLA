/**
 * Seletor de tabuleiro e peças — UI pura sobre a store de apariência.
 *
 * As mesmas listas do `boardSkins.ts` alimentam o Board e este picker,
 * garantindo que a miniatura escolhida corresponde ao asset usado na partida.
 */
import { Lock } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { alpha } from '@/components/tira';
import { BOARD_SKINS, PIECE_SKINS } from '@/lib/boardSkins';
import { useAppearance } from '@/store/appearance';
import { colors, radii, spacing, typography } from '@/theme';

const CARD_WIDTH = 92;
const THUMB_HEIGHT = 52;

export function AppearancePicker() {
  const boardSkinId = useAppearance((s) => s.boardSkinId);
  const pieceSkinId = useAppearance((s) => s.pieceSkinId);
  const ownedSkinIds = useAppearance((s) => s.ownedSkinIds);
  const setBoardSkin = useAppearance((s) => s.setBoardSkin);
  const setPieceSkin = useAppearance((s) => s.setPieceSkin);
  const owned = new Set(ownedSkinIds);

  return (
    <View style={{ gap: spacing[4] }}>
      <PickerRow label="Tabuleiro">
        {BOARD_SKINS.map((skin) => {
          const locked = skin.tier === 'premium' && !owned.has(skin.id);
          return (
            <SkinCard
              key={skin.id}
              label={skin.label}
              selected={boardSkinId === skin.id}
              locked={locked}
              price={skin.price}
              accessibilityLabel={`Tabuleiro ${skin.label}${locked ? ', bloqueado. Compra na loja.' : ''}`}
              testID={`appearance-board-${skin.id}`}
              onPress={locked ? undefined : () => setBoardSkin(skin.id)}
            >
              <Image
                source={skin.thumbnail}
                resizeMode="cover"
                style={{ width: '100%', height: THUMB_HEIGHT }}
              />
            </SkinCard>
          );
        })}
      </PickerRow>

      <PickerRow label="Peças">
        {PIECE_SKINS.map((skin) => {
          const locked = skin.tier === 'premium' && !owned.has(skin.id);
          return (
            <SkinCard
              key={skin.id}
              label={skin.label}
              selected={pieceSkinId === skin.id}
              locked={locked}
              price={skin.price}
              accessibilityLabel={`Peças ${skin.label}${locked ? ', bloqueada. Compra na loja.' : ''}`}
              testID={`appearance-piece-${skin.id}`}
              onPress={locked ? undefined : () => setPieceSkin(skin.id)}
            >
              <View
                style={{
                  height: THUMB_HEIGHT,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: spacing[1],
                }}
              >
                <Image
                  source={skin.p1}
                  resizeMode="contain"
                  style={{ width: 30, height: 38 }}
                />
                <Image
                  source={skin.p2}
                  resizeMode="contain"
                  style={{ width: 30, height: 38 }}
                />
              </View>
              {locked ? (
                <View
                  style={{
                    position: 'absolute',
                    right: spacing[1],
                    top: spacing[1],
                    width: 20,
                    height: 20,
                    borderRadius: radii.pill,
                    backgroundColor: alpha(colors.bg, 0.85),
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Lock size={12} color={colors.gold} />
                </View>
              ) : null}
            </SkinCard>
          );
        })}
      </PickerRow>
    </View>
  );
}

function PickerRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View>
      <Text
        style={{
          marginBottom: spacing[2],
          fontFamily: typography.fontFamily.body,
          fontSize: typography.fontSize.sm,
          fontWeight: typography.fontWeight.semibold,
          color: colors.text,
        }}
      >
        {label}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing[2], paddingRight: spacing[1] }}
      >
        {children}
      </ScrollView>
    </View>
  );
}

function SkinCard({
  label,
  selected,
  locked,
  price,
  accessibilityLabel,
  testID,
  onPress,
  children,
}: {
  label: string;
  selected: boolean;
  locked: boolean;
  price: number;
  accessibilityLabel: string;
  testID: string;
  onPress?: () => void;
  children: ReactNode;
}) {
  const borderColor = selected ? colors.gold : locked ? alpha(colors.textMuted, 0.25) : colors.border;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled: locked }}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      disabled={locked}
      onPress={onPress}
      style={({ pressed }) => ({
        width: CARD_WIDTH,
        padding: spacing[2],
        borderRadius: radii.xl,
        borderWidth: 2,
        borderColor,
        backgroundColor: selected ? alpha(colors.gold, 0.1) : alpha(colors.surface, 0.4),
        gap: spacing[2],
        opacity: locked ? 0.55 : pressed ? 0.85 : 1,
      })}
    >
      <View
        style={{
          height: THUMB_HEIGHT,
          borderRadius: radii.md,
          backgroundColor: colors.surfaceAlt,
          overflow: 'hidden',
        }}
      >
        {children}
      </View>
      <Text
        numberOfLines={1}
        style={{
          fontFamily: typography.fontFamily.body,
          fontSize: typography.fontSize.xs,
          fontWeight: typography.fontWeight.semibold,
          color: selected ? colors.gold : colors.text,
        }}
      >
        {label}
      </Text>
      {locked ? (
        <Text
          style={{
            fontFamily: typography.fontFamily.body,
            fontSize: 10,
            color: colors.gold,
            textAlign: 'center',
          }}
        >
          {`${price} KZ`}
        </Text>
      ) : null}
    </Pressable>
  );
}
