import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { useReducedMotion } from './motion';
import { useColors } from './primitives';

const lake = require('../../assets/still-lake.jpg');
const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#263D34',
    minHeight: 164,
    borderRadius: 24,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  immersive: { minHeight: 212 },
  photo: { width: '100%', height: '100%' },
  foreground: { padding: 13 },
});

export function Atmosphere({
  children,
  immersive = false,
}: {
  children?: ReactNode;
  immersive?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const colors = useColors();
  const [opacity] = useState(() => new Animated.Value(reduceMotion ? 1 : 0.3));
  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      return;
    }
    opacity.setValue(0.3);
    const fade = Animated.timing(opacity, {
      toValue: 1,
      duration: 650,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    fade.start();
    return () => fade.stop();
  }, [opacity, reduceMotion]);
  return (
    <View style={[styles.frame, immersive && styles.immersive]}>
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity }]}
      >
        <Image
          accessible={false}
          source={lake}
          resizeMode="cover"
          style={[StyleSheet.absoluteFill, styles.photo]}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.photoVeil }]} />
      </Animated.View>
      {children && <View style={styles.foreground}>{children}</View>}
    </View>
  );
}
