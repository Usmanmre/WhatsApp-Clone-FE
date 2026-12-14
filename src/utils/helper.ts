const toBase64 = (buffer: ArrayBuffer | Uint8Array): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
};


const fromBase64 = (value: string): Uint8Array => {
  const binary = atob(value);

  return Uint8Array.from(
    binary,
    (char) => char.charCodeAt(0),
  );
};

export { toBase64, fromBase64 };