const iterations = 600_000;

function decode(value) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}

function encode(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function deriveKey(password, salt, usage) {
  const input = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    input,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage],
  );
}

export async function sealHtml(html, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, 'encrypt');
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, new TextEncoder().encode(html),
  );
  return { salt: encode(salt), iv: encode(iv), ciphertext: encode(new Uint8Array(ciphertext)) };
}

export async function unlockHtml(payload, password) {
  const key = await deriveKey(password, decode(payload.salt), 'decrypt');
  const bytes = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: decode(payload.iv) }, key, decode(payload.ciphertext),
  );
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
