import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Lake } from '../../contracts/domain';
import { getContent } from '../content/registry';
import { useReducedMotion } from './motion';
import { PassageArt } from './passage-art';

// Use the release scene's folded paper and lake reflection, without the inscription.
export function PaperBoat({ size = 1 }: { size?: number }) {
  const height = 62 * size;
  return (
    <View style={{ width: height * 1.24 }}>
      <PassageArt scene="boat" height={height} />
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
        testID="lake-light"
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
        onPress={() => open?.(returned)}
        style={({ pressed }) => [styles.target, pressed && styles.pressed]}
      >
        <Animated.View style={motion}>
          <PaperBoat size={1.2} />
        </Animated.View>
        <Text style={styles.caption}>{getContent().return.title}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  water: { alignSelf: 'center', marginTop: -18, minHeight: 44 },
  caption: {
    color: '#FFF3D8',
    fontSize: 17,
    fontFamily: 'Georgia',
    textAlign: 'center',
    flexShrink: 1,
  },
  target: {
    flexDirection: 'row',
    paddingRight: 16,
    paddingLeft: 4,
    borderRadius: 30,
    backgroundColor: '#0B2636B8',
    minWidth: 56,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  light: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FBE7C4', margin: 19 },
});
