import { Stack } from 'expo-router';
import { AppProvider, useApp } from '../src/providers/AppProvider';
import { ReduceMotion } from '../src/ui/motion';
import { SkyProvider } from '../src/ui/atmosphere';
import { DreamTheme } from '../src/ui/dream';
import { useColors } from '../src/ui/primitives';

function Routes() {
  const { accepted, reduceMotion, active, deps } = useApp();
  const colors = useColors();
  return (
    <ReduceMotion.Provider value={reduceMotion}>
      <SkyProvider active={active} now={deps.clock.nowMs}>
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
            <Stack.Screen name="settings" />
            <Stack.Screen name="check-in" />
            <Stack.Screen
              name="experience/perspective"
              options={{ fullScreenGestureEnabled: false }}
            />
            <Stack.Screen name="experience/slow" />
            <Stack.Screen name="experience/enough" />
            <Stack.Screen name="finish" />
            <Stack.Screen name="experience/waiting" />
            <Stack.Screen name="waiting-room/index" />
            <Stack.Screen name="waiting-room/[id]" />
          </Stack.Protected>
        </Stack>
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
