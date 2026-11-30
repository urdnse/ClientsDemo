/**
 * SHRIVI Production Security - Cryptographic Password Hashing
 *
 * Implements scrypt key derivation (OWASP recommended standard) using Node.js native crypto.
 * Format: scrypt$<cost>$<blockSize>$<parallelism>$<saltHex>$<hashHex>
 */

import crypto from "crypto";

const SCRYPT_PARAMS = {
  N: 16384, // CPU/memory cost
  r: 8,     // block size
  p: 1,     // parallelism
  keyLen: 64,
};

export async function hashPassword(plainText: string): Promise<string> {
  if (!plainText || plainText.length < 8) {
    throw new Error("Password must be at least 8 characters long");
  }

  const salt = crypto.randomBytes(16).toString("hex");

  return new Promise((resolve, reject) => {
    crypto.scrypt(
      plainText,
      salt,
      SCRYPT_PARAMS.keyLen,
      { N: SCRYPT_PARAMS.N, r: SCRYPT_PARAMS.r, p: SCRYPT_PARAMS.p },
      (err, derivedKey) => {
        if (err) return reject(err);
        const hashHex = derivedKey.toString("hex");
        resolve(
          `scrypt$${SCRYPT_PARAMS.N}$${SCRYPT_PARAMS.r}$${SCRYPT_PARAMS.p}$${salt}$${hashHex}`
        );
      }
    );
  });
}

export async function verifyPassword(
  plainText: string,
  storedHash: string
): Promise<boolean> {
  if (!plainText || !storedHash) return false;

  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    // Legacy or unrecognized format: reject securely
    return false;
  }

  const [, nStr, rStr, pStr, salt, hashHex] = parts;
  const N = parseInt(nStr, 10);
  const r = parseInt(rStr, 10);
  const p = parseInt(pStr, 10);

  return new Promise((resolve) => {
    crypto.scrypt(
      plainText,
      salt,
      hashHex.length / 2,
      { N, r, p },
      (err, derivedKey) => {
        if (err) return resolve(false);
        const derivedHex = derivedKey.toString("hex");
        // Timing-safe buffer comparison to prevent timing attacks
        const a = Buffer.from(derivedHex, "hex");
        const b = Buffer.from(hashHex, "hex");
        if (a.length !== b.length) return resolve(false);
        resolve(crypto.timingSafeEqual(a, b));
      }
    );
  });
}
