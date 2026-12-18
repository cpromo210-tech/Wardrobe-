import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { color, size } from '../theme/tokens.ts';
import { ICONS, type IconName } from './icons.ts';

export function Icon({ name, px = size.icon, tint = color.text, stroke = 1.8 }: { name: IconName; px?: number; tint?: string; stroke?: number }) {
  return (
    <Svg width={px} height={px} viewBox="0 0 24 24" fill="none" stroke={tint} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
      {ICONS[name].map((sh, i) => {
        const { t, ...p } = sh as { t: string } & Record<string, string | number>;
        if (t === 'circle') return <Circle key={i} {...p} />;
        if (t === 'rect') return <Rect key={i} {...p} />;
        return <Path key={i} d={String(p.d)} />;
      })}
    </Svg>
  );
}
export type { IconName };
