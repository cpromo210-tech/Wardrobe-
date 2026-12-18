import { StyleSheet, View } from 'react-native';
import { CK, CO } from '../engine/color.ts';
import { cap } from '../engine/wardrobe.ts';
import { color, radius, size, space } from '../theme/tokens.ts';
import { Press } from './Press.tsx';

/** Every grid colour as a 44px swatch button. */
export function ColorPick({ value, onPick, label }: { value: string | null; onPick: (c: string) => void; label: string }) {
  return (
    <View style={s.wrap} accessibilityLabel={label}>
      {CK.map((c) => (
        <Press key={c} onPress={() => onPick(c)} feedback="select" accessibilityLabel={cap(c)} accessibilityState={{ selected: value === c }} scaleTo={0.9}
          style={[s.sw, { backgroundColor: CO[c].h }, value === c && s.on]} />
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  sw: { width: size.tap, height: size.tap, borderRadius: radius.pill, borderWidth: size.hairline, borderColor: color.line2 },
  on: { borderWidth: space.xs / 2 + 1, borderColor: color.pill },
});
