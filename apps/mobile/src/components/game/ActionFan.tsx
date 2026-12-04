/**
 * ActionFan — menu de ações da partida em leque.
 *
 * Substitui a barra de dois botões do rodapé por um único botão flutuante
 * centrado no fundo. Ao abrir, as ações distribuem-se num arco acima do
 * botão (leque), libertando altura vertical para o tabuleiro.
 *
 * Animação com a API `Animated` já usada no ecrã (sem dependência nova),
 * `useNativeDriver` no nativo e desligada quando "reduzir animações" está ativo.
 */
import * as Haptics from 'expo-haptics';
import type { ComponentType } from 'react';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';
import { Menu, X } from 'lucide-react-native';
import { playSound } from '@/lib/sound';
import { spacing, typography } from '@/theme';
import { TONE, type NeonTone } from './neon';

const useNativeDriver = Platform.OS !== 'web';

const FAB_SIZE = 56;
const ITEM_SIZE = 52;
const RADIUS = 106;
const START_ANGLE = 205;
const END_ANGLE = 335;

type IconComponent = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export interface ActionFanItem {
  icon: IconComponent;
  label: string;
  tone: NeonTone;
  disabled?: boolean;
  onPress: () => void;
}

interface ActionFanProps {
  items: readonly ActionFanItem[];
  placement?: 'bottom' | 'header';
  bottomInset?: number;
  topInset?: number;
  reduceMotion: boolean;
}

function geometry(index: number, count: number, placement: 'bottom' | 'header') {
  if (placement === 'header') {
    const column = index % 2;
    const row = Math.floor(index / 2);
    return { x: -column * ITEM_SIZE, y: ITEM_SIZE + row * ITEM_SIZE };
  }
  const degrees = count <= 1 ? 270 : START_ANGLE + ((END_ANGLE - START_ANGLE) * index) / (count - 1);
  const rad = (degrees * Math.PI) / 180;
  return { x: Math.cos(rad) * RADIUS, y: Math.sin(rad) * RADIUS };
}

export const ActionFan = memo(function ActionFan({
  items,
  placement = 'bottom',
  bottomInset = 0,
  topInset = 0,
  reduceMotion,
}: ActionFanProps) {
  const [open, setOpen] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const toValue = open ? 1 : 0;
    if (reduceMotion) {
      progress.setValue(toValue);
      return;
    }
    const anim = Animated.timing(progress, {
      toValue,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver,
    });
    anim.start();
    return () => anim.stop();
  }, [open, reduceMotion, progress]);

  const close = useCallback(() => setOpen(false), []);

  const toggle = useCallback(() => {
    Haptics.selectionAsync().catch(() => undefined);
    playSound('click');
    setOpen((v) => !v);
  }, []);

  const animated = useMemo(
    () =>
      items.map((_, index) => {
        const { x, y } = geometry(index, items.length, placement);
        return {
          translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, x] }),
          translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, y] }),
          scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
        };
      }),
    [items, placement, progress],
  );

  const menuOpacity = useMemo(
    () => progress.interpolate({ inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: 'clamp' }),
    [progress],
  );
  const closeOpacity = useMemo(
    () => progress.interpolate({ inputRange: [0.55, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
    [progress],
  );
  const closeRotation = useMemo(
    () => progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }),
    [progress],
  );

  const handleItem = useCallback(
    (item: ActionFanItem) => {
      if (item.disabled) return;
      setOpen(false);
      Haptics.selectionAsync().catch(() => undefined);
      playSound('click');
      item.onPress();
    },
    [],
  );

  const triggerSize = placement === 'header' ? 44 : FAB_SIZE;

  return (
    <>
      {open ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar menu de ações"
          onPress={close}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            zIndex: 40,
            backgroundColor: 'rgba(3,7,5,0.55)',
          }}
        />
      ) : null}

      <View
        pointerEvents="box-none"
        style={
          placement === 'header'
            ? {
                position: 'absolute',
                top: topInset,
                right: spacing[2],
                zIndex: 50,
                alignItems: 'flex-start',
              }
            : {
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: Math.max(8, bottomInset) + 6,
                zIndex: 50,
                alignItems: 'center',
              }
        }
      >
        <View style={{ width: triggerSize, height: triggerSize, alignItems: 'center', justifyContent: 'center' }}>
          {items.map((item, index) => {
            const Icon = item.icon;
            const c = TONE[item.tone];
            const a = animated[index];
            return (
              <Animated.View
                key={item.label}
                pointerEvents={open ? 'auto' : 'none'}
                accessibilityElementsHidden={!open}
                importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
                style={{
                  position: 'absolute',
                  width: ITEM_SIZE,
                  height: ITEM_SIZE,
                  opacity: a.opacity,
                  transform: [
                    { translateX: a.translateX },
                    { translateY: a.translateY },
                    { scale: a.scale },
                  ],
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ disabled: item.disabled }}
                  disabled={item.disabled}
                  onPress={() => handleItem(item)}
                  style={({ pressed }) => ({
                    width: ITEM_SIZE,
                    height: ITEM_SIZE,
                    borderRadius: ITEM_SIZE / 2,
                    borderWidth: 1.5,
                    borderColor: c.border,
                    backgroundColor: c.bg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                    opacity: item.disabled ? 0.4 : pressed ? 0.75 : 1,
                    shadowColor: c.shadow,
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: item.disabled ? 0 : 0.6,
                    shadowRadius: 8,
                    elevation: item.disabled ? 0 : 4,
                  })}
                >
                  <Icon size={18} color={c.text} strokeWidth={2.4} />
                  <Text
                    numberOfLines={1}
                    style={{
                      maxWidth: ITEM_SIZE - 4,
                      color: c.text,
                      fontSize: 8,
                      fontFamily: typography.fontFamily.body,
                      fontWeight: typography.fontWeight.bold,
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              </Animated.View>
            );
          })}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={open ? 'Fechar menu de ações' : 'Abrir menu de ações'}
            accessibilityState={{ expanded: open }}
            onPress={toggle}
            style={({ pressed }) => ({
              width: triggerSize,
              height: triggerSize,
              borderRadius: triggerSize / 2,
              borderWidth: 2,
              borderColor: 'rgba(45,255,120,0.9)',
              backgroundColor: 'rgba(6,13,9,0.94)',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.8 : 1,
              shadowColor: 'rgba(45,255,120,0.6)',
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.85,
              shadowRadius: 14,
              elevation: 6,
            })}
          >
            <Animated.View style={{ position: 'absolute', opacity: menuOpacity }}>
              <Menu size={24} color="#FFFFFF" strokeWidth={2.4} />
            </Animated.View>
            <Animated.View style={{ position: 'absolute', opacity: closeOpacity, transform: [{ rotate: closeRotation }] }}>
              <X size={24} color="#FFFFFF" strokeWidth={2.4} />
            </Animated.View>
          </Pressable>
        </View>
      </View>
    </>
  );
});
