import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { View, Text, StyleSheet } from 'react-native';

import ConnectionHub from './src/screens/ConnectionHub';
import ChildView from './src/screens/ChildView';
import TherapistDashboard from './src/screens/TherapistDashboard';
import HistoryView from './src/screens/HistoryView';
import { Colors } from './src/theme';

const Tab = createBottomTabNavigator();

// Dark navigation theme
const DarkNavTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.accent,
    background: Colors.background,
    card: Colors.tabBarBg,
    text: Colors.textPrimary,
    border: Colors.tabBarBorder,
    notification: Colors.accent,
  },
};

// Tab icon component
function TabIcon({ icon, focused }: { icon: string; focused: boolean }) {
  return (
    <View style={styles.tabIconContainer}>
      <Text style={[styles.tabIcon, focused && styles.tabIconActive]}>{icon}</Text>
      {focused && <View style={styles.tabDot} />}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <NavigationContainer theme={DarkNavTheme}>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: styles.tabBar,
            tabBarActiveTintColor: Colors.tabActive,
            tabBarInactiveTintColor: Colors.tabInactive,
            tabBarLabelStyle: styles.tabLabel,
          }}
        >
          <Tab.Screen
            name="Hub"
            component={ConnectionHub}
            options={{
              title: 'Hub',
              tabBarIcon: ({ focused }) => <TabIcon icon="📡" focused={focused} />,
            }}
          />
          <Tab.Screen
            name="Child"
            component={ChildView}
            options={{
              title: 'Play',
              tabBarIcon: ({ focused }) => <TabIcon icon="🎮" focused={focused} />,
            }}
          />
          <Tab.Screen
            name="Dashboard"
            component={TherapistDashboard}
            options={{
              title: 'Stats',
              tabBarIcon: ({ focused }) => <TabIcon icon="📊" focused={focused} />,
            }}
          />
          <Tab.Screen
            name="History"
            component={HistoryView}
            options={{
              title: 'History',
              tabBarIcon: ({ focused }) => <TabIcon icon="📜" focused={focused} />,
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.tabBarBg,
    borderTopColor: Colors.tabBarBorder,
    borderTopWidth: 1,
    height: 70,
    paddingBottom: 8,
    paddingTop: 8,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIcon: {
    fontSize: 22,
    opacity: 0.5,
  },
  tabIconActive: {
    opacity: 1,
    fontSize: 24,
  },
  tabDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.accent,
    marginTop: 2,
  },
});
