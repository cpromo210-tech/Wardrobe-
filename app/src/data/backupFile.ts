// Save a backup through the share sheet, and pick one from Files.
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { BackupError, LIMITS } from './backup.ts';
import { today, type State } from './model.ts';
import type { Repo } from './store.ts';

/** Returns how many photos went into the file. */
export async function shareBackup(repo: Repo, s: State): Promise<number> {
  const { backup, photos } = await repo.exportBackup(s, today());
  const f = new File(Paths.cache, 'wardrobe-backup-' + today() + '.json');
  await f.write(JSON.stringify(backup));
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your backup' });
  return photos;
}

/** The chosen file's text, or null if the person cancelled. */
export async function pickBackupText(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  if (a.size && a.size > LIMITS.fileBytes) throw new BackupError('That backup is too big to open.');
  return new File(a.uri).text();
}
