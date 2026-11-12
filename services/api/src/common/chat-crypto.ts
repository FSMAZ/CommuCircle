import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

const PREFIX = "cc1:";

function deriveKey(secret: string): Buffer {
  return scryptSync(secret, "commucircle-chat-v1", 32);
}

function isConfigured(): boolean {
  const secret = process.env.CHAT_ENCRYPTION_KEY?.trim();
  return Boolean(secret && secret.length >= 16);
}

/** Encrypt chat body for storage. Falls back to plaintext when key is unset. */
export function encryptChatBody(plain: string): string {
  const secret = process.env.CHAT_ENCRYPTION_KEY?.trim();
  if (!secret || secret.length < 16) return plain;

  const iv = randomBytes(12);
  const key = deriveKey(secret);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plain, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

/** Decrypt stored chat body. Legacy plaintext passes through. */
export function decryptChatBody(stored: string): string {
  if (!stored.startsWith(PREFIX)) return stored;

  const secret = process.env.CHAT_ENCRYPTION_KEY?.trim();
  if (!secret || secret.length < 16) return stored;

  try {
    const payload = stored.slice(PREFIX.length);
    const [ivB64, tagB64, dataB64] = payload.split(".");
    if (!ivB64 || !tagB64 || !dataB64) return stored;

    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");
    const key = deriveKey(secret);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(data), decipher.final()]);
    return plain.toString("utf8");
  } catch {
    return stored;
  }
}

export function chatEncryptionEnabled(): boolean {
  return isConfigured();
}
