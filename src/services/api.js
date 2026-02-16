import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://localhost:5000'; // Update for your setup

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getCurrentUser: () => api.get('/auth/me')
};

// User API
export const userAPI = {
  search: (query) => api.get(`/users/search?q=${query}`),
  getById: (userId) => api.get(`/users/${userId}`),
  updateProfile: (data) => api.put('/users/profile', data),
  updateStatus: (status) => api.put('/users/status', { status })
};

// Call API
export const callAPI = {
  initiate: (receiverId, type = 'video') => 
    api.post('/calls/initiate', { receiverId, type }),
  accept: (callId) => api.post(`/calls/${callId}/accept`),
  reject: (callId) => api.post(`/calls/${callId}/reject`),
  end: (callId) => api.post(`/calls/${callId}/end`),
  getHistory: (limit = 20, skip = 0) => 
    api.get(`/calls/history?limit=${limit}&skip=${skip}`)
};

export default api;
