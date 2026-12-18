import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  PanResponder,
  StyleSheet,
  Text,
  useWindowDimensions,
} from 'react-native';
import { swipeDirection, type QuestionDirection } from '../domain/perspective';
import { useReducedMotion } from '../ui/motion';
import { editorialFont, useColors } from '../ui/primitives';

type Props = {
  index: number;
  lens: string;
  question: string;
  drag: Animated.Value;
  move: (direction: QuestionDirection) => boolean;
};

export function QuestionCard({ index, lens, question, drag, move }: Props) {
  const reduceMotion = useReducedMotion();
  const colors = useColors();
  const compactType = useWindowDimensions().fontScale >= 2.1;
  const previousIndex = useRef(index);
  const [arrival] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(
    () => () => {
      drag.stopAnimation();
      drag.setValue(0);
    },
    [drag],
  );

  useLayoutEffect(() => {
    const direction = Math.sign(index - previousIndex.current);
    previousIndex.current = index;
    drag.stopAnimation();
    drag.setValue(0);

    if (direction) AccessibilityInfo.announceForAccessibility(question);
    if (reduceMotion || !direction) {
      arrival.setValue(0);
      opacity.setValue(1);
      return;
    }

    arrival.setValue(direction * 44);
    opacity.setValue(0.35);
    const transition = Animated.parallel([
      Animated.timing(arrival, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    transition.start();
    return () => transition.stop();
  }, [index, question, drag, arrival, opacity, reduceMotion]);

  const pan = useMemo(() => {
    const reset = () => {
      drag.stopAnimation();
      if (reduceMotion) {
        drag.setValue(0);
        return;
      }
      Animated.timing(drag, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.25,
      onPanResponderGrant: () => {
        drag.stopAnimation();
        arrival.stopAnimation();
        opacity.stopAnimation();
        arrival.setValue(0);
        opacity.setValue(1);
        drag.setValue(0);
      },
      onPanResponderMove: (_, { dx }) => {
        if (!reduceMotion) drag.setValue(Math.max(-100, Math.min(100, dx * 0.38)));
      },
      onPanResponderRelease: (_, { dx, dy }) => {
        const direction = swipeDirection(dx, dy);
        if (!direction || !move(direction)) reset();
      },
      onPanResponderTerminate: reset,
    });
  }, [arrival, drag, move, opacity, reduceMotion]);

  const translateX = useMemo(() => Animated.add(drag, arrival), [drag, arrival]);
  const rotation = useMemo(
    () =>
      drag.interpolate({
        inputRange: [-100, 100],
        outputRange: ['-5deg', '5deg'],
        extrapolate: 'clamp',
      }),
    [drag],
  );

  return (
    <Animated.View
      testID="perspective-question-card"
      style={[
        styles.card,
        { borderColor: colors.hairline },
        !reduceMotion && { opacity, transform: [{ translateX }, { rotate: rotation }] },
      ]}
      {...pan.panHandlers}
    >
      <Text style={[styles.lens, { color: colors.accent }]}>{lens}</Text>
      <Text
        style={[styles.question, compactType && styles.compactQuestion, { color: colors.text }]}
      >
        {question}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 245,
    backgroundColor: '#18363EEB',
    borderRadius: 26,
    borderWidth: 1,
    padding: 23,
    gap: 16,
    justifyContent: 'center',
    shadowColor: '#06171D',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
  },
  lens: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  compactQuestion: { fontSize: 20, lineHeight: 28 },
  question: {
    fontFamily: editorialFont,
    fontSize: 27,
    lineHeight: 36,
    letterSpacing: -0.45,
    textAlign: 'center',
  },
});
