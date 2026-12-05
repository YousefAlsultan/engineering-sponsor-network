import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// OWASP's 32 MiB equivalent scrypt configuration. Runtime/budget benchmarking
// in deployed Workers remains a release gate; never reduce these costs to fit.
const N = 32768, r = 8, p = 3, keyLength = 32;
function derive(value: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(value, salt, keyLength,
    { N, r, p, maxmem: 64 * 1024 * 1024 }, (error, key) => error ? reject(error) : resolve(key)));
}

export async function createCredentialDigest(value: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(value, salt);
  return `scrypt-v1$${N}$${r}$${p}$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function verifyCredentialDigest(value: string, stored: string): Promise<boolean> {
  // Fixed supported parameters prevent a corrupted record from forcing unbounded work.
  const match = /^scrypt-v1\$32768\$8\$3\$([a-f0-9]{32})\$([a-f0-9]{64})$/.exec(stored);
  if (!match) return false;
  return timingSafeEqual(await derive(value, Buffer.from(match[1], 'hex')), Buffer.from(match[2], 'hex'));
}
