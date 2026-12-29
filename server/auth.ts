import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { StaffAuthState, StaffMember } from '../src/types/domain.ts';

interface AuthSecretsFile {
  owner_email: string;
  password_hashes: Record<string, string>; // email -> "salt:scryptHex"
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const AUTH_PATH = path.resolve(DATA_DIR, 'auth-secrets.json');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface ActiveSession {
  token: string;
  staff: StaffMember;
  expiresAtMs: number;
}

const sessions = new Map<string, ActiveSession>();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function readSecrets(): AuthSecretsFile {
  try {
    if (fs.existsSync(AUTH_PATH)) {
      return JSON.parse(fs.readFileSync(AUTH_PATH, 'utf8')) as AuthSecretsFile;
    }
  } catch {
    // Treat as uninitialized
  }
  return { owner_email: '', password_hashes: {} };
}

function writeSecrets(data: AuthSecretsFile): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${AUTH_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, AUTH_PATH);
}

export function isEnvPasswordConfigured(): boolean {
  return Boolean(process.env.STAFF_INITIAL_PASSWORD && process.env.STAFF_INITIAL_PASSWORD.trim().length > 0);
}

export function needsFirstRunSetup(): boolean {
  if (isEnvPasswordConfigured()) return false;
  const secrets = readSecrets();
  return Object.keys(secrets.password_hashes).length === 0;
}

export function claimOwnerPassword(email: string, password: string): boolean {
  if (!needsFirstRunSetup()) {
    return false;
  }
  const normalized = email.trim().toLowerCase();
  const secrets: AuthSecretsFile = {
    owner_email: normalized,
    password_hashes: {
      [normalized]: hashPassword(password),
    },
  };
  writeSecrets(secrets);
  return true;
}

export function verifyStaffCredentials(email: string, password: string, staffList: StaffMember[]): StaffMember | null {
  const normalized = email.trim().toLowerCase();
  const member = staffList.find((s) => s.email.toLowerCase() === normalized && s.active);
  if (!member) return null;

  // Environment variable passcode always overrides stored fallback hash when configured
  const envPass = process.env.STAFF_INITIAL_PASSWORD?.trim();
  if (envPass) {
    const actualBuf = Buffer.from(password, 'utf8');
    const expectedBuf = Buffer.from(envPass, 'utf8');
    if (actualBuf.length === expectedBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf)) {
      return member;
    }
  }

  const secrets = readSecrets();
  const storedHash = secrets.password_hashes[normalized];
  if (storedHash && verifyPassword(password, storedHash)) {
    return member;
  }

  return null;
}

export function createStaffSession(staff: StaffMember): StaffAuthState {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAtMs = Date.now() + SESSION_TTL_MS;
  sessions.set(token, { token, staff, expiresAtMs });
  return {
    token,
    staff,
    expires_at: new Date(expiresAtMs).toISOString(),
  };
}

export function getStaffSession(authHeader?: string): StaffMember | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAtMs) {
    sessions.delete(token);
    return null;
  }
  return session.staff;
}

export function revokeStaffSession(authHeader?: string): void {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return;
  const token = authHeader.slice(7).trim();
  if (token) sessions.delete(token);
}

export function setStaffPasswordHash(email: string, password: string): void {
  const normalized = email.trim().toLowerCase();
  const secrets = readSecrets();
  secrets.password_hashes[normalized] = hashPassword(password);
  writeSecrets(secrets);
}
