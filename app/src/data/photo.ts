// Photos for the Add sheet: pick one, read its colour, shrink it for saving.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'jpeg-js';
import { READ_SIZE, readAt } from '../engine/draft.ts';

export type Photo = { uri: string; width: number; height: number };
const SAVE_MAX = 600; // longest side kept, same as the web app
const SAVE_QUALITY = 0.7;

/** Opens the photo library. Null if cancelled. */
export async function choosePhoto(): Promise<Photo | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, exif: false });
  const a = r.canceled ? null : r.assets?.[0];
  return a ? { uri: a.uri, width: a.width, height: a.height } : null;
}

/** The photo squeezed to 140x140 RGBA, the grid the colour reader expects (stretched, like the web app's canvas). */
async function pixels(uri: string) {
  const ref = await ImageManipulator.manipulate(uri).resize({ width: READ_SIZE, height: READ_SIZE }).renderAsync();
  const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 1, base64: true });
  const bin = atob(out.base64 ?? '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return decode(bytes, { useTArray: true, formatAsRGBA: true, maxResolutionInMP: 1, maxMemoryUsageInMB: 16 }).data;
}

/** Read the colour of the middle of the photo, or of a spot (0..1 across and down). */
export const readPhoto = async (uri: string, spot?: [number, number] | null) =>
  readAt(await pixels(uri), spot?.[0], spot?.[1]);

/** A small JPEG data URL to save with the piece. */
export async function photoForSaving(p: Photo): Promise<string> {
  const ctx = ImageManipulator.manipulate(p.uri);
  if (p.width > p.height && p.width > SAVE_MAX) ctx.resize({ width: SAVE_MAX });
  else if (p.height > SAVE_MAX) ctx.resize({ height: SAVE_MAX });
  const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: SAVE_QUALITY, base64: true });
  return 'data:image/jpeg;base64,' + out.base64;
}
