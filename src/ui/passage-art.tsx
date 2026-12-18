import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';
import type { Ink } from '../domain/ink';
import { useReducedMotion } from './motion';

export type Trace = {
  nativeEvent: { x: number; y: number; phase: 'begin' | 'move' | 'end' | 'cancel' };
};
type Props = ViewProps & {
  scene: string;
  ink: string;
  words: string;
  motion: boolean;
  released: boolean;
  interactive: boolean;
  onTrace?: (event: Trace) => void;
};
const Canvas = requireNativeView<Props>('UnrushPrivacy');
export function PassageArt({
  scene,
  ink = [],
  words = '',
  height = 250,
  released = false,
  onTrace,
  active = false,
}: {
  scene: string;
  ink?: Ink;
  words?: string;
  height?: number;
  released?: boolean;
  onTrace?: (event: Trace) => void;
  active?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <Canvas
      style={{ height, width: '100%' }}
      pointerEvents={onTrace ? 'auto' : 'none'}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      scene={scene}
      ink={JSON.stringify(ink)}
      words={words.trim().slice(0, 64)}
      motion={!reduced && active}
      released={released}
      interactive={!!onTrace}
      onTrace={onTrace}
    />
  );
}
