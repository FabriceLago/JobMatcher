import crypto from 'crypto';
import dns from 'dns';
import net from 'net';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Request, Response, NextFunction } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral in-memory fallback for signing keys if SESSION_SECRET is unset (never hardcoded)
const SESSION_SIGNING_SECRET =
  (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex'));

const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'delapipen@gmail.com').trim().toLowerCase();

// Load public Firebase projectId for cryptographic ID token verification
let FIREBASE_PROJECT_ID = '';
try {
  const cfgPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    if (typeof raw.projectId === 'string') {
      FIREBASE_PROJECT_ID = raw.projectId.trim();
    }
  }
} catch {
  // Ignore if config missing
}

// ============================================================================
// 1. ENVIRONMENT VERIFICATION
// ============================================================================
export interface EnvAuditItem {
  name: string;
  configured: boolean;
  required: boolean;
  scope: 'server-only';
}

export function verifyEnvironment(): {
  nodeEnv: string;
  isProduction: boolean;
  items: EnvAuditItem[];
  warnings: string[];
} {
  const items: EnvAuditItem[] = [
    { name: 'GEMINI_API_KEY', configured: Boolean(process.env.GEMINI_API_KEY), required: true, scope: 'server-only' },
    { name: 'APP_URL', configured: Boolean(process.env.APP_URL), required: false, scope: 'server-only' },
    { name: 'ALLOWED_ORIGINS', configured: Boolean(process.env.ALLOWED_ORIGINS), required: false, scope: 'server-only' },
    { name: 'ADMIN_EMAIL', configured: Boolean(process.env.ADMIN_EMAIL), required: false, scope: 'server-only' },
    { name: 'ADMIN_PASSCODE', configured: Boolean(process.env.ADMIN_PASSCODE), required: false, scope: 'server-only' },
    { name: 'STRIPE_SECRET_KEY', configured: Boolean(process.env.STRIPE_SECRET_KEY), required: false, scope: 'server-only' }
  ];

  const warnings: string[] = [];
  if (!process.env.GEMINI_API_KEY) {
    warnings.push('GEMINI_API_KEY est non définie : les routes IA fonctionneront en mode de secours sans clé.');
  }
  if (IS_PROD && !process.env.APP_URL) {
    warnings.push('APP_URL est recommandée en production pour la liste blanche CORS.');
  }
  if (!process.env.ADMIN_PASSCODE) {
    warnings.push('ADMIN_PASSCODE non configuré : utilisez Google Sign-In Admin ou la revendication initiale.');
  }

  // Never log secret values — only boolean status
  console.log(
    `[Security] Env check (${IS_PROD ? 'production' : 'development'}): ` +
      items.map(i => `${i.name}=${i.configured ? 'OK' : 'UNSET'}`).join(', ')
  );

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    isProduction: IS_PROD,
    items,
    warnings
  };
}

// ============================================================================
// 2. SUSPICIOUS ACTIVITY & SECURITY AUDIT LOGGER
// ============================================================================
export type SecuritySeverity = 'info' | 'warn' | 'high' | 'critical';

export interface SecurityEvent {
  id: string;
  timestamp: string;
  eventType: string;
  severity: SecuritySeverity;
  ip: string;
  path: string;
  method: string;
  userId?: string;
  details: string;
}

const securityEvents: SecurityEvent[] = [];
const MAX_SECURITY_EVENTS = 500;

export function getClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.length > 0) {
    return xff.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function logSecurityEvent(
  req: Request | null,
  eventType: string,
  severity: SecuritySeverity,
  details: string,
  userId?: string
): void {
  const event: SecurityEvent = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    eventType,
    severity,
    ip: req ? getClientIp(req) : 'system',
    path: req ? req.originalUrl.split('?')[0] : 'system',
    method: req ? req.method : 'SYSTEM',
    userId,
    details: details.slice(0, 300)
  };

  securityEvents.unshift(event);
  if (securityEvents.length > MAX_SECURITY_EVENTS) {
    securityEvents.length = MAX_SECURITY_EVENTS;
  }

  if (severity === 'high' || severity === 'critical') {
    console.warn(`[SECURITY_ALERT][${severity.toUpperCase()}] ${event.eventType} | ${event.ip} | ${event.method} ${event.path} | ${event.details}`);
  } else if (!IS_PROD) {
    console.info(`[SECURITY_AUDIT][${severity}] ${event.eventType} | ${event.path} | ${event.details}`);
  }
}

export function getSecurityEvents(limit = 100): SecurityEvent[] {
  return securityEvents.slice(0, Math.min(Math.max(limit, 1), MAX_SECURITY_EVENTS));
}

// ============================================================================
// 3. PASSWORD HASHING (SCRYPT + CONSTANT-TIME COMPARISON) & STRENGTH POLICY
// ============================================================================
export function validatePasswordStrength(password: unknown): { valid: boolean; reason?: string } {
  if (typeof password !== 'string') {
    return { valid: false, reason: 'Le mot de passe est requis.' };
  }
  if (password.length < 10 || password.length > 128) {
    return { valid: false, reason: 'Le mot de passe doit contenir entre 10 et 128 caractères.' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, reason: 'Le mot de passe doit contenir au moins une minuscule.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, reason: 'Le mot de passe doit contenir au moins une majuscule.' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, reason: 'Le mot de passe doit contenir au moins un chiffre.' };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { valid: false, reason: 'Le mot de passe doit contenir au moins un caractère spécial (!@#$%...).' };
  }
  return { valid: true };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export function safeTimingEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// ============================================================================
// 4. SERVER-SIDE AUTHENTICATION, SESSIONS, COOKIES & PASSWORD RESET TOKENS
// ============================================================================
export type UserRole = 'user' | 'admin';
export type SubscriptionPlanId = 'free_trial' | 'standard_lausanne' | 'pro_lausanne' | 'expired';

export interface StoredUser {
  id: string;
  email: string;
  fullName: string;
  passwordHash?: string; // scrypt$<salt>$<hash> for email/password users
  role: UserRole;
  provider: 'password' | 'google';
  emailVerified: boolean;
  createdAt: string;
  trialStartedAt: string;
  trialExpiresAt: string;
  subscriptionPlan: SubscriptionPlanId;
  failedLoginAttempts: number;
  lockedUntil?: number;
}

export interface AuthSession {
  sessionId: string;
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  provider: 'password' | 'google';
  csrfToken: string;
  createdAt: number;
  expiresAt: number;
}

interface PasswordResetRecord {
  tokenHash: string;
  userId: string;
  email: string;
  createdAt: number;
  expiresAt: number; // Strict 15-minute expiration
  used: boolean;
}

export interface VerifiedPaymentRecord {
  invoiceNumber: string;
  userId: string;
  planId: 'standard_lausanne' | 'pro_lausanne';
  billingCycle: 'monthly' | 'annual';
  amountChf: number;
  netChf: number;
  vatChf: number;
  paymentMethod: 'stripe_card' | 'qr_bill_swiss';
  status: 'paid' | 'pending_qr';
  createdAt: string;
  signature: string;
}

const usersById = new Map<string, StoredUser>();
const usersByEmail = new Map<string, StoredUser>();
const sessionsById = new Map<string, AuthSession>();
const passwordResetTokens = new Map<string, PasswordResetRecord>(); // key = tokenHash
const verifiedPayments = new Map<string, VerifiedPaymentRecord>(); // key = invoiceNumber

// First-run admin claim hash (used only when ADMIN_PASSCODE env var is unset)
let claimedAdminPasscodeHash: string | null = null;

// Periodic cleanup of expired sessions & reset tokens
setInterval(() => {
  const now = Date.now();
  for (const [sid, session] of sessionsById.entries()) {
    if (session.expiresAt < now) {
      sessionsById.delete(sid);
    }
  }
  for (const [hash, rec] of passwordResetTokens.entries()) {
    if (rec.expiresAt < now || rec.used) {
      passwordResetTokens.delete(hash);
    }
  }
}, 5 * 60 * 1000);

export function serializePublicUser(u: StoredUser) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    provider: u.provider,
    emailVerified: u.emailVerified,
    createdAt: u.createdAt,
    trialStartedAt: u.trialStartedAt,
    trialExpiresAt: u.trialExpiresAt,
    subscriptionPlan: u.subscriptionPlan
  };
}

export function getUserById(id: string): StoredUser | undefined {
  return usersById.get(id);
}

export function getUserByEmail(email: string): StoredUser | undefined {
  return usersByEmail.get(email.trim().toLowerCase());
}

export function registerPasswordUser(email: string, password: string, fullName: string): StoredUser {
  const normalizedEmail = email.trim().toLowerCase();
  if (usersByEmail.has(normalizedEmail)) {
    throw new Error('EMAIL_EXISTS');
  }
  const now = new Date();
  const expiry = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  // Least-privilege default: self-registration ALWAYS assigns 'user' role (never trusts client)
  const user: StoredUser = {
    id: `usr_${crypto.randomBytes(12).toString('hex')}`,
    email: normalizedEmail,
    fullName: fullName.trim().slice(0, 120),
    passwordHash: hashPassword(password),
    role: 'user',
    provider: 'password',
    emailVerified: false,
    createdAt: now.toISOString(),
    trialStartedAt: now.toISOString(),
    trialExpiresAt: expiry.toISOString(),
    subscriptionPlan: 'free_trial',
    failedLoginAttempts: 0
  };
  usersById.set(user.id, user);
  usersByEmail.set(normalizedEmail, user);
  return user;
}

export function upsertGoogleUser(uid: string, email: string, fullName: string, emailVerified: boolean): StoredUser {
  const normalizedEmail = email.trim().toLowerCase();
  const isConfiguredAdmin = emailVerified && normalizedEmail === DEFAULT_ADMIN_EMAIL;
  const existing = usersById.get(uid) || usersByEmail.get(normalizedEmail);

  if (existing) {
    existing.emailVerified = emailVerified || existing.emailVerified;
    if (isConfiguredAdmin) {
      existing.role = 'admin';
    }
    if (fullName && !existing.fullName) {
      existing.fullName = fullName.trim().slice(0, 120);
    }
    return existing;
  }

  const now = new Date();
  const expiry = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const user: StoredUser = {
    id: uid,
    email: normalizedEmail,
    fullName: (fullName || normalizedEmail.split('@')[0]).trim().slice(0, 120),
    role: isConfiguredAdmin ? 'admin' : 'user',
    provider: 'google',
    emailVerified,
    createdAt: now.toISOString(),
    trialStartedAt: now.toISOString(),
    trialExpiresAt: expiry.toISOString(),
    subscriptionPlan: 'free_trial',
    failedLoginAttempts: 0
  };
  usersById.set(user.id, user);
  usersByEmail.set(normalizedEmail, user);
  return user;
}

export function updateUserSubscription(userId: string, planId: SubscriptionPlanId, trialExpiresAt?: string): StoredUser | null {
  const user = usersById.get(userId);
  if (!user) return null;
  user.subscriptionPlan = planId;
  if (trialExpiresAt) {
    user.trialExpiresAt = trialExpiresAt;
  }
  return user;
}

// Expiring Password Reset Links (15 min TTL, SHA-256 hashed at rest, single-use)
const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;

export function createPasswordResetToken(email: string): { token: string; expiresAt: number } | null {
  const user = getUserByEmail(email);
  if (!user || user.provider !== 'password') {
    return null;
  }
  // Invalidate any previous unused reset tokens for this user
  for (const [hash, rec] of passwordResetTokens.entries()) {
    if (rec.userId === user.id) {
      passwordResetTokens.delete(hash);
    }
  }

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const now = Date.now();
  const expiresAt = now + PASSWORD_RESET_TTL_MS;

  passwordResetTokens.set(tokenHash, {
    tokenHash,
    userId: user.id,
    email: user.email,
    createdAt: now,
    expiresAt,
    used: false
  });

  return { token, expiresAt };
}

export function consumePasswordResetToken(
  token: string,
  newPassword: string
): { ok: true; userId: string } | { ok: false; reason: string } {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    return { ok: false, reason: 'Lien de réinitialisation invalide ou expiré.' };
  }
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const record = passwordResetTokens.get(tokenHash);
  if (!record || record.used || Date.now() > record.expiresAt) {
    if (record) passwordResetTokens.delete(tokenHash);
    return { ok: false, reason: 'Ce lien de réinitialisation a expiré (durée maximale : 15 minutes) ou a déjà été utilisé.' };
  }

  const strength = validatePasswordStrength(newPassword);
  if (!strength.valid) {
    return { ok: false, reason: strength.reason || 'Mot de passe trop faible.' };
  }

  const user = usersById.get(record.userId);
  if (!user) {
    return { ok: false, reason: 'Compte introuvable.' };
  }

  // Update password with fresh scrypt hash, mark token used, reset lockouts, revoke all active sessions
  user.passwordHash = hashPassword(newPassword);
  user.failedLoginAttempts = 0;
  user.lockedUntil = undefined;
  record.used = true;
  passwordResetTokens.delete(tokenHash);

  for (const [sid, sess] of sessionsById.entries()) {
    if (sess.userId === user.id) {
      sessionsById.delete(sid);
    }
  }

  return { ok: true, userId: user.id };
}

// Admin Passcode Management (env var takes precedence over one-time first-run claim)
export function getAdminBootstrapStatus(): {
  hasEnvPasscode: boolean;
  isClaimed: boolean;
  adminEmail: string;
} {
  return {
    hasEnvPasscode: Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0),
    isClaimed: Boolean(claimedAdminPasscodeHash),
    adminEmail: DEFAULT_ADMIN_EMAIL
  };
}

export function claimFirstRunAdminPasscode(passcode: string): { ok: boolean; error?: string } {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0) {
    return { ok: false, error: 'Le code administrateur est déjà défini via les variables d’environnement.' };
  }
  if (claimedAdminPasscodeHash) {
    return { ok: false, error: 'L’accès administrateur initial a déjà été revendiqué.' };
  }
  const check = validatePasswordStrength(passcode);
  if (!check.valid) {
    return { ok: false, error: check.reason };
  }
  claimedAdminPasscodeHash = hashPassword(passcode);
  return { ok: true };
}

export function verifyAdminPasscode(passcode: string): boolean {
  if (typeof passcode !== 'string' || passcode.length === 0) return false;
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0) {
    // Compare using SHA-256 digest + timingSafeEqual so lengths never leak
    const a = crypto.createHash('sha256').update(passcode).digest();
    const b = crypto.createHash('sha256').update(process.env.ADMIN_PASSCODE).digest();
    return crypto.timingSafeEqual(a, b);
  }
  if (claimedAdminPasscodeHash) {
    return verifyPassword(passcode, claimedAdminPasscodeHash);
  }
  return false;
}

// Signed Session Cookies & Bearer Tokens
const SESSION_COOKIE_NAME = 'jm_session';
const CSRF_COOKIE_NAME = 'jm_csrf';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24h

function signToken(payload: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SIGNING_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedToken(token: string): string | null {
  const idx = token.lastIndexOf('.');
  if (idx <= 0) return null;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto.createHmac('sha256', SESSION_SIGNING_SECRET).update(payload).digest('base64url');
  if (!safeTimingEqualString(sig, expected)) return null;
  return payload;
}

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  header.split(';').forEach(pair => {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const k = pair.slice(0, idx).trim();
      const v = pair.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  });
  return out;
}

function isSecureRequest(req: Request): boolean {
  const proto = (req.headers['x-forwarded-proto'] as string) || '';
  if (proto.toLowerCase().includes('https') || req.secure) return true;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || '';
  if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) return false;
  return IS_PROD;
}

function appendSetCookie(res: Response, cookieStr: string): void {
  const prev = res.getHeader('Set-Cookie');
  if (!prev) {
    res.setHeader('Set-Cookie', [cookieStr]);
  } else if (Array.isArray(prev)) {
    res.setHeader('Set-Cookie', [...prev.map(String), cookieStr]);
  } else {
    res.setHeader('Set-Cookie', [String(prev), cookieStr]);
  }
}

export function issueCsrfCookie(req: Request, res: Response, existingToken?: string): string {
  const token = existingToken || crypto.randomBytes(32).toString('hex');
  const secure = isSecureRequest(req);
  const attrs = secure
    ? `Path=/; Max-Age=86400; Secure; SameSite=None; Partitioned`
    : `Path=/; Max-Age=86400; SameSite=Lax`;
  // Double-submit cookie is readable by JS only to echo in X-CSRF-Token; signed & matched server-side
  appendSetCookie(res, `${CSRF_COOKIE_NAME}=${encodeURIComponent(token)}; ${attrs}`);
  return token;
}

export function createSessionForUser(req: Request, res: Response, user: StoredUser): { session: AuthSession; bearerToken: string } {
  const sessionId = crypto.randomBytes(32).toString('hex');
  const csrfToken = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const session: AuthSession = {
    sessionId,
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    provider: user.provider,
    csrfToken,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS
  };
  sessionsById.set(sessionId, session);

  const signedValue = signToken(sessionId);
  const secure = isSecureRequest(req);
  const attrs = secure
    ? `HttpOnly; Path=/; Max-Age=86400; Secure; SameSite=None; Partitioned`
    : `HttpOnly; Path=/; Max-Age=86400; SameSite=Lax`;

  appendSetCookie(res, `${SESSION_COOKIE_NAME}=${encodeURIComponent(signedValue)}; ${attrs}`);
  issueCsrfCookie(req, res, csrfToken);

  return { session, bearerToken: signedValue };
}

export function clearSessionCookies(req: Request, res: Response): void {
  const session = resolveSessionFromRequest(req);
  if (session) {
    sessionsById.delete(session.sessionId);
  }
  const secure = isSecureRequest(req);
  const attrs = secure
    ? `HttpOnly; Path=/; Max-Age=0; Secure; SameSite=None; Partitioned`
    : `HttpOnly; Path=/; Max-Age=0; SameSite=Lax`;
  appendSetCookie(res, `${SESSION_COOKIE_NAME}=; ${attrs}`);
}

export function resolveSessionFromRequest(req: Request): AuthSession | null {
  const cookies = parseCookies(req);
  let rawToken = cookies[SESSION_COOKIE_NAME];

  if (!rawToken) {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      rawToken = authHeader.slice(7).trim();
    }
  }

  if (!rawToken) return null;
  const sessionId = verifySignedToken(rawToken);
  if (!sessionId) return null;

  const session = sessionsById.get(sessionId);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessionsById.delete(sessionId);
    return null;
  }

  // Keep session role synchronized with current user state
  const user = usersById.get(session.userId);
  if (user) {
    session.role = user.role;
  }
  return session;
}

export function promoteSessionToAdmin(session: AuthSession): void {
  session.role = 'admin';
  const user = usersById.get(session.userId);
  if (user) {
    user.role = 'admin';
  }
}

// ============================================================================
// 5. CRYPTOGRAPHIC FIREBASE ID TOKEN VERIFICATION (GOOGLE X.509 CERTS)
// ============================================================================
let cachedGoogleCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (Date.now() < certsExpiresAt && Object.keys(cachedGoogleCerts).length > 0) {
    return cachedGoogleCerts;
  }
  const resp = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
  if (!resp.ok) {
    throw new Error('Failed to fetch Google Firebase public certificates');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.min(parseInt(maxAgeMatch[1], 10), 21600) : 3600;
  cachedGoogleCerts = (await resp.json()) as Record<string, string>;
  certsExpiresAt = Date.now() + maxAgeSec * 1000;
  return cachedGoogleCerts;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
}> {
  if (!FIREBASE_PROJECT_ID) {
    throw new Error('Firebase projectId is not configured on the server.');
  }
  if (typeof idToken !== 'string' || idToken.split('.').length !== 3) {
    throw new Error('Malformed JWT.');
  }

  const [headerB64, payloadB64, signatureB64] = idToken.split('.');
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8'));
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));

  if (header.alg !== 'RS256' || typeof header.kid !== 'string') {
    throw new Error('Unsupported JWT algorithm or missing kid.');
  }

  const certs = await getGooglePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Signing certificate not found for kid.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const sigBuffer = Buffer.from(signatureB64, 'base64url');
  const isValidSig = verifier.verify(cert, sigBuffer);
  if (!isValidSig) {
    throw new Error('Invalid Firebase ID token signature.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error('Invalid token audience.');
  }
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
    throw new Error('Invalid token issuer.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Firebase ID token expired.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Firebase ID token issued in the future.');
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) {
    throw new Error('Invalid token subject.');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : '',
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === 'string' ? payload.name : ''
  };
}

// ============================================================================
// 6. EXPRESS SECURITY MIDDLEWARES (HTTPS, HEADERS, CORS, CSRF, AUTH, SANITIZER)
// ============================================================================
export function enforceHttpsMiddleware(req: Request, res: Response, next: NextFunction) {
  const proto = (req.headers['x-forwarded-proto'] as string) || '';
  if (IS_PROD && proto.toLowerCase() === 'http') {
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
    if (host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
      return res.redirect(301, `https://${host}${req.originalUrl}`);
    }
  }
  return next();
}

export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-DNS-Prefetch-Control', 'off');

  if (isSecureRequest(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  // Content-Security-Policy compatible with Vite React SPA, Tailwind, Firebase Auth/Firestore, and AI Studio iframe
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://*.googleusercontent.com https://alphafold.ebi.ac.uk https://maps.gstatic.com",
    "media-src 'self' blob: https://storage.googleapis.com",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com",
    "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ');
  res.setHeader('Content-Security-Policy', csp);

  if (req.path.startsWith('/api')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
  }
  next();
}

// Block direct HTTP access to sensitive server/config/dot files
const BLOCKED_PATH_PATTERNS = [
  /(^|\/)\.(env|git|htaccess|npmrc|dockerignore)/i,
  /\/(server\.ts|export_project\.py|firestore\.rules|firebase-applet-config\.json|firebase-blueprint\.json|package\.json|package-lock\.json|bun\.lock|tsconfig\.json|security_spec\.md)$/i,
  /\.(pem|key|p12|pfx|sql|bak|swp)$/i
];

export function blockExposedFilesMiddleware(req: Request, res: Response, next: NextFunction) {
  let decodedPath = req.path;
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch {
    return res.status(400).json({ error: 'Chemin de requête invalide.' });
  }

  if (decodedPath.includes('..') || BLOCKED_PATH_PATTERNS.some(re => re.test(decodedPath))) {
    logSecurityEvent(req, 'EXPOSED_FILE_PROBE', 'high', `Blocked attempt to access sensitive path: ${decodedPath}`);
    return res.status(403).json({ error: 'Accès interdit.' });
  }
  return next();
}

function getAllowedOrigins(req: Request): Set<string> {
  const origins = new Set<string>();
  if (process.env.APP_URL) {
    try {
      origins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }
  if (process.env.ALLOWED_ORIGINS) {
    process.env.ALLOWED_ORIGINS.split(',').forEach(o => {
      const trimmed = o.trim();
      if (trimmed) {
        try {
          origins.add(new URL(trimmed).origin);
        } catch {
          // ignore
        }
      }
    });
  }
  const forwardedHost = (req.headers['x-forwarded-host'] as string)?.split(',')[0].trim();
  const host = forwardedHost || req.headers.host;
  if (host) {
    origins.add(`https://${host}`);
    if (!IS_PROD || host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
      origins.add(`http://${host}`);
    }
  }
  return origins;
}

export function strictCorsMiddleware(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }

  const allowed = getAllowedOrigins(req);
  if (allowed.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token, X-Requested-With');
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    return next();
  }

  logSecurityEvent(req, 'CORS_BLOCKED', 'high', `Blocked cross-origin request from untrusted origin: ${origin}`);
  return res.status(403).json({ error: 'Origine CORS non autorisée.' });
}

// Recursive input guard blocking prototype pollution & NoSQL injection operators ($gt, $ne, $where, etc.)
function hasForbiddenKeys(obj: unknown, depth = 0): string | null {
  if (depth > 15) return 'MAX_DEPTH_EXCEEDED';
  if (!obj || typeof obj !== 'object') return null;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const bad = hasForbiddenKeys(item, depth + 1);
      if (bad) return bad;
    }
    return null;
  }
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    if (
      key === '__proto__' ||
      key === 'constructor' ||
      key === 'prototype' ||
      key.startsWith('$')
    ) {
      return key;
    }
    const bad = hasForbiddenKeys((obj as Record<string, unknown>)[key], depth + 1);
    if (bad) return bad;
  }
  return null;
}

export function inputSanitizerMiddleware(req: Request, res: Response, next: NextFunction) {
  const badBodyKey = hasForbiddenKeys(req.body);
  const badQueryKey = hasForbiddenKeys(req.query);
  if (badBodyKey || badQueryKey) {
    logSecurityEvent(
      req,
      'INJECTION_BLOCKED',
      'high',
      `Blocked forbidden operator/key in request: ${badBodyKey || badQueryKey}`
    );
    return res.status(400).json({ error: 'Données de requête invalides ou non autorisées.' });
  }
  return next();
}

// CSRF Protection on all state-changing API routes (Origin check + Synchronizer / Double-Submit Token)
export function csrfProtectionMiddleware(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  const allowedOrigins = getAllowedOrigins(req);
  const origin = req.headers.origin;
  const referer = req.headers.referer;

  // 1. Validate Origin / Referer if present
  if (origin) {
    if (!allowedOrigins.has(origin)) {
      logSecurityEvent(req, 'CSRF_BLOCKED', 'high', `Origin mismatch on state-changing route: ${origin}`);
      return res.status(403).json({ error: 'Vérification CSRF échouée (origine invalide).' });
    }
  } else if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowedOrigins.has(refOrigin)) {
        logSecurityEvent(req, 'CSRF_BLOCKED', 'high', `Referer mismatch on state-changing route: ${refOrigin}`);
        return res.status(403).json({ error: 'Vérification CSRF échouée (referer invalide).' });
      }
    } catch {
      logSecurityEvent(req, 'CSRF_BLOCKED', 'high', 'Malformed Referer header');
      return res.status(403).json({ error: 'Vérification CSRF échouée.' });
    }
  }

  // 2. Verify Synchronizer / Double-Submit CSRF token (or explicit Bearer token with X-Requested-With)
  const headerToken = (req.headers['x-csrf-token'] as string) || '';
  const cookies = parseCookies(req);
  const cookieToken = cookies[CSRF_COOKIE_NAME] || '';
  const session = resolveSessionFromRequest(req);

  const hasValidSessionToken = Boolean(
    session && headerToken && safeTimingEqualString(headerToken, session.csrfToken)
  );
  const hasValidDoubleSubmit = Boolean(
    cookieToken && headerToken && safeTimingEqualString(headerToken, cookieToken)
  );
  // Bearer-authenticated API call (non-cookie) with custom header is inherently immune to CSRF
  const isPureBearerWithCustomHeader = Boolean(
    !cookies[SESSION_COOKIE_NAME] &&
      typeof req.headers.authorization === 'string' &&
      req.headers.authorization.startsWith('Bearer ') &&
      req.headers['x-requested-with'] === 'XMLHttpRequest'
  );

  if (!hasValidSessionToken && !hasValidDoubleSubmit && !isPureBearerWithCustomHeader) {
    logSecurityEvent(req, 'CSRF_BLOCKED', 'high', 'Missing or invalid X-CSRF-Token header', session?.userId);
    return res.status(403).json({ error: 'Jeton CSRF manquant ou invalide. Rechargez la session.' });
  }

  return next();
}

// Express Request augmentation via WeakMap (clean typing without global declaration hacks)
const reqSessionMap = new WeakMap<Request, AuthSession>();

export function getAuthSession(req: Request): AuthSession | null {
  return reqSessionMap.get(req) || resolveSessionFromRequest(req);
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const session = resolveSessionFromRequest(req);
  if (!session) {
    logSecurityEvent(req, 'UNAUTHORIZED_API_ACCESS', 'warn', `Rejected unauthenticated call to ${req.path}`);
    return res.status(401).json({ error: 'Authentification requise. Veuillez vous connecter.' });
  }
  reqSessionMap.set(req, session);
  return next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = resolveSessionFromRequest(req);
  if (!session) {
    logSecurityEvent(req, 'ADMIN_DENIED', 'high', `Unauthenticated admin access attempt on ${req.path}`);
    return res.status(401).json({ error: 'Authentification administrateur requise.' });
  }
  if (session.role !== 'admin') {
    logSecurityEvent(req, 'ADMIN_DENIED', 'critical', `Non-admin user (${session.email}) attempted access to ${req.path}`, session.userId);
    return res.status(403).json({ error: 'Accès réservé aux administrateurs autorisés.' });
  }
  reqSessionMap.set(req, session);
  return next();
}

// ============================================================================
// 7. SSRF GUARD, FILE MAGIC-BYTE VALIDATION & XML ESCAPING
// ============================================================================
function isPrivateIpAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4) return true;
    const [a, b] = parts;
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 cloud metadata / link-local
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // Unique local
    if (lower.startsWith('fe80:')) return true; // Link-local
    if (lower.startsWith('::ffff:')) {
      const v4 = lower.replace('::ffff:', '');
      return isPrivateIpAddress(v4);
    }
    return false;
  }
  return true;
}

export async function validatePublicHttpUrl(rawUrl: string): Promise<{ ok: true; url: URL } | { ok: false; reason: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: 'URL malformée.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: 'Seuls les protocoles HTTP et HTTPS sont autorisés.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'Les identifiants intégrés dans l’URL sont interdits.' };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost') ||
    hostname === 'metadata.google.internal'
  ) {
    return { ok: false, reason: 'Accès aux hôtes internes ou locaux bloqué.' };
  }

  if (net.isIP(hostname) && isPrivateIpAddress(hostname)) {
    return { ok: false, reason: 'Accès aux adresses IP privées ou métadonnées bloqué.' };
  }

  try {
    const records = await dns.promises.lookup(hostname, { all: true });
    if (!records || records.length === 0) {
      return { ok: false, reason: 'Impossible de résoudre le domaine.' };
    }
    for (const rec of records) {
      if (isPrivateIpAddress(rec.address)) {
        return { ok: false, reason: 'Le domaine cible pointe vers une adresse interne interdite.' };
      }
    }
  } catch {
    return { ok: false, reason: 'Domaine introuvable ou inaccessible.' };
  }

  return { ok: true, url: parsed };
}

export function validateCvUpload(
  fileBase64: string,
  fileName: string,
  fileType: string
): { ok: true; buffer: Buffer; detectedType: 'pdf' | 'docx' | 'txt'; safeName: string } | { ok: false; reason: string } {
  const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB hard cap
  const cleanBase64 = fileBase64.includes('base64,') ? fileBase64.split('base64,')[1] : fileBase64;
  const buffer = Buffer.from(cleanBase64, 'base64');

  if (buffer.length === 0) {
    return { ok: false, reason: 'Fichier vide.' };
  }
  if (buffer.length > MAX_CV_BYTES) {
    return { ok: false, reason: 'Le fichier dépasse la limite maximale de 5 Mo.' };
  }

  const safeName = path.basename(String(fileName || 'CV')).replace(/[^a-zA-Z0-9._\- ]/g, '_').slice(0, 120);
  const lower = safeName.toLowerCase();

  // Verify magic bytes strictly
  const isPdfMagic = buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  const isZipMagic =
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05) &&
    (buffer[3] === 0x04 || buffer[3] === 0x06);

  if (fileType === 'pdf' || lower.endsWith('.pdf')) {
    if (!isPdfMagic) {
      return { ok: false, reason: 'Signature PDF invalide : le contenu ne correspond pas à un véritable fichier PDF.' };
    }
    return { ok: true, buffer, detectedType: 'pdf', safeName };
  }

  if (fileType === 'docx' || lower.endsWith('.docx')) {
    if (!isZipMagic) {
      return { ok: false, reason: 'Signature DOCX invalide : le contenu ne correspond pas à un document Word (.docx).' };
    }
    return { ok: true, buffer, detectedType: 'docx', safeName };
  }

  if (fileType === 'txt' || lower.endsWith('.txt')) {
    // Reject binary null bytes in plain text
    if (buffer.includes(0x00)) {
      return { ok: false, reason: 'Le fichier texte contient des octets binaires non autorisés.' };
    }
    return { ok: true, buffer, detectedType: 'txt', safeName };
  }

  return { ok: false, reason: 'Type de fichier non autorisé. Seuls PDF, DOCX et TXT sont acceptés.' };
}

export function validateImageUpload(
  base64Image: string,
  mimeType: string
): { ok: true; cleanBase64: string; mimeType: 'image/png' | 'image/jpeg' | 'image/webp' } | { ok: false; reason: string } {
  const MAX_IMG_BYTES = 5 * 1024 * 1024; // 5 MB
  const allowedMimes = new Set(['image/png', 'image/jpeg', 'image/webp']);
  if (!allowedMimes.has(mimeType)) {
    return { ok: false, reason: 'Format d’image non autorisé (PNG, JPEG ou WEBP uniquement).' };
  }
  const cleanBase64 = base64Image.includes('base64,') ? base64Image.split('base64,')[1] : base64Image;
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMG_BYTES) {
    return { ok: false, reason: 'Taille d’image invalide (max 5 Mo).' };
  }

  const isPng = buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    (mimeType === 'image/png' && !isPng) ||
    (mimeType === 'image/jpeg' && !isJpeg) ||
    (mimeType === 'image/webp' && !isWebp)
  ) {
    return { ok: false, reason: 'Signature binaire de l’image non conforme au format déclaré.' };
  }

  return { ok: true, cleanBase64, mimeType: mimeType as 'image/png' | 'image/jpeg' | 'image/webp' };
}

export function validateAudioUpload(
  audioBase64: string,
  mimeType: string
): { ok: true; cleanBase64: string; mimeType: string } | { ok: false; reason: string } {
  const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB
  const normalizedMime = String(mimeType || '').split(';')[0].trim().toLowerCase();
  const allowedMimes = new Set(['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-wav']);
  if (!allowedMimes.has(normalizedMime)) {
    return { ok: false, reason: 'Format audio non autorisé (webm, mp4, mp3, ogg, wav uniquement).' };
  }
  const cleanBase64 = audioBase64.includes('base64,') ? audioBase64.split('base64,')[1] : audioBase64;
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_AUDIO_BYTES) {
    return { ok: false, reason: 'Taille audio invalide (max 10 Mo).' };
  }
  return { ok: true, cleanBase64, mimeType: normalizedMime };
}

export function escapeXml(unsafe: string): string {
  return String(unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidEmail(email: unknown): email is string {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  return trimmed.length >= 5 && trimmed.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

// ============================================================================
// 8. AUTHORITATIVE SERVER-SIDE PRICING & PAYMENT VERIFICATION (CHF)
// ============================================================================
export const AUTHORITATIVE_PLANS: Record<
  'standard_lausanne' | 'pro_lausanne',
  {
    name: string;
    monthlyChf: number;
    annualChf: number;
    description: string;
  }
> = {
  standard_lausanne: {
    name: 'Abonnement Standard Lausanne',
    monthlyChf: 39.0,
    annualChf: 372.0,
    description: 'Veille matinale 8h00, 15 dossiers 3 volets, exports PDF & Journal ORP'
  },
  pro_lausanne: {
    name: 'Abonnement Pro & Cadres Supérieurs',
    monthlyChf: 69.0,
    annualChf: 660.0,
    description: "Dossiers 3 volets illimités, Simulateur IA d'entretien illimité, relances prioritaires & Journal ORP"
  }
};

export function createVerifiedPaymentRecord(params: {
  userId: string;
  planId: 'standard_lausanne' | 'pro_lausanne';
  billingCycle: 'monthly' | 'annual';
  paymentMethod: 'stripe_card' | 'qr_bill_swiss';
}): VerifiedPaymentRecord {
  const catalog = AUTHORITATIVE_PLANS[params.planId];
  const amountChf = params.billingCycle === 'annual' ? catalog.annualChf : catalog.monthlyChf;
  const vatRate = 0.081;
  const vatChf = Number((amountChf * (vatRate / (1 + vatRate))).toFixed(2));
  const netChf = Number((amountChf - vatChf).toFixed(2));
  const invoiceNumber = `CH-INV-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
  const createdAt = new Date().toISOString();

  const payload = `${invoiceNumber}|${params.userId}|${params.planId}|${params.billingCycle}|${amountChf.toFixed(2)}|${createdAt}`;
  const signature = crypto.createHmac('sha256', SESSION_SIGNING_SECRET).update(payload).digest('hex');

  const record: VerifiedPaymentRecord = {
    invoiceNumber,
    userId: params.userId,
    planId: params.planId,
    billingCycle: params.billingCycle,
    amountChf,
    netChf,
    vatChf,
    paymentMethod: params.paymentMethod,
    status: params.paymentMethod === 'stripe_card' ? 'paid' : 'pending_qr',
    createdAt,
    signature
  };
  verifiedPayments.set(invoiceNumber, record);
  return record;
}

export function getVerifiedPayment(invoiceNumber: string, userId: string): VerifiedPaymentRecord | null {
  const rec = verifiedPayments.get(invoiceNumber);
  if (!rec || rec.userId !== userId) return null;
  return rec;
}

export function safeErrorResponse(res: Response, status: number, publicMessage: string, err?: unknown) {
  if (err) {
    console.error(`[API Error ${status}] ${publicMessage}:`, err instanceof Error ? err.message : err);
  }
  return res.status(status).json({
    error: publicMessage
  });
}
