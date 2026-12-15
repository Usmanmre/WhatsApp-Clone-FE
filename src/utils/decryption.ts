import { getPrivateKey } from "./key-storage";

const fromBase64 = (base64: string): Uint8Array => {
  const binary = atob(base64);

  return Uint8Array.from(
    binary,
    (char) => char.charCodeAt(0),
  );
};



export const decryptMessages = async (
  messages: Message[],
  email: string,
): Promise<Message[]> => {
  const privateKey = await getPrivateKey(email);

  if (!privateKey) {
    throw new Error('Private key not found in IndexedDB');
  }

  return Promise.all(
    messages.map(async (message) => {
      try {
        const decryptedContent = await decryptMessage(
          message.content,
          privateKey,
        );

        return {
          ...message,
          content: decryptedContent,
        };
      } catch (error) {
        console.error(
          `Failed to decrypt message ${message._id}:`,
          error,
        );

        return {
          ...message,
          content: '[Unable to decrypt message]',
        };
      }
    }),
  );
};


export const decryptMessage = async (
  encryptedContent: string,
  privateKey: CryptoKey,
): Promise<string> => {
  // Parse encrypted envelope
  const envelope = JSON.parse(encryptedContent);

  if (
    envelope.version !== 1 ||
    envelope.algorithm !== 'ECDH-P256-HKDF-SHA256-AES256-GCM'
  ) {
    throw new Error('Unsupported encryption format');
  }

  // Import ephemeral public key
  const ephemeralPublicKey = await crypto.subtle.importKey(
    'spki',
    fromBase64(envelope.ephemeralPublicKey),
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    false,
    [],
  );

  // Derive shared secret
  const sharedSecret = await crypto.subtle.deriveBits(
    {
      name: 'ECDH',
      public: ephemeralPublicKey,
    },
    privateKey,
    256,
  );

  // Import shared secret for HKDF
  const hkdfKey = await crypto.subtle.importKey(
    'raw',
    sharedSecret,
    'HKDF',
    false,
    ['deriveKey'],
  );

  // Derive AES key
  const aesKey = await crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: fromBase64(envelope.salt),
      info: new TextEncoder().encode(
        'whatsapp-clone-message-v1',
      ),
    },
    hkdfKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['decrypt'],
  );

  // Decrypt ciphertext
  const decrypted = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: fromBase64(envelope.iv),
    },
    aesKey,
    fromBase64(envelope.ciphertext),
  );

  return new TextDecoder().decode(decrypted);
};
