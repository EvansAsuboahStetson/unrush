import { Stack } from 'expo-router';
import { AppProvider, useApp } from '../src/providers/AppProvider';
import { ReduceMotion } from '../src/ui/motion';
import { useColors } from '../src/ui/primitives';

function Routes() {
  const { accepted, reduceMotion, session } = useApp();
  const colors = useColors();
  return (
    <ReduceMotion.Provider value={reduceMotion}>
      <Stack
        screenOptions={{
          headerShown: false,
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
            options={{
              fullScreenGestureEnabled: false,
              statusBarStyle: 'light',
              contentStyle: { backgroundColor: '#102B35' },
            }}
          />
          <Stack.Screen name="experience/slow" />
          <Stack.Screen name="experience/enough" />
          <Stack.Screen
            name="finish"
            options={
              session?.experience === 'perspective'
                ? { statusBarStyle: 'light', contentStyle: { backgroundColor: '#102B35' } }
                : undefined
            }
          />
          <Stack.Screen name="experience/waiting" />
          <Stack.Screen name="waiting-room/index" />
          <Stack.Screen name="waiting-room/[id]" />
        </Stack.Protected>
      </Stack>
    </ReduceMotion.Provider>
  );
}
export default function Layout() {
  return (
    <AppProvider>
      <Routes />
    </AppProvider>
  );
}
