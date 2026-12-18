import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';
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
  scene: string;
  trails: string;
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
  trails = '[]',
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
  trails?: string;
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
  return (
    <Canvas
      style={{ height, width: '100%' }}
      pointerEvents={onTrace ? 'auto' : 'none'}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      scene={scene}
      trails={trails}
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
}
