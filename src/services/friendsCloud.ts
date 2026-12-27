import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { resolveActiveHomeKit } from '../data/clubIdentity';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { MatchMode, SaveData, WeatherMode } from '../types/game';
import { computeTeamOvr, sanitizeShortLabel } from './cloudSync';
import {
  deriveFriendCodeFromUid,
  isValidFriendCodeFormat,
  normalizeFriendCode,
} from './friendsSocial';

export type PresenceStatus = 'OFFLINE' | 'ONLINE' | 'IN_LOBBY' | 'IN_MATCH';

export interface CloudPlayerProfile {
  uid: string;
  displayName: string;
  clubName: string;
  teamOvr: number;
  matchesPlayed: number;
  wins: number;
  goalsScored: number;
  friendCode: string;
  onlineStatus: PresenceStatus;
  activeRoomCode: string;
  lastSeenMs: number;
}

export interface CloudFriendRequest {
  id: string;
  fromUid: string;
  toUid: string;
  participantUids: [string, string];
  fromFriendCode: string;
  fromName: string;
  fromClub: string;
  fromOvr: number;
  toFriendCode: string;
  toName: string;
  toClub: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CloudFriendship {
  id: string;
  friendUid: string;
  uidA: string;
  uidB: string;
  winsAgainst: number;
  drawsAgainst: number;
  lossesAgainst: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CloudFriendInvite {
  id: string;
  fromUid: string;
  toUid: string;
  participantUids: [string, string];
  fromName: string;
  fromClub: string;
  roomCode: string;
  mode: MatchMode;
  weather: WeatherMode;
  stadiumId: string;
  matchMinutes: number;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  createdAtMs: number;
  updatedAtMs: number;
}

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;
const STALE_INVITE_MS = 15 * 60 * 1000;
const PRESENCE_TTL_MS = 4 * 60 * 1000;

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof (val as { toMillis?: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function parseOnlineStatus(val: unknown): PresenceStatus {
  if (val === 'ONLINE' || val === 'IN_LOBBY' || val === 'IN_MATCH' || val === 'OFFLINE') {
    return val;
  }
  return 'OFFLINE';
}

export function isPresenceActive(profile: Pick<CloudPlayerProfile, 'onlineStatus' | 'lastSeenMs'>, nowMs = Date.now()): boolean {
  if (profile.onlineStatus === 'OFFLINE') return false;
  if (!profile.lastSeenMs) return true;
  return nowMs - profile.lastSeenMs <= PRESENCE_TTL_MS;
}

export function sortUidPair(uid1: string, uid2: string): [string, string] {
  return uid1 < uid2 ? [uid1, uid2] : [uid2, uid1];
}

export function buildFriendshipId(uid1: string, uid2: string): string {
  const [a, b] = sortUidPair(uid1, uid2);
  return `${a}_${b}`;
}

export function buildFriendRequestId(fromUid: string, toUid: string): string {
  return `${fromUid}_${toUid}`;
}

function mapUserDoc(uid: string, raw: Record<string, unknown>): CloudPlayerProfile {
  const friendCode =
    typeof raw.friendCode === 'string' && isValidFriendCodeFormat(raw.friendCode)
      ? raw.friendCode
      : deriveFriendCodeFromUid(uid);
  return {
    uid: typeof raw.uid === 'string' && VALID_ID_RE.test(raw.uid) ? raw.uid : uid,
    displayName: sanitizeShortLabel(String(raw.displayName ?? ''), 'Manager', 48),
    clubName: sanitizeShortLabel(String(raw.clubName ?? ''), 'Pro Pitch FC', 48),
    teamOvr: Math.max(1, Math.min(120, Math.round(Number(raw.teamOvr) || 75))),
    matchesPlayed: Math.max(0, Math.floor(Number(raw.matchesPlayed) || 0)),
    wins: Math.max(0, Math.floor(Number(raw.wins) || 0)),
    goalsScored: Math.max(0, Math.floor(Number(raw.goalsScored) || 0)),
    friendCode,
    onlineStatus: parseOnlineStatus(raw.onlineStatus),
    activeRoomCode: typeof raw.activeRoomCode === 'string' ? raw.activeRoomCode.slice(0, 10) : '',
    lastSeenMs: toMs(raw.lastSeenAt ?? raw.updatedAt),
  };
}

export async function ensurePublicProfile(
  uid: string,
  displayName: string,
  save: SaveData,
  onlineStatus: PresenceStatus = 'ONLINE',
  activeRoomCode = '',
): Promise<CloudPlayerProfile> {
  if (!VALID_ID_RE.test(uid)) {
    throw new Error('Invalid user UID format');
  }
  const activeKit = resolveActiveHomeKit(save);
  const cleanDisplay = sanitizeShortLabel(displayName, 'Manager', 48);
  const cleanClub = sanitizeShortLabel(activeKit.name, 'Pro Pitch FC', 48);
  const teamOvr = computeTeamOvr(save);
  const safeMatches = Math.max(0, Math.min(1_000_000, Math.floor(save.matchesPlayed || 0)));
  const safeWins = Math.max(0, Math.min(safeMatches, Math.floor(save.wins || 0)));
  const safeGoals = Math.max(0, Math.min(10_000_000, Math.floor(save.goalsScored || 0)));
  const safeRoom = String(activeRoomCode || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);

  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userRef);
    const derivedCode = deriveFriendCodeFromUid(uid);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid,
        displayName: cleanDisplay,
        clubName: cleanClub,
        teamOvr,
        matchesPlayed: safeMatches,
        wins: safeWins,
        goalsScored: safeGoals,
        friendCode: derivedCode,
        onlineStatus,
        activeRoomCode: safeRoom,
        lastSeenAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        uid,
        displayName: cleanDisplay,
        clubName: cleanClub,
        teamOvr,
        matchesPlayed: safeMatches,
        wins: safeWins,
        goalsScored: safeGoals,
        friendCode: derivedCode,
        onlineStatus,
        activeRoomCode: safeRoom,
        lastSeenMs: Date.now(),
      };
    }

    const existingData = snap.data() as Record<string, unknown>;
    const friendCode =
      typeof existingData.friendCode === 'string' && isValidFriendCodeFormat(existingData.friendCode)
        ? existingData.friendCode
        : derivedCode;

    await updateDoc(userRef, {
      displayName: cleanDisplay,
      clubName: cleanClub,
      teamOvr,
      matchesPlayed: safeMatches,
      wins: safeWins,
      goalsScored: safeGoals,
      friendCode,
      onlineStatus,
      activeRoomCode: safeRoom,
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid,
      displayName: cleanDisplay,
      clubName: cleanClub,
      teamOvr,
      matchesPlayed: safeMatches,
      wins: safeWins,
      goalsScored: safeGoals,
      friendCode,
      onlineStatus,
      activeRoomCode: safeRoom,
      lastSeenMs: Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export async function updateMyPresence(
  uid: string,
  onlineStatus: PresenceStatus,
  activeRoomCode = '',
): Promise<void> {
  if (!VALID_ID_RE.test(uid)) return;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const safeRoom = String(activeRoomCode || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) return;
    const raw = snap.data() as Record<string, unknown>;
    if (typeof raw.friendCode !== 'string' || !isValidFriendCodeFormat(raw.friendCode)) {
      return;
    }
    await updateDoc(userRef, {
      onlineStatus,
      activeRoomCode: safeRoom,
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }
}

export type LookupPlayerResult =
  | { ok: true; player: CloudPlayerProfile }
  | { ok: false; reason: 'INVALID_CODE' | 'SELF_CODE' | 'NOT_FOUND' };

export async function lookupPlayerByFriendCode(
  rawCode: string,
  myUid: string,
): Promise<LookupPlayerResult> {
  const code = normalizeFriendCode(rawCode);
  if (!isValidFriendCodeFormat(code)) {
    return { ok: false, reason: 'INVALID_CODE' };
  }
  if (code === deriveFriendCodeFromUid(myUid)) {
    return { ok: false, reason: 'SELF_CODE' };
  }

  try {
    const q = query(
      collection(db, 'users'),
      where('friendCode', '==', code),
      limit(1),
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return { ok: false, reason: 'NOT_FOUND' };
    }
    const d = snap.docs[0];
    const profile = mapUserDoc(d.id, d.data() as Record<string, unknown>);
    if (profile.uid === myUid) {
      return { ok: false, reason: 'SELF_CODE' };
    }
    return { ok: true, player: profile };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function sendFriendRequest(
  myProfile: CloudPlayerProfile,
  targetProfile: CloudPlayerProfile,
): Promise<{
  ok: boolean;
  reason?: 'SELF' | 'ALREADY_FRIENDS' | 'ALREADY_SENT' | 'AUTO_ACCEPTED';
}> {
  if (!VALID_ID_RE.test(myProfile.uid) || !VALID_ID_RE.test(targetProfile.uid)) {
    throw new Error('Invalid UID');
  }
  if (myProfile.uid === targetProfile.uid) {
    return { ok: false, reason: 'SELF' };
  }

  const friendshipId = buildFriendshipId(myProfile.uid, targetProfile.uid);
  try {
    const fsSnap = await getDoc(doc(db, 'friendships', friendshipId));
    if (fsSnap.exists()) {
      return { ok: false, reason: 'ALREADY_FRIENDS' };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `friendships/${friendshipId}`);
  }

  // Check if target already sent us a pending request; if so, accept it automatically
  const reverseReqId = buildFriendRequestId(targetProfile.uid, myProfile.uid);
  try {
    const revSnap = await getDoc(doc(db, 'friendRequests', reverseReqId));
    if (revSnap.exists()) {
      const revData = revSnap.data() as Record<string, unknown>;
      if (revData.status === 'PENDING') {
        await acceptFriendRequest({
          id: reverseReqId,
          fromUid: targetProfile.uid,
          toUid: myProfile.uid,
          participantUids: [targetProfile.uid, myProfile.uid],
          fromFriendCode: String(revData.fromFriendCode ?? targetProfile.friendCode),
          fromName: String(revData.fromName ?? targetProfile.displayName),
          fromClub: String(revData.fromClub ?? targetProfile.clubName),
          fromOvr: Number(revData.fromOvr ?? targetProfile.teamOvr),
          toFriendCode: String(revData.toFriendCode ?? myProfile.friendCode),
          toName: String(revData.toName ?? myProfile.displayName),
          toClub: String(revData.toClub ?? myProfile.clubName),
          status: 'PENDING',
          createdAtMs: toMs(revData.createdAt),
          updatedAtMs: toMs(revData.updatedAt),
        });
        return { ok: true, reason: 'AUTO_ACCEPTED' };
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `friendRequests/${reverseReqId}`);
  }

  const reqId = buildFriendRequestId(myProfile.uid, targetProfile.uid);
  const reqPath = `friendRequests/${reqId}`;
  const reqRef = doc(db, 'friendRequests', reqId);
  try {
    const existingSnap = await getDoc(reqRef);
    const payload = {
      fromUid: myProfile.uid,
      toUid: targetProfile.uid,
      participantUids: [myProfile.uid, targetProfile.uid],
      fromFriendCode: myProfile.friendCode,
      fromName: sanitizeShortLabel(myProfile.displayName, 'Manager', 48),
      fromClub: sanitizeShortLabel(myProfile.clubName, 'Pro Pitch FC', 48),
      fromOvr: Math.max(1, Math.min(120, Math.round(myProfile.teamOvr))),
      toFriendCode: targetProfile.friendCode,
      toName: sanitizeShortLabel(targetProfile.displayName, 'Manager', 48),
      toClub: sanitizeShortLabel(targetProfile.clubName, 'Club FC', 48),
      status: 'PENDING',
    };

    if (!existingSnap.exists()) {
      await setDoc(reqRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { ok: true };
    }

    const prevStatus = (existingSnap.data() as Record<string, unknown>).status;
    if (prevStatus === 'PENDING') {
      return { ok: false, reason: 'ALREADY_SENT' };
    }

    if (prevStatus === 'DECLINED') {
      await updateDoc(reqRef, {
        status: 'PENDING',
        fromName: payload.fromName,
        fromClub: payload.fromClub,
        fromOvr: payload.fromOvr,
        toName: payload.toName,
        toClub: payload.toClub,
        updatedAt: serverTimestamp(),
      });
      return { ok: true };
    }

    // Old ACCEPTED request without friendship (unfriended previously): recreate cleanly
    await deleteDoc(reqRef);
    await setDoc(reqRef, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, reqPath);
  }
}

export async function acceptFriendRequest(req: CloudFriendRequest): Promise<void> {
  const [uidA, uidB] = sortUidPair(req.fromUid, req.toUid);
  const friendshipId = `${uidA}_${uidB}`;
  const batch = writeBatch(db);
  batch.update(doc(db, 'friendRequests', req.id), {
    status: 'ACCEPTED',
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'friendships', friendshipId), {
    uidA,
    uidB,
    participantUids: [uidA, uidB],
    winsA: 0,
    winsB: 0,
    draws: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `friendships/${friendshipId}`);
  }
}

export async function declineFriendRequest(reqId: string): Promise<void> {
  const path = `friendRequests/${reqId}`;
  try {
    await updateDoc(doc(db, 'friendRequests', reqId), {
      status: 'DECLINED',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function cancelFriendRequest(reqId: string): Promise<void> {
  const path = `friendRequests/${reqId}`;
  try {
    await deleteDoc(doc(db, 'friendRequests', reqId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function removeFriendship(myUid: string, friendUid: string): Promise<void> {
  const friendshipId = buildFriendshipId(myUid, friendUid);
  const path = `friendships/${friendshipId}`;
  try {
    await deleteDoc(doc(db, 'friendships', friendshipId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeMyFriendRequests(
  myUid: string,
  onChange: (lists: { incoming: CloudFriendRequest[]; outgoing: CloudFriendRequest[] }) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'friendRequests'),
    where('participantUids', 'array-contains', myUid),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      const incoming: CloudFriendRequest[] = [];
      const outgoing: CloudFriendRequest[] = [];
      for (const d of snap.docs) {
        const raw = d.data() as Record<string, unknown>;
        if (raw.status !== 'PENDING') continue;
        const item: CloudFriendRequest = {
          id: d.id,
          fromUid: String(raw.fromUid ?? ''),
          toUid: String(raw.toUid ?? ''),
          participantUids: [String(raw.fromUid ?? ''), String(raw.toUid ?? '')],
          fromFriendCode: String(raw.fromFriendCode ?? ''),
          fromName: String(raw.fromName ?? 'Manager'),
          fromClub: String(raw.fromClub ?? 'Club FC'),
          fromOvr: Math.round(Number(raw.fromOvr) || 75),
          toFriendCode: String(raw.toFriendCode ?? ''),
          toName: String(raw.toName ?? 'Manager'),
          toClub: String(raw.toClub ?? 'Club FC'),
          status: 'PENDING',
          createdAtMs: toMs(raw.createdAt),
          updatedAtMs: toMs(raw.updatedAt),
        };
        if (item.toUid === myUid) incoming.push(item);
        else if (item.fromUid === myUid) outgoing.push(item);
      }
      incoming.sort((a, b) => b.createdAtMs - a.createdAtMs);
      outgoing.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onChange({ incoming, outgoing });
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'friendRequests');
    },
  );
}

export function subscribeMyFriendships(
  myUid: string,
  onChange: (friendships: CloudFriendship[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'friendships'),
    where('participantUids', 'array-contains', myUid),
    limit(64),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CloudFriendship[] = [];
      for (const d of snap.docs) {
        const raw = d.data() as Record<string, unknown>;
        const uidA = String(raw.uidA ?? '');
        const uidB = String(raw.uidB ?? '');
        if (!uidA || !uidB) continue;
        const iAmA = myUid === uidA;
        const winsA = Math.max(0, Math.floor(Number(raw.winsA) || 0));
        const winsB = Math.max(0, Math.floor(Number(raw.winsB) || 0));
        const draws = Math.max(0, Math.floor(Number(raw.draws) || 0));
        list.push({
          id: d.id,
          friendUid: iAmA ? uidB : uidA,
          uidA,
          uidB,
          winsAgainst: iAmA ? winsA : winsB,
          drawsAgainst: draws,
          lossesAgainst: iAmA ? winsB : winsA,
          createdAtMs: toMs(raw.createdAt),
          updatedAtMs: toMs(raw.updatedAt),
        });
      }
      list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onChange(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'friendships');
    },
  );
}

export function subscribeFriendProfiles(
  friendUids: string[],
  onChange: (profilesByUid: Record<string, CloudPlayerProfile>) => void,
): Unsubscribe {
  const unique = Array.from(new Set(friendUids.filter((u) => VALID_ID_RE.test(u)))).slice(0, 64);
  if (unique.length === 0) {
    onChange({});
    return () => {};
  }

  const chunkSize = 10;
  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += chunkSize) {
    chunks.push(unique.slice(i, i + chunkSize));
  }

  const merged: Record<string, CloudPlayerProfile> = {};
  const unsubs = chunks.map((chunk) => {
    const q = query(
      collection(db, 'users'),
      where('uid', 'in', chunk),
      limit(chunk.length),
    );
    return onSnapshot(
      q,
      (snap) => {
        for (const uid of chunk) {
          delete merged[uid];
        }
        for (const d of snap.docs) {
          const prof = mapUserDoc(d.id, d.data() as Record<string, unknown>);
          merged[prof.uid] = prof;
        }
        onChange({ ...merged });
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'users');
      },
    );
  });

  return () => {
    for (const u of unsubs) u();
  };
}

export async function sendRealMatchInvite(params: {
  fromUid: string;
  toUid: string;
  fromName: string;
  fromClub: string;
  roomCode: string;
  mode: MatchMode;
  weather: WeatherMode;
  stadiumId: string;
  matchMinutes: number;
}): Promise<string> {
  const cleanRoom = String(params.roomCode || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);
  if (!/^[A-Z0-9]{4,10}$/.test(cleanRoom)) {
    throw new Error('Invalid live room code');
  }

  const inviteId = `inv_${Date.now()}_${params.fromUid.slice(0, 10)}_${params.toUid.slice(0, 10)}`;
  const path = `friendInvites/${inviteId}`;
  try {
    await setDoc(doc(db, 'friendInvites', inviteId), {
      fromUid: params.fromUid,
      toUid: params.toUid,
      participantUids: [params.fromUid, params.toUid],
      fromName: sanitizeShortLabel(params.fromName, 'Manager', 48),
      fromClub: sanitizeShortLabel(params.fromClub, 'Pro Pitch FC', 48),
      roomCode: cleanRoom,
      mode: '11v11',
      weather: sanitizeShortLabel(params.weather, 'NIGHT', 16),
      stadiumId: sanitizeShortLabel(params.stadiumId || 'bernabeu', 'bernabeu', 48),
      matchMinutes: Math.max(1, Math.min(45, Math.round(params.matchMinutes || 4))),
      status: 'PENDING',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return inviteId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function respondToMatchInvite(
  inviteId: string,
  status: 'ACCEPTED' | 'DECLINED' | 'EXPIRED',
): Promise<void> {
  const path = `friendInvites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'friendInvites', inviteId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeIncomingInvites(
  myUid: string,
  onChange: (invites: CloudFriendInvite[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'friendInvites'),
    where('participantUids', 'array-contains', myUid),
    limit(30),
  );
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const pending: CloudFriendInvite[] = [];
      for (const d of snap.docs) {
        const raw = d.data() as Record<string, unknown>;
        if (raw.toUid !== myUid || raw.status !== 'PENDING') continue;
        const createdAtMs = toMs(raw.createdAt);
        if (now - createdAtMs > STALE_INVITE_MS) continue;
        pending.push({
          id: d.id,
          fromUid: String(raw.fromUid ?? ''),
          toUid: String(raw.toUid ?? ''),
          participantUids: [String(raw.fromUid ?? ''), String(raw.toUid ?? '')],
          fromName: String(raw.fromName ?? 'Friend'),
          fromClub: String(raw.fromClub ?? 'Club FC'),
          roomCode: String(raw.roomCode ?? ''),
          mode: '11v11',
          weather: (String(raw.weather ?? 'NIGHT') as WeatherMode),
          stadiumId: String(raw.stadiumId ?? 'bernabeu'),
          matchMinutes: Math.max(1, Math.min(45, Number(raw.matchMinutes) || 4)),
          status: 'PENDING',
          createdAtMs,
          updatedAtMs: toMs(raw.updatedAt),
        });
      }
      pending.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onChange(pending);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'friendInvites');
    },
  );
}

export async function recordRealFriendH2H(
  myUid: string,
  friendUid: string,
  myGoals: number,
  opponentGoals: number,
): Promise<void> {
  if (!VALID_ID_RE.test(myUid) || !VALID_ID_RE.test(friendUid) || myUid === friendUid) return;
  const friendshipId = buildFriendshipId(myUid, friendUid);
  const path = `friendships/${friendshipId}`;
  const ref = doc(db, 'friendships', friendshipId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const raw = snap.data() as Record<string, unknown>;
    const uidA = String(raw.uidA ?? '');
    const iAmA = myUid === uidA;

    const patch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (myGoals === opponentGoals) {
      patch.draws = increment(1);
    } else if (myGoals > opponentGoals) {
      patch[iAmA ? 'winsA' : 'winsB'] = increment(1);
    } else {
      patch[iAmA ? 'winsB' : 'winsA'] = increment(1);
    }
    await updateDoc(ref, patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
