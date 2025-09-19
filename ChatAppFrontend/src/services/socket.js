import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Update this with your server's IP address
const SOCKET_URL = 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.eventListeners = new Map();
  }

  async connect() {
    if (this.isConnected) return;
    
    try {
      const token = await AsyncStorage.getItem('userToken');
      
      this.socket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket'], // Better for mobile
      });

      this.socket.on('connect', () => {
        console.log('Socket connected:', this.socket.id);
        this.isConnected = true;
      });

      this.socket.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason);
        this.isConnected = false;
      });

      this.socket.on('connect_error', (error) => {
        console.log('Socket connection error:', error);
        this.isConnected = false;
      });

      // Set up any existing event listeners
      this.eventListeners.forEach((handlers, event) => {
        handlers.forEach(handler => {
          this.socket.on(event, handler);
        });
      });

    } catch (error) {
      console.log('Socket connection failed:', error);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  on(event, handler) {
    // Store the handler for reconnection
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event).push(handler);
    
    // Add listener if socket is connected
    if (this.socket) {
      this.socket.on(event, handler);
    }
  }

  off(event, handler) {
    // Remove from stored listeners
    if (this.eventListeners.has(event)) {
      const handlers = this.eventListeners.get(event);
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
    
    // Remove listener from socket
    if (this.socket) {
      this.socket.off(event, handler);
    }
  }

  emit(event, data) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
    } else {
      console.log('Socket not connected, cannot emit:', event);
    }
  }
}

// Create a singleton instance
export const socket = new SocketService();