import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
const drops = Array.from({ length: 18 }, (_, i) => ({
  left: 4 + ((i * 53) % 90) + '%',
  top: 6 + ((i * 29) % 70) + '%',
  size: 6 + ((i * 5) % 11),
  delay: 250 + ((i * 197) % 1300),
  duration: 1200 + ((i * 89) % 1400),
}));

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

export function WetGlass() {
  return (
    <View testID="wet-glass" pointerEvents="none" style={StyleSheet.absoluteFill}>
      {drops.map((item, i) => (
        <Drop key={i} {...item} />
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  drop: {
    position: 'absolute',
    backgroundColor: '#D8F3FF33',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#F1FBFFAA',
  },
  glint: { position: 'absolute', top: 1, left: 2, borderRadius: 4, backgroundColor: '#FFFFFFCC' },
});
