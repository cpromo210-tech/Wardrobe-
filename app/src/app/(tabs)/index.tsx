import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCloset } from '../../data/ClosetContext.tsx';
import { today } from '../../data/model.ts';
import { kindOf, seasonFilter, type Piece } from '../../engine/outfits.ts';
import { cap, closetStats, pickOfDay, plural, toggleFav, unwear, wear, wearLine } from '../../engine/wardrobe.ts';
import { openAdd, openEdit } from '../../screens/AddSheet.tsx';
import { Screen } from '../../screens/Screen.tsx';
import { space } from '../../theme/tokens.ts';
import { Button, Chip, ChipRow, Fab, Header, Note, OutfitCard, Stats, T, Tile, toast } from '../../ui';

const FILTERS: [string, string][] = [['all', 'All'], ['top', 'Tops'], ['bottom', 'Bottoms'], ['shoe', 'Shoes'], ['layer', 'Layers'], ['belt', 'Belts']];

export default function Closet() {
  const { outfits, update } = useCloset();
  const [filter, setFilter] = useState('all');
  const [shuf, setShuf] = useState(0);

  return (
    <Screen fab={(s) => (s.closet.length ? <Fab label="Add a piece" onPress={() => openAdd()} /> : null)}>{(s) => {
      const n = s.closet.length;
      if (!n) return (
        <>
          <Header kicker="Closet" title="Start your closet." sub="Add what you already own." />
          <View style={st.pad}>
            <Note title="How this works">
              Add a top, a bottom and a pair of shoes whose colours agree, and your first outfit appears. Every piece after that multiplies the rest.
              Point the camera at a piece and it reads the colour for you.
            </Note>
            <Button label="Add your first piece" variant="primary" icon="plus" onPress={() => openAdd()} />
            <Button label="Restore a backup" variant="secondary" icon="up" onPress={() => router.navigate('/more')} />
          </View>
        </>
      );
      const pick = pickOfDay(seasonFilter(outfits, s.season), today(), shuf);
      const st8 = closetStats(s, outfits.length);
      const list = s.closet.filter((p) => filter === 'all' || p.slot === filter);
      const rows: Piece[][] = [];
      list.forEach((p, i) => (i % 2 ? rows[rows.length - 1].push(p) : rows.push([p])));
      return (
        <>
          <Header kicker="Closet" title={plural(outfits.length, 'outfit') + '.'} sub={'From ' + plural(n, 'piece') + ' you own.'} />
          <View style={st.pad}>
            {pick ? (
              <OutfitCard o={pick} hero saved={s.fav.includes(pick.key!)}
                onWear={() => {
                  const d = today();
                  update((x) => wear(x, pick, d));
                  toast('Logged. Cost per wear updated.', { undo: () => update((x) => unwear(x, pick, d)) });
                }}
                onFav={() => update((x) => toggleFav(x, pick.key!))}
                onShuffle={() => setShuf((v) => v + 1)} />
            ) : (
              <Note title="No outfits yet">You need a top, a bottom and shoes whose colours work together. Shop shows which single piece unlocks the most.</Note>
            )}
            <Stats items={[
              { label: 'Outfits', value: String(st8.outfits) }, { label: 'Invested', value: '$' + st8.spent },
              { label: 'Wears', value: String(st8.wears) }, { label: 'Idle 60d', value: String(st8.idle), tone: st8.idle ? 'warn' : undefined },
            ]} />
          </View>
          <View style={st.chips}>
            <ChipRow>
              {FILTERS.map(([k, label]) => (
                <Chip key={k} on={filter === k} onPress={() => setFilter(k)}
                  label={label + ' ' + (k === 'all' ? n : s.closet.filter((p) => p.slot === k).length)} />
              ))}
            </ChipRow>
          </View>
          <View style={st.grid}>
            {!list.length ? <T tone="mid">Nothing in this group yet.</T> : rows.map((r) => (
              <View key={r[0].id} style={st.row}>
                {r.map((p) => <Tile key={p.id} p={p} sub={cap(p.c) + ', ' + kindOf(p)} foot={wearLine(p)} onPress={() => openEdit(p)} />)}
                {r.length === 1 ? <View style={st.flex} /> : null}
              </View>
            ))}
          </View>
        </>
      );
    }}</Screen>
  );
}

const st = StyleSheet.create({
  pad: { paddingHorizontal: space.xl, gap: space.lg },
  chips: { paddingVertical: space.lg },
  grid: { paddingHorizontal: space.xl, gap: space.md },
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  sheet: { gap: space.md },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
