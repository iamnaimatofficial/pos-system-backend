// src/common/crypto.ts
import { createHash, randomBytes } from 'crypto';

export const sha256 = (data: string) =>
  createHash('sha256').update(data).digest('hex');

export const randomToken = (len = 64) => randomBytes(len).toString('hex'); // used for refresh tokens
