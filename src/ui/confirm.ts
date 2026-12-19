import { Alert } from 'react-native';
export function confirmWipe(deletion: () => void) {
  Alert.alert(
    'Delete all local data?',
    'This deletes saved thoughts, paper boats, earlier ratings and settings from this iPhone.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm deletion', style: 'destructive', onPress: deletion },
    ],
  );
}
