import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet } from 'react-native';
import { GlassSurface } from './glass';
import { ApplicationsScreen } from './screens/Applications';
import { ApplyScreen } from './screens/Apply';
import { ChallengeScreen } from './screens/Challenge';
import { CompanyHome } from './screens/CompanyHome';
import { CompetitionsScreen } from './screens/Competitions';
import { DiscoverScreen } from './screens/Discover';
import { MentorHome } from './screens/MentorHome';
import { PortfolioScreen } from './screens/Portfolio';
import { ProfileScreen } from './screens/Profile';
import { QuestionScreen } from './screens/Question';
import { RoleHome } from './screens/RoleHome';
import { RoomScreen } from './screens/Room';
import { AppIcon } from './symbol';
import { usePalette } from './theme';
import { ShowsTabBar } from './ui';
import type { SFSymbol } from 'expo-symbols';
import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';

const MentorStack = createNativeStackNavigator();
const CompanyStack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

function TabGlass() {
  return <GlassSurface separator="top" style={StyleSheet.absoluteFill} />;
}

function icon(ios: SFSymbol, fallback: ComponentProps<typeof Ionicons>['name']) {
  return ({ color, size }: { color: string; size: number }) => (
    <AppIcon ios={ios} fallback={fallback} color={color} size={size} />
  );
}

function useStackOptions() {
  const p = usePalette();
  return {
    headerShown: false,
    contentStyle: { backgroundColor: p.paper },
  };
}

function useTabOptions() {
  const p = usePalette();
  return {
    headerShown: false,
    animation: 'fade' as const,
    tabBarActiveTintColor: p.purple,
    tabBarInactiveTintColor: p.softHex,
    tabBarStyle: {
      position: 'absolute' as const,
      backgroundColor: 'transparent',
      borderTopWidth: 0,
      elevation: 0,
      shadowOpacity: 0,
    },
    tabBarBackground: () => <TabGlass />,
    tabBarLabelStyle: { fontSize: 11, fontWeight: '600' as const },
    tabBarItemStyle: { minHeight: 44 },
    tabBarHideOnKeyboard: true,
  };
}

function MentorNav() {
  const stackOptions = useStackOptions();
  return (
    <MentorStack.Navigator screenOptions={stackOptions}>
      <MentorStack.Screen name="List" component={MentorHome} />
      <MentorStack.Screen name="Room" component={RoomScreen} />
    </MentorStack.Navigator>
  );
}

function CompanyNav() {
  const stackOptions = useStackOptions();
  return (
    <CompanyStack.Navigator screenOptions={stackOptions}>
      <CompanyStack.Screen name="Inbox" component={CompanyHome} />
    </CompanyStack.Navigator>
  );
}

const StudentStack = createNativeStackNavigator();

export function StudentTabs() {
  const stackOptions = useStackOptions();
  return (
    <ShowsTabBar.Provider value={false}>
      <StudentStack.Navigator screenOptions={stackOptions}>
        <StudentStack.Screen name="Otkrij" component={DiscoverScreen} />
        <StudentStack.Screen name="Apply" component={ApplyScreen} />
        <StudentStack.Screen name="Pitanje" component={QuestionScreen} />
        <StudentStack.Screen name="Izazov" component={ChallengeScreen} />
        <StudentStack.Screen name="Takmicenja" component={CompetitionsScreen} />
        <StudentStack.Screen name="Prijave" component={ApplicationsScreen} />
        <StudentStack.Screen name="Room" component={RoomScreen} />
        <StudentStack.Screen name="Portfolio" component={PortfolioScreen} />
        <StudentStack.Screen name="Profil" component={ProfileScreen} />
      </StudentStack.Navigator>
    </ShowsTabBar.Provider>
  );
}

export function CompanyTabs() {
  const tabOptions = useTabOptions();
  return (
    <Tabs.Navigator screenOptions={tabOptions}>
      <Tabs.Screen
        name="Prijave"
        component={CompanyNav}
        options={{ tabBarIcon: icon('doc.text', 'documents-outline') }}
      />
      <Tabs.Screen
        name="Pitanje"
        component={QuestionScreen}
        options={{ tabBarIcon: icon('questionmark.circle', 'help-circle-outline') }}
      />
      <Tabs.Screen
        name="Uloga"
        component={RoleHome}
        options={{ tabBarIcon: icon('person.crop.circle', 'person-outline') }}
      />
    </Tabs.Navigator>
  );
}

export function MentorTabs() {
  const tabOptions = useTabOptions();
  return (
    <Tabs.Navigator screenOptions={tabOptions}>
      <Tabs.Screen
        name="Timovi"
        component={MentorNav}
        options={{ tabBarIcon: icon('person.2', 'people-outline') }}
      />
      <Tabs.Screen
        name="Pitanje"
        component={QuestionScreen}
        options={{ tabBarIcon: icon('questionmark.circle', 'help-circle-outline') }}
      />
      <Tabs.Screen
        name="Uloga"
        component={RoleHome}
        options={{ tabBarIcon: icon('person.crop.circle', 'person-outline') }}
      />
    </Tabs.Navigator>
  );
}
