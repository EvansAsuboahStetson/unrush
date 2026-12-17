import { Redirect, useLocalSearchParams } from 'expo-router';
import { WaitingDetail } from '../../src/features/waiting';
export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return <Redirect href="/waiting-room" />;
  }
  return <WaitingDetail id={id} />;
}
