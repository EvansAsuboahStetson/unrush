import Constants from 'expo-constants';
import { Stack } from 'expo-router';
import { AppProvider, useApp } from '../src/providers/AppProvider';
import { ReduceMotion } from '../src/ui/motion';
import { requireNativeModule } from 'expo';
import { type ReactNode } from 'react';
import { MusicProvider, type AudioAdapter } from '../src/ui/music';
import { SkyProvider, useSky } from '../src/ui/atmosphere';
import { DreamTheme } from '../src/ui/dream';
import { useColors } from '../src/ui/primitives';

const pilot = Constants.expoConfig?.ios?.bundleIdentifier === 'com.unrush.app.dev';
const adapter = requireNativeModule<AudioAdapter>('UnrushPrivacy');
function Music({ children }: { children: ReactNode }) {
  const { phase, weather, active } = useSky();
  const { backgrounds, accepted } = useApp();
  return (
    <MusicProvider
      adapter={adapter}
      phase={phase}
      weather={weather}
      active={active && accepted}
      visit={backgrounds * 2 + Number(accepted)}
    >
      {children}
    </MusicProvider>
  );
}
function Routes() {
  const { accepted, reduceMotion, active, deps } = useApp();
  const colors = useColors();
  return (
    <ReduceMotion.Provider value={reduceMotion}>
      <SkyProvider active={active} now={deps.clock.nowMs}>
        <Music>
          <Stack
            screenOptions={{
              headerShown: false,
              statusBarStyle: 'light',
              gestureEnabled: true,
              animation: reduceMotion ? 'none' : 'fade',
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="help" />
            <Stack.Screen name="privacy" />
            <Stack.Protected guard={!accepted}>
              <Stack.Screen name="welcome" />
            </Stack.Protected>
            <Stack.Protected guard={accepted}>
              <Stack.Screen name="home" />
              <Stack.Protected guard={pilot}>
                <Stack.Screen name="together" options={{ gestureEnabled: false }} />
              </Stack.Protected>
              <Stack.Screen name="settings" />
              <Stack.Screen name="check-in" />
              <Stack.Screen
                name="experience/perspective"
                options={{ fullScreenGestureEnabled: false }}
              />
              <Stack.Screen name="experience/slow" options={{ fullScreenGestureEnabled: false }} />
              <Stack.Screen name="experience/enough" />
              <Stack.Screen name="finish" />
              <Stack.Screen name="experience/waiting" />
              <Stack.Screen name="waiting-room/index" />
              <Stack.Screen name="waiting-room/[id]" />
            </Stack.Protected>
          </Stack>
        </Music>
      </SkyProvider>
    </ReduceMotion.Provider>
  );
}
export default function Layout() {
  return (
    <AppProvider>
      <DreamTheme>
        <Routes />
      </DreamTheme>
    </AppProvider>
  );
}
