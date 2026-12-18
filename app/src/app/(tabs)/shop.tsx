import { useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useCloset } from '../../data/ClosetContext.tsx';
import { today, type State } from '../../data/model.ts';
import { CO } from '../../engine/color.ts';
import { BASICS, SALE, SHOPS, STORES } from '../../engine/content.ts';
import { SLOT, type Piece } from '../../engine/outfits.ts';
import { bought, cap, gainOf, nextBuy, plural, sent, wishBasic, wishBuy, wishRemove } from '../../engine/wardrobe.ts';
import { openAdd } from '../../screens/AddSheet.tsx';
import { Screen } from '../../screens/Screen.tsx';
import { color, radius, size, space } from '../../theme/tokens.ts';
import { Button, Card, Chip, ChipRow, Header, haptic, Icon, Links, Note, Pill, Press, Row, Section, Swatch, T, toast } from '../../ui';

type Sub = 'next' | 'wish' | 'basics' | 'sales' | 'stores';
type WishPiece = Piece & { links?: { store: string; price?: string; url: string }[]; url?: string; store?: string };

export default function Shop() {
  const { state, outfits, update } = useCloset();
  const [sub, setSub] = useState<Sub>('next');
  const cur = outfits.length;
  const ranked = useMemo(() => (state ? nextBuy(state.closet, cur) : null), [state?.closet]);

  // Run an action that adds a piece, then say what it did.
  const act = (run: (s: State) => { state: State; message: string }) => {
    let msg = '';
    update((s) => { const r = run(s); msg = r.message; return r.state; });
    haptic('success'); toast(msg);
  };

  const titles: Record<Sub, [string, string]> = {
    next: ['Next buy.', 'Ranked by outfits unlocked per $100.'],
    wish: ['Wishlist.', state ? plural(state.wish.length, 'piece') + ' saved, $' + state.wish.reduce((a, b) => a + (b.price || 0), 0) + ' if you bought it all.' : ''],
    basics: ['The basics.', 'Thirteen pieces that carry a whole wardrobe.'],
    sales: ['Sale watch.', 'What to pay, and where it drops.'],
    stores: ['Stores.', 'Online first, then San Antonio in person.'],
  };

  return (
    <Screen>{(s) => (
      <>
        <Header kicker="Shop" title={titles[sub][0]} sub={titles[sub][1]} />
        <ChipRow>
          {([['next', 'Next buy'], ['wish', 'Wishlist' + (s.wish.length ? ' ' + s.wish.length : '')], ['basics', 'Basics'], ['sales', 'Sales'], ['stores', 'Stores']] as [Sub, string][])
            .map(([k, label]) => <Chip key={k} label={label} on={sub === k} onPress={() => setSub(k)} />)}
        </ChipRow>
        <View style={st.pad}>
          {sub === 'next' ? (
            <>
              <Press onPress={() => openAdd('check')} accessibilityRole="button" accessibilityLabel="Should I buy it? Scan a piece in a store to see how many outfits it adds." scaleTo={0.98}>
                <Card style={st.check}>
                  <View style={st.round}><Icon name="scan" px={20} tint={color.ink} /></View>
                  <View style={st.flex}><T w="semibold">Should I buy it?</T><T v="label" tone="mid">In a store? Scan it and see how many outfits it adds.</T></View>
                  <Icon name="right" px={18} tint={color.mid} />
                </Card>
              </Press>
              {!s.closet.length ? <Note title="Nothing to rank yet">Add a few pieces first and this ranks your next move.</Note> : null}
              {ranked?.top.map((o, i) => (
                <Card key={o.b.id + o.c}>
                  <View style={st.between}>
                    <View style={st.head}>
                      <View style={[st.bigSwatch, { backgroundColor: CO[o.c].h }]} />
                      <View style={st.flex}><T v="title" w="bold">{o.b.n}</T><T v="label" tone="mid">{cap(o.c)}, about ${o.b.price}</T></View>
                    </View>
                    <View style={st.right}><T v="headline" w="bold" tone="sand">+{o.g}</T><T v="caption" tone="mid">{o.g === 1 ? 'outfit' : 'outfits'}</T></View>
                  </View>
                  <T tone="mid">{i === 0 ? 'Best return you can buy right now. ' : ''}Takes you from {cur} to {cur + o.g}, or {o.v.toFixed(1)} outfits per $100.</T>
                  <Links links={o.b.buy.map((x) => ({ label: x[0] + ' ' + x[2], url: x[3] }))} />
                  <View style={st.acts}>
                    <Button label="I bought it" icon="check" variant="primary" compact onPress={() => act((x) => bought(x, o.b.id, o.c, today()))} />
                    <Button label="Add to wishlist" compact onPress={() => act((x) => wishBasic(x, o.b.id, o.c, today()))} />
                  </View>
                </Card>
              ))}
              {ranked && ranked.zero.length && s.closet.length ? (
                <Note title="Adds nothing yet">{ranked.zero.slice(0, 8).map((o) => o.b.n + ' in ' + o.c).join(', ') + '. Not bad pieces. They have nothing to pair with in your closet yet.'}</Note>
              ) : null}
            </>
          ) : sub === 'wish' ? (
            !s.wish.length ? <Note title="Nothing saved yet">Save anything from Next buy or Basics.</Note> : (s.wish as WishPiece[]).map((p, i) => {
              const g = gainOf(s.closet, cur, p);
              const links = p.links ?? (p.url ? [{ store: p.store || 'Open', url: p.url }] : []);
              return (
                <Card key={p.id}>
                  <View style={st.head}>
                    <View style={[st.thumb, { backgroundColor: p.hex || CO[p.c]?.h || color.card2 }]}>{p.img ? <Image source={{ uri: p.img }} style={st.img} /> : null}</View>
                    <View style={st.flex}>
                      <T v="title" w="bold">{p.n}</T>
                      <T v="label" tone="mid">{cap(p.c)}, {SLOT[p.slot]}{p.price ? ', about $' + p.price : ''}</T>
                      <T v="label" w="semibold" tone={g > 0 ? 'sand' : 'mid'}>{g > 0 ? 'Adds ' + plural(g, 'outfit') : 'Adds no outfits yet'}</T>
                    </View>
                  </View>
                  <Links links={links.map((l) => ({ label: l.store + (l.price ? ' ' + l.price : ''), url: l.url }))} />
                  <View style={st.acts}>
                    <Button label="I bought it" icon="check" variant="primary" compact onPress={() => act((x) => wishBuy(x, i, today()) ?? { state: x, message: '' })} />
                    <Button label="Remove" compact onPress={() => {
                      update((x) => wishRemove(x, i));
                      toast('Removed', { undo: () => update((x) => { const w = x.wish.slice(); w.splice(i, 0, p); return { ...x, wish: w }; }) });
                    }} />
                  </View>
                </Card>
              );
            })
          ) : sub === 'basics' ? (
            BASICS.map((b) => {
              const own = s.closet.filter((p) => p.base === b.id), onWish = s.wish.some((p) => p.base === b.id);
              const missing = b.cols.find((c) => !own.some((p) => p.c === c));
              return (
                <Card key={b.id}>
                  <View style={st.between}>
                    <View style={st.flex}><T v="title" w="bold">{b.n}</T><T v="label" tone="mid">About ${b.price}</T></View>
                    <Pill text={own.length ? 'Owned in ' + own.map((p) => p.c).join(', ') : b.price > 150 ? 'Invest' : 'To buy'} tone={own.length ? 'sand' : 'mid'} />
                  </View>
                  <T tone="mid">{b.why}</T>
                  <T>{b.tip}</T>
                  <View style={st.head}>{b.cols.map((c) => <Swatch key={c} c={c} px={size.swatchMd} />)}<T v="label" tone="mid">{b.cols.map(cap).join(', ')}</T></View>
                  <Links links={b.buy.map((x) => ({ label: x[0] + ' ' + x[2], url: x[3] }))} />
                  <View style={st.acts}>
                    {missing ? <Button label="I bought it" icon="check" variant="primary" compact onPress={() => act((x) => bought(x, b.id, missing, today()))} /> : null}
                    {own.length ? null : onWish ? <T v="label" tone="mid">On your wishlist</T>
                      : <Button label="Add to wishlist" compact onPress={() => act((x) => wishBasic(x, b.id, undefined, today()))} />}
                  </View>
                </Card>
              );
            })
          ) : sub === 'sales' ? (
            <>
              <Note title="Never pay full price here">These brands run predictable sales. Only Uniqlo and Mango are already at the floor.</Note>
              <Card>
                {SALE.map((x, i) => (
                  <Row key={i} first={i === 0} title={x.i + ', ' + x.b} sub={x.n} sub2={x.w}
                    right={<View style={st.right}><T v="title" w="bold" tone="sand">${x.t}</T><T v="caption" tone="mid" style={st.strike}>${x.f}</T></View>} />
                ))}
              </Card>
            </>
          ) : (
            <>
              {[...SHOPS, ...STORES].map((g) => (
                <View key={g.g} style={st.group}>
                  <Section title={sent(g.g)} />
                  <Card>
                    {g.s.map((x, i) => {
                      const y = x as { n: string; d: string; u: string; a?: string; h?: string; p?: string };
                      return <Row key={y.n} first={i === 0} title={y.n} sub2={y.a ? y.a + (y.h ? ', ' + y.h : '') + (y.p ? ', ' + y.p : '') : undefined} sub={y.d} url={y.u} />;
                    })}
                  </Card>
                </View>
              ))}
              <Note title="The order to do it in">
                {"1. Penner's first. Get measured and put the numbers in Fit.\n2. La Cantera. Zara and Mango are side by side.\n3. Nordstrom Rack at The Rim for Ralph Lauren and Adidas at 30 to 60% off.\n4. Order Uniqlo, Buck Mason and Everlane online with your numbers."}
              </Note>
            </>
          )}
        </View>
      </>
    )}</Screen>
  );
}

const st = StyleSheet.create({
  pad: { paddingHorizontal: space.xl, paddingTop: space.lg, gap: space.lg },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexShrink: 1 },
  flex: { flex: 1, gap: space.xs / 2 },
  right: { alignItems: 'flex-end' },
  bigSwatch: { width: size.swatchLg, height: size.swatchLg, borderRadius: radius.sm, borderWidth: size.hairline, borderColor: color.line2 },
  thumb: { width: size.thumb, height: size.thumb, borderRadius: radius.md, borderWidth: size.hairline, borderColor: color.line2, overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
  acts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  group: { gap: space.sm },
  check: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  round: { width: size.tap, height: size.tap, borderRadius: radius.pill, backgroundColor: color.sand, alignItems: 'center', justifyContent: 'center' },
  strike: { textDecorationLine: 'line-through' },
});
