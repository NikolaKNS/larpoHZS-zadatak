import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CompanyTabs, MentorTabs, StudentTabs } from './src/nav';
import { RolePicker } from './src/screens/RolePicker';
import { KorakProvider, useKorak } from './src/state';
import { colors, usePalette } from './src/theme';
import { ErrorToast } from './src/ui';

function Root() {
  const { loading, picking, data } = useKorak();
  const scheme = useColorScheme();
  const dark = scheme === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: dark ? '#0c0b12' : '#f8f8fc',
      card: dark ? '#1c1b26' : '#ffffff',
      primary: colors.purple,
      text: dark ? '#f4f2fa' : '#1b1929',
      border: dark ? '#3a3750' : '#e4e3ec',
      notification: colors.purple,
    },
  };
  if (loading || picking || !data) return <RolePicker />;
  const tabs =
    data.me.role === 'companies' ? (
      <CompanyTabs />
    ) : data.me.role === 'mentors' ? (
      <MentorTabs />
    ) : (
      <StudentTabs />
    );
  return (
    <NavigationContainer theme={navTheme} key={data.me.key}>
      {tabs}
    </NavigationContainer>
  );
}

export default function App() {
  const p = usePalette();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: p.paperHex }}>
      <SafeAreaProvider>
        <KorakProvider>
          <StatusBar style="light" />
          <Root />
          <ErrorToast />
        </KorakProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
