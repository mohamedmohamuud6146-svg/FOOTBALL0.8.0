import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildFriendRequestId,
  buildFriendshipId,
  isPresenceActive,
  sortUidPair,
} from '../services/friendsCloud';
import {
  buildChallengeInviteUrl,
  deriveFriendCodeFromUid,
  isValidFriendCodeFormat,
  normalizeFriendCode,
} from '../services/friendsSocial';

describe('Real Cloud Friends System & Security Rules Coverage', () => {
  it('derives deterministic valid CF-XXXXXX friend codes per UID', () => {
    const codeA1 = deriveFriendCodeFromUid('firebase_uid_alpha_123');
    const codeA2 = deriveFriendCodeFromUid('firebase_uid_alpha_123');
    const codeB = deriveFriendCodeFromUid('firebase_uid_beta_456');

    expect(codeA1).toMatch(/^CF-[A-Z0-9]{6}$/);
    expect(codeA1).toBe(codeA2);
    expect(codeB).toMatch(/^CF-[A-Z0-9]{6}$/);
    expect(codeB).not.toBe(codeA1);
  });

  it('normalizes raw user-typed codes including Arabic numerals and validates format', () => {
    expect(normalizeFriendCode('cf-ab12cd')).toBe('CF-AB12CD');
    expect(normalizeFriendCode('ab12cd')).toBe('CF-AB12CD');
    expect(normalizeFriendCode('CF-٧٨٩١٢٣')).toBe('CF-789123');
    expect(isValidFriendCodeFormat('cf-7k9m2p')).toBe(true);
    expect(isValidFriendCodeFormat('12')).toBe(false);
    expect(buildChallengeInviteUrl('ROOM99', 'https://example.app')).toBe('https://example.app/?room=ROOM99');
  });

  it('generates sorted deterministic friendship & friend-request IDs and checks presence TTL', () => {
    expect(sortUidPair('user_z', 'user_a')).toEqual(['user_a', 'user_z']);
    expect(buildFriendshipId('user_z', 'user_a')).toBe('user_a_user_z');
    expect(buildFriendshipId('user_a', 'user_z')).toBe('user_a_user_z');
    expect(buildFriendRequestId('sender_1', 'receiver_2')).toBe('sender_1_receiver_2');

    const now = 1_700_000_000_000;
    expect(isPresenceActive({ onlineStatus: 'ONLINE', lastSeenMs: now - 30_000 }, now)).toBe(true);
    expect(isPresenceActive({ onlineStatus: 'IN_LOBBY', lastSeenMs: now - 60_000 }, now)).toBe(true);
    expect(isPresenceActive({ onlineStatus: 'OFFLINE', lastSeenMs: now - 1_000 }, now)).toBe(false);
    expect(isPresenceActive({ onlineStatus: 'ONLINE', lastSeenMs: now - 10 * 60_000 }, now)).toBe(false);
  });

  it('defines strict Firestore rules & blueprint collections for Friends, Requests, and Live Invites', () => {
    const root = process.cwd();
    const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
    const blueprint = JSON.parse(fs.readFileSync(path.join(root, 'firebase-blueprint.json'), 'utf8')) as {
      firestore: Record<string, unknown>;
    };

    expect(Object.keys(blueprint.firestore)).toContain('/friendRequests/{requestId}');
    expect(Object.keys(blueprint.firestore)).toContain('/friendships/{friendshipId}');
    expect(Object.keys(blueprint.firestore)).toContain('/friendInvites/{inviteId}');

    expect(rules).toContain('match /friendRequests/{requestId}');
    expect(rules).toContain('match /friendships/{friendshipId}');
    expect(rules).toContain('match /friendInvites/{inviteId}');
    expect(rules).toContain('isValidFriendRequest(');
    expect(rules).toContain('isValidFriendship(');
    expect(rules).toContain('isValidFriendInvite(');
    expect(rules).toContain('getAfter(/databases/$(database)/documents/friendRequests/');
  });

  it('removes fake local-only friend CRUD and fake +Win UI button', () => {
    const root = process.cwd();
    const uiSrc = fs.readFileSync(path.join(root, 'src/components/MultiplayerScreen.tsx'), 'utf8');
    const socialSrc = fs.readFileSync(path.join(root, 'src/services/friendsSocial.ts'), 'utf8');

    expect(uiSrc).not.toContain('+ فوز');
    expect(uiSrc).not.toContain('+ Win');
    expect(socialSrc).not.toContain('propitch_friends_social_v1');
  });
});
