import { router, usePreventRemove } from 'expo-router';
import { Alert } from 'react-native';

export const openHelp = () => router.push('/help');
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
export const returnHome = () => (router.canDismiss() ? router.dismissAll() : router.replace('/'));
export const finishExercise = () => router.replace('/finish');
export const openExperience = (experience: 'waiting' | 'perspective' | 'slow' | 'enough') =>
  router.push(`/experience/${experience}`);

export function useLeaveGuard(dirty: boolean, clearDirty: () => void) {
  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    Alert.alert('Leave without saving?', undefined, [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          clearDirty();
          repeat();
        },
      },
    ]);
  });
  return (leave: () => void) => {
    clearDirty();
    disablePrevention();
    leave();
  };
}
