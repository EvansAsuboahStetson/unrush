import type { ReactNode } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { useReducedMotion } from './motion';
import { ColorOverride } from './primitives';

const lake = require('../../assets/dream-lake.png');

const dreamColors = {
  background: '#102B35',
  surface: '#203E45',
  muted: '#35545A',
  text: '#FFF6E8',
  secondary: '#E8E0D5',
  primary: '#F3E1C1',
  onPrimary: '#20372D',
  border: '#A9A69A',
  hairline: '#8B9B99',
  accent: '#F1C996',
  photoVeil: '#0B2633B0',
  error: '#FFB4A9',
};

const tints: Record<string, string> = {
  friend: '#624B4320',
  observer: '#226E7326',
  future: '#5B477A30',
  name: '#77513129',
};

export function DreamTheme({ children }: { children: ReactNode }) {
  return <ColorOverride.Provider value={dreamColors}>{children}</ColorOverride.Provider>;
}

export function DreamScene({ lens, drag }: { lens?: string; drag?: Animated.Value }) {
  const reduceMotion = useReducedMotion();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          !reduceMotion &&
            drag && {
              transform: [
                {
                  translateX: drag.interpolate({
                    inputRange: [-100, 100],
                    outputRange: [12, -12],
                    extrapolate: 'clamp',
                  }),
                },
                { scale: 1.07 },
              ],
            },
        ]}
      >
        <Image
          accessible={false}
          source={lake}
          resizeMode="cover"
          style={[StyleSheet.absoluteFill, styles.photo]}
        />
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: dreamColors.photoVeil }]} />
      {lens && (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: tints[lens] ?? 'transparent' }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: '100%' },
});
