import { Image, View, type ImageSourcePropType } from 'react-native';
import { alpha } from '@/components/tira';
import { colors, radii } from '@/theme';

const PREVIEW_HEIGHT = 104;

export type SkinPreviewProps =
  | { kind: 'board'; source: ImageSourcePropType }
  | {
      kind: 'piece';
      p1: ImageSourcePropType;
      p2: ImageSourcePropType;
      aspect: Record<'P1' | 'P2', number>;
    };

export function SkinPreview(props: SkinPreviewProps) {
  return (
    <View
      style={{
        height: PREVIEW_HEIGHT,
        borderRadius: radii.lg,
        borderWidth: 1,
        borderColor: alpha(colors.gold, 0.14),
        backgroundColor: alpha(colors.bg, 0.55),
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {props.kind === 'board' ? (
        <Image
          source={props.source}
          resizeMode="cover"
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: 14,
            paddingBottom: 6,
          }}
        >
          <Image
            source={props.p1}
            resizeMode="contain"
            style={{ width: 44, height: Math.min(72, 44 * props.aspect.P1) }}
          />
          <Image
            source={props.p2}
            resizeMode="contain"
            style={{ width: 44, height: Math.min(72, 44 * props.aspect.P2) }}
          />
        </View>
      )}
    </View>
  );
}
