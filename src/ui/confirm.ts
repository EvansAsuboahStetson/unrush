import { Alert } from 'react-native';
export function confirmWipe(deletion: () => void) {
  Alert.alert(
    'Delete all local data?',
    'This deletes saved thoughts, ratings and settings from this device.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all local data', style: 'destructive', onPress: deletion },
    ],
  );
}
