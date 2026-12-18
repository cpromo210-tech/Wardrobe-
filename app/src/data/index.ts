// The app's one repo. './backend' resolves to backend.ts on the phone and backend.web.ts on the web.
import { kv, photos } from './backend';
import { createRepo } from './store.ts';

export const repo = createRepo(kv, photos);
export * from './model.ts';
export { BackupError } from './backup.ts';
