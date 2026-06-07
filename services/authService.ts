import storage from '@/utils/storage';
import api from './api';

export interface RegisterData {
  first_name: string;
  middle_name?: string;
  last_name: string;
  phone_number?: string;
  email: string;
  password: string;
  address?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface User {
  user_id: number;
  first_name: string;
  middle_name?: string;
  last_name: string;
  email: string;
  phone_number?: string;
  address?: string;
  account_status: string;
}

export const register = async (data: RegisterData): Promise<{ user: User; token: string; message: string }> => {
  const response = await api.post('/auth/register', data);
  const { user, token } = response.data;
  await storage.setItem('rr_token', token);
  await storage.setItem('rr_user', JSON.stringify(user));
  return response.data;
};

export const login = async (data: LoginData): Promise<{ user: User; token: string; message: string }> => {
  const response = await api.post('/auth/login', data);
  const { user, token } = response.data;
  await storage.setItem('rr_token', token);
  await storage.setItem('rr_user', JSON.stringify(user));
  return response.data;
};

export const logout = async (): Promise<void> => {
  await storage.deleteItem('rr_token');
  await storage.deleteItem('rr_user');
};

export const getStoredUser = async (): Promise<User | null> => {
  const raw = await storage.getItem('rr_user');
  return raw ? JSON.parse(raw) : null;
};

export const getToken = async (): Promise<string | null> => {
  return storage.getItem('rr_token');
};
