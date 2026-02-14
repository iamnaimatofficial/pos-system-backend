import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const KEYS_DIR = path.resolve('src/auth/secret/keys');
const ENV_PATH = path.resolve('.env.development');

const modulusLength = (process.env.NODE_ENV = 'production' ? 4096 : 2048);

// Best Practice Summary:
// Generate once per environment

// Treat as long-term secrets

// Store in environment variables (not code)

// Use 4096-bit RSA for production

// Only rotate when necessary

// Keep backups of private keys (securely encrypted)

// 1️⃣ ensure directory exists
fs.mkdirSync(KEYS_DIR, { recursive: true });

// 2️⃣ generate keys
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

// 3️⃣ save pem files
fs.writeFileSync(path.join(KEYS_DIR, 'private.pem'), privateKey);
fs.writeFileSync(path.join(KEYS_DIR, 'public.pem'), publicKey);

// 4️⃣ convert to base64
const privateKeyBase64 = Buffer.from(privateKey).toString('base64');
const publicKeyBase64 = Buffer.from(publicKey).toString('base64');

// 5️⃣ append to .env (idempotent)
let env = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, 'utf8') : '';

if (!env.includes('JWT_PRIVATE_KEY_BASE64')) {
  env += `\nJWT_PRIVATE_KEY_BASE64=${privateKeyBase64}`;
}

if (!env.includes('JWT_PUBLIC_KEY_BASE64')) {
  env += `\nJWT_PUBLIC_KEY_BASE64=${publicKeyBase64}`;
}

fs.writeFileSync(ENV_PATH, env.trim() + '\n');

console.log('✅ RSA keys generated and .env updated');
