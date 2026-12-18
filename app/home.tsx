import Constants from 'expo-constants';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback } from 'react';
import { HomeView } from '../src/features/shell';
import { openExperience } from '../src/ui/route';
import { useApp } from '../src/providers/AppProvider';

export default function Home() {
  const app = useApp();
  const focused = useIsFocused();
  const endSession = app.endSession;
  useFocusEffect(
    useCallback(() => {
      endSession();
    }, [endSession]),
  );
  return (
    <HomeView
      focused={focused}
      together={Constants.expoConfig?.ios?.bundleIdentifier === 'com.unrush.app.dev'}
      ephemeral={app.status === 'unavailable'}
      open={(destination) => {
        if (
          destination === 'together' ||
          destination === 'help' ||
          destination === 'waiting-room' ||
          destination === 'check-in' ||
          destination === 'settings'
        )
          router.push(`/${destination}`);
      }}
      choose={(experience) => {
        app.startSession('unsure', null, experience);
        openExperience(experience);
      }}
    />
  );
}
