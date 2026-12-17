import { useLocalSearchParams } from 'expo-router';
import { WaitingExercise } from '../../src/features/waiting';
export default function Waiting() {
  const { entry } = useLocalSearchParams<{ entry?: string }>();
  return <WaitingExercise direct={entry === 'list'} />;
}
