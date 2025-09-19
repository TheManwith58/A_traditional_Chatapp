import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authAPI } from '../services/api';
import { socket } from '../services/socket';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkLoggedIn();
  }, []);

  const checkLoggedIn = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('userToken');
      if (storedToken) {
        setToken(storedToken);
        // Verify token and get user info
        try {
          const response = await authAPI.verifyToken(storedToken);
          setUser(response.data.user);
          // Connect socket if user is authenticated
          socket.auth = { token: storedToken };
          socket.connect();
        } catch (error) {
          console.log('Token verification failed:', error);
          await AsyncStorage.removeItem('userToken');
        }
      }
    } catch (error) {
      console.log('Error checking login status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await authAPI.login(email, password);
      const { token: newToken, user: userData } = response.data;
      
      setUser(userData);
      setToken(newToken);
      await AsyncStorage.setItem('userToken', newToken);
      
      // Connect socket after successful login
      socket.auth = { token: newToken };
      socket.connect();
      
      return { success: true };
    } catch (error) {
      console.log('Login error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const register = async (username, email, password) => {
    try {
      const response = await authAPI.register(username, email, password);
      const { token: newToken, user: userData } = response.data;
      
      setUser(userData);
      setToken(newToken);
      await AsyncStorage.setItem('userToken', newToken);
      
      // Connect socket after successful registration
      socket.auth = { token: newToken };
      socket.connect();
      
      return { success: true };
    } catch (error) {
      console.log('Registration error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Registration failed' 
      };
    }
  };

  const logout = async () => {
    try {
      // Disconnect socket first
      socket.disconnect();
      
      // Call logout API
      await authAPI.logout();
    } catch (error) {
      console.log('Logout API error:', error);
    } finally {
      // Clear local state regardless of API call result
      setUser(null);
      setToken(null);
      await AsyncStorage.removeItem('userToken');
    }
  };

  const value = {
    user,
    token,
    isLoading,
    login,
    register,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};