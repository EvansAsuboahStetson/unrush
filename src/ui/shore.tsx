import { useEffect, useRef, useState } from 'react';
import { Animated, View, StyleSheet, Easing } from 'react-native';
import { useReducedMotion } from './motion';
import { getContent } from '../content/registry';
import { season } from '../domain/shore';
import { PassageArt } from './passage-art';

import type { Point } from '../domain/ink';
const copy = getContent().otherSide;
export function Air({ month, live }: { month: number; live: boolean }) {
  const kind = season(month);
  const [t] = useState(() => new Animated.Value(0));
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!live || reduce) return;
    const a = Animated.loop(
      Animated.timing(t, {
        toValue: 1,
        duration: 14000,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    a.start();
    return () => a.stop();
  }, [live, reduce, t]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: 24 }, (_, i) => {
        const petal = kind === 'petals',
          light = kind === 'light';
        const size = 1 + (i % 4);
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: ((i * 37) % 100) + '%',
              top: ((i * 19) % 59) + '%',
              width: petal ? size * 2 : size,
              height: size,
              backgroundColor: petal ? '#ffcaba' : light ? '#ffe5a1' : '#ffffff',
              borderRadius: 5,
              shadowColor: '#ffe5a1',
              shadowOpacity: 1,
              shadowRadius: 5,
              opacity: t.interpolate({
                inputRange: [0, 0.2, 0.6, 1],
                outputRange: [0.08, 0.66, 0.32, 0.08],
              }),
              transform: [
                {
                  translateY: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, light ? -36 : 94 + i * 6],
                  }),
                },
                {
                  translateX: t.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, i % 2 ? 20 : -18, 0],
                  }),
                },
                { rotate: i * 39 + 'deg' },
              ],
            }}
          />
        );
      })}
    </View>
  );
}
export function Water({ map, play }: { map: number[]; play: (x: number) => void }) {
  const reduce = useReducedMotion();
  const [t] = useState(() => new Animated.Value(0));
  const [point, set] = useState<Point | null>(null);
  const last = useRef(0);

  const pebbles: Point[] = map.flatMap((v, i) =>
    v ? [[50 + (i % 12) * 81 + (v % 28), 350 + Math.floor(i / 12) * 80 + (v % 47)] as Point] : [],
  );
  const [tide] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!pebbles.length || reduce) return;
    const drift = Animated.sequence([
      Animated.timing(tide, { toValue: 1, duration: 3500, useNativeDriver: true }),
      Animated.delay(4500),
      Animated.timing(tide, { toValue: 0, duration: 8000, useNativeDriver: true }),
    ]);
    drift.start();
    return () => drift.stop();
  }, [tide, reduce, pebbles.length]);
  function touch(x: number, y: number, width: number) {
    if (Date.now() - last.current < 160) return;
    last.current = Date.now();
    set([x, y]);
    play(x / width);
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: reduce ? 1 : 1450, useNativeDriver: true }).start();
  }
  const width = useRef(300);
  return (
    <View style={{ minHeight: 82, flexGrow: 1, justifyContent: 'flex-end' }}>
      <View
        style={{ height: pebbles.length ? 150 : 82, overflow: 'hidden', borderRadius: 26 }}
        onLayout={(e) => {
          width.current = e.nativeEvent.layout.width;
        }}
        onStartShouldSetResponder={() => true}
        onResponderGrant={({ nativeEvent: e }) => touch(e.locationX, e.locationY, width.current)}
        onResponderMove={({ nativeEvent: e }) => touch(e.locationX, e.locationY, width.current)}
        accessibilityRole="button"
        accessible
        accessibilityLabel={copy.water}
        onAccessibilityTap={() => touch(width.current / 2, 90, width.current)}
      >
        {pebbles.length > 0 && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Animated.View
              style={{
                opacity: reduce
                  ? 1
                  : tide.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
                transform: [
                  {
                    translateY: reduce
                      ? 0
                      : tide.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
                  },
                ],
              }}
            >
              <PassageArt scene="shore" ink={[pebbles]} height={150} />
              {pebbles.length >= 2 && (
                <Animated.View
                  style={{
                    position: 'absolute',
                    top: 36,
                    width: 88,
                    transform: [
                      {
                        translateX: reduce
                          ? 65
                          : tide.interpolate({ inputRange: [0, 1], outputRange: [-90, 360] }),
                      },
                    ],
                  }}
                >
                  <PassageArt scene="minnows" height={60} />
                </Animated.View>
              )}
            </Animated.View>
          </View>
        )}
        {point &&
          !reduce &&
          [0, 1, 2].map((i) => (
            <Animated.View
              pointerEvents="none"
              key={i}
              style={{
                position: 'absolute',
                left: point[0] - 48,
                top: point[1] - 13,
                width: 96,
                height: 26,
                borderRadius: 48,
                borderWidth: 1,
                borderColor: '#ffe4b2',
                opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0] }),
                transform: [
                  {
                    scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.1, 1 + i * 0.52] }),
                  },
                ],
              }}
            />
          ))}
      </View>
    </View>
  );
}
