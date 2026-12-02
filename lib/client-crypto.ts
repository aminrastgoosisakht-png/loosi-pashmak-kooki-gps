/**
 * DENASIL browser-side cryptography primitives.
 * Version 1: AES-256-GCM payload encryption, RSA-OAEP-3072 key wrapping,
 * PBKDF2-SHA-256 protected private-key backup.
 *
 * This module must only be imported by client components / browser code.
 * Never move passphrases, plaintext, or unwrapped keys to server APIs.
 */
export const CRYPTO_VERSION = 1 as const;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const PBKDF2_ITERATIONS = 600_000;
const AES_LENGTH = 256;
const RSA_MODULUS_LENGTH = 3072;

// Normalize typed-array views to an ArrayBuffer for WebCrypto BufferSource APIs.
function asBufferSource(bytes: Uint8Array): ArrayBuffer {
  return new Uint8Array(bytes).buffer as ArrayBuffer;
}

export type CipherEnvelope = {
  v: 1;
  alg: "AES-256-GCM";
  nonce: string;
  ciphertext: string;
  keyVersion: number;
  wrappedKey?: string;
};
export type ProtectedPrivateKey = {
  v: 1;
  kdf: "PBKDF2-SHA-256";
  iterations: number;
  cipher: "AES-256-GCM";
  salt: string;
  nonce: string;
  ciphertext: string;
};
export type BusinessKeyBundle = {
  v: 1;
  publicKeyJwk: JsonWebKey;
  wrappedDataKey: string;
  protectedPrivateKey: ProtectedPrivateKey;
  keyVersion: number;
};

function webCrypto(): Crypto {
  if (!globalThis.crypto?.subtle || !globalThis.crypto.getRandomValues) {
    throw new Error("WEB_CRYPTO_UNAVAILABLE");
  }
  return globalThis.crypto;
}
function randomBytes(length: number): Uint8Array {
  return webCrypto().getRandomValues(new Uint8Array(length));
}
function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
function assertPassphrase(passphrase: string): void {
  if (typeof passphrase !== "string" || passphrase.length < 14 || passphrase.length > 1024) {
    throw new Error("PASSPHRASE_MUST_BE_14_TO_1024_CHARACTERS");
  }
}
async function deriveBackupKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  assertPassphrase(passphrase);
  const material = await webCrypto().subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return webCrypto().subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: new Uint8Array(salt).buffer, iterations: PBKDF2_ITERATIONS },
    material,
    { name: "AES-GCM", length: AES_LENGTH },
    false,
    ["encrypt", "decrypt"]
  );
}
async function protectPrivateKey(pkcs8: ArrayBuffer, passphrase: string): Promise<ProtectedPrivateKey> {
  const salt = randomBytes(16);
  const nonce = randomBytes(12);
  const key = await deriveBackupKey(passphrase, salt);
  const ciphertext = await webCrypto().subtle.encrypt(
    { name: "AES-GCM", iv: asBufferSource(nonce), additionalData: asBufferSource(encoder.encode("DENASIL-PRIVATE-KEY-V1")) },
    key,
    pkcs8
  );
  return { v: 1, kdf: "PBKDF2-SHA-256", iterations: PBKDF2_ITERATIONS, cipher: "AES-256-GCM",
    salt: toBase64(salt), nonce: toBase64(nonce), ciphertext: toBase64(new Uint8Array(ciphertext)) };
}

/** Generate an owner-side key bundle. The raw AES and RSA private keys never leave this browser context. */
export async function createBusinessKeyBundle(passphrase: string, keyVersion = 1): Promise<BusinessKeyBundle> {
  assertPassphrase(passphrase);
  if (!Number.isSafeInteger(keyVersion) || keyVersion < 1) throw new Error("INVALID_KEY_VERSION");
  const subtle = webCrypto().subtle;
  const dataKey = await subtle.generateKey({ name: "AES-GCM", length: AES_LENGTH }, true, ["encrypt", "decrypt"]);
  const rsa = await subtle.generateKey(
    { name: "RSA-OAEP", modulusLength: RSA_MODULUS_LENGTH, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["wrapKey", "unwrapKey", "encrypt", "decrypt"]
  ) as CryptoKeyPair;
  const publicKeyJwk = await subtle.exportKey("jwk", rsa.publicKey);
  const wrapped = await subtle.wrapKey("raw", dataKey, rsa.publicKey, { name: "RSA-OAEP" });
  const privatePkcs8 = await subtle.exportKey("pkcs8", rsa.privateKey);
  return {
    v: 1,
    publicKeyJwk,
    wrappedDataKey: toBase64(new Uint8Array(wrapped)),
    protectedPrivateKey: await protectPrivateKey(privatePkcs8, passphrase),
    keyVersion
  };
}

/** Unlock the owner-held RSA private key in memory; never send this CryptoKey to an API. */
export async function unlockBusinessPrivateKey(bundle: BusinessKeyBundle, passphrase: string): Promise<CryptoKey> {
  if (bundle?.v !== 1 || bundle.protectedPrivateKey?.v !== 1) throw new Error("UNSUPPORTED_KEY_BUNDLE");
  assertPassphrase(passphrase);
  const backup = bundle.protectedPrivateKey;
  if (backup.iterations !== PBKDF2_ITERATIONS || backup.kdf !== "PBKDF2-SHA-256" || backup.cipher !== "AES-256-GCM") {
    throw new Error("UNSUPPORTED_KEY_PROTECTION");
  }
  const backupKey = await deriveBackupKey(passphrase, fromBase64(backup.salt));
  const privatePkcs8 = await webCrypto().subtle.decrypt(
    { name: "AES-GCM", iv: asBufferSource(fromBase64(backup.nonce)), additionalData: asBufferSource(encoder.encode("DENASIL-PRIVATE-KEY-V1")) },
    backupKey,
    asBufferSource(fromBase64(backup.ciphertext))
  );
  return webCrypto().subtle.importKey("pkcs8", privatePkcs8,
    { name: "RSA-OAEP", hash: "SHA-256" }, false, ["unwrapKey", "decrypt"]);
}

/** Unlock only in the owner's browser. Wrong passphrases fail authentication; no recovery bypass exists. */
export async function unlockBusinessDataKey(bundle: BusinessKeyBundle, passphrase: string): Promise<CryptoKey> {
  if (bundle?.v !== 1 || bundle.protectedPrivateKey?.v !== 1) throw new Error("UNSUPPORTED_KEY_BUNDLE");
  assertPassphrase(passphrase);
  const backup = bundle.protectedPrivateKey;
  if (backup.iterations !== PBKDF2_ITERATIONS || backup.kdf !== "PBKDF2-SHA-256" || backup.cipher !== "AES-256-GCM") {
    throw new Error("UNSUPPORTED_KEY_PROTECTION");
  }
  const privateKey = await unlockBusinessPrivateKey(bundle, passphrase);
  return webCrypto().subtle.unwrapKey(
    "raw", asBufferSource(fromBase64(bundle.wrappedDataKey)), privateKey, { name: "RSA-OAEP" },
    { name: "AES-GCM", length: AES_LENGTH }, false, ["encrypt", "decrypt"]
  );
}

/** Public website form: hybrid encryption. The random AES key is wrapped with the published RSA public key. */
export async function encryptPublicPayload(publicKeyJwk: JsonWebKey, payload: unknown, keyVersion: number): Promise<CipherEnvelope> {
  if (!Number.isSafeInteger(keyVersion) || keyVersion < 1) throw new Error("INVALID_KEY_VERSION");
  const publicKey = await webCrypto().subtle.importKey(
    "jwk", publicKeyJwk, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["wrapKey"]
  );
  const dataKey = await webCrypto().subtle.generateKey({ name: "AES-GCM", length: AES_LENGTH }, true, ["encrypt"]);
  const wrappedKey = await webCrypto().subtle.wrapKey("raw", dataKey, publicKey, { name: "RSA-OAEP" });
  const nonce = randomBytes(12);
  const ciphertext = await webCrypto().subtle.encrypt(
    { name: "AES-GCM", iv: asBufferSource(nonce), additionalData: asBufferSource(encoder.encode("DENASIL-PUBLIC-PAYLOAD-V1:" + keyVersion)) },
    dataKey,
    asBufferSource(encoder.encode(JSON.stringify(payload)))
  );
  return { v: 1, alg: "AES-256-GCM", nonce: toBase64(nonce),
    ciphertext: toBase64(new Uint8Array(ciphertext)), wrappedKey: toBase64(new Uint8Array(wrappedKey)), keyVersion };
}

/** Owner-side decryption of a public form envelope using the unlocked RSA private key. */
export async function decryptPublicPayload(envelope: CipherEnvelope, privateKey: CryptoKey): Promise<unknown> {
  if (envelope?.v !== 1 || envelope.alg !== "AES-256-GCM" || !envelope.wrappedKey || !Number.isSafeInteger(envelope.keyVersion)) {
    throw new Error("UNSUPPORTED_CIPHER_ENVELOPE");
  }
  const dataKey = await webCrypto().subtle.unwrapKey(
    "raw", asBufferSource(fromBase64(envelope.wrappedKey)), privateKey, { name: "RSA-OAEP" },
    { name: "AES-GCM", length: AES_LENGTH }, false, ["decrypt"]
  );
  const plaintext = await webCrypto().subtle.decrypt(
    { name: "AES-GCM", iv: asBufferSource(fromBase64(envelope.nonce)), additionalData: asBufferSource(encoder.encode("DENASIL-PUBLIC-PAYLOAD-V1:" + envelope.keyVersion)) },
    dataKey,
    asBufferSource(fromBase64(envelope.ciphertext))
  );
  return JSON.parse(decoder.decode(plaintext));
}

/** Encrypt private CRM/order data with the unlocked business data key. */
export async function encryptPrivatePayload(payload: unknown, dataKey: CryptoKey, keyVersion: number): Promise<CipherEnvelope> {
  if (!Number.isSafeInteger(keyVersion) || keyVersion < 1) throw new Error("INVALID_KEY_VERSION");
  const nonce = randomBytes(12);
  const ciphertext = await webCrypto().subtle.encrypt(
    { name: "AES-GCM", iv: asBufferSource(nonce), additionalData: asBufferSource(encoder.encode("DENASIL-PRIVATE-PAYLOAD-V1:" + keyVersion)) },
    dataKey,
    encoder.encode(JSON.stringify(payload))
  );
  return { v: 1, alg: "AES-256-GCM", nonce: toBase64(nonce), ciphertext: toBase64(new Uint8Array(ciphertext)), keyVersion };
}

/** Decrypt private CRM/order data only after the owner has unlocked the key locally. */
export async function decryptPrivatePayload(envelope: CipherEnvelope, dataKey: CryptoKey): Promise<unknown> {
  if (envelope?.v !== 1 || envelope.alg !== "AES-256-GCM" || !Number.isSafeInteger(envelope.keyVersion)) {
    throw new Error("UNSUPPORTED_CIPHER_ENVELOPE");
  }
  const plaintext = await webCrypto().subtle.decrypt(
    { name: "AES-GCM", iv: asBufferSource(fromBase64(envelope.nonce)), additionalData: asBufferSource(encoder.encode("DENASIL-PRIVATE-PAYLOAD-V1:" + envelope.keyVersion)) },
    dataKey,
    asBufferSource(fromBase64(envelope.ciphertext))
  );
  return JSON.parse(decoder.decode(plaintext));
}
