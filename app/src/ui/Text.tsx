import { Text, type TextProps } from 'react-native';
import { color, font, type } from '../theme/tokens.ts';

type Variant = keyof typeof type;
type Tone = 'text' | 'mid' | 'dim' | 'sand' | 'ink' | 'bad' | 'warn';
type Weight = keyof typeof font.weight;

/** The only text component. Sizes and colours come from tokens. */
export function T({ v = 'body', tone = 'text', w = 'regular', style, ...rest }: TextProps & { v?: Variant; tone?: Tone; w?: Weight }) {
  return <Text {...rest} style={[type[v], { color: color[tone], fontWeight: font.weight[w] }, style]} />;
}
