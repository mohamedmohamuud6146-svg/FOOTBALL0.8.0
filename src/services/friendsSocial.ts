export interface FriendEntry {
  friendCode: string;
  name: string;
  clubName: string;
  teamOvr: number;
  winsAgainst: number;
  drawsAgainst: number;
  lossesAgainst: number;
  addedAt: number;
  lastPlayedAt?: number;
}

export interface SocialProfile {
  myFriendCode: string;
  displayName: string;
  clubName: string;
  friends: FriendEntry[];
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FRIEND_CODE_RE = /^CF-[A-Z0-9]{6}$/;

export function normalizeFriendCode(code: string): string {
  const stripped = String(code || '')
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (stripped.startsWith('CF') && stripped.length >= 8) {
    return `CF-${stripped.slice(2, 8)}`;
  }
  if (stripped.length >= 6) {
    return `CF-${stripped.slice(0, 6)}`;
  }
  return '';
}

export function isValidFriendCodeFormat(code: string): boolean {
  return FRIEND_CODE_RE.test(normalizeFriendCode(code));
}

export function deriveFriendCodeFromUid(uid: string): string {
  const raw = String(uid || 'guest');
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  let out = 'CF-';
  for (let i = 0; i < 6; i++) {
    const mix = i % 2 === 0 ? h1 : h2;
    out += CODE_CHARS[mix % CODE_CHARS.length];
    h1 = ((h1 >>> 5) ^ Math.imul(h1 + 17, 0x27d4eb2d)) >>> 0;
    h2 = ((h2 >>> 7) ^ Math.imul(h2 + 31, 0x165667b1)) >>> 0;
  }
  return out;
}

export function buildChallengeInviteUrl(roomCode: string, origin?: string): string {
  const cleaned = String(roomCode || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);
  const base =
    origin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://propitch.app');
  return cleaned ? `${base}/?room=${cleaned}` : base;
}
