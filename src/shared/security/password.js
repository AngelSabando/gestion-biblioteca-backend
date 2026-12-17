import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  const { N, r, p } = SCRYPT_OPTIONS;
  return `scrypt$${N}$${r}$${p}$${salt.toString('base64')}$${derivedKey.toString('base64')}`;
}

export async function verifyPassword(password, storedPassword) {
  if (!storedPassword.startsWith('scrypt$')) {
    const candidate = Buffer.from(password);
    const stored = Buffer.from(storedPassword);
    return candidate.length === stored.length && timingSafeEqual(candidate, stored);
  }

  const [, cost, blockSize, parallelization, saltText, keyText] = storedPassword.split('$');
  const salt = Buffer.from(saltText, 'base64');
  const expectedKey = Buffer.from(keyText, 'base64');
  const derivedKey = await scrypt(password, salt, expectedKey.length, {
    N: Number(cost),
    r: Number(blockSize),
    p: Number(parallelization),
    maxmem: 64 * 1024 * 1024
  });

  return derivedKey.length === expectedKey.length && timingSafeEqual(derivedKey, expectedKey);
}
