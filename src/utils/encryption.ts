const fromBase64 = (base64: string): Uint8Array => {
  const binary = atob(base64);

  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};

const toBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);

  let binary = '';

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary);
};

export const encryptMessage = async (
  message: string,
  recipientPublicKey: string,
) => {
  // 1. Import recipient's public key
  const importedPublicKey = await crypto.subtle.importKey(
    'spki',
    fromBase64(recipientPublicKey),
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    false,
    [],
  );

  // 2. Generate temporary key pair
  const ephemeralKeyPair = await crypto.subtle.generateKey(
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    true,
    ['deriveBits'],
  );

  // 3. Generate shared secret
  const sharedSecret = await crypto.subtle.deriveBits(
    {
      name: 'ECDH',
      public: importedPublicKey,
    },
    ephemeralKeyPair.privateKey,
    256,
  );

  // 4. Import shared secret for HKDF
  const hkdfKey = await crypto.subtle.importKey(
    'raw',
    sharedSecret,
    'HKDF',
    false,
    ['deriveKey'],
  );

  const salt = crypto.getRandomValues(new Uint8Array(16));

  // 5. Derive AES-GCM key
  const aesKey = await crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt,
      info: new TextEncoder().encode('whatsapp-clone-message-v1'),
    },
    hkdfKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt'],
  );

  // 6. Encrypt message
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const ciphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    aesKey,
    new TextEncoder().encode(message),
  );

  // 7. Export ephemeral public key
  const ephemeralPublicKey = await crypto.subtle.exportKey(
    'spki',
    ephemeralKeyPair.publicKey,
  );

  // 8. Return encrypted envelope
  return JSON.stringify({
    version: 1,
    algorithm: 'ECDH-P256-HKDF-SHA256-AES256-GCM',
    ephemeralPublicKey: toBase64(ephemeralPublicKey),
    salt: toBase64(salt.buffer),
    iv: toBase64(iv.buffer),
    ciphertext: toBase64(ciphertext),
  });
};