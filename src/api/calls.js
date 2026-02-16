import api from './config';

export const callAPI = {
  // Get Agora token for a channel
  getToken: async (channelName) => {
    const response = await api.get(`/calls/token/${channelName}`);
    return response.data;
  },

  // Get call history
  getCallHistory: async () => {
    const response = await api.get('/calls/history');
    return response.data;
  },

  // Initiate a call
  initiateCall: async (callData) => {
    const response = await api.post('/calls/initiate', callData);
    return response.data;
  },

  // End call
  endCall: async (callId) => {
    const response = await api.post(`/calls/${callId}/end`);
    return response.data;
  },

  // Get call by ID
  getCallById: async (callId) => {
    const response = await api.get(`/calls/${callId}`);
    return response.data;
  },
};

export default callAPI;
