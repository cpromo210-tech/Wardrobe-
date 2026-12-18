// Small shared pieces for lists and notes.
import { Linking, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { safeUrl } from '../engine/wardrobe.ts';
import { color, radius, size, space, type } from '../theme/tokens.ts';
import { Card } from './Card.tsx';
import { Icon } from './Icon.tsx';
import { Press } from './Press.tsx';
import { T } from './Text.tsx';
import { toast } from './Toast.tsx';

type Tone = 'mid' | 'sand' | 'warn' | 'bad';
export function Pill({ text, tone = 'mid' }: { text: string; tone?: Tone }) {
  return <View style={[s.pill, tone === 'sand' && s.pillSand]}><T v="caption" w="semibold" tone={tone === 'sand' ? 'ink' : tone}>{text}</T></View>;
}

export function Note({ title, children }: { title: string; children: React.ReactNode }) {
  return <Card><T v="title" w="bold">{title}</T>{typeof children === 'string' ? <T tone="mid">{children}</T> : children}</Card>;
}

export function Section({ title }: { title: string }) {
  return <T v="label" w="semibold" tone="mid" accessibilityRole="header" style={s.section}>{title}</T>;
}

/** A row in a list card. With url, the whole row opens the link. */
export function Row({ title, sub, sub2, right, url, first }: { title: string; sub?: string; sub2?: string; right?: React.ReactNode; url?: string; first?: boolean }) {
  const body = (
    <View style={[s.row, !first && s.rowLine]}>
      <View style={s.flex}>
        <T w="semibold">{title}</T>
        {sub2 ? <T v="label">{sub2}</T> : null}
        {sub ? <T v="label" tone="mid">{sub}</T> : null}
      </View>
      {right ?? (url ? <Icon name="out" px={16} tint={color.mid} /> : null)}
    </View>
  );
  return url ? <Press onPress={() => openLink(url)} accessibilityRole="link" accessibilityHint="Opens in your browser" scaleTo={0.99}>{body}</Press> : body;
}

export function openLink(url: string) {
  const u = safeUrl(url);
  if (!u) return toast('That link is not a web address.', { bad: true });
  Linking.openURL(u).catch(() => toast('Could not open the link.', { bad: true }));
}

export function Links({ links }: { links: { label: string; url: string }[] }) {
  if (!links.length) return null;
  return (
    <View style={s.links}>
      {links.map((l, i) => (
        <Press key={i} onPress={() => openLink(l.url)} accessibilityRole="link" accessibilityLabel={l.label + ', opens in your browser'} feedback="select" style={s.link}>
          <T v="label" w="semibold">{l.label}</T><Icon name="out" px={13} tint={color.mid} />
        </Press>
      ))}
    </View>
  );
}

export function Stats({ items }: { items: { label: string; value: string; tone?: 'warn' }[] }) {
  return (
    <Card style={s.stats}>
      {items.map((x) => (
        <View key={x.label} style={s.stat} accessible accessibilityLabel={x.label + ', ' + x.value}>
          <T v="caption" tone="mid">{x.label}</T>
          <T v="title" w="bold" tone={x.tone ?? 'text'}>{x.value}</T>
        </View>
      ))}
    </Card>
  );
}

export function Field({ label, hint, ...rest }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={s.field}>
      <T v="label" tone="mid">{label}</T>
      <TextInput placeholderTextColor={color.dim} keyboardAppearance="dark" accessibilityLabel={label} {...rest} style={s.input} />
      {hint ? <T v="caption" tone="mid">{hint}</T> : null}
    </View>
  );
}

const s = StyleSheet.create({
  pill: { borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs, backgroundColor: color.card2, alignSelf: 'flex-start' },
  pillSand: { backgroundColor: color.sand },
  section: { paddingTop: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, minHeight: size.tap },
  rowLine: { borderTopWidth: size.hairline, borderTopColor: color.line },
  flex: { flex: 1, gap: space.xs / 2 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  link: { minHeight: size.tap, flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: size.hairline, borderColor: color.line2 },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: { flex: 1, gap: space.xs },
  field: { flex: 1, gap: space.xs },
  input: { ...type.input, color: color.text, backgroundColor: color.card2, borderRadius: radius.md, borderWidth: size.hairline, borderColor: color.line2, paddingHorizontal: space.md, minHeight: size.tap + space.xs },
});
