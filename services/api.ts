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
            '1. Backend running? → node server.js\n' +
            '2. Phone & PC same WiFi?\n' +
            '3. Open firewall port 5000 on PC\n' +
            '4. Or set USE_TUNNEL = true in constants/api.ts'
        )
      );
    }
    return Promise.reject(error);
  }
);

export default api;
