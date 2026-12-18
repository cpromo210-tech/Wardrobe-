import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCloset } from '../../data/ClosetContext.tsx';
import { cmatch, CK, CO } from '../../engine/color.ts';
import { BR, M } from '../../engine/content.ts';
import { cap, colourVerdict, fitCheck, pairsWith, setMeas, sizeFor } from '../../engine/wardrobe.ts';
import { Screen } from '../../screens/Screen.tsx';
import { color, size, space } from '../../theme/tokens.ts';
import { Button, Card, ColorPick, Field, Header, Note, Pill, Row, Section, Segmented, Swatch, T } from '../../ui';

type Sub = 'meas' | 'brands' | 'colors';
const FITS: [string, string][] = [['slim', 'Runs slim. Size up if you are between.'], ['true', 'True to size. Order what you measure.'], ['relaxed', 'Runs large. Size down.'], ['athletic', 'Athletic cut. Built for shoulders.']];
const NOTES: [string, string][] = [
  ['Neutrals go with everything', 'Black, white, grey, navy, charcoal, cream and beige pair with any colour and with each other. Build on neutrals, then add at most one colour.'],
  ['Warm with warm, cool with cool', 'Camel, tan, cream, cognac, olive and brown live together. Black, grey, navy and white live together. When you mix, use one warm piece on a cool base, or the reverse.'],
  ['One statement piece', 'If the top has colour, texture or pattern, the bottom stays neutral.'],
  ['Belt matches the shoe', 'Black shoes, black belt. Brown or cognac shoes, brown belt.'],
  ['Tone on tone works', 'One colour head to toe looks intentional when the textures vary.'],
];

export default function Fit() {
  const { update } = useCloset();
  const [sub, setSub] = useState<Sub>('meas');
  const [gc, setGc] = useState(''), [gs, setGs] = useState('');
  const [check, setCheck] = useState<ReturnType<typeof fitCheck> | null>(null);
  const [a, setA] = useState<string | null>(null), [b, setB] = useState<string | null>(null);

  return (
    <Screen>{(s) => {
      const m = s.meas;
      const title: Record<Sub, [string, string]> = {
        meas: [m.chest ? 'Chest ' + m.chest + '".' : 'Your numbers.', 'Six measurements, entered once.'],
        brands: ['Your size by brand.', m.chest ? 'Worked out from a ' + m.chest + '" chest.' : 'Add your chest in Measure to fill this in.'],
        colors: ['Colour guide.', 'Standing in a store with two things? Check them here.'],
      };
      return (
        <>
          <Header kicker="Fit" title={title[sub][0]} sub={title[sub][1]} />
          <View style={st.pad}>
            <Segmented<Sub> label="Fit section" value={sub} onChange={setSub} options={[['meas', 'Measure'], ['brands', 'Brands'], ['colors', 'Colours']]} />
            {sub === 'meas' ? (
              <>
                <View style={st.grid}>
                  {M.map(([k, label, hint]) => (
                    <Card key={k} style={st.half}>
                      <Field label={label + ', inches'} hint={hint} keyboardType="decimal-pad" placeholder="0" returnKeyType="done"
                        defaultValue={m[k] ? String(m[k]) : ''} onChangeText={(v) => update((x) => setMeas(x, k, v))} />
                    </Card>
                  ))}
                </View>
                <Card>
                  <T v="title" w="bold">Fit check</T>
                  <T tone="mid">Copy the garment measurements off the product page before you order.</T>
                  <View style={st.row}>
                    <Field label="Garment chest" keyboardType="decimal-pad" value={gc} onChangeText={setGc} placeholder="0" />
                    <Field label="Garment shoulder" keyboardType="decimal-pad" value={gs} onChangeText={setGs} placeholder="0" />
                  </View>
                  <Button label="Check the fit" onPress={() => setCheck(fitCheck(m, parseFloat(gc) || 0, parseFloat(gs) || 0))} />
                  {check == null ? null : typeof check === 'string' ? <T tone="warn" accessibilityLiveRegion="polite">{check}</T> : check.map((v) => (
                    <View key={v.title} accessibilityLiveRegion="polite"><T w="semibold" tone={v.tone}>{v.title}</T><T v="label" tone="mid">{v.body}</T></View>
                  ))}
                </Card>
                <Note title="Get measured at Penner's first">311 W Commerce St, downtown. Seven in-house tailors and free alterations on anything you buy there. Have them write the numbers down, then enter them here.</Note>
              </>
            ) : sub === 'brands' ? (
              FITS.map(([f, label]) => {
                const brands = Object.keys(BR).filter((k) => (BR as Record<string, { f: string }>)[k].f === f);
                return brands.length ? (
                  <View key={f} style={st.group}>
                    <Section title={label} />
                    <Card>
                      {brands.map((br, i) => (
                        <Row key={br} first={i === 0} title={br} sub={(BR as Record<string, { n: string }>)[br].n}
                          right={m.chest ? <Pill text={sizeFor(br, m.chest)!} tone="sand" /> : undefined} />
                      ))}
                    </Card>
                  </View>
                ) : null;
              })
            ) : (
              <>
                <Card>
                  <T v="title" w="bold">Does it match?</T>
                  <T v="label" tone="mid">First piece{a ? ', ' + a : ''}</T>
                  <ColorPick label="First piece colour" value={a} onPick={setA} />
                  <T v="label" tone="mid">Second piece{b ? ', ' + b : ''}</T>
                  <ColorPick label="Second piece colour" value={b} onPick={setB} />
                  {a && b ? (() => {
                    const v = colourVerdict(a, b);
                    return (
                      <View style={st.verdict} accessibilityLiveRegion="polite">
                        <Swatch c={a} px={size.swatch} /><Swatch c={b} px={size.swatch} />
                        <View style={st.flex}><T w="semibold" tone={v.ok ? 'sand' : 'bad'}>{v.title}</T><T v="label" tone="mid">{v.body}</T></View>
                      </View>
                    );
                  })() : <T tone="mid">Pick a colour in each row.</T>}
                </Card>
                {a ? (() => {
                  const own = s.closet.filter((p) => cmatch(p.c, a));
                  return (
                    <Card>
                      <T v="title" w="bold">{cap(a)} with your closet</T>
                      <T tone="mid">{own.length ? 'Goes with ' + own.length + ' of your ' + s.closet.length + ' pieces.' : 'Matches nothing you own yet.'}</T>
                      <View style={st.wrap}>{own.slice(0, 12).map((p) => <View key={p.id} style={st.chip}><Swatch c={p.c} hex={p.hex} px={size.swatchSm} /><T v="label">{p.n}</T></View>)}</View>
                    </Card>
                  );
                })() : null}
                {NOTES.map(([t, body]) => <Note key={t} title={t}>{body}</Note>)}
                <Section title="Every colour and what it pairs with" />
                <Card>
                  {CK.map((c, i) => (
                    <View key={c} style={[st.colour, i > 0 && st.line]}>
                      <Swatch c={c} />
                      <View style={st.flex}>
                        <T w="semibold">{cap(c)} <T v="label" tone="mid">{CO[c].w ? 'warm' : 'cool'}</T></T>
                        <View style={st.wrap}>{pairsWith(c).map((x) => <Swatch key={x} c={x} px={size.swatchSm} />)}</View>
                      </View>
                    </View>
                  ))}
                </Card>
              </>
            )}
          </View>
        </>
      );
    }}</Screen>
  );
}
const st = StyleSheet.create({
  pad: { paddingHorizontal: space.xl, gap: space.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  half: { flexBasis: '47%', flexGrow: 1 },
  row: { flexDirection: 'row', gap: space.md },
  group: { gap: space.sm },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1, gap: space.xs },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  chip: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingRight: space.sm },
  colour: { flexDirection: 'row', gap: space.md, paddingVertical: space.md },
  line: { borderTopWidth: size.hairline, borderTopColor: color.line },
});
