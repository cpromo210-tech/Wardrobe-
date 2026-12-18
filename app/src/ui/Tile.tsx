import { Image, StyleSheet, View } from 'react-native';
import { CO } from '../engine/color.ts';
import type { Piece } from '../engine/outfits.ts';
import { color, radius, size, space } from '../theme/tokens.ts';
import { Press } from './Press.tsx';
import { T } from './Text.tsx';

/** A garment's colour. Always outlined, so black shows on black. */
export function Swatch({ c, hex, px = size.swatch }: { c: string; hex?: string; px?: number }) {
  return <View accessibilityLabel={c} style={[s.swatch, { width: px, height: px, backgroundColor: hex || CO[c]?.h || color.card2 }]} />;
}

/** A piece in a grid: photo if there is one, else its colour. */
export function Tile({ p, sub, foot, onPress }: { p: Piece; sub?: string; foot?: { text: string; tone: 'new' | 'idle' | 'ok' }; onPress: () => void }) {
  return (
    <Press onPress={onPress} feedback="select" accessibilityLabel={(p.n || p.c) + (sub ? ', ' + sub : '') + (foot ? ', ' + foot.text : '')} style={s.tile}>
      <View style={[s.media, !p.img && { backgroundColor: p.hex || CO[p.c]?.h || color.card2 }]}>
        {p.img ? <Image source={{ uri: p.img }} style={s.img} accessibilityIgnoresInvertColors /> : null}
      </View>
      <View style={s.body}>
        <T v="label" w="semibold" numberOfLines={1}>{p.n || p.c}</T>
        {sub ? <T v="caption" tone="mid" numberOfLines={1}>{sub}</T> : null}
        {foot ? <T v="caption" w="semibold" tone={foot.tone === 'idle' ? 'warn' : foot.tone === 'new' ? 'sand' : 'mid'} numberOfLines={1}>{foot.text}</T> : null}
      </View>
    </Press>
  );
}

const s = StyleSheet.create({
  swatch: { borderRadius: radius.pill, borderWidth: size.hairline, borderColor: color.line2 },
  tile: { flex: 1, backgroundColor: color.card, borderRadius: radius.lg, borderWidth: size.hairline, borderColor: color.line, overflow: 'hidden' },
  media: { height: size.tile, borderBottomWidth: size.hairline, borderBottomColor: color.line },
  img: { width: '100%', height: '100%' },
  body: { padding: space.md, gap: space.xs / 2 },
});
