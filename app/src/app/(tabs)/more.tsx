import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCloset } from '../../data/ClosetContext.tsx';
import { BackupError, repo, today } from '../../data';
import { pickBackupText, shareBackup } from '../../data/backupFile.ts';
import { CARE, RULES } from '../../engine/content.ts';
import { careKey, careStatus, fmtD, logCare, plural, sent } from '../../engine/wardrobe.ts';
import { Screen } from '../../screens/Screen.tsx';
import { space } from '../../theme/tokens.ts';
import { Button, Card, Header, haptic, Note, Pill, Row, Segmented, T, toast } from '../../ui';

type Sub = 'care' | 'rules' | 'backup';

export default function More() {
  const { state, replace, update } = useCloset();
  const [sub, setSub] = useState<Sub>('care');
  const [busy, setBusy] = useState<'save' | 'restore' | null>(null);

  async function restore() {
    setBusy('restore');
    try {
      const text = await pickBackupText();
      if (text == null) return;
      const r = await repo.importBackup(text, state);
      replace(r.state);
      if (!r.ok) return toast('Restore not saved. Storage is full.', { bad: true });
      haptic('success');
      toast('Restored ' + plural(r.state.closet.length, 'piece') + (r.photos ? ' and ' + plural(r.photos, 'photo') : '') + '.'
        + (r.dropped.length ? ' Skipped ' + plural(r.dropped.length, 'unsafe item') + '.' : ''), { bad: !r.photosOk });
    } catch (e) {
      toast(e instanceof BackupError ? e.message : 'That backup could not be opened.', { bad: true });
    } finally { setBusy(null); }
  }
  async function save() {
    setBusy('save');
    try { toast('Backup ready with ' + plural(await shareBackup(repo, state), 'photo') + '.'); }
    catch { toast('Backup not saved. Try again.', { bad: true }); }
    finally { setBusy(null); }
  }

  const titles: Record<Sub, [string, string]> = {
    care: ['Care.', 'What makes a $190 boot last five years.'],
    rules: ['The rules.', 'The outfit engine enforces every one.'],
    backup: ['Backup.', 'Your closet lives on this phone only.'],
  };
  return (
    <Screen>{(s) => (
      <>
        <Header kicker="More" title={titles[sub][0]} sub={titles[sub][1]} />
        <View style={st.pad}>
          <Segmented<Sub> label="More section" value={sub} onChange={setSub} options={[['care', 'Care'], ['rules', 'Rules'], ['backup', 'Backup']]} />
          {sub === 'care' ? CARE.map((c) => {
            const key = careKey(c.c), last = s.care[key], status = careStatus(c, last);
            return (
              <Card key={key}>
                <View style={st.between}><T v="title" w="bold" style={st.flex}>{c.c}</T><Pill text={status.text} tone={status.tone} /></View>
                <T tone="mid">{c.w}</T>
                <T tone="mid">{c.y}</T>
                {c.d > 0 ? (
                  <View style={st.acts}>
                    <Button label="Done today" icon="check" compact feedback="success" onPress={() => { update((x) => logCare(x, key, today())); toast('Logged'); }} />
                    {last ? <T v="label" tone="mid">Last done {fmtD(last)}</T> : null}
                  </View>
                ) : null}
              </Card>
            );
          }) : sub === 'rules' ? RULES.map(([t, body]) => <Note key={t} title={sent(t)}>{body}</Note>) : (
            <>
              <Card>
                <T v="title" w="bold">What is saved</T>
                <T tone="mid">
                  {plural(s.closet.length, 'piece')}, {s.closet.filter((p) => p.img).length} with photos, {s.wish.length} on the wishlist, {plural(s.fav.length, 'saved outfit')}.
                </T>
              </Card>
              <Card>
                <T v="title" w="bold">Save a backup</T>
                <T tone="mid">Deleting the app erases your closet. Save a file now and then, and use it to move to a new phone. The file includes your photos. Restoring replaces what is in the app.</T>
                <Button label="Save a backup" icon="down" variant="primary" onPress={save} loading={busy === 'save'} disabled={!s.closet.length || !!busy} />
                <Button label="Restore from a backup" icon="up" onPress={restore} loading={busy === 'restore'} disabled={!!busy} />
              </Card>
              {s.sess.length ? (
                <Card>
                  <T v="title" w="bold">Shopping log</T>
                  <T tone="mid">${s.sess.reduce((a, b) => a + (b.cost || 0), 0)} across {plural(s.sess.length, 'addition')}.</T>
                  <View>
                    {s.sess.slice().reverse().slice(0, 30).map((x, i) => (
                      <Row key={i} first={i === 0} title={x.n} sub={fmtD(x.d) + (x.cost ? ', $' + x.cost : '')} right={<T v="title" w="bold" tone="sand">+{x.gain}</T>} />
                    ))}
                  </View>
                </Card>
              ) : null}
            </>
          )}
        </View>
      </>
    )}</Screen>
  );
}
const st = StyleSheet.create({
  pad: { paddingHorizontal: space.xl, gap: space.lg },
  between: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  flex: { flex: 1 },
  acts: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
