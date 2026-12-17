import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  findNodeHandle,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const light = {
  background: '#F6F5EF',
  surface: '#FFFFFF',
  muted: '#E8EBE1',
  text: '#253A30',
  secondary: '#526459',
  primary: '#365642',
  onPrimary: '#FFFFFF',
  border: '#748478',
  error: '#922F2F',
};
const dark = {
  background: '#14241F',
  surface: '#20332B',
  muted: '#294138',
  text: '#EEF1E8',
  secondary: '#C0CFC4',
  primary: '#C3D8B7',
  onPrimary: '#20332B',
  border: '#8CA396',
  error: '#FFB4A9',
};
export const useColors = () => (useColorScheme() === 'dark' ? dark : light);
const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
    gap: 16,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  bar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 32, fontWeight: '600', marginBottom: 6 },
  body: { fontSize: 17 },
  section: { fontSize: 23, fontWeight: '600' },
  button: {
    minHeight: 44,
    minWidth: 44,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    justifyContent: 'center',
    borderWidth: 1,
  },
  label: { fontSize: 17, fontWeight: '600' },
  field: { minHeight: 52, borderWidth: 1, borderRadius: 12, gap: 6, padding: 12, fontSize: 17 },
  multiline: { minHeight: 104, textAlignVertical: 'top' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  group: { gap: 8 },
  keyboardControls: { alignItems: 'flex-end', paddingHorizontal: 24, paddingBottom: 8 },
});

export function Screen({
  title,
  back,
  help,
  children,
  focus = true,
}: {
  title: string;
  back?: () => void;
  help?: () => void;
  children: ReactNode;
  focus?: boolean;
}) {
  const colors = useColors();
  const heading = useRef<ComponentRef<typeof Text>>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  useEffect(() => {
    if (!focus) return;
    const timer = setTimeout(() => {
      const node = findNodeHandle(heading.current);
      if (node) AccessibilityInfo.setAccessibilityFocus(node);
    }, 120);
    return () => clearTimeout(timer);
  }, [title, focus]);
  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {(back || help) && (
            <View style={styles.bar}>
              {back ? <Button label="Back" onPress={back} /> : <View />}
              {help && <Button label="Help" onPress={help} />}
            </View>
          )}
          <Text
            ref={heading}
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            {title}
          </Text>
          {children}
        </ScrollView>
        {keyboardVisible && focus && (
          <View style={styles.keyboardControls}>
            <Button label="Done typing" onPress={Keyboard.dismiss} />
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Copy({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const colors = useColors();
  return (
    <Text style={[styles.body, { color: muted ? colors.secondary : colors.text }]}>{children}</Text>
  );
}
export function Section({ children }: { children: ReactNode }) {
  const { text } = useColors();
  return (
    <Text accessibilityRole="header" style={[styles.section, { color: text }]}>
      {children}
    </Text>
  );
}
export function Button({
  label,
  onPress,
  primary = false,
  disabled = false,
  selected,
  checkbox = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  selected?: boolean;
  checkbox?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole={checkbox ? 'checkbox' : selected !== undefined ? 'radio' : 'button'}
      accessibilityLabel={label}
      accessibilityState={
        checkbox ? { checked: selected, disabled } : { selected, checked: selected, disabled }
      }
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          opacity: disabled ? 0.65 : 1,
          backgroundColor: primary
            ? colors.primary
            : pressed || selected
              ? colors.muted
              : colors.surface,
          borderColor: selected || primary ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        accessible={false}
        style={[styles.label, { color: primary ? colors.onPrimary : colors.text }]}
      >
        {selected ? '✓  ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const colors = useColors();
  return (
    <View style={styles.group}>
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.body, { color: colors.text }]}
      >
        {label}
      </Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        autoComplete="off"
        autoCorrect={false}
        spellCheck={false}
        placeholderTextColor={colors.secondary}
        style={[
          styles.field,
          props.multiline && styles.multiline,
          { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
        ]}
      />
    </View>
  );
}
export function InlineError({ message }: { message: string }) {
  const colors = useColors();
  const alert = useRef<ComponentRef<typeof Text>>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const handle = findNodeHandle(alert.current);
      if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
    });
    return () => cancelAnimationFrame(frame);
  }, [message]);
  return (
    <Text ref={alert} accessibilityRole="alert" style={[styles.body, { color: colors.error }]}>
      {message}
    </Text>
  );
}
export function Busy() {
  return <ActivityIndicator accessibilityLabel="Working" color={useColors().primary} />;
}
export function RatingControl({
  value,
  change,
}: {
  value: number | null;
  change: (value: number | null) => void;
}) {
  return (
    <View style={styles.group}>
      <Section>How rushed do you feel right now?</Section>
      <Copy muted>
        {value === null ? 'Optional. Choose a number from 0 to 10.' : `Selected: ${value}`}
      </Copy>
      <View accessibilityRole="radiogroup" style={styles.row}>
        {Array.from({ length: 11 }, (_, rating) => (
          <Button
            key={rating}
            label={
              rating === 0
                ? '0 · Not rushed'
                : rating === 10
                  ? '10 · Extremely rushed'
                  : String(rating)
            }
            selected={rating === value}
            onPress={() => change(rating)}
          />
        ))}
      </View>
      {value !== null && <Button label="Clear rating" onPress={() => change(null)} />}
    </View>
  );
}
