import { router, useIsFocused } from 'expo-router';
import { Linking } from 'react-native';
import { wellness } from '../src/ui/copy';
import { Button, Copy, Screen, Section } from '../src/ui/primitives';

export default function Help() {
  const focus = useIsFocused();
  return (
    <Screen
      title="Help"
      focus={focus}
      back={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    >
      <Copy>{wellness}</Copy>
      <Section>Urgent help</Section>
      <Copy>
        If you are in immediate danger or experiencing a medical emergency in the U.S., call 911. If
        you are experiencing a mental health or suicide crisis, call or text 988 or visit
        988lifeline.org. You can also reach out to someone you trust or a qualified professional.
      </Copy>
      <Copy>Outside the U.S., use your local emergency number or crisis service.</Copy>
      <Button
        label="Visit the 988 Lifeline website"
        onPress={() => {
          void Linking.openURL('https://988lifeline.org/').catch(() => undefined);
        }}
      />
      <Section>Technical support</Section>
      <Copy>
        Technical support is not monitored for crisis support. Please keep private reflections on
        your device.
      </Copy>
      <Button label="Privacy" onPress={() => router.push('/privacy')} />
    </Screen>
  );
}
