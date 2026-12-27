import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Check,
  Cloud,
  Copy,
  Gamepad2,
  Loader2,
  Radio,
  Search,
  Send,
  Shield,
  Swords,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { resolveActiveHomeKit } from '../data/clubIdentity';
import { computeTeamOvr } from '../services/cloudSync';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  declineFriendRequest,
  ensurePublicProfile,
  isPresenceActive,
  lookupPlayerByFriendCode,
  removeFriendship,
  respondToMatchInvite,
  sendFriendRequest,
  sendRealMatchInvite,
  subscribeFriendProfiles,
  subscribeIncomingInvites,
  subscribeMyFriendRequests,
  subscribeMyFriendships,
  updateMyPresence,
  type CloudFriendInvite,
  type CloudFriendRequest,
  type CloudFriendship,
  type CloudPlayerProfile,
} from '../services/friendsCloud';
import { friendMatchClient } from '../services/friendMatchClient';
import { deriveFriendCodeFromUid } from '../services/friendsSocial';
import type { GameSettings, OnlineRoomInfo, SaveData } from '../types/game';
import { OnlineFriendLobby } from './OnlineFriendLobby';

export interface CloudAuthUserSummary {
  uid: string;
  displayName: string | null;
  email: string | null;
  emailVerified: boolean;
}

interface MultiplayerScreenProps {
  settings: GameSettings;
  save: SaveData;
  cloudUser?: CloudAuthUserSummary | null;
  cloudBusy?: boolean;
  initialTab?: 'LOBBY' | 'FRIENDS';
  initialRoomCode?: string;
  autoJoinRoomCode?: string;
  onCloudSignIn?: () => void;
  onStartLocalMP: () => void;
  onStartOnlineMatch: (role: 'HOST' | 'GUEST', room: OnlineRoomInfo) => void;
  onRoomChange?: (room: OnlineRoomInfo | null) => void;
  onBack: () => void;
}

export function MultiplayerScreen({
  settings,
  save,
  cloudUser = null,
  cloudBusy = false,
  initialTab = 'LOBBY',
  initialRoomCode = '',
  autoJoinRoomCode = '',
  onCloudSignIn,
  onStartLocalMP,
  onStartOnlineMatch,
  onRoomChange,
  onBack,
}: MultiplayerScreenProps) {
  const isAr = settings.language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const [tab, setTab] = useState<'LOBBY' | 'FRIENDS'>(initialTab);
  const [myProfile, setMyProfile] = useState<CloudPlayerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [searchingPlayer, setSearchingPlayer] = useState(false);
  const [foundPlayer, setFoundPlayer] = useState<CloudPlayerProfile | null>(null);
  const [sendingRequest, setSendingRequest] = useState(false);

  const [incomingReqs, setIncomingReqs] = useState<CloudFriendRequest[]>([]);
  const [outgoingReqs, setOutgoingReqs] = useState<CloudFriendRequest[]>([]);
  const [friendships, setFriendships] = useState<CloudFriendship[]>([]);
  const [friendProfiles, setFriendProfiles] = useState<Record<string, CloudPlayerProfile>>({});
  const [incomingInvites, setIncomingInvites] = useState<CloudFriendInvite[]>([]);

  const [challengingUid, setChallengingUid] = useState<string | null>(null);
  const [busyReqId, setBusyReqId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [inviteSeedCode, setInviteSeedCode] = useState(initialRoomCode);
  const [autoJoinCode, setAutoJoinCode] = useState(autoJoinRoomCode);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (autoJoinRoomCode) {
      setAutoJoinCode(autoJoinRoomCode);
      setInviteSeedCode(autoJoinRoomCode);
      setTab('LOBBY');
    }
  }, [autoJoinRoomCode]);

  const activeKit = useMemo(() => resolveActiveHomeKit(save), [save]);
  const myTeamOvr = useMemo(() => computeTeamOvr(save), [save]);
  const isVerified = Boolean(cloudUser?.uid && cloudUser.emailVerified);
  const fallbackCode = cloudUser?.uid ? deriveFriendCodeFromUid(cloudUser.uid) : '';

  const flash = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorBanner(msg);
      setNotice('');
      window.setTimeout(() => setErrorBanner((cur) => (cur === msg ? '' : cur)), 4200);
    } else {
      setNotice(msg);
      setErrorBanner('');
      window.setTimeout(() => setNotice((cur) => (cur === msg ? '' : cur)), 3600);
    }
  };

  // Bootstrap real Cloud Player Profile & real-time Firestore subscriptions
  useEffect(() => {
    if (!cloudUser?.uid || !cloudUser.emailVerified) {
      setMyProfile(null);
      setIncomingReqs([]);
      setOutgoingReqs([]);
      setFriendships([]);
      setFriendProfiles({});
      setIncomingInvites([]);
      return;
    }

    let cancelled = false;
    setProfileLoading(true);
    const activeRoom = friendMatchClient.getRoom()?.code ?? '';
    void ensurePublicProfile(
      cloudUser.uid,
      cloudUser.displayName ?? 'Manager',
      save,
      'IN_LOBBY',
      activeRoom,
    )
      .then((prof) => {
        if (!cancelled) setMyProfile(prof);
      })
      .catch(() => {
        if (!cancelled) {
          flash(
            isAr ? 'تعذر تحميل ملف الأصدقاء السحابي، تأكد من الاتصال' : 'Failed to sync cloud friends profile',
            true,
          );
        }
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });

    const unsubReqs = subscribeMyFriendRequests(cloudUser.uid, ({ incoming, outgoing }) => {
      if (cancelled) return;
      setIncomingReqs(incoming);
      setOutgoingReqs(outgoing);
    });
    const unsubFriends = subscribeMyFriendships(cloudUser.uid, (list) => {
      if (!cancelled) setFriendships(list);
    });
    const unsubInvites = subscribeIncomingInvites(cloudUser.uid, (list) => {
      if (!cancelled) setIncomingInvites(list);
    });

    return () => {
      cancelled = true;
      unsubReqs();
      unsubFriends();
      unsubInvites();
    };
  }, [cloudUser?.uid, cloudUser?.emailVerified, cloudUser?.displayName]);

  // Subscribe to live presence & club summary for every mutual friend UID
  const friendUidListKey = useMemo(
    () => friendships.map((f) => f.friendUid).sort().join(','),
    [friendships],
  );

  useEffect(() => {
    if (!isVerified || !friendUidListKey) {
      setFriendProfiles({});
      return;
    }
    const uids = friendUidListKey.split(',').filter(Boolean);
    return subscribeFriendProfiles(uids, (map) => {
      setFriendProfiles(map);
    });
  }, [isVerified, friendUidListKey]);

  const handleCopyMyCode = async () => {
    const code = myProfile?.friendCode ?? fallbackCode;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      flash(code);
    }
  };

  const handleSearchPlayer = async () => {
    if (!cloudUser?.uid || !cloudUser.emailVerified) return;
    setFoundPlayer(null);
    setSearchingPlayer(true);
    try {
      const res = await lookupPlayerByFriendCode(friendCodeInput, cloudUser.uid);
      if (!res.ok) {
        const msgMap = {
          INVALID_CODE: isAr ? 'صيغة الكود غير صحيحة (مثال: CF-7K9M2P)' : 'Invalid code format (e.g. CF-7K9M2P)',
          SELF_CODE: isAr ? 'هذا كودك الشخصي! ابحث بكود صديقك' : 'That is your own code — enter your friend’s code',
          NOT_FOUND: isAr
            ? 'لا يوجد حساب مسجّل بهذا الكود بعد. تأكد من الكود أو أن صديقك سجل دخوله بجوجل.'
            : 'No verified player found with that Friend Code yet.',
        };
        flash(msgMap[res.reason], true);
        return;
      }
      setFoundPlayer(res.player);
    } catch {
      flash(isAr ? 'حدث خطأ أثناء البحث عن اللاعب' : 'Error searching player', true);
    } finally {
      setSearchingPlayer(false);
    }
  };

  const handleSendFriendRequest = async (target: CloudPlayerProfile) => {
    if (!myProfile) return;
    setSendingRequest(true);
    try {
      const res = await sendFriendRequest(myProfile, target);
      if (!res.ok) {
        const map: Record<'SELF' | 'ALREADY_FRIENDS' | 'ALREADY_SENT', string> = {
          SELF: isAr ? 'لا يمكنك إضافة نفسك' : 'Cannot add yourself',
          ALREADY_FRIENDS: isAr ? 'أنتما أصدقاء بالفعل' : 'You are already friends',
          ALREADY_SENT: isAr ? 'تم إرسال طلب صداقة مسبقاً وبانتظار القبول' : 'Friend request already pending',
        };
        const reason = res.reason === 'SELF' || res.reason === 'ALREADY_FRIENDS' ? res.reason : 'ALREADY_SENT';
        flash(map[reason], true);
        return;
      }
      setFoundPlayer(null);
      setFriendCodeInput('');
      if (res.reason === 'AUTO_ACCEPTED') {
        flash(isAr ? 'كان لديك طلب وارد من هذا اللاعب — تم قبول الصداقة فوراً!' : 'Incoming request matched — now friends!');
      } else {
        flash(isAr ? `تم إرسال طلب صداقة حقيقي إلى ${target.displayName}` : `Friend request sent to ${target.displayName}`);
      }
    } catch {
      flash(isAr ? 'تعذر إرسال طلب الصداقة' : 'Could not send friend request', true);
    } finally {
      setSendingRequest(false);
    }
  };

  const handleAcceptRequest = async (req: CloudFriendRequest) => {
    setBusyReqId(req.id);
    try {
      await acceptFriendRequest(req);
      flash(isAr ? `أصبح ${req.fromName} صديقك الآن` : `${req.fromName} is now your friend`);
    } catch {
      flash(isAr ? 'تعذر قبول الطلب' : 'Failed to accept request', true);
    } finally {
      setBusyReqId(null);
    }
  };

  const handleDeclineRequest = async (reqId: string) => {
    setBusyReqId(reqId);
    try {
      await declineFriendRequest(reqId);
    } finally {
      setBusyReqId(null);
    }
  };

  const handleCancelOutgoing = async (reqId: string) => {
    setBusyReqId(reqId);
    try {
      await cancelFriendRequest(reqId);
    } finally {
      setBusyReqId(null);
    }
  };

  const handleRemoveFriend = async (friendUid: string) => {
    if (!cloudUser?.uid) return;
    setBusyReqId(friendUid);
    try {
      await removeFriendship(cloudUser.uid, friendUid);
      flash(isAr ? 'تمت إزالة الصديق' : 'Friend removed');
    } finally {
      setBusyReqId(null);
    }
  };

  const handleAcceptLiveInvite = async (inv: CloudFriendInvite) => {
    setBusyReqId(inv.id);
    try {
      await respondToMatchInvite(inv.id, 'ACCEPTED');
      setInviteSeedCode(inv.roomCode);
      setAutoJoinCode(inv.roomCode);
      setTab('LOBBY');
      if (cloudUser?.uid) {
        void updateMyPresence(cloudUser.uid, 'IN_LOBBY', inv.roomCode).catch(() => undefined);
      }
      flash(isAr ? `جاري الدخول لغرفة ${inv.fromName} (${inv.roomCode})...` : `Joining ${inv.fromName}'s room (${inv.roomCode})...`);
    } catch {
      flash(isAr ? 'تعذر قبول الدعوة' : 'Could not accept match invite', true);
    } finally {
      setBusyReqId(null);
    }
  };

  const handleDeclineLiveInvite = async (invId: string) => {
    setBusyReqId(invId);
    try {
      await respondToMatchInvite(invId, 'DECLINED');
    } finally {
      setBusyReqId(null);
    }
  };

  const handleJoinFriendActiveRoom = (roomCode: string) => {
    setInviteSeedCode(roomCode);
    setAutoJoinCode(roomCode);
    setTab('LOBBY');
  };

  // Real Challenge Flow: creates a real WebSocket room FIRST, then sends a Firestore FriendInvite with the live roomCode
  const handleChallengeFriendReal = async (friendUid: string, friendProf?: CloudPlayerProfile) => {
    if (!cloudUser?.uid || !myProfile) return;
    setChallengingUid(friendUid);
    setErrorBanner('');

    try {
      const room = await new Promise<OnlineRoomInfo>((resolve, reject) => {
        let settled = false;
        const timeout = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          unsubJoin();
          unsubErr();
          reject(new Error('ROOM_CREATE_TIMEOUT'));
        }, 7000);

        const unsubJoin = friendMatchClient.on('roomJoined', (_role, _pid, info) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          unsubJoin();
          unsubErr();
          resolve(info);
        });

        const unsubErr = friendMatchClient.on('roomError', (_code, message) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          unsubJoin();
          unsubErr();
          reject(new Error(message));
        });

        friendMatchClient.connect();
        friendMatchClient.createRoom({
          playerName: myProfile.displayName,
          playerUid: cloudUser.uid,
          teamId: settings.homeTeamId ?? 'team_real_madrid',
          mode: settings.mode,
          weather: settings.weather,
          stadiumId: settings.stadiumId ?? 'bernabeu',
          matchMinutes: settings.matchMinutes,
          isPublic: false,
        });
      });

      await sendRealMatchInvite({
        fromUid: cloudUser.uid,
        toUid: friendUid,
        fromName: myProfile.displayName,
        fromClub: myProfile.clubName,
        roomCode: room.code,
        mode: room.mode,
        weather: room.weather,
        stadiumId: room.stadiumId,
        matchMinutes: room.matchMinutes,
      });

      void updateMyPresence(cloudUser.uid, 'IN_LOBBY', room.code).catch(() => undefined);
      setInviteSeedCode(room.code);
      onRoomChange?.(room);
      setTab('LOBBY');
      flash(
        isAr
          ? `تم إنشاء الغرفة ${room.code} وإرسال دعوة فورية إلى ${friendProf?.displayName ?? 'صديقك'}`
          : `Room ${room.code} created & live invite sent to ${friendProf?.displayName ?? 'your friend'}`,
      );
    } catch {
      flash(
        isAr
          ? 'تعذر إنشاء غرفة التحدي على الخادم، حاول مجدداً'
          : 'Could not create live challenge room — please retry',
        true,
      );
    } finally {
      setChallengingUid(null);
    }
  };

  const pendingBadgeCount = incomingReqs.length + incomingInvites.length;

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col text-slate-100"
      style={{
        background:
          'radial-gradient(ellipse at 20% 0%, rgba(16, 185, 129, 0.22) 0%, transparent 48%), linear-gradient(180deg, #0a164b 0%, #060d2d 60%, #04081c 100%)',
      }}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/15 bg-[#081240] safe-pad-x safe-pad-t shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 text-xs font-bold border border-white/20 rounded-xl hover:bg-white/10 cursor-pointer whitespace-nowrap"
          >
            <BackIcon className="w-4 h-4" />
            <span>{isAr ? 'الرئيسية' : 'Back'}</span>
          </button>
          <h2 className="text-base sm:text-xl font-extrabold flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            <span>{isAr ? 'الأصدقاء واللعب الجماعي' : 'Friends & Multiplayer'}</span>
          </h2>
        </div>

        <div className="flex items-center p-1 rounded-xl bg-[#050c2b] border border-white/15">
          <button
            type="button"
            onClick={() => setTab('LOBBY')}
            className={`flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap transition-colors ${
              tab === 'LOBBY' ? 'bg-emerald-400 text-[#051034]' : 'text-blue-200 hover:text-white'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>{isAr ? 'غرفة اللعب' : 'Match Lobby'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('FRIENDS')}
            className={`flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap transition-colors ${
              tab === 'FRIENDS' ? 'bg-cyan-400 text-[#051034]' : 'text-blue-200 hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>
              {isAr ? 'الأصدقاء' : 'Friends'} ({friendships.length})
            </span>
            {pendingBadgeCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-black tabular-nums">
                {pendingBadgeCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {notice && (
        <div className="px-4 py-2 text-center text-xs font-bold bg-emerald-950/85 border-b border-emerald-400/35 text-emerald-200">
          {notice}
        </div>
      )}
      {errorBanner && (
        <div className="px-4 py-2 text-center text-xs font-bold bg-rose-950/85 border-b border-rose-400/40 text-rose-200">
          {errorBanner}
        </div>
      )}

      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto pitch-scroll max-w-5xl w-full mx-auto flex flex-col gap-5 safe-pad-b">
        {tab === 'LOBBY' ? (
          <>
            <OnlineFriendLobby
              settings={settings}
              cloudUser={cloudUser}
              initialRoomCode={inviteSeedCode}
              autoJoinCode={autoJoinCode}
              onStartOnlineMatch={onStartOnlineMatch}
              onRoomChange={onRoomChange}
            />

            <section className="p-5 sm:p-6 rounded-2xl bg-[#0d1d59] border border-amber-400/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/45 flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-white">
                    {isAr ? 'مباراة صديق محلية (لاعبان على نفس الجهاز)' : 'Local 2-Player Match (Same Keyboard)'}
                  </h3>
                  <p className="text-xs text-blue-100/80 mt-1">
                    <strong className="text-cyan-300">{isAr ? 'اللاعب 1:' : 'P1:'}</strong> WASD + J/U/L + Shift
                    {'  ·  '}
                    <strong className="text-amber-300">{isAr ? 'اللاعب 2:' : 'P2:'}</strong>{' '}
                    {isAr ? 'الأسهم' : 'Arrows'} + ,/Enter/Shift
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onStartLocalMP}
                className="w-full md:w-auto min-h-[46px] px-7 py-3 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-[#051034] font-black text-sm rounded-xl cursor-pointer shrink-0 whitespace-nowrap"
              >
                {isAr ? 'ابدأ فرند ماتش محلي' : 'Start Local 2P'}
              </button>
            </section>
          </>
        ) : !isVerified ? (
          /* Real Cloud Sign-In Gate for Persistent Real Friends */
          <section className="rounded-2xl border border-cyan-400/40 bg-[#0d1d59] p-6 sm:p-8 flex flex-col items-center text-center gap-4 max-w-xl mx-auto my-4 shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-cyan-400/15 border border-cyan-300/40 flex items-center justify-center">
              <Cloud className="w-7 h-7 text-cyan-300" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg sm:text-xl font-black text-white">
                {isAr ? 'سجّل الدخول لتفعيل نظام الأصدقاء الحقيقي' : 'Sign In for Real Cloud Friends'}
              </h3>
              <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed">
                {isAr
                  ? 'ابحث عن اللاعبين الحقيقيين بكود الصداقة، أرسل طلبات الصداقة، تابع حالة اتصالك وأصدقائك مباشرة، وأرسل دعوات تحدي أونلاين حقيقية.'
                  : 'Search real players by Friend Code, send friend requests, see live online/in-match status, and launch direct WebSocket match challenges.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 w-full">
              {onCloudSignIn && (
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={onCloudSignIn}
                  className="min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-[#051034] font-black text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-lg"
                >
                  {cloudBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
                  <span>{isAr ? 'تسجيل الدخول بحساب Google' : 'Sign In with Google'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setTab('LOBBY')}
                className="min-h-[46px] px-5 py-2.5 rounded-xl border border-white/25 bg-white/5 hover:bg-white/10 text-xs font-bold text-white cursor-pointer"
              >
                {isAr ? 'العودة لغرفة الكود المباشر' : 'Back to Room Code Lobby'}
              </button>
            </div>
          </section>
        ) : (
          <div className="flex flex-col gap-5">
            {/* My Real Cloud Friend Identity Card */}
            <section className="rounded-2xl border border-cyan-400/35 bg-[#0d1d59] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-cyan-200/85 font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{isAr ? 'كود الصداقة السحابي الدائم' : 'Your Permanent Cloud Friend Code'}</span>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-xl sm:text-2xl font-black tracking-wider text-white font-mono tabular-nums">
                    {myProfile?.friendCode ?? fallbackCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyMyCode}
                    className="flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-cyan-400/20 border border-cyan-300/40 text-cyan-200 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ الكود' : 'Copy Code'}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#07113b] border border-white/10">
                <Shield className="w-5 h-5 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white truncate">
                    {myProfile?.displayName ?? cloudUser?.displayName ?? 'Manager'}
                  </div>
                  <div className="text-[11px] text-cyan-200/80 truncate tabular-nums">
                    {isAr ? activeKit.nameAr : myProfile?.clubName ?? activeKit.name} · OVR {myProfile?.teamOvr ?? myTeamOvr}
                  </div>
                </div>
                {profileLoading && <Loader2 className="w-4 h-4 animate-spin text-cyan-300" />}
              </div>
            </section>

            {/* Incoming Live Match Invites */}
            {incomingInvites.length > 0 && (
              <section className="rounded-2xl border border-amber-400/55 bg-gradient-to-r from-[#1a224d] to-[#0e2947] p-5 space-y-3 shadow-lg">
                <h3 className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
                  <BellRing className="w-4 h-4 animate-bounce" />
                  <span>
                    {isAr ? 'دعوات تحدي أونلاين مباشرة الآن' : 'Live Match Challenges Waiting'} ({incomingInvites.length})
                  </span>
                </h3>
                <div className="space-y-2">
                  {incomingInvites.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3.5 rounded-xl bg-[#07113b]/90 border border-amber-300/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-black text-white truncate">
                          {inv.fromName} <span className="text-xs font-bold text-cyan-200">· {inv.fromClub}</span>
                        </div>
                        <div className="text-xs text-amber-200/90 tabular-nums mt-0.5">
                          {isAr ? `غرفة مباشرة: ${inv.roomCode}` : `Live Room: ${inv.roomCode}`} · {inv.matchMinutes}m · {inv.weather}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyReqId === inv.id}
                          onClick={() => handleAcceptLiveInvite(inv)}
                          className="min-h-[40px] px-4 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#051034] text-xs font-black flex items-center gap-1.5 cursor-pointer"
                        >
                          <Radio className="w-3.5 h-3.5" />
                          <span>{isAr ? 'قبول ودخول المباراة' : 'Accept & Join'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyReqId === inv.id}
                          onClick={() => handleDeclineLiveInvite(inv.id)}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-bold text-slate-200 cursor-pointer"
                        >
                          {isAr ? 'رفض' : 'Decline'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Search & Add Real Player by Friend Code */}
            <section className="rounded-2xl border border-white/15 bg-[#08123c] p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Search className="w-4 h-4 text-emerald-400" />
                <span>{isAr ? 'البحث عن لاعب حقيقي بكود الصداقة' : 'Find Real Player by Friend Code'}</span>
              </h3>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  dir="ltr"
                  value={friendCodeInput}
                  onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSearchPlayer();
                  }}
                  placeholder="CF-7K9M2P"
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#040a24] border border-white/20 text-sm font-mono text-white uppercase tracking-wider focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  disabled={searchingPlayer || !friendCodeInput.trim()}
                  onClick={() => void handleSearchPlayer()}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#051034] font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {searchingPlayer ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{isAr ? 'بحث عن اللاعب' : 'Search Player'}</span>
                </button>
              </div>

              {foundPlayer && (
                <div className="p-4 rounded-xl bg-[#0d1f61] border border-emerald-400/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          isPresenceActive(foundPlayer) ? 'bg-emerald-400' : 'bg-slate-500'
                        }`}
                      />
                      <span className="font-extrabold text-sm text-white">{foundPlayer.displayName}</span>
                      <span className="text-xs text-cyan-200 font-bold">· {foundPlayer.clubName}</span>
                      <span className="text-xs font-mono text-amber-300">{foundPlayer.friendCode}</span>
                    </div>
                    <div className="text-xs text-blue-100/80 mt-1 tabular-nums">
                      OVR {foundPlayer.teamOvr} · {foundPlayer.wins}W / {foundPlayer.matchesPlayed} {isAr ? 'مباراة' : 'Matches'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={sendingRequest}
                      onClick={() => void handleSendFriendRequest(foundPlayer)}
                      className="min-h-[40px] px-4 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#051034] font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {sendingRequest ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>{isAr ? 'إرسال طلب صداقة' : 'Send Request'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFoundPlayer(null)}
                      aria-label={isAr ? 'إغلاق' : 'Dismiss'}
                      className="min-h-[40px] w-9 flex items-center justify-center rounded-lg border border-white/15 hover:bg-white/10 text-slate-300 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Incoming & Outgoing Friend Requests */}
            {(incomingReqs.length > 0 || outgoingReqs.length > 0) && (
              <section className="rounded-2xl border border-cyan-400/30 bg-[#08123c] p-5 space-y-4">
                {incomingReqs.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-extrabold text-cyan-200 flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-emerald-400" />
                      <span>
                        {isAr ? 'طلبات صداقة واردة' : 'Incoming Friend Requests'} ({incomingReqs.length})
                      </span>
                    </h3>
                    <div className="space-y-2">
                      {incomingReqs.map((req) => (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-xl bg-[#0b184b] border border-cyan-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-sm text-white">{req.fromName}</span>
                              <span className="text-xs text-blue-200/80">· {req.fromClub}</span>
                              <span className="text-xs font-mono text-cyan-300">{req.fromFriendCode}</span>
                            </div>
                            <div className="text-[11px] text-amber-300 font-bold tabular-nums mt-0.5">
                              OVR {req.fromOvr}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={busyReqId === req.id}
                              onClick={() => void handleAcceptRequest(req)}
                              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#051034] font-black text-xs cursor-pointer"
                            >
                              {isAr ? 'قبول' : 'Accept'}
                            </button>
                            <button
                              type="button"
                              disabled={busyReqId === req.id}
                              onClick={() => void handleDeclineRequest(req.id)}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-white/20 hover:bg-rose-950/60 text-rose-200 font-bold text-xs cursor-pointer"
                            >
                              {isAr ? 'رفض' : 'Decline'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {outgoingReqs.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold text-blue-200/85">
                      {isAr ? 'طلبات أرسلتها (قيد الانتظار)' : 'Sent Requests (Pending)'} ({outgoingReqs.length})
                    </h4>
                    <div className="space-y-1.5">
                      {outgoingReqs.map((req) => (
                        <div
                          key={req.id}
                          className="px-3.5 py-2.5 rounded-xl bg-[#07113b] border border-white/10 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 text-xs">
                            <span className="font-bold text-white">{req.toName}</span>{' '}
                            <span className="font-mono text-cyan-300">({req.toFriendCode})</span>
                          </div>
                          <button
                            type="button"
                            disabled={busyReqId === req.id}
                            onClick={() => void handleCancelOutgoing(req.id)}
                            className="px-3 py-1 rounded-lg border border-white/15 hover:bg-white/10 text-[11px] font-bold text-slate-300 cursor-pointer"
                          >
                            {isAr ? 'إلغاء الطلب' : 'Cancel'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Real Mutual Friends List & Live Status + Challenge */}
            <section className="rounded-2xl border border-white/15 bg-[#08123c] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">
                  {isAr ? 'قائمة الأصدقاء المباشرة وسجل المواجهات' : 'Friends List & Live Head-to-Head'}
                </h3>
                <span className="text-xs text-blue-200/75 tabular-nums">{friendships.length} / 64</span>
              </div>

              {friendships.length === 0 ? (
                <div className="py-8 text-center text-xs text-blue-200/70">
                  {isAr
                    ? 'لا يوجد أصدقاء مضافون بعد. شارك كودك CF-XXXXXX أو ابحث عن كود صديقك وأرسل له طلب صداقة.'
                    : 'No friends yet. Share your CF-XXXXXX code or search for a friend above.'}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {friendships.map((edge) => {
                    const prof = friendProfiles[edge.friendUid];
                    const active = prof ? isPresenceActive(prof) : false;
                    const statusLabel = !prof || !active
                      ? isAr ? 'غير متصل' : 'Offline'
                      : prof.onlineStatus === 'IN_MATCH'
                      ? isAr ? 'داخل مباراة' : 'In Match'
                      : prof.onlineStatus === 'IN_LOBBY'
                      ? isAr ? 'في غرفة اللعب' : 'In Lobby'
                      : isAr ? 'متصل الآن' : 'Online';
                    const statusDotCls = !prof || !active
                      ? 'bg-slate-500'
                      : prof.onlineStatus === 'IN_MATCH'
                      ? 'bg-amber-400'
                      : prof.onlineStatus === 'IN_LOBBY'
                      ? 'bg-cyan-400 animate-pulse'
                      : 'bg-emerald-400 animate-pulse';

                    return (
                      <div
                        key={edge.id}
                        className="p-3.5 rounded-xl bg-[#0b184b] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusDotCls}`} />
                            <span className="font-extrabold text-sm text-white truncate">
                              {prof?.displayName ?? edge.friendUid.slice(0, 10)}
                            </span>
                            {prof && (
                              <>
                                <span className="text-xs text-blue-200/75">· {prof.clubName}</span>
                                <span className="text-xs font-mono text-cyan-300">{prof.friendCode}</span>
                                <span className="text-[11px] font-black text-amber-300 tabular-nums">
                                  OVR {prof.teamOvr}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="text-xs text-slate-300 mt-1 flex items-center gap-3 flex-wrap tabular-nums">
                            <span className={active ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                              {statusLabel}
                            </span>
                            <span>
                              {isAr ? 'المواجهات:' : 'H2H:'}{' '}
                              <span className="text-emerald-300 font-bold">{edge.winsAgainst}W</span>
                              {' · '}
                              <span className="text-amber-300 font-bold">{edge.drawsAgainst}D</span>
                              {' · '}
                              <span className="text-rose-300 font-bold">{edge.lossesAgainst}L</span>
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          {active && prof?.onlineStatus === 'IN_LOBBY' && prof.activeRoomCode && (
                            <button
                              type="button"
                              onClick={() => handleJoinFriendActiveRoom(prof.activeRoomCode)}
                              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-400/20 border border-emerald-300/50 hover:bg-emerald-400/30 text-emerald-200 text-xs font-bold cursor-pointer whitespace-nowrap"
                            >
                              {isAr ? `دخول غرفة ${prof.activeRoomCode}` : `Join ${prof.activeRoomCode}`}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={challengingUid === edge.friendUid}
                            onClick={() => void handleChallengeFriendReal(edge.friendUid, prof)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-[#051034] text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            {challengingUid === edge.friendUid ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Swords className="w-3.5 h-3.5" />
                            )}
                            <span>{isAr ? 'تحدي مباشر أونلاين' : 'Challenge Live'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyReqId === edge.friendUid}
                            onClick={() => void handleRemoveFriend(edge.friendUid)}
                            aria-label={isAr ? 'حذف' : 'Remove'}
                            className="min-h-[40px] w-10 flex items-center justify-center rounded-lg border border-white/15 hover:bg-rose-950/70 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
