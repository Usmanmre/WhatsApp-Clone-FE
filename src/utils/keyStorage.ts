import { openDB } from 'idb';

const dbPromise = openDB('secure-messaging', 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('keys')) {
      db.createObjectStore('keys');
    }
  },
});

export const getPrivateKey = async (
  email: string,
): Promise<CryptoKey | null> => {
  const db = await dbPromise;

  const record = await db.get('keys', email);

  return record?.privateKey ?? null;
};