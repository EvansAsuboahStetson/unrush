import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { useReducedMotion } from './motion';

const streaks = Array.from({ length: 30 }, (_, i) => ({
  left: ((i * 37) % 100) + '%',
  length: 14 + ((i * 7) % 13),
  duration: 650 + ((i * 131) % 420),
  delay: (i * 173) % 900,
}));
const drops = Array.from({ length: 18 }, (_, i) => ({
  left: 4 + ((i * 53) % 90) + '%',
  top: 6 + ((i * 29) % 70) + '%',
  size: 6 + ((i * 5) % 11),
  delay: 250 + ((i * 197) % 1300),
  duration: 1200 + ((i * 89) % 1400),
}));

function useLoop(enabled: boolean, duration: number, delay: number) {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!enabled) return;
    value.setValue(0);
    const loop = Animated.loop(
      Animated.timing(value, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    const start = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(start);
      loop.stop();
    };
  }, [enabled, duration, delay, value]);
  return value;
}

function Streak({ height, ...item }: (typeof streaks)[number] & { height: number }) {
  const fall = useLoop(true, item.duration, item.delay);
  return (
    <Animated.View
      style={[
        styles.streak,
        {
          left: item.left as `${number}%`,
          height: item.length,
          transform: [
            { translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-30, height] }) },
            { rotate: '8deg' },
          ],
        },
      ]}
    />
  );
}

/** Water left on the glass after rain runs off as the phone is lifted. */
function Drop(item: (typeof drops)[number]) {
  const [run] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const slide = Animated.timing(run, {
      toValue: 1,
      delay: item.delay,
      duration: item.duration,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
      isInteraction: false,
    });
    slide.start();
    return () => slide.stop();
  }, [item.delay, item.duration, run]);
  return (
    <Animated.View
      style={[
        styles.drop,
        {
          left: item.left as `${number}%`,
          top: item.top as `${number}%`,
          width: item.size,
          height: item.size * 1.15,
          borderRadius: item.size / 2,
          opacity: run.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.9, 0.7, 0] }),
          transform: [
            { translateY: run.interpolate({ inputRange: [0, 1], outputRange: [0, 320] }) },
          ],
        },
      ]}
    >
      <View style={[styles.glint, { width: item.size / 3, height: item.size / 3 }]} />
    </Animated.View>
  );
}

/** The bundled lake under rain. Reduce Motion keeps a still image with only the veil changing. */
export function RainLake({
  raining,
  wet,
  height,
  children,
}: {
  raining: boolean;
  wet: boolean;
  height: number;
  children?: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [veil] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const fade = Animated.timing(veil, {
      toValue: raining ? 1 : 0,
      duration: reduced ? 0 : raining ? 900 : 2400,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
      isInteraction: false,
    });
    fade.start();
    return () => fade.stop();
  }, [raining, reduced, veil]);
  return (
    <View
      testID="rain-lake"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.stage, { height }]}
    >
      <Image
        source={require('../../assets/boat-lake.jpg')}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
        accessible={false}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.veil,
          { opacity: veil.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] }) },
        ]}
      />
      {raining && !reduced && (
        <View testID="rain" pointerEvents="none" style={StyleSheet.absoluteFill}>
          {streaks.map((item, i) => (
            <Streak key={i} height={height} {...item} />
          ))}
        </View>
      )}
      {wet && !reduced && (
        <View testID="wet-glass" pointerEvents="none" style={StyleSheet.absoluteFill}>
          {drops.map((item, i) => (
            <Drop key={i} {...item} />
          ))}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { borderRadius: 32, overflow: 'hidden', backgroundColor: '#061B29' },
  veil: { backgroundColor: '#0A1824' },
  streak: { position: 'absolute', top: 0, width: 1.2, backgroundColor: '#CFEFFF8C' },
  drop: {
    position: 'absolute',
    backgroundColor: '#D8F3FF33',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#F1FBFFAA',
  },
  glint: { position: 'absolute', top: 1, left: 2, borderRadius: 4, backgroundColor: '#FFFFFFCC' },
});
