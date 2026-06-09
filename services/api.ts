import axios from 'axios';
import storage from '@/utils/storage';
import { getApiBaseUrl } from '@/constants/api';

export const API_BASE_URL = getApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'bypass-tunnel-reminder': 'true',
  },
  timeout: 30000,
});

api.interceptors.request.use(
  async (config) => {
    const token = await storage.getItem('rr_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const msg =
        error.response.data?.message ||
        (typeof error.response.data === 'string' ? error.response.data : null) ||
        `Server error (${error.response.status}). Check backend/tunnel.`;
      return Promise.reject(new Error(msg));
    }
    if (error.request) {
      return Promise.reject(
        new Error(
          'Cannot connect to server.\n\n' +
            'Backend may be running, but the tunnel URL expired.\n\n' +
            'Fix (2 terminals):\n' +
            '1. backend → node server.js\n' +
            '2. backend → npm run tunnel\n' +
            '3. Press "r" in Expo to reload\n\n' +
            'Or same WiFi: set CONNECTION_MODE = "local" in constants/api.ts'
        )
      );
    }
    return Promise.reject(error);
  }
);

export default api;
