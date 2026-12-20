import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Animated, Image, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import { skyPhase } from '../domain/sky';
import { useReducedMotion } from './motion';
import { Button, Copy, Section } from './primitives';

const choices = ['Clear', 'Rain', 'Mist'] as const;
type Weather = (typeof choices)[number];
type Sky = {
  toggleNight: () => void;
  phase: ReturnType<typeof skyPhase>;
  weather: Weather;
  choose: (weather: Weather) => void;
  active: boolean;
};
const Context = createContext<Sky>({
  toggleNight: () => {},
  phase: 'night',
  weather: 'Clear',
  choose: () => {},
  active: false,
});
export const useSky = () => useContext(Context);

export function SkyProvider({
  children,
  now,
  active,
}: {
  children: ReactNode;
  now: () => number;
  active: boolean;
}) {
  const [weather, choose] = useState<Weather>('Clear');
  const [override, setOverride] = useState<Sky['phase']>();
  const [phase, setPhase] = useState<Sky['phase']>(() => skyPhase(now()));
  useEffect(() => {
    if (!active) return;
    const refresh = () => {
      const current = skyPhase(now());
      if (current !== phase) {
        setOverride(undefined);
        setPhase(current);
      }
    };
    refresh();
    const id = setInterval(refresh, 30000);
    return () => clearInterval(id);
  }, [active, now, phase]);

  const toggleNight = () =>
    setOverride((old) => (old ? undefined : phase === 'night' ? 'dusk' : 'night'));
  return (
    <Context.Provider value={{ weather, choose, phase: override ?? phase, active, toggleNight }}>
      {children}
    </Context.Provider>
  );
}

export function AtmospherePicker() {
  const { weather, choose } = useSky();
  return (
    <>
      <Section>Atmosphere</Section>
      <Copy>The sky follows your local time. Choose an effect for this visit.</Copy>
      <View accessibilityRole="radiogroup" style={styles.row}>
        {choices.map((choice) => (
          <Button
            key={choice}
            label={choice}
            selected={weather === choice}
            onPress={() => choose(choice)}
          />
        ))}
      </View>
    </>
  );
}

export function WeatherLayer({ focused, override }: { focused: boolean; override?: Weather }) {
  const { weather: current, active } = useSky();
  const weather = override ?? current;
  const reduce = useReducedMotion();
  const { height } = useWindowDimensions();
  const [offset] = useState(() => new Animated.Value(0));
  useEffect(() => {
    offset.setValue(0);
    if (reduce || !focused || !active || weather === 'Clear') return;
    const drift = Animated.timing(offset, {
      toValue: 1,
      duration: weather === 'Rain' ? 1600 : 14000,
      easing: weather === 'Rain' ? Easing.linear : Easing.inOut(Easing.sin),
      isInteraction: false,
      useNativeDriver: true,
    });
    const loop = Animated.loop(
      weather === 'Rain'
        ? drift
        : Animated.sequence([
            drift,
            Animated.timing(offset, {
              toValue: 0,
              duration: 14000,
              easing: Easing.inOut(Easing.sin),
              isInteraction: false,
              useNativeDriver: true,
            }),
          ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, focused, offset, reduce, weather]);
  if (weather === 'Clear') return null;
  if (weather === 'Mist')
    return (
      <Animated.View
        testID="sky-mist"
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX: Animated.multiply(offset, 38) }] },
        ]}
      >
        {[0, 1, 2].map((i) => (
          <Image
            source={require('../../assets/moon.png')}
            accessible={false}
            resizeMode="stretch"
            blurRadius={26}
            key={i}
            style={[
              styles.fog,
              { top: (34 + i * 9 + '%') as `${number}%`, left: i === 1 ? '12%' : '-32%' },
            ]}
          />
        ))}
      </Animated.View>
    );
  return (
    <Animated.View
      testID="sky-rain"
      style={[
        StyleSheet.absoluteFill,
        { transform: [{ translateY: Animated.multiply(offset, 240) }] },
      ]}
    >
      {Array.from({ length: Math.ceil(height / 240) + 1 }, (_, row) => (
        <View key={row} style={{ position: 'absolute', top: (row - 1) * 240, width: '100%' }}>
          {Array.from({ length: 24 }, (_, i) => (
            <View
              key={i}
              style={[
                styles.drop,
                {
                  left: `${(i * 37) % 100}%`,
                  top: (i * 71) % 240,
                  height: 8 + (i % 11),
                  opacity: 0.16 + (i % 5) * 0.045,
                },
              ]}
            />
          ))}
        </View>
      ))}
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  drop: { position: 'absolute', width: 1, backgroundColor: '#F1F9FF' },
  fog: {
    position: 'absolute',
    width: '125%',
    height: 124,
    tintColor: '#DCF1FA',
    opacity: 0.17,
  },
});
