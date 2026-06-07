import { Platform } from 'react-native';

// ─── API Connection ────────────────────────────────────────
// Cloudflare tunnel URL — update when tunnel restarts
// Run in backend folder: npm run tunnel
export const TUNNEL_URL = 'https://parents-reserved-apt-strings.trycloudflare.com';

// Local IP fallback (same WiFi only) — run ipconfig to get IPv4
export const LOCAL_IP = '192.168.1.11';
export const LOCAL_PORT = 5000;

// 'tunnel' = works anywhere (phone + PC, any network)
// 'local'  = same WiFi only, faster
export const CONNECTION_MODE: 'tunnel' | 'local' = 'tunnel';

export function getApiBaseUrl(): string {
  if (Platform.OS === 'web') {
    return `http://localhost:${LOCAL_PORT}/api`;
  }
  if (CONNECTION_MODE === 'tunnel') {
    return `${TUNNEL_URL}/api`;
  }
  return `http://${LOCAL_IP}:${LOCAL_PORT}/api`;
}
