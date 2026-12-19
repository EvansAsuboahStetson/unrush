import { requireNativeView } from 'expo';
import { Image, StyleSheet, View, type ViewProps } from 'react-native';
import type { Ink } from '../domain/ink';
import { useReducedMotion } from './motion';

export type Trace = {
  nativeEvent: {
    x: number;
    y: number;
    orb?: number;
    near?: boolean;
    phase: 'begin' | 'move' | 'end' | 'cancel';
  };
};
type Props = ViewProps & {
  liveWater: boolean;
  paperURI: string;
  scene: string;
  ink: string;
  words: string;
  motion: boolean;
  released: boolean;
  interactive: boolean;
  practice: number;
  timedWorld: boolean;
  worldProgress: number;
  worldStill: boolean;
  pulse: number;
  onTrace?: (event: Trace) => void;
};
const Canvas = requireNativeView<Props>('UnrushPrivacy');
export function PassageArt({
  scene,
  ink = [],
  words = '',
  height = 250,
  released = false,
  practice = 0,
  timed = false,
  progress = 0,
  pulse = 0,
  onTrace,
  active = false,
}: {
  scene: string;
  ink?: Ink;
  words?: string;
  height?: number;
  released?: boolean;
  practice?: number;
  timed?: boolean;
  progress?: number;
  pulse?: number;
  onTrace?: (event: Trace) => void;
  active?: boolean;
}) {
  const reduced = useReducedMotion();
  const boat = scene === 'boat' || scene.startsWith('boat:');
  const paper = boat ? Image.resolveAssetSource(require('../../assets/washi.png')) : null;
  const canvas = (
    <Canvas
      liveWater={boat && scene !== 'boat:home' && active && !reduced}
      paperURI={paper?.uri ?? ''}
      style={{ height, width: '100%' }}
      pointerEvents={onTrace ? 'auto' : 'none'}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      scene={scene}
      ink={JSON.stringify(ink)}
      words={words.trim().slice(0, 64)}
      motion={!reduced && active}
      released={released}
      practice={practice}
      timedWorld={timed}
      worldProgress={progress}
      worldStill={reduced}
      pulse={pulse}
      interactive={!!onTrace}
      onTrace={onTrace}
    />
  );
  // Home already has a full-bleed lake behind the returning boat.
  if (!boat || scene === 'boat:home') return canvas;
  return (
    <View
      style={{ height, width: '100%', borderRadius: Math.min(32, height / 5), overflow: 'hidden' }}
    >
      <Image
        testID="boat-lake"
        source={require('../../assets/boat-lake.png')}
        resizeMode="cover"
        style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
        accessible={false}
        pointerEvents="none"
      />
      {canvas}
    </View>
  );
}
