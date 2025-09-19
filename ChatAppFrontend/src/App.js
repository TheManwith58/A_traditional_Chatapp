import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator } from 'react-native';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginScreen from './screens/Login';
import RegisterScreen from './screens/Register';
import UserListScreen from './screens/UserList';
import ChatScreen from './screens/ChatScreen';
import { socket } from './services/socket';

const Stack = createNativeStackNavigator();

// Component to handle navigation based on auth status
const AppNavigator = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0084ff" />
      </View>
    );
  }

  return (
    <Stack.Navigator>
      {user ? (
        // User is logged in
        <>
          <Stack.Screen 
            name="UserList" 
            component={UserListScreen} 
            options={{ 
              title: 'Contacts',
              headerRight: () => null // Remove back button from first screen
            }}
          />
          <Stack.Screen 
            name="Chat" 
            component={ChatScreen} 
            options={({ route }) => ({ title: route.params.userName })}
          />
        </>
      ) : (
        // User is not logged in
        <>
          <Stack.Screen 
            name="Login" 
            component={LoginScreen} 
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="Register" 
            component={RegisterScreen} 
            options={{ headerShown: false }}
          />
        </>
      )}
    </Stack.Navigator>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
};

export default App;