import type { User } from '../store/auth.store';
import { generateKeyPair, generateRecoveryKey } from '../utils/crypto.utils';
import { getDeviceInfo } from '../utils/deviceInfo';
import { savePrivateKey } from '../utils/key-storage';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface LoginResponse {
  user: User;
}



export const signupApi = async (
  email: string,
  password: string,
  recoveryPassword: string,
): Promise<LoginResponse> => {
  const deviceInfo = getDeviceInfo();

  // 1. Generate asymmetric key pair
  const {
    publicKey,
    privateKey,
    privateKeyBytes,
  } = await generateKeyPair();

  // 2. Generate encrypted private-key backup
  const recoveryKey = await generateRecoveryKey(
    recoveryPassword,
    privateKeyBytes,
  );

  // 3. Store private key locally
  await savePrivateKey(email, privateKey);

  // 4. Clear temporary exported private-key bytes
  new Uint8Array(privateKeyBytes).fill(0);

  try {
    // 5. Send public key and recovery backup to backend
    const response = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password,
        publicKey,
        recoveryKey,
        ...deviceInfo,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Signup failed');
    }

    return data;
  } catch (error) {
    // Remove locally stored key if signup fails
    const db = await indexedDB.open('secure-messaging', 1);

    db.onsuccess = () => {
      const database = db.result;
      const transaction = database.transaction(
        'private-keys',
        'readwrite',
      );

      transaction.objectStore('private-keys').delete(email);
      transaction.oncomplete = () => database.close();
    };

    throw error;
  }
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

