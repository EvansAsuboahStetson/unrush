import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Experience } from '../../contracts/domain';
import { experienceNames } from './copy';
import { useReducedMotion } from './motion';
import { editorialFont, useColors } from './primitives';

const icons = {
  waiting: 'inbox',
  perspective: 'layers',
  slow: 'sun',
  enough: 'moon',
} as const;
const styles = StyleSheet.create({
  card: {
    minHeight: 106,
    padding: 14,
    gap: 9,
    borderRadius: 19,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontFamily: editorialFont, fontSize: 18, letterSpacing: -0.4 },
});
export function ExperienceCard({
  experience,
  onPress,
}: {
  experience: Experience;
  onPress: () => void;
}) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const label = experienceNames[experience];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          borderColor: colors.hairline,
          backgroundColor: pressed ? colors.muted : colors.surface,
          transform: [{ scale: pressed && !reduceMotion ? 0.985 : 1 }],
        },
      ]}
    >
      <View
        style={styles.header}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Feather name={icons[experience]} size={18} color={colors.secondary} />
        <Feather name="arrow-up-right" size={14} color={colors.secondary} />
      </View>
      <Text accessible={false} style={[styles.label, { color: colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}
