import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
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
  useWindowDimensions,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Feather from '@expo/vector-icons/Feather';
import { useMusic } from './music';
const light = {
  background: '#F5F1E8',
  surface: '#FCF9F1',
  muted: '#E9EADC',
  text: '#20372D',
  secondary: '#4E6155',
  primary: '#294B3B',
  onPrimary: '#FCF9F1',
  border: '#738478',
  hairline: '#D3D9CA',
  accent: '#C2CFB7',
  photoVeil: '#182D261F',
  error: '#922F2F',
};
const dark = {
  background: '#111F1A',
  surface: '#1C3027',
  muted: '#273F34',
  text: '#F2F0E6',
  secondary: '#C0CFC4',
  primary: '#C6D8BA',
  onPrimary: '#172D24',
  border: '#91A89B',
  hairline: '#40584B',
  accent: '#B9CDB0',
  photoVeil: '#10251F66',
  error: '#FFB4A9',
};
export const editorialFont = 'Georgia';
export const Backdrop = createContext<((focused: boolean) => ReactNode) | null>(null);
export const ColorOverride = createContext<typeof dark | null>(null);
export function useColors() {
  const override = useContext(ColorOverride);
  const scheme = useColorScheme();
  return override ?? (scheme === 'dark' ? dark : light);
}
const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 18,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  fixedBar: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: 24 },
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brand: { fontFamily: editorialFont, fontSize: 27, letterSpacing: -1.2 },
  title: { fontFamily: editorialFont, fontSize: 38, letterSpacing: -1.5, marginBottom: 2 },
  body: { fontSize: 17 },
  section: { fontFamily: editorialFont, fontSize: 24, letterSpacing: -0.5 },
  button: {
    minHeight: 44,
    minWidth: 44,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    justifyContent: 'center',
    borderWidth: 1,
  },
  label: { fontSize: 16, fontWeight: '600' },
  primary: { minHeight: 52, borderRadius: 28, alignItems: 'center' },
  panel: { borderRadius: 22, borderWidth: 1, padding: 19, gap: 12 },
  editorial: { fontSize: 25, fontFamily: editorialFont, letterSpacing: -0.5 },
  field: { minHeight: 52, borderWidth: 1, borderRadius: 12, gap: 6, padding: 12, fontSize: 17 },
  multiline: { minHeight: 104, textAlignVertical: 'top' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  group: { gap: 8 },
  keyboardControls: { alignItems: 'flex-end', paddingHorizontal: 24, paddingBottom: 8 },
});

export function Screen({
  title,
  displayTitle,
  beforeTitle,
  leadingControl,
  brand = false,
  showMusic = true,
  back,
  exit,
  exitDisabled,
  help,
  children,
  background,
  contentStyle,
  headingStyle,
  scrollKey,
  revealEnd = false,
  concealed = false,
  focus = true,
}: {
  title: string;
  displayTitle?: string;
  beforeTitle?: ReactNode;
  leadingControl?: ReactNode;
  brand?: boolean;
  showMusic?: boolean;
  back?: () => void;
  exit?: () => void;
  exitDisabled?: boolean;
  help?: () => void;
  children: ReactNode;
  background?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  headingStyle?: StyleProp<TextStyle>;
  scrollKey?: string;
  revealEnd?: boolean;
  concealed?: boolean;
  focus?: boolean;
}) {
  const colors = useColors();
  const audio = useMusic();
  const renderBackdrop = useContext(Backdrop);
  const compactType = useWindowDimensions().fontScale >= 2.1;
  const heading = useRef<ComponentRef<typeof Text>>(null);
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);
  const showBrand = brand && !(background && compactType);
  useEffect(() => {
    if (scrollKey !== undefined) scrollView.current?.scrollTo({ y: 0, animated: false });
  }, [scrollKey]);
  function revealControls() {
    if (revealEnd) scrollView.current?.scrollToEnd({ animated: false });
  }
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
  const controls = (back || exit || help || showBrand) && (
    <View style={[styles.bar, exit && styles.fixedBar]}>
      {leadingControl ??
        (back ? (
          <Button label="Back" quiet onPress={back} />
        ) : showBrand ? (
          <Text style={[styles.brand, compactType && { fontSize: 20 }, { color: colors.text }]}>
            unrush.
          </Text>
        ) : (
          <View />
        ))}
      {showMusic && (brand || audio.music) && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            audio.music
              ? audio.playing || audio.muted
                ? 'Turn music off'
                : 'Cancel music start'
              : 'Turn music on'
          }
          style={{ height: 44, width: 44, alignItems: 'center', justifyContent: 'center' }}
          onPress={() => audio.toggle('music')}
        >
          <Feather
            name={audio.playing ? 'volume-2' : audio.music && !audio.muted ? 'loader' : 'volume-x'}
            size={20}
            color={audio.music ? colors.accent : colors.secondary}
          />
        </Pressable>
      )}
      {help && <Button label="Help" quiet onPress={help} />}
      {exit && <Button label="Exit" quiet onPress={exit} disabled={exitDisabled} />}
    </View>
  );
  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]}>
      {background ?? renderBackdrop?.(focus)}
      {exit && controls}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          ref={scrollView}
          accessibilityElementsHidden={concealed}
          importantForAccessibility={concealed ? 'no-hide-descendants' : 'auto'}
          pointerEvents={concealed ? 'none' : 'auto'}
          style={concealed && { opacity: 0 }}
          onContentSizeChange={revealEnd ? revealControls : undefined}
          onLayout={revealEnd ? revealControls : undefined}
          contentContainerStyle={[styles.scroll, contentStyle]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {!exit && controls}
          {showMusic && audio.muted && (
            <Copy muted>Media volume is at zero. Use the iPhone volume buttons to turn it up.</Copy>
          )}
          {showMusic && audio.error && (
            <Copy muted>Sound is unavailable. Check your audio output and try again.</Copy>
          )}
          {beforeTitle}
          <Text
            ref={heading}
            accessibilityRole="header"
            accessibilityLabel={title}
            style={[
              styles.title,
              headingStyle,
              compactType && { fontSize: background ? 19 : 27 },
              { color: colors.text },
            ]}
          >
            {displayTitle ?? title}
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

export function Copy({
  children,
  muted = false,
  centered = false,
  editorial = false,
}: {
  children: ReactNode;
  muted?: boolean;
  centered?: boolean;
  editorial?: boolean;
}) {
  const colors = useColors();
  return (
    <Text
      style={[
        styles.body,
        centered && { textAlign: 'center' },
        editorial && styles.editorial,
        { color: muted ? colors.secondary : colors.text },
      ]}
    >
      {children}
    </Text>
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
  quiet = false,
  centered = false,
  disabled = false,
  selected,
  checkbox = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  quiet?: boolean;
  centered?: boolean;
  disabled?: boolean;
  selected?: boolean;
  checkbox?: boolean;
}) {
  const colors = useColors();
  const controlBorder = selected === undefined ? colors.hairline : colors.border;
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
        primary && styles.primary,
        {
          opacity: disabled ? 0.65 : 1,
          backgroundColor: primary
            ? colors.primary
            : pressed || selected
              ? colors.muted
              : quiet
                ? 'transparent'
                : colors.surface,
          borderColor: selected || primary ? colors.primary : quiet ? 'transparent' : controlBorder,
        },
      ]}
    >
      <Text
        accessible={false}
        style={[
          styles.label,
          (primary || centered) && { textAlign: 'center' },
          { color: primary ? colors.onPrimary : colors.text },
        ]}
      >
        {selected ? '✓  ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}
export function Field({
  label,
  hideLabel,
  ...props
}: TextInputProps & { label: string; hideLabel?: boolean }) {
  const colors = useColors();
  return (
    <View style={styles.group}>
      {!hideLabel && (
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.body, { color: colors.text }]}
        >
          {label}
        </Text>
      )}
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
export function MomentPanel({ children }: { children: ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
      {children}
    </View>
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
