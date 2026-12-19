import { useLocalSearchParams } from 'expo-router';
import { ReturnedBoat } from '../../src/features/returned-boat';

export default function BoatRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReturnedBoat id={String(id)} />;
}
