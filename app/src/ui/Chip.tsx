import { ScrollView, StyleSheet, View } from 'react-native';
import { color, radius, size, space } from '../theme/tokens.ts';
import { Press } from './Press.tsx';
import { T } from './Text.tsx';

/** A filter chip. */
export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Press onPress={onPress} feedback="select" accessibilityRole="button" accessibilityState={{ selected: !!on }} style={[s.chip, on && s.chipOn]}>
      <T v="label" w="semibold" tone={on ? 'ink' : 'mid'}>{label}</T>
    </Press>
  );
}

/** Segmented pill control. Changes are instant: used many times a day, so no slide animation. */
export function Segmented<K extends string>({ options, value, onChange, label }: { options: [K, string][]; value: K; onChange: (k: K) => void; label: string }) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={s.track}>
      {options.map(([k, text]) => (
        <Press key={k} onPress={() => onChange(k)} feedback="select" accessibilityRole="tab" accessibilityState={{ selected: k === value }} scaleTo={0.96}
          style={[s.seg, k === value && s.segOn]}>
          <T v="label" w="semibold" tone={k === value ? 'ink' : 'mid'}>{text}</T>
        </Press>
      ))}
    </View>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>{children}</ScrollView>;
}

const s = StyleSheet.create({
  chip: { minHeight: size.tap, paddingHorizontal: space.lg, borderRadius: radius.pill, borderWidth: size.hairline, borderColor: color.line2, backgroundColor: color.card, justifyContent: 'center' },
  chipOn: { backgroundColor: color.pill, borderColor: color.pill },
  track: { flexDirection: 'row', backgroundColor: color.card, borderRadius: radius.pill, borderWidth: size.hairline, borderColor: color.line, padding: space.xs },
  seg: { flex: 1, minHeight: size.tap - space.xs, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: color.pill },
  row: { gap: space.sm, paddingHorizontal: space.xl },
});
