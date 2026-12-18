import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCloset } from '../../data/ClosetContext.tsx';
import { BackupError, repo } from '../../data';
import { pickBackupText, shareBackup } from '../../data/backupFile.ts';
import { Screen } from '../../screens/Screen.tsx';
import { space } from '../../theme/tokens.ts';
import { Button, Card, Header, haptic, T, toast } from '../../ui';

const plural = (n: number, w: string) => n + ' ' + w + (n === 1 ? '' : 's');

export default function More() {
  const { state, replace } = useCloset();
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

  return (
    <Screen>{(s) => (
      <>
        <Header kicker="More" title="Backup and settings." />
        <View style={st.pad}>
          <Card>
            <T v="title" w="bold">Backup</T>
            <T tone="mid">The file includes your photos. Save one before big changes. Restoring replaces this closet.</T>
            <Button label="Save a backup" icon="down" variant="primary" onPress={save} loading={busy === 'save'} disabled={!s.closet.length || !!busy} />
            <Button label="Restore from a backup" icon="up" onPress={restore} loading={busy === 'restore'} disabled={!!busy} />
          </Card>
        </View>
      </>
    )}</Screen>
  );
}
const st = StyleSheet.create({ pad: { paddingHorizontal: space.xl, gap: space.lg } });
