import { fromBase64, toBase64 } from "./helper";

const encoder = new TextEncoder();



export const generateKeyPair = async () => {
    const keyPair = await crypto.subtle.generateKey(
        {
            name: 'ECDH',
            namedCurve: 'P-256',
        },
        true,
        ['deriveBits'],
    );

    // Export public key
    const publicKey = await crypto.subtle.exportKey(
        'spki',
        keyPair.publicKey,
    );


    // Export private key temporarily for recovery backup
    const privateKey = await crypto.subtle.exportKey(
        'pkcs8',
        keyPair.privateKey,
    );

    console.log('Generated Key Pair:', {
        publicKey: publicKey,
        privateKey: privateKey,
    });

    console.log('Generated Key Pair base64:', {
        publicKey: toBase64(publicKey),
        privateKey: toBase64(privateKey),
    });


    // Re-import as non-extractable for normal usage
    const securePrivateKey = await crypto.subtle.importKey(
        'pkcs8',
        privateKey,
        {
            name: 'ECDH',
            namedCurve: 'P-256',
        },
        false,
        ['deriveBits'],
    );

    return {
        publicKey: toBase64(publicKey),
        privateKey: securePrivateKey,
        privateKeyBytes: privateKey,
    };
};



export const recoverPrivateKey = async (
    recoveryPassword: string,
    recoveryKey: {
        algorithm: string;
        kdf: string;
        iterations: number;
        salt: string;
        iv: string;
        encryptedPrivateKey: string;
    },
): Promise<CryptoKey> => {

    // 1. Decode stored salt, IV and encrypted private key
    const salt = fromBase64(recoveryKey.salt);
    const iv = fromBase64(recoveryKey.iv);
    const encryptedPrivateKey = fromBase64(
        recoveryKey.encryptedPrivateKey,
    );

    // 2. Import recovery password
    const passwordKey = await crypto.subtle.importKey(
        'raw',
        encoder.encode(recoveryPassword),
        'PBKDF2',
        false,
        ['deriveKey'],
    );

    // 3. Derive the same AES key using original salt
    const encryptionKey = await crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt,
            iterations: recoveryKey.iterations,
            hash: 'SHA-256',
        },
        passwordKey,
        {
            name: 'AES-GCM',
            length: 256,
        },
        false,
        ['decrypt'],
    );

    // 4. Decrypt original private key bytes
    const privateKeyBytes = await crypto.subtle.decrypt(
        {
            name: 'AES-GCM',
            iv,
        },
        encryptionKey,
        encryptedPrivateKey,
    );

    // 5. Import original private key as non-extractable
    const privateKey = await crypto.subtle.importKey(
        'pkcs8',
        privateKeyBytes,
        {
            name: 'ECDH',
            namedCurve: 'P-256',
        },
        false,
        ['deriveBits'],
    );

    return privateKey;
};


export const generateRecoveryKey = async (
    recoveryPassword: string,
    privateKeyBytes: ArrayBuffer,
) => {
    // 1. Generate random salt for PBKDF2
    const salt = crypto.getRandomValues(new Uint8Array(16));

    // 2. Generate random IV for AES-GCM
    const iv = crypto.getRandomValues(new Uint8Array(12));

    // 3. Import recovery password
    const passwordKey = await crypto.subtle.importKey(
        'raw',
        encoder.encode(recoveryPassword),
        'PBKDF2',
        false,
        ['deriveKey'],
    );

    // 4. Derive AES-256 encryption key from password
    const encryptionKey = await crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt,
            iterations: 600000,
            hash: 'SHA-256',
        },
        passwordKey,
        {
            name: 'AES-GCM',
            length: 256,
        },
        false,
        ['encrypt'],
    );

    // 5. Encrypt the private key
    const encryptedPrivateKey = await crypto.subtle.encrypt(
        {
            name: 'AES-GCM',
            iv,
        },
        encryptionKey,
        privateKeyBytes,
    );

    // 6. Return encrypted backup and metadata
    return {
        algorithm: 'AES-256-GCM',
        kdf: 'PBKDF2-SHA256',
        iterations: 600000,
        salt: toBase64(salt),
        iv: toBase64(iv),
        encryptedPrivateKey: toBase64(encryptedPrivateKey),
    };
};


