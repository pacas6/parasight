import React from 'react';
import { StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import * as Feather from "react-native-feather";

// Screens
import SplashScreen from './app/screens/SplashScreen/SplashScreen';
import LoginScreen from './app/screens/LoginScreen/LoginScreen';
import RegisterScreen from './app/screens/RegisterScreen/RegisterScreen';
import HomeScreen from './app/screens/HomeScreen/HomeScreen';
import MapScreen from './app/screens/MapScreen/MapScreen';
import ChatScreen from './app/screens/ChatScreen/ChatScreen';
import ChatDetailScreen from './app/screens/ChatScreen/ChatDetailScreen';
import ReportCreateScreen from './app/screens/ReportCreateScreen/ReportCreateScreen';
import ProfileScreen from './app/screens/ProfileScreen/ProfileScreen';
import LibraryScreen from './app/screens/LibraryScreen/LibraryScreen';
import PhotoDetailScreen from './app/screens/PhotoDetailScreen/PhotoDetailScreen';
import OnboardingScreen from './app/screens/OnboardingScreen/OnboardingScreen';
import TimelineScreen from './app/screens/TimelineScreen/TimelineScreen';
import LeaderboardScreen from './app/screens/LeaderboardScreen/LeaderboardScreen';
import { AuthProvider, useAuth } from './app/contexts/AuthContext';
import { COLORS } from './app/theme/colors';
import { LocationProvider } from './app/contexts/LocationContext';

const Stack = createNativeStackNavigator();
const ChatStack = createNativeStackNavigator();

function ChatStackNavigator() {
  return (
    <ChatStack.Navigator screenOptions={{ headerShown: false }}>
      <ChatStack.Screen name="ChatList" component={ChatScreen} />
      <ChatStack.Screen name="ChatDetail" component={ChatDetailScreen} />
      <ChatStack.Screen name="ReportCreate" component={ReportCreateScreen} />
    </ChatStack.Navigator>
  );
}

function BottomNavigation() {

    const Tab = createBottomTabNavigator();
    return (
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              backgroundColor: COLORS.bg,
              borderTopColor: COLORS.border,
            },
            tabBarActiveTintColor: COLORS.accent,
            tabBarInactiveTintColor: 'rgba(243, 255, 241, 0.50)',
          }}
        >
          <Tab.Screen name="Home" component={MapScreen} options={{ tabBarIcon: ({ color, size }) => <Feather.Home color={color} width={20} height={20}/> }}/>
          <Tab.Screen
            name="Timeline"
            component={TimelineScreen}
            options={{
              title: 'Feed',
              tabBarLabel: 'Feed',
              tabBarIcon: ({ color }) => <Feather.Rss color={color} width={20} height={20} />,
            }}
          />
          <Tab.Screen name="Camera" component={HomeScreen} options={{ tabBarIcon: ({ color, size }) => <Feather.Camera color={color} width={20} height={20}/> }}/>
          <Tab.Screen name="Chat" component={ChatStackNavigator} options={{ tabBarIcon: ({ color, size }) => <Feather.MessageCircle color={color} width={20} height={20}/> }}/>
          <Tab.Screen
            name="Leaderboard"
            component={LeaderboardScreen}
            options={{
              title: 'Ranking',
              tabBarLabel: 'Ranking',
              tabBarIcon: ({ color }) => <Feather.Award color={color} width={20} height={20} />,
            }}
          />
          <Tab.Screen name="Perfil" component={ProfileScreen} options={{ tabBarIcon: ({ color, size }) => <Feather.User color={color} width={20} height={20}/> }} />
        </Tab.Navigator>
    );
  }

function RootNavigator() {
  useAuth();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
      initialRouteName="SplashScreen"
    >
      {/* Rota das tabs disponível sempre, para facilitar testes */}
      <Stack.Screen name="BottomNavigation" component={BottomNavigation} />
      <Stack.Screen name="OnboardingScreen" component={OnboardingScreen} />
      <Stack.Screen name="SplashScreen" component={SplashScreen} />
      <Stack.Screen name="LoginScreen" component={LoginScreen} />
      <Stack.Screen name="RegisterScreen" component={RegisterScreen} />
      <Stack.Screen name="LibraryScreen" component={LibraryScreen} />
      <Stack.Screen name="PhotoDetailScreen" component={PhotoDetailScreen} />
      <Stack.Screen name="ReportCreate" component={ReportCreateScreen} />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </LocationProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  // styles reservados para futuras configurações globais
});
