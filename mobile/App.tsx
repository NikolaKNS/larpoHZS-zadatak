import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CompanyTabs, MentorTabs, StudentTabs } from './src/nav';
import { LoginScreen } from './src/screens/Login';
import { KorakProvider, useKorak } from './src/state';
import { usePalette } from './src/theme';
import { ErrorToast } from './src/ui';

function Root() {
  const { loading, picking, data } = useKorak();
  const navTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: '#f7f8fc',
      card: '#ffffff',
      primary: '#5b3de4',
      text: '#171928',
      border: '#e4e3ec',
      notification: '#5b3de4',
    },
  };
  if (loading || picking || !data) return <LoginScreen />;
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
          <StatusBar style="dark" />
          <Root />
          <ErrorToast />
        </KorakProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
