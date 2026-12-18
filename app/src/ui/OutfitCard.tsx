import { Image, StyleSheet, View } from 'react-native';
import { CO } from '../engine/color.ts';
import { SLOT, type Outfit, type Piece } from '../engine/outfits.ts';
import { cap, formName, ofName } from '../engine/wardrobe.ts';
import { color, radius, size, space } from '../theme/tokens.ts';
import { Button } from './Button.tsx';
import { Card } from './Card.tsx';
import { Icon } from './Icon.tsx';
import { Press } from './Press.tsx';
import { T } from './Text.tsx';
import { Swatch } from './Tile.tsx';

const hexOf = (p: Piece) => p.hex || CO[p.c]?.h || color.card2;

export function OutfitCard({ o, saved, hero, onWear, onFav, onShuffle }: {
  o: Outfit; saved: boolean; hero?: boolean; onWear: () => void; onFav: () => void; onShuffle?: () => void;
}) {
  const strip = (['layer', 'top', 'bottom', 'shoe'] as const).filter((k) => o[k]);
  const list = (['layer', 'top', 'bottom', 'belt', 'shoe'] as const).filter((k) => o[k]);
  return (
    <Card>
      {hero ? <T v="label" tone="mid">Today's pick, built around what you have worn least</T> : null}
      <View style={s.strip} accessible accessibilityLabel={'Outfit: ' + list.map((k) => o[k]!.n || o[k]!.c).join(', ')}>
        {strip.map((k) => (
          <View key={k} style={[s.tile, { backgroundColor: hexOf(o[k]!) }]}>
            {o[k]!.img ? <Image source={{ uri: o[k]!.img }} style={s.img} /> : null}
          </View>
        ))}
      </View>
      <View style={s.title}>
        <T v="title" w="bold" style={s.flex}>{ofName(o)}</T>
        <T v="label" tone="mid">{formName(o.form!)}</T>
      </View>
      <View>
        {list.map((k) => (
          <View key={k} style={s.line}>
            <Swatch c={o[k]!.c} hex={o[k]!.hex} px={size.swatchSm} />
            <T v="label" tone="mid" style={s.slot}>{SLOT[k]}</T>
            <T v="label" numberOfLines={1} style={s.flex}>{o[k]!.n}</T>
            <T v="label" tone="mid">{cap(o[k]!.c)}</T>
          </View>
        ))}
      </View>
      <View style={s.acts}>
        <View style={s.flex}><Button label="Wore it" icon="check" onPress={onWear} compact feedback="success" /></View>
        {onShuffle ? <Press onPress={onShuffle} accessibilityLabel="Show another" feedback="select" style={s.round}><Icon name="shuffle" px={18} /></Press> : null}
        <Press onPress={onFav} accessibilityLabel={saved ? 'Remove from saved' : 'Save outfit'} accessibilityState={{ selected: saved }} feedback="light"
          style={[s.round, saved && s.roundOn]}>
          <Icon name="heart" px={18} tint={saved ? color.ink : color.text} />
        </Press>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  strip: { flexDirection: 'row', gap: space.xs, height: size.strip },
  tile: { flex: 1, borderRadius: radius.md, overflow: 'hidden', borderWidth: size.hairline, borderColor: color.line2 },
  img: { width: '100%', height: '100%' },
  title: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  flex: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.xs },
  slot: { width: size.thumb },
  acts: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  round: { width: size.tap, height: size.tap, borderRadius: radius.pill, backgroundColor: color.card2, borderWidth: size.hairline, borderColor: color.line2, alignItems: 'center', justifyContent: 'center' },
  roundOn: { backgroundColor: color.sand, borderColor: color.sand },
});
