import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { color, space, type } from '../theme/tokens.ts';

// Placeholder until phase 3 builds the tab shell.
export default function Home() {
  return (
    <SafeAreaView style={s.root}>
      <View style={s.head}>
        <Text style={s.kicker}>Wardrobe</Text>
        <Text style={s.headline}>The new app is on its way.</Text>
        <Text style={s.sub}>Your closet moves over in the next step.</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  head: { padding: space.xl, gap: space.xs },
  kicker: { ...type.label, color: color.mid },
  headline: { ...type.headline, color: color.text, fontWeight: '700' },
  sub: { ...type.headline, color: color.mid, fontWeight: '700' },
});
