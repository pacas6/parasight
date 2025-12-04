import React from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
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
import ProfileScreen from './app/screens/ProfileScreen/ProfileScreen';
import { AuthProvider, useAuth } from './app/contexts/AuthContext';

const Stack = createNativeStackNavigator();
const ChatStack = createNativeStackNavigator();

function ChatStackNavigator() {
  return (
    <ChatStack.Navigator screenOptions={{ headerShown: false }}>
      <ChatStack.Screen name="ChatList" component={ChatScreen} />
      <ChatStack.Screen name="ChatDetail" component={ChatDetailScreen} />
    </ChatStack.Navigator>
  );
}

function BottomNavigation() {

    const Tab = createBottomTabNavigator();
    return (
        <Tab.Navigator screenOptions={{ headerShown: false }}>
          <Tab.Screen name="Home" component={MapScreen} options={{ tabBarIcon: ({ color, size }) => <Feather.Home color={color} width={20} height={20}/> }}/>
          <Tab.Screen name="Camera" component={HomeScreen} options={{ tabBarIcon: ({ color, size }) => <Feather.Camera color={color} width={20} height={20}/> }}/>
          <Tab.Screen name="Chat" component={ChatStackNavigator} options={{ tabBarIcon: ({ color, size }) => <Feather.MessageCircle color={color} width={20} height={20}/> }}/>
          <Tab.Screen name="Perfil" component={ProfileScreen} options={{ tabBarIcon: ({ color, size }) => <Feather.User color={color} width={20} height={20}/> }} />
        </Tab.Navigator>
    );
  }

function RootNavigator() {
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
      initialRouteName={user ? 'BottomNavigation' : 'SplashScreen'}
    >
      {/* Rota das tabs disponível sempre, para facilitar testes */}
      <Stack.Screen name="BottomNavigation" component={BottomNavigation} />
      <Stack.Screen name="SplashScreen" component={SplashScreen} />
      <Stack.Screen name="LoginScreen" component={LoginScreen} />
      <Stack.Screen name="RegisterScreen" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
