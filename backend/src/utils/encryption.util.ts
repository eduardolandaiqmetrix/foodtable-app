import * as crypto from "crypto";

const ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY || "default-32-char-encryption-key!"; // Must be 32 chars for AES-256
const ALGORITHM = "aes-256-cbc";
const IV_LENGTH = 16; // For AES, this is always 16

/**
 * Encrypts a plain text string
 * @param text - The plain text to encrypt
 * @returns Encrypted string in format: iv:encryptedData
 */
export function encrypt(text: string): string {
  if (!text) return text;

  // Ensure encryption key is 32 bytes
  const key = Buffer.from(ENCRYPTION_KEY.padEnd(32, "0").substring(0, 32));
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");

  // Return iv and encrypted data separated by ':'
  return iv.toString("hex") + ":" + encrypted;
}

/**
 * Decrypts an encrypted string
 * @param text - The encrypted string in format: iv:encryptedData
 * @returns Decrypted plain text string
 */
export function decrypt(text: string): string {
  if (!text) return text;

  try {
    // Ensure encryption key is 32 bytes
    const key = Buffer.from(ENCRYPTION_KEY.padEnd(32, "0").substring(0, 32));
    const parts = text.split(":");
    const iv = Buffer.from(parts[0], "hex");
    const encryptedData = parts[1];

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);

    let decrypted = decipher.update(encryptedData, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  } catch (error) {
    console.error("Decryption error:", error);
    throw new Error("Failed to decrypt data");
  }
}

/**
 * Masks a Stripe key for display (shows only last 4 characters)
 * @param key - The Stripe key to mask
 * @returns Masked key string
 */
export function maskStripeKey(key: string): string {
  if (!key || key.length < 8) return "••••••••";
  const lastFour = key.slice(-4);
  const prefix = key.startsWith("sk_test") ? "sk_test_" : "sk_live_";
  return `${prefix}${"•".repeat(20)}${lastFour}`;
}
