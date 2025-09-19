import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Update this with your server's IP address
const API_BASE_URL = 'http://localhost:5000';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add token to requests
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.log('Error getting token from storage:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      try {
        await AsyncStorage.removeItem('userToken');
        // You might want to redirect to login screen here
      } catch (storageError) {
        console.log('Error removing token from storage:', storageError);
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => 
    api.post('/auth/login', { email, password }),
  
  register: (username, email, password) => 
    api.post('/auth/register', { username, email, password }),
  
  verifyToken: (token) => 
    api.get('/auth/verify', {
      headers: { Authorization: `Bearer ${token}` }
    }),
  
  logout: () => api.post('/auth/logout')
};

export const userAPI = {
  getAll: () => api.get('/users'),
  getOne: (id) => api.get(`/users/${id}`)
};

export const messageAPI = {
  getConversations: () => api.get('/messages/conversations'),
  
  getConversation: (userId) => api.get(`/messages/conversation/${userId}`),
  
  getMessages: (conversationId, page = 1, limit = 50) => 
    api.get(`/messages/conversations/${conversationId}/messages`, {
      params: { page, limit }
    }),
  
  send: (messageData) => api.post('/messages', messageData),
  
  markAsRead: (messageIds, conversationId) => 
    api.patch('/messages/read', { messageIds, conversationId })
};

export default api;