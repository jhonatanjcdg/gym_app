/**
 * Criptografía nativa estándar Web Crypto (SHA-256)
 * Seguro, sin dependencias externas pesadas y 100% compatible con navegadores y Electron.
 */
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password.trim());
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPassword(password: string, expectedHash: string): Promise<boolean> {
  const hash = await hashPassword(password);
  return hash.toLowerCase() === expectedHash.toLowerCase();
}

// Hash SHA-256 predeterminado de la clave maestra inicial "admin123"
export const DEFAULT_PASSWORD_HASH = '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9';
