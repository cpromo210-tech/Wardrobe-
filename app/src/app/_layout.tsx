import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ClosetProvider } from '../data/ClosetContext.tsx';
import { color } from '../theme/tokens.ts';
import { AddSheetHost } from '../screens/AddSheet.tsx';
import { TAB_BAR_SPACE, ToastHost } from '../ui';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.bg }}>
      <ClosetProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }} />
        <AddSheetHost />
        <ToastHost above={TAB_BAR_SPACE} />
      </ClosetProvider>
    </GestureHandlerRootView>
  );
}
