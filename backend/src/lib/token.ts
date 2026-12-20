import { createHash, randomBytes } from 'node:crypto';
import { env } from '../config/env';

const TOKEN_PREFIX = 'bgm_';

export interface GeneratedToken {
  plainToken: string;
  tokenHash: string;
  expiresAt: Date;
}

export function hashToken(plainToken: string): string {
  return createHash('sha256').update(plainToken).digest('hex');
}

export function generateAccessToken(expiresInDays = env.TOKEN_EXPIRES_DAYS): GeneratedToken {
  const randomPart = randomBytes(32).toString('base64url');
  const plainToken = `${TOKEN_PREFIX}${randomPart}`;
  const tokenHash = hashToken(plainToken);
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

  return { plainToken, tokenHash, expiresAt };
}

export function extractBearerToken(authorizationHeader?: string | null): string | null {
  if (!authorizationHeader) return null;
  const match = authorizationHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1]?.trim();
  return token ? token : null;
}

export function getTokenExpiryDate(days = env.TOKEN_EXPIRES_DAYS): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}
