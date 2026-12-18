// Floating round "+" button above the tab bar.
import { StyleSheet } from 'react-native';
import { color, radius, size, space } from '../theme/tokens.ts';
import { Icon } from './Icon.tsx';
import { Press } from './Press.tsx';
import { TAB_BAR_SPACE } from './tabs.ts';

export function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityLabel={label} feedback="light" style={s.fab}>
      <Icon name="plus" px={size.icon + space.xs} tint={color.ink} />
    </Press>
  );
}
const D = size.tap + space.md;
const s = StyleSheet.create({
  fab: { position: 'absolute', right: space.xl, bottom: TAB_BAR_SPACE + space.md, width: D, height: D, borderRadius: radius.pill, backgroundColor: color.pill, alignItems: 'center', justifyContent: 'center' },
});
