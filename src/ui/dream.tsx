import { useState, useEffect, type ReactNode } from 'react';
import { Animated, Easing, Image, useWindowDimensions, StyleSheet, View } from 'react-native';
import { useReducedMotion } from './motion';
import { useSky, WeatherLayer } from './atmosphere';
import { Backdrop, ColorOverride } from './primitives';

const scenes = {
  day: require('../../assets/sky-day.jpg'),
  night: require('../../assets/sky-night.jpg'),
  dusk: require('../../assets/sky-dusk.jpg'),
};
const moon = require('../../assets/moon.png');
export function Moon({
  drift = false,
  progress = 0.5,
  running = false,
}: {
  drift?: boolean;
  progress?: number;
  running?: boolean;
}) {
  const { width } = useWindowDimensions();
  const reduce = useReducedMotion();
  const [position] = useState(() => new Animated.Value(progress));
  useEffect(() => {
    if (drift && !reduce) {
      const glide = (toValue: number, duration: number) =>
        Animated.timing(position, {
          toValue,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
          isInteraction: false,
        });
      position.setValue(0.5);
      const movement = Animated.loop(
        Animated.sequence([glide(0.56, 6400), glide(0.44, 12800), glide(0.5, 6400)]),
      );
      movement.start();
      return () => movement.stop();
    }
    if (reduce || !running) {
      position.setValue(reduce ? 0.5 : progress);
      return;
    }
    const tween = Animated.timing(position, {
      toValue: progress,
      duration: 400,
      easing: Easing.linear,
      useNativeDriver: true,
      isInteraction: false,
    });
    tween.start();
    return () => tween.stop();
  }, [position, progress, running, reduce, drift]);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.orbit}
    >
      <Animated.View
        style={[
          styles.moon,
          {
            transform: [
              {
                translateX: position.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-1, 1].map((n) => n * Math.max(0, width / 2 - 78)),
                }),
              },
              {
                translateY: position.interpolate({
                  inputRange: [0, 0.25, 0.5, 0.75, 1],
                  outputRange: [20, -7, -16, -7, 20],
                }),
              },
            ],
          },
        ]}
      >
        <Image accessible={false} source={moon} style={styles.disc} />
      </Animated.View>
    </View>
  );
}

const dreamColors = {
  background: '#102B35',
  surface: '#132F3BD9',
  muted: '#35545A',
  text: '#FFF6E8',
  secondary: '#E8E0D5',
  primary: '#F3E1C1',
  onPrimary: '#20372D',
  border: '#A9A69A',
  hairline: '#8B9B99',
  accent: '#F1C996',
  photoVeil: '#06192696',
  error: '#FFB4A9',
};

const tints: Record<string, string> = {
  friend: '#624B4320',
  observer: '#226E7326',
  future: '#5B477A30',
  name: '#77513129',
};

const renderBackdrop = (focused: boolean) => <DreamScene focused={focused} />;
export function DreamTheme({ children }: { children: ReactNode }) {
  return (
    <ColorOverride.Provider value={dreamColors}>
      <Backdrop.Provider value={renderBackdrop}>{children}</Backdrop.Provider>
    </ColorOverride.Provider>
  );
}

export function DreamScene({
  lens,
  drag,
  focused = true,
}: {
  focused?: boolean;
  lens?: string;
  drag?: Animated.Value;
}) {
  const reduceMotion = useReducedMotion();
  const { phase } = useSky();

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
          source={scenes[phase === 'dawn' ? 'day' : phase]}
          resizeMode="cover"
          style={[StyleSheet.absoluteFill, styles.photo]}
        />
        {phase === 'dawn' && (
          <Image
            accessible={false}
            source={scenes.dusk}
            style={[StyleSheet.absoluteFill, styles.photo, { opacity: 0.62 }]}
          />
        )}
      </Animated.View>

      <View style={[StyleSheet.absoluteFill, { backgroundColor: dreamColors.photoVeil }]} />
      <WeatherLayer focused={focused} />
      {lens && (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: tints[lens] ?? 'transparent' }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  orbit: { height: 126, alignItems: 'center', justifyContent: 'center' },
  disc: { width: 88, height: 88 },
  moon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#FFE1B5',
    shadowColor: '#FFDBA7',
    shadowRadius: 21,
    shadowOpacity: 0.85,
    shadowOffset: { width: 0, height: 0 },
  },
  photo: { width: '100%', height: '100%' },
});
