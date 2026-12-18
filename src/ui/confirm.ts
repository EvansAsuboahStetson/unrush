import { Alert } from 'react-native';
export function confirmWipe(deletion: () => void) {
  Alert.alert(
    'Delete all local data?',
    'This deletes saved thoughts, ratings and settings from this device. Leave any live circle first to remove your star from its server.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm deletion', style: 'destructive', onPress: deletion },
    ],
  );
}
