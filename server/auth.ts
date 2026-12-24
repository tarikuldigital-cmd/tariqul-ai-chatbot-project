import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { upsertVerifiedUser, getUserByUid } from './store.ts';
import type { UserProfile } from '../src/types.ts';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

export interface VerifiedIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  photoURL: string;
}

interface CacheEntry {
  identity: VerifiedIdentity;
  expiresAt: number;
}

const tokenCache = new Map<string, CacheEntry>();

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedIdentity | null> {
  if (!idToken || idToken.length < 40 || idToken.length > 4096) return null;

  const hash = crypto.createHash('sha256').update(idToken).digest('hex');
  const cached = tokenCache.get(hash);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.identity;
  }

  const apiKey = firebaseConfig.apiKey;
  if (!apiKey) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
        photoUrl?: string;
      }>;
    };
    const u = data.users?.[0];
    if (!u || !u.localId || !u.email) return null;

    const identity: VerifiedIdentity = {
      uid: u.localId,
      email: u.email,
      emailVerified: Boolean(u.emailVerified),
      name: u.displayName || u.email.split('@')[0] || 'User',
      photoURL: u.photoUrl || '',
    };

    tokenCache.set(hash, { identity, expiresAt: Date.now() + 60_000 });
    if (tokenCache.size > 500) {
      const oldestKey = tokenCache.keys().next().value;
      if (oldestKey) tokenCache.delete(oldestKey);
    }
    return identity;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

const shortHash = (text: string) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 24);

// guestId follows the browser (easy to change), networkId follows the address the proxy reports (see TRUST_PROXY_HOPS).
export function resolveGuest(req: Request): { guestId: string; networkId: string } {
  const header = String(req.headers['x-guest-id'] || '').trim();
  const device = /^[a-zA-Z0-9_-]{8,64}$/.test(header) ? header : '';
  const ip = req.ip || 'unknown';
  const ua = (req.headers['user-agent'] || '').slice(0, 120);
  return { guestId: `g_${shortHash(`${ip}|${ua}|${device}`)}`, networkId: `n_${shortHash(ip)}` };
}

export interface AuthedRequest extends Request {
  user?: UserProfile;
  guestId?: string;
  networkId?: string;
}

export async function attachOptionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): Promise<void> {
  Object.assign(req, resolveGuest(req));
  const token = extractBearerToken(req);
  if (token) {
    const identity = await verifyFirebaseIdToken(token);
    if (identity) {
      req.user = await upsertVerifiedUser(identity);
    }
  }
  next();
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: { code: 'unauthorized', message: 'অনুগ্রহ করে আগে Google দিয়ে লগইন করুন।' } });
    return;
  }
  const identity = await verifyFirebaseIdToken(token);
  if (!identity) {
    res.status(401).json({ error: { code: 'invalid_token', message: 'সেশন মেয়াদ শেষ হয়েছে। আবার লগইন করুন।' } });
    return;
  }
  req.user = await upsertVerifiedUser(identity);
  next();
}

export async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: { code: 'unauthorized', message: 'Login required.' } });
    return;
  }
  const fresh = await getUserByUid(req.user.uid);
  if (!fresh || fresh.role !== 'admin') {
    res.status(403).json({ error: { code: 'forbidden', message: 'Admin access required.' } });
    return;
  }
  req.user = fresh;
  next();
}
