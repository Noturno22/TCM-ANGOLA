import { useWindowDimensions } from 'react-native';

export const BREAKPOINTS = {
  tiny: 360,
  compact: 390,
  tablet: 768,
} as const;

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  return {
    width,
    height,
    isTiny: width < BREAKPOINTS.tiny,
    isCompact: width < BREAKPOINTS.compact,
    isTablet: width >= BREAKPOINTS.tablet,
    sizeScale: Math.min(1, width / BREAKPOINTS.compact),
  };
}
