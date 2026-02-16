import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SOCKET_URL = 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.listeners = new Map();
  }

  // Connect to socket server
  async connect() {
    if (this.socket?.connected) {
      return this.socket;
    }

    const token = await AsyncStorage.getItem('token');

    return new Promise((resolve, reject) => {
      this.socket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      this.socket.on('connect', () => {
        console.log('Socket connected:', this.socket.id);
        this.isConnected = true;
        resolve(this.socket);
      });

      this.socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        this.isConnected = false;
        reject(error);
      });

      this.socket.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason);
        this.isConnected = false;
      });
    });
  }

  // Disconnect socket
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  // Join a room (typically user's own room for targeted events)
  joinRoom(roomId) {
    if (this.socket) {
      this.socket.emit('join', roomId);
    }
  }

  // Leave a room
  leaveRoom(roomId) {
    if (this.socket) {
      this.socket.emit('leave', roomId);
    }
  }

  // Emit an event
  emit(event, data) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
    }
  }

  // Listen to an event
  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
      this.listeners.set(event, callback);
    }
  }

  // Remove event listener
  off(event) {
    if (this.socket) {
      const callback = this.listeners.get(event);
      if (callback) {
        this.socket.off(event, callback);
        this.listeners.delete(event);
      }
    }
  }

  // Remove all listeners
  removeAllListeners() {
    if (this.socket) {
      this.listeners.forEach((callback, event) => {
        this.socket.off(event, callback);
      });
      this.listeners.clear();
    }
  }

  // ============ Call Signaling Events ============

  // Listen for incoming calls
  onIncomingCall(callback) {
    this.on('call:incoming', callback);
  }

  // Emit call initiated
  emitCallInitiated(data) {
    this.emit('call:initiated', data);
  }

  // Emit call accepted
  emitCallAccepted(data) {
    this.emit('call:accepted', data);
  }

  // Emit call rejected
  emitCallRejected(data) {
    this.emit('call:rejected', data);
  }

  // Emit call ended
  emitCallEnded(data) {
    this.emit('call:ended', data);
  }

  // Listen for call accepted
  onCallAccepted(callback) {
    this.on('call:accepted', callback);
  }

  // Listen for call rejected
  onCallRejected(callback) {
    this.on('call:rejected', callback);
  }

  // Listen for call ended
  onCallEnded(callback) {
    this.on('call:ended', callback);
  }
}

export default new SocketService();
