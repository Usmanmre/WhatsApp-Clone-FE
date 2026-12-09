import type { User } from '../store/auth.store';
import { getDeviceInfo } from '../utils/deviceInfo';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface LoginResponse {
  user: User;
}

export const signupApi = async (
  email: string,
  password: string,
): Promise<LoginResponse> => {
  const deviceInfo = getDeviceInfo();
  console.log('Device Info:', deviceInfo);
  const response = await fetch(`${API_URL}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Login failed');
  }

  return data;
};

export const loginApi = async (
  email: string,
  password: string,
): Promise<LoginResponse> => {
  const deviceInfo = getDeviceInfo();
  console.log('Device Info:', deviceInfo);
  const response = await fetch(`${API_URL}/users/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password, ...deviceInfo }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Login failed');
  }

  return data;
};

