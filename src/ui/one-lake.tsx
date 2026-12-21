import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useSky, WeatherLayer } from './atmosphere';
import { useMusic } from './music';
import { Moon } from './dream';
import { useReducedMotion } from './motion';
import { getContent } from '../content/registry';

const cream = '#fff3de',
  gold = '#ffda9f';
const photos = {
  day: require('../../assets/sky-day.jpg'),
  dusk: require('../../assets/sky-dusk.jpg'),
  night: require('../../assets/sky-night.jpg'),
};
type Icon = React.ComponentProps<typeof Feather>['name'];
export function LakeAction({
  label,
  press,
  icon,
  primary,
  onlyIcon,
  door,
  id,
  compact,
  pill,
  selected,
  caption,
}: {
  label: string;
  press: () => void;
  icon?: Icon;
  primary?: boolean;
  onlyIcon?: boolean;
  door?: boolean;
  id?: string;
  compact?: boolean;
  pill?: boolean;
  selected?: boolean;
  caption?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      testID={id}
      onPress={press}
      style={({ pressed }) => [
        s.action,
        primary && s.primary,
        (door || compact) && s.door,
        selected && s.selected,
        pill && {
          width: '98%',
          backgroundColor: '#173849aa',
          borderWidth: 1,
          borderColor: '#ffda9666',
          borderRadius: 28,
          minHeight: 50,
        },
        pressed && { opacity: 0.68 },
      ]}
    >
      {icon && <Feather name={icon} color={onlyIcon ? cream : gold} size={door ? 23 : 19} />}
      {!onlyIcon && (
        <Text style={[s.text, primary && s.dark, door && s.doorText, compact && s.small]}>
          {caption ?? label}
        </Text>
      )}
    </Pressable>
  );
}
export function LakeTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" accessibilityLabel={children} style={s.title}>
      {children === 'What would help right now?' ? 'What would help\nright now?' : children}
    </Text>
  );
}
export function LakeLine({ children }: { children: string }) {
  return <Text style={s.line}>{children}</Text>;
}

function Lights({ burst, live }: { burst: boolean; live: boolean }) {
  const reduced = useReducedMotion();
  const [t] = useState(() => new Animated.Value(burst && !reduced ? 0 : 1));
  useEffect(() => {
    if (!live || reduced) {
      t.setValue(1);
      return;
    }
    const glide = (toValue: number, duration: number) =>
      Animated.timing(t, { toValue, duration, useNativeDriver: true, isInteraction: false });
    const a = burst
      ? glide(1, 1950)
      : Animated.loop(Animated.sequence([glide(0, 3000), glide(1, 3000)]));
    a.start();
    return () => a.stop();
  }, [t, burst, live, reduced]);
  const { width, height } = useWindowDimensions();
  return (
    <View
      pointerEvents="none"
      testID={burst ? 'constellation' : undefined}
      style={StyleSheet.absoluteFill}
    >
      {Array.from({ length: burst ? 62 : 40 }, (_, i) => {
        const ripple = !burst && i >= 23;
        const x = ripple ? Math.sin(i * 16) * (i - 20) * 0.006 : Math.sin(i * 21.43) * 0.43;
        const y = ripple ? (i - 23) * 0.007 : ((i * 37) % 49) / 100 - 0.36;
        const size = burst ? 1 + (i % 3) : 1 + (i % 2);
        const shift = (v: number) =>
          t.interpolate({
            inputRange: [0, 1],
            outputRange: burst ? [0, v] : [v, v + (i % 2 ? 4 : -4)],
          });
        return (
          <Animated.View
            key={i}
            style={[
              s.light,
              {
                width: ripple ? 6 + (i % 11) : size,
                height: ripple ? 1 : size,
                opacity: t.interpolate({
                  inputRange: [0, 1],
                  outputRange: burst ? [1, 0.82] : i % 2 ? [0.15, 0.7] : [0.64, 0.15],
                }),
                transform: [{ translateX: shift(x * width) }, { translateY: shift(y * height) }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

export function LakeSurface({
  children,
  focus,
  exit,
  help,
  settings,
  hero,
  below,
  notice,
  overlay,
  quiet,
  burst = false,
  small = false,
}: {
  children: ReactNode;
  focus: boolean;
  exit?: () => void;
  help: () => void;
  settings?: () => void;
  hero?: ReactNode;
  below?: ReactNode;
  notice?: boolean;
  overlay?: ReactNode;
  quiet?: boolean;
  burst?: boolean;
  small?: boolean;
}) {
  const sky = useSky(),
    audio = useMusic();
  const live = sky.active && focus;
  const { height, fontScale } = useWindowDimensions();
  const phase = sky.phase === 'dawn' ? 'dusk' : sky.phase;
  return (
    <View style={s.root}>
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Image
          accessible={false}
          source={below ? require('../../assets/underwater.jpg') : photos[notice ? 'night' : phase]}
          style={s.photo}
        />
        {below ?? (
          <>
            {!notice && (
              <View
                style={[
                  s.moon,
                  { top: small ? '11%' : '17%', transform: [{ scale: small ? 0.78 : 1.3 }] },
                ]}
              >
                <Moon drift={live} />
              </View>
            )}
            <Lights key={String(burst)} burst={burst} live={live} />
            <WeatherLayer focused={live} />
          </>
        )}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              experimental_backgroundImage: below
                ? 'linear-gradient(180deg, rgba(3,19,32,0.2) 0%, rgba(3,19,32,0) 45%, rgba(3,19,32,0.1) 69%, #031b26 100%)'
                : 'linear-gradient(180deg, rgba(3,19,32,0.58) 0%, rgba(3,19,32,0.01) 26%, rgba(3,19,32,0.03) 41%, rgba(4,27,40,0.78) 62%, #031b26 100%)',
            },
          ]}
        />
        {overlay}
      </View>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.header}>
          <Text style={s.logo} maxFontSizeMultiplier={1.25}>
            unrush.
          </Text>
          {!quiet && (
            <>
              <LakeAction label="Help" icon="help-circle" onlyIcon press={help} />
              <LakeAction
                label={
                  audio.music
                    ? audio.playing || audio.muted
                      ? 'Turn music off'
                      : 'Cancel music start'
                    : 'Turn music on'
                }
                icon={audio.music ? 'volume-2' : 'volume-x'}
                onlyIcon
                press={() => audio.toggle('music')}
              />
            </>
          )}
          {settings && (
            <>
              <LakeAction
                label="Change sky"
                icon={phase === 'night' ? 'sun' : 'moon'}
                onlyIcon
                press={sky.toggleNight}
              />
              <LakeAction label="Settings" icon="sliders" onlyIcon press={settings} />
            </>
          )}
          {exit && <LakeAction label="Exit" press={exit} />}
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.scroll}
        >
          <View
            style={{ flexGrow: 1, minHeight: notice ? 0 : fontScale > 1.25 ? 64 : height * 0.115 }}
          />
          {hero}
          <View style={[s.content, !quiet && (fontScale > 1.25 || height < 730) && s.backing]}>
            {!quiet && audio.muted && (
              <LakeLine>
                Media volume is at zero. Use the iPhone volume buttons to turn it up.
              </LakeLine>
            )}
            {!quiet && audio.error && (
              <LakeLine>Sound is unavailable. Check your audio output and try again.</LakeLine>
            )}
            {children}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
export const lakeCopy = getContent().oneLake;
export const lakeRow = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    alignSelf: 'stretch',
  },
}).row;
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#041b27' },
  photo: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  moon: { position: 'absolute', width: '100%' },
  light: {
    position: 'absolute',
    top: '44%',
    left: '50%',
    borderRadius: 5,
    backgroundColor: gold,
    shadowColor: gold,
    shadowOpacity: 0.95,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 0 },
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    minHeight: 58,
    flexWrap: 'wrap',
  },
  logo: {
    flexGrow: 1,
    fontFamily: 'Georgia',
    letterSpacing: -1.3,
    fontSize: 27,
    color: cream,
    paddingLeft: 6,
  },
  scroll: { flexGrow: 1, justifyContent: 'flex-end', paddingBottom: 12 },
  content: { paddingHorizontal: '6%', paddingTop: 12, gap: 9, alignItems: 'center' },
  backing: { backgroundColor: '#061f2bd9', borderRadius: 24 },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 5,
    gap: 6,
    flexDirection: 'row',
  },
  primary: {
    backgroundColor: cream,
    alignSelf: 'stretch',
    minHeight: 54,
    borderRadius: 32,
    padding: 10,
  },
  text: { fontSize: 15, fontWeight: '500', color: cream, textAlign: 'center', flexShrink: 1 },
  dark: { color: '#112933', fontWeight: '600', fontSize: 16 },
  door: { flexDirection: 'column', minHeight: 68, flexGrow: 1, paddingVertical: 8 },
  doorText: { fontFamily: 'Georgia', fontSize: 17, fontWeight: '400' },
  small: { fontSize: 13 },
  selected: { backgroundColor: '#fff1c526', borderColor: gold, borderWidth: 1, borderRadius: 14 },
  title: {
    color: cream,
    fontFamily: 'Georgia',
    textAlign: 'center',
    fontSize: 36,
    letterSpacing: -1.4,
    marginBottom: 10,
    textShadowColor: '#04192599',
    textShadowRadius: 12,
    textShadowOffset: { width: 0, height: 1 },
  },
  line: { fontSize: 16, lineHeight: 23, textAlign: 'center', color: cream, marginBottom: 7 },
});
