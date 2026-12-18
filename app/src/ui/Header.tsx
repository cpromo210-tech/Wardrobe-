import { StyleSheet, View } from 'react-native';
import { space } from '../theme/tokens.ts';
import { T } from './Text.tsx';

/** Screen header: small muted line, sentence headline, muted second line. */
export function Header({ kicker, title, sub, right }: { kicker: string; title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <View style={s.wrap}>
      <View style={s.top}><T v="label" tone="mid">{kicker}</T>{right}</View>
      <T v="headline" w="bold" accessibilityRole="header">{title}</T>
      {sub ? <T v="headline" w="bold" tone="mid">{sub}</T> : null}
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xl, gap: space.xs },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: space.xl },
});
