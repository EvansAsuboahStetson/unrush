import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import type { Lake } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { useReducedMotion } from './motion';

const paper = '#F6EBD7';
const fold = '#D9C6A5';

export function PaperBoat({ size = 1 }: { size?: number }) {
  return (
    <View style={[styles.boat, { transform: [{ scale: size }] }]}>
      <View style={styles.sail} />
      <View style={styles.hull} />
      <View style={styles.reflection} />
    </View>
  );
}

function useBob(enabled: boolean) {
  const [offset] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!enabled) {
      offset.setValue(0);
      return;
    }
    const drift = (toValue: number) =>
      Animated.timing(offset, {
        toValue,
        duration: 2800,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
        isInteraction: false,
      });
    const loop = Animated.loop(Animated.sequence([drift(1), drift(-1), drift(0)]));
    loop.start();
    return () => loop.stop();
  }, [enabled, offset]);
  return offset;
}

/** Home's lake: one returned boat to open, or a faint light while dated boats are still out. */
export function LakeBoat({
  lake,
  open,
  focused = true,
}: {
  lake?: Lake | null;
  open?: (id: string) => void;
  focused?: boolean;
}) {
  const reduce = useReducedMotion();
  const returned = lake?.returned ?? null;
  const bob = useBob(!reduce && focused && (returned !== null || !!lake?.held));
  if (!lake || (!returned && !lake.held)) return null;
  const motion = {
    transform: [
      { translateY: bob.interpolate({ inputRange: [-1, 1], outputRange: [-2, 2] }) },
      { rotate: bob.interpolate({ inputRange: [-1, 1], outputRange: ['-3deg', '3deg'] }) },
    ],
  };
  if (!returned)
    return (
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.water}
      >
        <Animated.View
          style={[
            styles.light,
            { opacity: bob.interpolate({ inputRange: [-1, 1], outputRange: [0.35, 0.7] }) },
          ]}
        />
      </View>
    );
  return (
    <View style={styles.water}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={getContent().return.arrival}
        hitSlop={12}
        onPress={() => open?.(returned.id)}
        style={({ pressed }) => [styles.target, pressed && styles.pressed]}
      >
        <Animated.View style={motion}>
          <PaperBoat size={0.8} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  water: { alignSelf: 'flex-end', marginRight: '14%', marginTop: -12, minHeight: 44 },
  target: { minWidth: 56, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  light: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FBE7C4', margin: 19 },
  boat: { alignItems: 'center' },
  sail: {
    width: 0,
    height: 0,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderBottomWidth: 15,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: paper,
  },
  hull: {
    width: 22,
    height: 0,
    borderTopWidth: 9,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderTopColor: fold,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  reflection: {
    width: 34,
    height: 2,
    marginTop: 3,
    borderRadius: 1,
    backgroundColor: '#FBE7C433',
  },
});
