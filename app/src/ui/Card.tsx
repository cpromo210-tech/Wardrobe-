import { StyleSheet, View, type ViewProps } from 'react-native';
import { color, radius, size, space } from '../theme/tokens.ts';

export function Card({ style, raised, ...rest }: ViewProps & { raised?: boolean }) {
  return <View {...rest} style={[s.card, raised && s.raised, style]} />;
}
const s = StyleSheet.create({
  card: { backgroundColor: color.card, borderColor: color.line, borderWidth: size.hairline, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  raised: { backgroundColor: color.card2, borderColor: color.line2 },
});
