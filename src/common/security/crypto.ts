import { createHash, randomBytes } from 'crypto';

export const sha256 = (data: string) =>
  createHash('sha256').update(data).digest('hex');

// used for refresh tokens (mostly)
export const randomToken = (len = 64) => randomBytes(len).toString('hex');
