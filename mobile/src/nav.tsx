import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ApplicationsScreen } from './screens/Applications';
import { ApplyScreen } from './screens/Apply';
import { CompanyHome } from './screens/CompanyHome';
import { DiscoverScreen } from './screens/Discover';
import { MentorHome } from './screens/MentorHome';
import { PortfolioScreen } from './screens/Portfolio';
import { QuestionScreen } from './screens/Question';
import { RoleHome } from './screens/RoleHome';
import { RoomScreen } from './screens/Room';
import { colors } from './theme';

const DiscoverStack = createNativeStackNavigator();
const WorkStack = createNativeStackNavigator();
const MentorStack = createNativeStackNavigator();
const CompanyStack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const stackOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: colors.paper },
};

const tabOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.purple,
  tabBarInactiveTintColor: colors.soft,
  tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line },
  tabBarLabelStyle: { fontSize: 11, fontWeight: '600' as const },
  tabBarHideOnKeyboard: true,
};

function icon(name: keyof typeof Ionicons.glyphMap) {
  return function TabIcon({ color, size }: { color: string; size: number }) {
    return <Ionicons name={name} color={color} size={size} />;
  };
}

function DiscoverNav() {
  return (
    <DiscoverStack.Navigator screenOptions={stackOptions}>
      <DiscoverStack.Screen name="Feed" component={DiscoverScreen} />
      <DiscoverStack.Screen name="Apply" component={ApplyScreen} />
    </DiscoverStack.Navigator>
  );
}

function ApplicationsNav() {
  return (
    <WorkStack.Navigator screenOptions={stackOptions}>
      <WorkStack.Screen name="List" component={ApplicationsScreen} />
      <WorkStack.Screen name="Room" component={RoomScreen} />
    </WorkStack.Navigator>
  );
}

function MentorNav() {
  return (
    <MentorStack.Navigator screenOptions={stackOptions}>
      <MentorStack.Screen name="List" component={MentorHome} />
      <MentorStack.Screen name="Room" component={RoomScreen} />
    </MentorStack.Navigator>
  );
}

function CompanyNav() {
  return (
    <CompanyStack.Navigator screenOptions={stackOptions}>
      <CompanyStack.Screen name="Inbox" component={CompanyHome} />
    </CompanyStack.Navigator>
  );
}

export function StudentTabs() {
  return (
    <Tabs.Navigator screenOptions={tabOptions}>
      <Tabs.Screen name="Otkrij" component={DiscoverNav} options={{ tabBarIcon: icon('compass-outline') }} />
      <Tabs.Screen
        name="Prijave"
        component={ApplicationsNav}
        options={{ tabBarIcon: icon('documents-outline') }}
      />
      <Tabs.Screen
        name="Pitanje"
        component={QuestionScreen}
        options={{ title: 'Pitanje', tabBarIcon: icon('help-circle-outline') }}
      />
      <Tabs.Screen name="Portfolio" component={PortfolioScreen} options={{ tabBarIcon: icon('briefcase-outline') }} />
    </Tabs.Navigator>
  );
}

export function CompanyTabs() {
  return (
    <Tabs.Navigator screenOptions={tabOptions}>
      <Tabs.Screen name="Prijave" component={CompanyNav} options={{ tabBarIcon: icon('documents-outline') }} />
      <Tabs.Screen name="Pitanje" component={QuestionScreen} options={{ tabBarIcon: icon('help-circle-outline') }} />
      <Tabs.Screen name="Uloga" component={RoleHome} options={{ tabBarIcon: icon('person-outline') }} />
    </Tabs.Navigator>
  );
}

export function MentorTabs() {
  return (
    <Tabs.Navigator screenOptions={tabOptions}>
      <Tabs.Screen name="Timovi" component={MentorNav} options={{ tabBarIcon: icon('people-outline') }} />
      <Tabs.Screen name="Pitanje" component={QuestionScreen} options={{ tabBarIcon: icon('help-circle-outline') }} />
      <Tabs.Screen name="Uloga" component={RoleHome} options={{ tabBarIcon: icon('person-outline') }} />
    </Tabs.Navigator>
  );
}
