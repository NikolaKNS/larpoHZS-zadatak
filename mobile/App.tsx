import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CompanyTabs, MentorTabs, StudentTabs } from './src/nav';
import { RolePicker } from './src/screens/RolePicker';
import { KorakProvider, useKorak } from './src/state';
import { colors } from './src/theme';
import { ErrorToast } from './src/ui';

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.paper,
    card: colors.white,
    primary: colors.purple,
    text: colors.ink,
    border: colors.line,
    notification: colors.purple,
  },
};

function Root() {
  const { loading, picking, data } = useKorak();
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
  return (
    <SafeAreaProvider>
      <KorakProvider>
        <StatusBar style="dark" />
        <Root />
        <ErrorToast />
      </KorakProvider>
    </SafeAreaProvider>
  );
}
