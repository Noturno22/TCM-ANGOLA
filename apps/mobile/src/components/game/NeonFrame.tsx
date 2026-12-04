/**
 * NeonFrame — painel chanfrado (cantos cortados em oitogonal) com borda neon.
 * Primitiva da home (home.png): polígono `react-native-svg` absolute atrás dos
 * children, medido com `onLayout` → estado `{w,h}`; não renderiza SVG até
 * `w > 0 && h > 0` (first-frame safe).
 *
 * Pontos do chanfro (corte `c`):
 *   (c,0) (w-c,0) (w,c) (w,h-c) (w-c,h) (c,h) (0,h-c) (0,c)
 *
 * `glow` desenha camadas extra de stroke a baixa opacidade (o stroke base,
 * desenhado por cima, mantém a aresta nítida; o halo extravasa a caixa via
 * viewport SVG expandido + `overflow: 'visible'`).
 */
import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  Pressable,
  View,
  type AccessibilityRole,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

export interface NeonFrameProps {
  children: ReactNode;
  /** Tamanho do chanfro (corte) nos cantos; padding do conteúdo por omissão. */
  cut?: number;
  borderColor?: string;
  /** Cor das camadas de glow; por omissão herda `borderColor` (mock: banner dourado com bloom verde). */
  glowColor?: string;
  fill?: string;
  strokeWidth?: number;
  /** Camadas extra de stroke baixa opacidade (brilho neon). */
  glow?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  /** Desativa interação (bloqueia `onPress` mesmo sem depender do `disabled` do RN). */
  disabled?: boolean;
  /** Identificador de teste (PassThrough para testes de e2e). */
  testID?: string;
}

export function NeonFrame({
  children,
  cut = 14,
  borderColor = '#2DFF7E',
  glowColor,
  fill = 'rgba(5, 12, 8, 0.88)',
  strokeWidth = 2,
  glow = false,
  style,
  contentStyle,
  onPress,
  accessibilityRole,
  accessibilityLabel,
  disabled = false,
  testID,
}: NeonFrameProps) {
  const [size, setSize] = useState({ w: 0, h: 0 });

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((prev) => (prev.w === width && prev.h === height ? prev : { w: width, h: height }));
  };

  const { w, h } = size;
  const ready = w > 0 && h > 0;
  // Corte limitado à metade da menor dimensão (evita polígono degenerado).
  const c = Math.min(cut, w / 2, h / 2);
  // Margem do viewport SVG para o halo do glow extravasar a caixa.
  const pad = glow ? strokeWidth * 3 : 0;
  const glowStroke = glowColor ?? borderColor;
  const points = ready
    ? [
        `${c + pad},${pad}`,
        `${w - c + pad},${pad}`,
        `${w + pad},${c + pad}`,
        `${w + pad},${h - c + pad}`,
        `${w - c + pad},${h + pad}`,
        `${c + pad},${h + pad}`,
        `${pad},${h - c + pad}`,
        `${pad},${c + pad}`,
      ].join(' ')
    : '';

  const containerStyle: StyleProp<ViewStyle> = [
    { position: 'relative', overflow: 'visible' },
    style,
  ];

  const inner = (
    <>
      {ready ? (
        <Svg
          pointerEvents="none"
          width={w + pad * 2}
          height={h + pad * 2}
          style={{ position: 'absolute', top: -pad, left: -pad }}
        >
          {glow ? (
            <>
              <Polygon
                points={points}
                fill="none"
                stroke={glowStroke}
                strokeWidth={strokeWidth * 4}
                strokeOpacity={0.12}
              />
              <Polygon
                points={points}
                fill="none"
                stroke={glowStroke}
                strokeWidth={strokeWidth * 2.5}
                strokeOpacity={0.28}
              />
            </>
          ) : null}
          <Polygon points={points} fill={fill} stroke={borderColor} strokeWidth={strokeWidth} />
        </Svg>
      ) : null}
      <View style={[{ padding: cut }, contentStyle]}>{children}</View>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole={accessibilityRole ?? 'button'}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        disabled={disabled}
        testID={testID}
        onPress={() => {
          if (!disabled) onPress();
        }}
        onLayout={handleLayout}
        style={({ pressed }) => [
          containerStyle,
          pressed ? { opacity: 0.85 } : null,
          disabled ? { opacity: 0.4 } : null,
        ]}
      >
        {inner}
      </Pressable>
    );
  }

  return (
    <View
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      onLayout={handleLayout}
      style={containerStyle}
    >
      {inner}
    </View>
  );
}
