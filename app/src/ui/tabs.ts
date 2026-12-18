import { size, space } from '../theme/tokens.ts';
import type { IconName } from './icons.ts';

export const TABS: { name: string; icon: IconName; label: string }[] = [
  { name: 'index', icon: 'shirt', label: 'Closet' },
  { name: 'outfits', icon: 'layers', label: 'Outfits' },
  { name: 'shop', icon: 'bag', label: 'Shop' },
  { name: 'fit', icon: 'ruler', label: 'Fit' },
  { name: 'more', icon: 'more', label: 'More' },
];
export const TAB_BAR_SPACE = size.tabBar + space.lg; // room screens leave at the bottom
