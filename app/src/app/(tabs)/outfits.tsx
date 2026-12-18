import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCloset } from '../../data/ClosetContext.tsx';
import { today, type Season } from '../../data/model.ts';
import { pieces, seasonFilter } from '../../engine/outfits.ts';
import { plural, toggleFav, unwear, wear } from '../../engine/wardrobe.ts';
import { openAdd } from '../../screens/AddSheet.tsx';
import { Screen } from '../../screens/Screen.tsx';
import { space } from '../../theme/tokens.ts';
import { Button, Chip, ChipRow, Empty, Fab, Header, Note, OutfitCard, Segmented, T, toast } from '../../ui';

const FORMS: [string, string][] = [['all', 'All'], ['fav', 'Saved'], ['1', 'Casual'], ['2', 'Smart casual'], ['3', 'Dressy']];
const MAX = 40;

export default function Outfits() {
  const { outfits, update } = useCloset();
  const { piece } = useLocalSearchParams<{ piece?: string }>();
  const [of, setOf] = useState('all');

  return (
    <Screen fab={() => <Fab label="Add a piece" onPress={() => openAdd()} />}>{(s) => {
      let all = seasonFilter(outfits, s.season);
      const total = all.length;
      if (!outfits.length) return (
        <>
          <Header kicker="Outfits" title="0 that work." sub="Every one passes the colour and fit rules." />
          <Empty icon="layers" title="Nothing to show yet" body="Add a top, a bottom and shoes whose colours agree. This page builds itself from your closet." />
        </>
      );
      if (of === 'fav') all = all.filter((o) => s.fav.includes(o.key!));
      else if (of !== 'all') all = all.filter((o) => o.form === +of);
      const p = piece ? s.closet.find((x) => x.id === piece) : undefined;
      if (p) all = all.filter((o) => pieces(o).some((x) => x.id === p.id));
      return (
        <>
          <Header kicker="Outfits" title={total + ' that work.'} sub="Every one passes the colour and fit rules." />
          <ChipRow>{FORMS.map(([k, label]) => <Chip key={k} label={label} on={of === k} onPress={() => setOf(k)} />)}</ChipRow>
          <View style={st.pad}>
            <Segmented<Season> label="Weather" value={s.season} onChange={(season) => update((x) => ({ ...x, season }))}
              options={[['all', 'Any weather'], ['hot', 'Hot'], ['cool', 'Cool']]} />
            {p ? (
              <View style={st.with}>
                <T tone="mid" style={st.flex}>{all.length} with {p.n}</T>
                <Button label="Show all" variant="ghost" compact onPress={() => router.setParams({ piece: undefined })} />
              </View>
            ) : null}
            {!all.length ? (
              <Note title={of === 'fav' ? 'Nothing saved yet' : 'No matches'}>
                {of === 'fav' ? 'Tap the heart on an outfit you like.' : 'No outfits match these filters.'}
              </Note>
            ) : all.slice(0, MAX).map((o) => (
              <OutfitCard key={o.key} o={o} saved={s.fav.includes(o.key!)}
                onWear={() => { const d = today(); update((x) => wear(x, o, d)); toast('Logged. Cost per wear updated.', { undo: () => update((x) => unwear(x, o, d)) }); }}
                onFav={() => update((x) => toggleFav(x, o.key!))} />
            ))}
            {all.length > MAX ? <T tone="mid">Showing {MAX} of {plural(all.length, 'outfit')}. Narrow it with the filters.</T> : null}
          </View>
        </>
      );
    }}</Screen>
  );
}
const st = StyleSheet.create({
  pad: { paddingHorizontal: space.xl, paddingTop: space.lg, gap: space.lg },
  with: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
});
