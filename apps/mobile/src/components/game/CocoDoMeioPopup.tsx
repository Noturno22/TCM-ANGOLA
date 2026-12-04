import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Text, View, type ViewStyle } from 'react-native';
import { alpha } from '@/components/tira/alpha';
import { playSound } from '@/lib/sound';
import { useSettings } from '@/store/settings';
import { colors, radii, spacing, typography } from '@/theme';

const useNativeDriver = Platform.OS !== 'web';

/** Auto-oculta o alerta passados estes ms após cada ativação. */
const HIDE_AFTER_MS = 3500;

export function CocoDoMeioPopup({ active }: { active: boolean }) {
  const reduceMotion = useSettings((s) => s.reduceMotion);
  const [activation, setActivation] = useState(0);
  const [hidden, setHidden] = useState(true);
  const wasActive = useRef(false);

  // Edge-trigger: uma vez por transição false→true (som uma vez por ativação).
  useEffect(() => {
    if (active && !wasActive.current) {
      setActivation((v) => v + 1);
      setHidden(false);
      playSound('coco');
    }
    if (!active && wasActive.current) {
      setHidden(true);
    }
    wasActive.current = active;
  }, [active]);

  // Auto-hide ~3.5s após cada ativação (mantém o componente montado, só escondido).
  useEffect(() => {
    if (activation === 0 || hidden) return;
    const timer = setTimeout(() => setHidden(true), HIDE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [activation, hidden]);

  if (activation === 0) return null;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        zIndex: 60,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {/* key={activation} reinicia todas as animações a cada gatilho. */}
      <CocoAlert key={activation} hidden={hidden} reduceMotion={reduceMotion} />
    </View>
  );
}

/**
 * Alerta central: starburst + 🥥 + banner pulsante + linha secundária.
 * Montado por ativação (via key) — entrada corre no mount; `hidden` dispara a saída.
 */
function CocoAlert({
  hidden,
  reduceMotion,
}: {
  hidden: boolean;
  reduceMotion: boolean;
}) {
  // Stage — visibilidade global (entrada fade + saída scale/fade/y).
  const [stageOpacity] = useState(() => new Animated.Value(0));
  const [stageScale] = useState(() => new Animated.Value(1));
  const [stageY] = useState(() => new Animated.Value(0));

  // Coco — spring com overshoot + bob contínuo.
  const [cocoScale] = useState(() => new Animated.Value(reduceMotion ? 1 : 0.3));
  const [cocoRotate] = useState(() => new Animated.Value(reduceMotion ? 0 : -20));
  const [cocoY] = useState(() => new Animated.Value(0));

  // Banner — entrada + micro-shake de impacto.
  const [bannerOpacity] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [bannerY] = useState(() => new Animated.Value(reduceMotion ? 0 : 24));
  const [bannerShake] = useState(() => new Animated.Value(0));

  // Pulso da borda: overlay vermelho sobre a borda gold (opacity → native driver).
  const [borderPulse] = useState(() => new Animated.Value(0));

  // Linha secundária.
  const [subOpacity] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [subY] = useState(() => new Animated.Value(reduceMotion ? 0 : 16));

  useEffect(() => {
    if (hidden) {
      const exit = reduceMotion
        ? Animated.timing(stageOpacity, { toValue: 0, duration: 150, useNativeDriver })
        : Animated.parallel([
            Animated.timing(stageOpacity, { toValue: 0, duration: 300, useNativeDriver }),
            Animated.timing(stageScale, { toValue: 0.85, duration: 300, useNativeDriver }),
            Animated.timing(stageY, { toValue: -12, duration: 300, useNativeDriver }),
          ]);
      exit.start();
      return () => exit.stop();
    }

    if (reduceMotion) {
      // Sem loops/shake/bob — valores estáticos + fade simples de 150ms.
      stageScale.setValue(1);
      stageY.setValue(0);
      cocoScale.setValue(1);
      cocoRotate.setValue(0);
      cocoY.setValue(0);
      bannerOpacity.setValue(1);
      bannerY.setValue(0);
      bannerShake.setValue(0);
      borderPulse.setValue(0);
      subOpacity.setValue(1);
      subY.setValue(0);
      const fadeIn = Animated.timing(stageOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver,
      });
      fadeIn.start();
      return () => fadeIn.stop();
    }

    // Restaura o stage caso uma saída interrompida tenha deixado valores finais.
    const stageRestore = Animated.parallel([
      Animated.timing(stageScale, { toValue: 1, duration: 250, useNativeDriver }),
      Animated.timing(stageY, { toValue: 0, duration: 250, useNativeDriver }),
    ]);
    const stageIn = Animated.timing(stageOpacity, {
      toValue: 1,
      duration: 150,
      useNativeDriver,
    });

    const cocoIn = Animated.parallel([
      Animated.spring(cocoScale, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver,
      }),
      Animated.timing(cocoRotate, { toValue: 0, duration: 420, useNativeDriver }),
    ]);

    const bannerIn = Animated.parallel([
      Animated.timing(bannerOpacity, {
        toValue: 1,
        duration: 300,
        delay: 150,
        useNativeDriver,
      }),
      Animated.timing(bannerY, {
        toValue: 0,
        duration: 300,
        delay: 150,
        useNativeDriver,
      }),
    ]);

    const shake = Animated.sequence([
      Animated.timing(bannerShake, { toValue: -6, duration: 60, useNativeDriver }),
      Animated.timing(bannerShake, { toValue: 6, duration: 60, useNativeDriver }),
      Animated.timing(bannerShake, { toValue: -4, duration: 60, useNativeDriver }),
      Animated.timing(bannerShake, { toValue: 4, duration: 60, useNativeDriver }),
      Animated.timing(bannerShake, { toValue: 0, duration: 60, useNativeDriver }),
    ]);

    const subIn = Animated.parallel([
      Animated.timing(subOpacity, {
        toValue: 1,
        duration: 400,
        delay: 500,
        useNativeDriver,
      }),
      Animated.timing(subY, {
        toValue: 0,
        duration: 400,
        delay: 500,
        useNativeDriver,
      }),
    ]);

    const borderLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(borderPulse, { toValue: 1, duration: 600, useNativeDriver }),
        Animated.timing(borderPulse, { toValue: 0, duration: 600, useNativeDriver }),
      ]),
    );

    let bob: Animated.CompositeAnimation | null = null;

    cocoIn.start(({ finished }) => {
      if (!finished) return;
      bob = Animated.loop(
        Animated.sequence([
          Animated.timing(cocoY, { toValue: -6, duration: 900, useNativeDriver }),
          Animated.timing(cocoY, { toValue: 6, duration: 900, useNativeDriver }),
        ]),
      );
      bob.start();
    });

    bannerIn.start(({ finished }) => {
      if (!finished) return;
      shake.start();
    });

    stageRestore.start();
    stageIn.start();
    subIn.start();
    borderLoop.start();

    return () => {
      stageRestore.stop();
      stageIn.stop();
      cocoIn.stop();
      bannerIn.stop();
      shake.stop();
      subIn.stop();
      borderLoop.stop();
      bob?.stop();
    };
  }, [
    hidden,
    reduceMotion,
    stageOpacity,
    stageScale,
    stageY,
    cocoScale,
    cocoRotate,
    cocoY,
    bannerOpacity,
    bannerY,
    bannerShake,
    borderPulse,
    subOpacity,
    subY,
  ]);

  const bannerStyle: ViewStyle = {
    marginTop: spacing[4],
    backgroundColor: alpha(colors.bg, 0.94),
    borderWidth: 2,
    borderColor: colors.gold,
    borderRadius: radii.pill,
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[3],
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 10,
  };

  const rotate = cocoRotate.interpolate({
    inputRange: [-20, 0],
    outputRange: ['-20deg', '0deg'],
  });

  return (
    <Animated.View
      style={{
        alignItems: 'center',
        opacity: stageOpacity,
        transform: [{ scale: stageScale }, { translateY: stageY }],
      }}
    >
      {/* Coco + starburst */}
      <View
        style={{
          width: 300,
          height: 170,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'visible',
        }}
      >
        {!reduceMotion && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
            }}
          >
            <PulseRing size={150} color={alpha(colors.gold, 0.85)} delay={0} active={!hidden} />
            <PulseRing size={215} color={alpha(colors.p2, 0.75)} delay={500} active={!hidden} />
            <PulseRing size={280} color={alpha(colors.gold, 0.55)} delay={1000} active={!hidden} />
          </View>
        )}
        <Animated.Text
          accessibilityRole="text"
          style={{
            fontSize: 68,
            lineHeight: 78,
            transform: [{ translateY: cocoY }, { scale: cocoScale }, { rotate }],
          }}
        >
          🥥
        </Animated.Text>
      </View>

      {/* Banner principal */}
      <Animated.View
        accessibilityRole="text"
        style={[
          bannerStyle,
          {
            opacity: bannerOpacity,
            transform: [{ translateY: bannerY }, { translateX: bannerShake }],
          },
        ]}
      >
        {/* Borda vermelha em pulso — opacity (native driver) sobre a borda gold. */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -2,
            left: -2,
            right: -2,
            bottom: -2,
            borderWidth: 2,
            borderColor: colors.p2,
            borderRadius: radii.pill,
            opacity: borderPulse,
          }}
        />
        <Text
          style={{
            color: colors.gold,
            fontFamily: typography.fontFamily.display,
            fontSize: typography.fontSize['2xl'],
            fontWeight: typography.fontWeight.bold,
            letterSpacing: typography.letterSpacing.display,
            textAlign: 'center',
            flexShrink: 1,
            textShadowColor: colors.gold,
            textShadowOffset: { width: 0, height: 0 },
            textShadowRadius: 12,
          }}
        >
          TIRA O COCO DO MEIO!
        </Text>
      </Animated.View>

      {/* Mensagem secundária */}
      <Animated.Text
        accessibilityRole="text"
        style={{
          marginTop: spacing[2],
          color: alpha(colors.white, 0.7),
          fontFamily: typography.fontFamily.body,
          fontSize: typography.fontSize.sm,
          fontWeight: typography.fontWeight.medium,
          textAlign: 'center',
          opacity: subOpacity,
          transform: [{ translateY: subY }],
        }}
      >
        Só te resta sair do meio!
      </Animated.Text>
    </Animated.View>
  );
}

/** Anel concêntrico que pulsa 1→1.6 com fade — starburst atrás do coco. */
function PulseRing({
  size,
  color,
  delay,
  active,
}: {
  size: number;
  color: string;
  delay: number;
  active: boolean;
}) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(progress, { toValue: 1, duration: 1500, useNativeDriver }),
        Animated.timing(progress, { toValue: 0, duration: 0, useNativeDriver }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, delay, progress]);

  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] });
  const opacity = progress.interpolate({
    inputRange: [0, 0.15, 1],
    outputRange: [0, 0.7, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        marginLeft: -size / 2,
        marginTop: -size / 2,
        width: size,
        height: size,
        borderRadius: radii.full,
        borderWidth: 2,
        borderColor: color,
        opacity,
        transform: [{ scale }],
      }}
    />
  );
}
