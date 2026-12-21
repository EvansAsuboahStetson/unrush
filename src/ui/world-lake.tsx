import { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { images } from './world-images';
import { useReducedMotion } from './motion';
import { PassageArt } from './passage-art';

const fill = StyleSheet.create({
  art: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
}).art;
export function WorldLake({
  index,
  amount,
  nativeOrbs = false,
  faceDown = false,
  word = '',
  color = 4,
}: {
  index: number;
  amount: number;
  nativeOrbs?: boolean;
  faceDown?: boolean;
  word?: string;
  color?: number;
}) {
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const [v] = useState(() => new Animated.Value(amount));
  useEffect(() => {
    if (reduced) {
      v.setValue(amount > 0.5 ? 1 : 0);
      return;
    }
    const a = Animated.timing(v, {
      toValue: amount,
      duration: 360,
      useNativeDriver: true,
      isInteraction: false,
    });
    a.start();
    return () => a.stop();
  }, [amount, reduced, v]);
  if (faceDown) return <View style={[StyleSheet.absoluteFill, { backgroundColor: '#02080f' }]} />;
  const art = images[index];
  const scale = (a: number, b: number) =>
    v.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  return (
    <>
      <Animated.View
        style={{
          borderRadius: 32,
          backgroundColor: '#fce4bb',
          position: 'absolute',
          width: 64,
          height: 64,
          top: '13%',
          alignSelf: 'center',
          shadowColor: '#ffe6ad',
          shadowOpacity: 0.7,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 0 },
          transform:
            index === 1 && !reduced ? [{ translateY: scale(0, 55) }, { scale: scale(1, 2.6) }] : [],
        }}
      >
        <Image
          source={require('../../assets/moon.png')}
          style={{ width: 64, height: 64, borderRadius: 32 }}
        />
      </Animated.View>
      {art && (
        <>
          <Animated.Image
            source={art.rest}
            resizeMode="stretch"
            style={[fill, { opacity: nativeOrbs ? 0 : scale(1, 0) }]}
          />
          <Animated.Image
            source={art.bloom}
            resizeMode="stretch"
            style={[
              fill,
              {
                opacity: v,
                transform:
                  reduced || index === 0 || index === 4
                    ? []
                    : [{ translateY: scale(54, 0) }, { scale: scale(0.82, 1) }],
              },
            ]}
          />
        </>
      )}
      {!!word && !reduced && (
        <PassageArt
          scene="notice-word"
          active
          released
          words={word}
          height={height}
          practice={color}
        />
      )}
    </>
  );
}
export function WorldIcon({ index }: { index: number }) {
  return (
    <View
      style={{ width: 46, height: 46, borderRadius: 23, overflow: 'hidden', alignItems: 'center' }}
    >
      <Image
        accessible={false}
        source={images[index].bloom}
        resizeMode="stretch"
        style={{ width: 56, height: 116, top: -22 }}
      />
      {index === 1 && (
        <Image
          accessible={false}
          source={require('../../assets/moon.png')}
          style={{ position: 'absolute', borderRadius: 8, width: 15, height: 15, top: 9 }}
        />
      )}
    </View>
  );
}
export function LakeTrace({ index }: { index: number }) {
  const reduced = useReducedMotion();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const a = Animated.timing(v, {
      toValue: 1,
      duration: 6000,
      isInteraction: false,
      useNativeDriver: true,
    });
    a.start();
    return () => a.stop();
  }, [v]);
  return (
    <Animated.Image
      testID="notice-trace"
      resizeMode="stretch"
      source={images[index].trace}
      style={[
        fill,
        {
          opacity: v.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1, 1, 0] }),
          transform: reduced
            ? []
            : [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -46] }) }],
        },
      ]}
    />
  );
}
