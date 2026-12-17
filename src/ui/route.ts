import { router, useNavigation, usePreventRemove } from 'expo-router';
import { useRef } from 'react';
import { Alert } from 'react-native';

export const openHelp = () => router.push('/help');
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
export const returnHome = () => (router.canDismiss() ? router.dismissAll() : router.replace('/'));
export const finishExercise = () => router.replace('/finish');
export const openExperience = (experience: 'waiting' | 'perspective' | 'slow' | 'enough') =>
  router.push(`/experience/${experience}`);

export function useLeaveGuard(dirty: boolean) {
  const navigation = useNavigation();
  const allow = useRef(false);
  usePreventRemove(dirty, ({ data }) => {
    if (allow.current) {
      navigation.dispatch(data.action);
      return;
    }
    Alert.alert('Leave without saving?', undefined, [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });
  return (leave: () => void) => {
    allow.current = true;
    leave();
  };
}
