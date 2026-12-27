import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminControlApp } from './components/AdminControlApp';
import { AnimationStudioScreen } from './components/AnimationStudioScreen';
import { CupScreen } from './components/CupScreen';
import { EngineStudioScreen } from './components/EngineStudioScreen';
import { GameCanvas } from './components/GameCanvas';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MainMenu } from './components/MainMenu';
import { ManagerCareerScreen } from './components/ManagerCareerScreen';
import { MasterLeagueScreen } from './components/MasterLeagueScreen';
import { MatchHUD } from './components/MatchHUD';
import { MatchHubScreen } from './components/MatchHubScreen';
import { MobileControllerScreen } from './components/MobileControllerScreen';
import { MobilePadModal } from './components/MobilePadModal';
import { MultiplayerScreen } from './components/MultiplayerScreen';
import { OrientationGuard, requestFullscreenLandscape } from './components/OrientationGuard';
import { PacksScreen } from './components/PacksScreen';
import { PlayerCareerScreen } from './components/PlayerCareerScreen';
import { Football3DPackScreen } from './components/Football3DPackScreen';
import { PreMatchScreen } from './components/PreMatchScreen';
import { RewardsScreen } from './components/RewardsScreen';
import { SettingsModal } from './components/SettingsModal';
import { SquadScreen, type SquadInspectorTab } from './components/SquadScreen';
import { StoreScreen } from './components/StoreScreen';
import { StadiumCreatorModal } from './components/StadiumCreatorModal';
import type { FootballEngine } from './game/engine';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutCloud, testConnection } from './firebase';
import { useGamepad } from './hooks/useGamepad';
import { useRemoteMobilePads } from './hooks/useRemoteMobilePads';
import { loadCloudSave, submitMatchReport, syncSaveToCloud } from './services/cloudSync';
import {
  ensurePublicProfile,
  recordRealFriendH2H,
  respondToMatchInvite,
  subscribeIncomingInvites,
  subscribeMyFriendRequests,
  updateMyPresence,
  type CloudFriendInvite,
} from './services/friendsCloud';
import { friendMatchClient } from './services/friendMatchClient';
import { useLiveConfig } from './services/liveConfigClient';
import { applyPlayedFixtureToCareer } from './services/managerCareer/careerRuntime';
import { loadCareerSlot, saveCareerSlot } from './services/managerCareer/careerStorage';
import { loadMasterLeague, recordMasterLeagueMatch, saveMasterLeague } from './services/masterLeague';
import { loadRuntimePatches } from './services/patchLoader';
import { loadPlayerCareer, recordPlayerCareerMatch, savePlayerCareer } from './services/playerCareer';
import { loadTournaments, recordLeagueMatchResult, recordUclMatchResult } from './utils/league';
import type {
  AppScreen,
  DifficultyLevel,
  GameSettings,
  MatchContextType,
  MatchMode,
  MatchSnapshot,
  MatchStats,
  OnlineRoomInfo,
  SaveData,
  TrainingDrill,
} from './types/game';
import {
  advanceCup,
  deleteCustomStadiumInSave,
  loadSave,
  persistSave,
  resetCup,
  upsertCustomStadiumInSave,
} from './utils/storage';
import { setHapticsEnabled } from './utils/haptics';
import {
  applyDisplaySettings,
  backupSaveToDesktop,
  checkAndMarkSessionStart,
  isElectronDesktop,
  loadDesktopBackup,
  markSessionCleanExit,
  onWindowFocusChange,
} from './platform';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [inviteRoomCode] = useState<string>(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('room') ?? '';
      return code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    } catch {
      return '';
    }
  });
  const [screen, setScreen] = useState<AppScreen>(() => {
    try {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('admin') === '1' || window.location.pathname.toLowerCase().startsWith('/admin')) {
        return 'ADMIN';
      }
    } catch {
      // ignore
    }
    return inviteRoomCode ? 'MULTIPLAYER' : 'MENU';
  });
  const [controllerMode] = useState<{ active: boolean; code: string; slot?: 'P1' | 'P2' }>(() => {
    try {
      const qs = new URLSearchParams(window.location.search);
      const isPath = window.location.pathname.toLowerCase().startsWith('/controller');
      const code = (qs.get('controller') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      const slotParam = qs.get('slot');
      const slot = slotParam === 'P1' || slotParam === 'P2' ? slotParam : undefined;
      return { active: Boolean(code) || isPath, code, slot };
    } catch {
      return { active: false, code: '' };
    }
  });
  const [padModalOpen, setPadModalOpen] = useState(false);
  const [stadiumCreatorOpen, setStadiumCreatorOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [matchHubTab, setMatchHubTab] = useState<'OFFLINE' | 'ONLINE'>(() =>
    inviteRoomCode ? 'ONLINE' : 'OFFLINE',
  );
  const [multiplayerTab, setMultiplayerTab] = useState<'LOBBY' | 'FRIENDS'>('LOBBY');
  const [autoJoinRoomCode, setAutoJoinRoomCode] = useState<string>(inviteRoomCode);
  const [activeRoomCode, setActiveRoomCode] = useState<string>('');
  const [pendingInvites, setPendingInvites] = useState<CloudFriendInvite[]>([]);
  const [pendingReqCount, setPendingReqCount] = useState(0);
  const [squadInitialTab, setSquadInitialTab] = useState<SquadInspectorTab | undefined>(undefined);
  const [pendingPreMatch, setPendingPreMatch] = useState<{
    mode: MatchMode;
    context: MatchContextType;
    difficulty?: DifficultyLevel;
    returnTo: AppScreen;
  } | null>(null);
  const [snapshot, setSnapshot] = useState<MatchSnapshot | null>(null);
  const [engineInstance, setEngineInstance] = useState<FootballEngine | null>(null);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const cloudUserRef = useRef<User | null>(null);
  cloudUserRef.current = cloudUser;
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;
  const matchContextRef = useRef<MatchContextType>('FRIENDLY');
  const cupSubContextRef = useRef<'CUP' | 'LEAGUE' | 'UCL'>('CUP');
  const activeCareerMatchRef = useRef<{ slotId: string; fixtureId: string } | null>(null);
  const activePlayerCareerMatchRef = useRef<{ fixtureId: string } | null>(null);
  const activeMasterLeagueMatchRef = useRef<{ fixtureId: string } | null>(null);
  const [returnCareerSlotId, setReturnCareerSlotId] = useState<string | null>(null);
  const engineRef = useRef<FootballEngine | null>(null);
  const gamepad = useGamepad(engineInstance, screen === 'MATCH', save.settings.pc);
  const [pcRecoveryNotice, setPcRecoveryNotice] = useState<string>('');
  const mobilePads = useRemoteMobilePads({
    engineRef,
    onPauseRequest: () => engineRef.current?.togglePause(),
  });
  const { config: liveConfig, lastBroadcast, clearBroadcast } = useLiveConfig();
  const liveConfigRef = useRef(liveConfig);
  liveConfigRef.current = liveConfig;

  // PC Lifecycle: Crash Recovery check, clean-exit marker, & Focus/Blur Auto-Pause
  useEffect(() => {
    let active = true;
    void checkAndMarkSessionStart().then(async ({ uncleanPreviousSession }) => {
      if (!active || !uncleanPreviousSession) return;
      const backup = await loadDesktopBackup<SaveData>('main_save');
      if (
        backup &&
        (backup.matchesPlayed > saveRef.current.matchesPlayed ||
          backup.ownedPlayerIds.length > saveRef.current.ownedPlayerIds.length)
      ) {
        setSave(backup);
        persistSave(backup);
      }
      setPcRecoveryNotice(
        saveRef.current.settings.language === 'ar'
          ? 'تم فحص الجلسة بعد إغلاق غير متوقع وحماية بيانات الحفظ'
          : 'Recovered safely after unexpected shutdown — save data verified',
      );
    });

    const onCleanExit = () => {
      void markSessionCleanExit();
    };
    window.addEventListener('beforeunload', onCleanExit);
    window.addEventListener('pagehide', onCleanExit);

    const unsubFocus = onWindowFocusChange((focused) => {
      if (
        !focused &&
        saveRef.current.settings.pc?.pauseOnFocusLost !== false &&
        matchContextRef.current !== 'REMOTE_LAN'
      ) {
        engineRef.current?.setPaused(true);
      }
    });

    return () => {
      active = false;
      window.removeEventListener('beforeunload', onCleanExit);
      window.removeEventListener('pagehide', onCleanExit);
      unsubFocus();
      void markSessionCleanExit();
    };
  }, []);

  // Verify Firestore connection and subscribe to Google Auth state
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
      if (!user) {
        setCloudSynced(false);
        return;
      }
      if (user.emailVerified) {
        setCloudBusy(true);
        void loadCloudSave(user.uid)
          .then(async (remoteSave) => {
            const local = saveRef.current;
            if (
              remoteSave &&
              (remoteSave.matchesPlayed > local.matchesPlayed ||
                remoteSave.ownedPlayerIds.length > local.ownedPlayerIds.length)
            ) {
              setSave(remoteSave);
              persistSave(remoteSave);
              await ensurePublicProfile(user.uid, user.displayName ?? 'Manager', remoteSave, 'ONLINE', '');
            } else {
              await syncSaveToCloud(user.uid, user.displayName ?? 'Manager', local);
            }
            setCloudSynced(true);
          })
          .catch(() => {
            setCloudSynced(false);
          })
          .finally(() => {
            setCloudBusy(false);
          });
      }
    });
    return () => unsub();
  }, []);

  // Global real-time Friend Invites, Incoming Friend Requests, and Presence heartbeat
  useEffect(() => {
    if (!cloudUser?.uid || !cloudUser.emailVerified) {
      setPendingInvites([]);
      setPendingReqCount(0);
      return;
    }

    const uid = cloudUser.uid;
    const unsubInvites = subscribeIncomingInvites(uid, setPendingInvites);
    const unsubReqs = subscribeMyFriendRequests(uid, ({ incoming }) => {
      setPendingReqCount(incoming.length);
    });

    const syncPresenceNow = () => {
      const status =
        screen === 'MATCH'
          ? 'IN_MATCH'
          : screen === 'MULTIPLAYER' || screen === 'MATCH_HUB' || Boolean(activeRoomCode)
          ? 'IN_LOBBY'
          : 'ONLINE';
      void updateMyPresence(uid, status, activeRoomCode).catch(() => undefined);
    };

    syncPresenceNow();
    const heartbeat = window.setInterval(syncPresenceNow, 60_000);

    const onUnload = () => {
      void updateMyPresence(uid, 'OFFLINE', '').catch(() => undefined);
    };
    window.addEventListener('beforeunload', onUnload);

    return () => {
      unsubInvites();
      unsubReqs();
      clearInterval(heartbeat);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [cloudUser?.uid, cloudUser?.emailVerified, screen, activeRoomCode]);

  // Sync live GK save difficulty cap to running FootballEngine
  useEffect(() => {
    engineRef.current?.setLiveGkSaveCap(liveConfig.settings.gkSaveCap);
  }, [liveConfig.settings.gkSaveCap]);

  // Sync RTL / LTR direction with selected language & mobile haptics setting
  useEffect(() => {
    const lang = save.settings.language;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [save.settings.language]);

  useEffect(() => {
    setHapticsEnabled(save.settings.mobileHaptics !== false);
  }, [save.settings.mobileHaptics]);

  // Load modular patches from /public/patches/manifest.json on boot
  useEffect(() => {
    void loadRuntimePatches().then(() => {
      engineRef.current?.applyPatchTuning();
    });
  }, []);

  const handleSaveChange = useCallback((next: SaveData) => {
    setSave(next);
    persistSave(next);
    if (isElectronDesktop()) {
      void backupSaveToDesktop('main_save', next);
    }
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSave((prev) => {
      const effectivePatch = { ...patch };
      if (typeof patch.mobileBatterySaver === 'boolean') {
        if (patch.mobileBatterySaver) {
          effectivePatch.graphicsQuality =
            prev.settings.graphicsQuality === 'VERY_LOW' ? 'VERY_LOW' : 'SMOOTH';
        } else {
          effectivePatch.graphicsQuality = 'AUTO';
        }
      }
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, ...effectivePatch },
      };
      persistSave(next);
      if (isElectronDesktop()) {
        void backupSaveToDesktop('main_save', next);
      }
      if (
        patch.pc &&
        (patch.pc.displayMode !== prev.settings.pc?.displayMode ||
          patch.pc.monitorIndex !== prev.settings.pc?.monitorIndex)
      ) {
        void applyDisplaySettings({
          displayMode: patch.pc.displayMode,
          monitorIndex: patch.pc.monitorIndex,
        });
      }
      return next;
    });
  }, []);

  const handleEngineReady = useCallback((engine: FootballEngine) => {
    engineRef.current = engine;
    setEngineInstance(engine);
    engine.setLiveGkSaveCap(liveConfigRef.current.settings.gkSaveCap);
  }, []);

  const handleCloudSignIn = useCallback(async () => {
    setCloudBusy(true);
    try {
      await signInWithGoogle();
    } catch {
      // user closed popup or sign-in cancelled
    } finally {
      setCloudBusy(false);
    }
  }, []);

  const handleCloudSignOut = useCallback(async () => {
    setCloudBusy(true);
    try {
      const u = cloudUserRef.current;
      if (u?.uid && u.emailVerified) {
        await updateMyPresence(u.uid, 'OFFLINE', '').catch(() => undefined);
      }
      await signOutCloud();
      setCloudSynced(false);
    } finally {
      setCloudBusy(false);
    }
  }, []);

  const handleCloudSyncNow = useCallback(async () => {
    const u = cloudUserRef.current;
    if (!u || !u.emailVerified) return;
    setCloudBusy(true);
    try {
      await syncSaveToCloud(u.uid, u.displayName ?? 'Manager', saveRef.current);
      setCloudSynced(true);
    } catch {
      setCloudSynced(false);
    } finally {
      setCloudBusy(false);
    }
  }, []);

  const handleMatchFinish = useCallback(
    (result: { homeScore: number; awayScore: number; coinsAwarded: number; stats: MatchStats }) => {
      let computedNext: SaveData | null = null;
      setSave((prev) => {
        const won = result.homeScore > result.awayScore;
        const draw = result.homeScore === result.awayScore;
        const cMult = liveConfigRef.current.settings.coinMultiplier || 1;
        const gMult = liveConfigRef.current.settings.gpMultiplier || 1;
        const coinsGain = Math.round(result.coinsAwarded * cMult);
        const gpBase = (won ? 4500 : draw ? 2500 : 1200) + result.homeScore * 400;
        const gpGain = Math.round(gpBase * gMult);
        let next: SaveData = {
          ...prev,
          coins: prev.coins + coinsGain,
          gp: (prev.gp ?? 0) + gpGain,
          matchesPlayed: prev.matchesPlayed + 1,
          wins: prev.wins + (won ? 1 : 0),
          draws: prev.draws + (draw ? 1 : 0),
          losses: prev.losses + (!won && !draw ? 1 : 0),
          goalsScored: prev.goalsScored + result.homeScore,
        };
        if (matchContextRef.current === 'CUP') {
          if (cupSubContextRef.current === 'LEAGUE') {
            recordLeagueMatchResult(loadTournaments(), result.homeScore, result.awayScore);
            persistSave(next);
          } else if (cupSubContextRef.current === 'UCL') {
            recordUclMatchResult(loadTournaments(), result.homeScore, result.awayScore);
            persistSave(next);
          } else {
            next = advanceCup(next, won).nextSave;
          }
        } else {
          persistSave(next);
        }
        computedNext = next;
        return next;
      });

      if (activeCareerMatchRef.current) {
        const { slotId, fixtureId } = activeCareerMatchRef.current;
        const slot = loadCareerSlot(slotId);
        if (slot) {
          const fx = slot.fixtures.find((f) => f.id === fixtureId);
          const isAway = Boolean(fx && slot.currentClubId && fx.awayClubId === slot.currentClubId);
          const homeGoals = isAway ? result.awayScore : result.homeScore;
          const awayGoals = isAway ? result.homeScore : result.awayScore;
          const updated = applyPlayedFixtureToCareer(
            slot,
            fixtureId,
            homeGoals,
            awayGoals,
            'PLAYED_3D',
          );
          saveCareerSlot(updated);
        }
      }

      if (activePlayerCareerMatchRef.current) {
        const { fixtureId } = activePlayerCareerMatchRef.current;
        const rec = loadPlayerCareer();
        if (rec) {
          const fx = rec.fixtures.find((f) => f.id === fixtureId);
          const isAway = Boolean(fx && fx.awayClubId === rec.clubId);
          const homeGoals = isAway ? result.awayScore : result.homeScore;
          const awayGoals = isAway ? result.homeScore : result.awayScore;
          const userTeamGoals = isAway ? awayGoals : homeGoals;
          const won = userTeamGoals > (isAway ? homeGoals : awayGoals);
          const playerGoals = Math.min(userTeamGoals, Math.max(0, Math.round(userTeamGoals * 0.45)));
          const playerAssists = Math.max(0, Math.min(2, Math.floor((userTeamGoals - playerGoals) * 0.5)));
          const rating = Number(
            Math.min(10, Math.max(5.8, (won ? 7.2 : 6.4) + playerGoals * 0.8 + playerAssists * 0.4)).toFixed(1),
          );
          const updated = recordPlayerCareerMatch(rec, {
            fixtureId,
            homeGoals,
            awayGoals,
            playerGoals,
            playerAssists,
            rating,
            played3D: true,
          });
          savePlayerCareer(updated);
        }
      }

      if (activeMasterLeagueMatchRef.current) {
        const { fixtureId } = activeMasterLeagueMatchRef.current;
        const ml = loadMasterLeague();
        if (ml) {
          const fx = ml.fixtures.find((f) => f.id === fixtureId);
          const isAway = Boolean(fx && fx.awayClubId === ml.clubId);
          const homeGoals = isAway ? result.awayScore : result.homeScore;
          const awayGoals = isAway ? result.homeScore : result.awayScore;
          const updated = recordMasterLeagueMatch(ml, {
            fixtureId,
            homeGoals,
            awayGoals,
          });
          saveMasterLeague(updated);
        }
      }

      const u = cloudUserRef.current;
      if (u && u.emailVerified && computedNext) {
        const latestSave = computedNext;
        void syncSaveToCloud(u.uid, u.displayName ?? 'Manager', latestSave).catch(() => undefined);
        void submitMatchReport(u.uid, {
          context: matchContextRef.current === 'CUP' ? cupSubContextRef.current : matchContextRef.current,
          homeTeam: saveRef.current.settings.homeTeamId ?? 'Home FC',
          awayTeam: saveRef.current.settings.awayTeamId ?? 'Away FC',
          homeScore: result.homeScore,
          awayScore: result.awayScore,
          homeShots: result.stats.homeShots,
          awayShots: result.stats.awayShots,
          homeOnTarget: result.stats.homeOnTarget,
          awayOnTarget: result.stats.awayOnTarget,
          coinsAwarded: result.coinsAwarded,
        }).catch(() => undefined);

        if (matchContextRef.current === 'REMOTE_LAN') {
          const room = friendMatchClient.getRoom();
          const role = friendMatchClient.getRole();
          if (role === 'HOST' && room?.guest?.uid) {
            void recordRealFriendH2H(u.uid, room.guest.uid, result.homeScore, result.awayScore).catch(
              () => undefined,
            );
          }
        }
      }
    },
    [],
  );

  const launchMatch = useCallback(
    (mode: MatchMode, context: MatchContextType, difficultyOverride?: DifficultyLevel) => {
      void requestFullscreenLandscape();
      matchContextRef.current = context;
      setScreen('MATCH');
      engineRef.current?.startNewMatch(mode, context, difficultyOverride);
    },
    [],
  );

  const openPreMatch = useCallback(
    (
      mode: MatchMode,
      context: MatchContextType,
      difficultyOverride?: DifficultyLevel,
      returnTo: AppScreen = 'MENU',
    ) => {
      setPendingPreMatch({ mode, context, difficulty: difficultyOverride, returnTo });
      setScreen('PRE_MATCH');
    },
    [],
  );

  const handleStartCupMatch = useCallback(
    (difficulty: DifficultyLevel, context: 'CUP' | 'LEAGUE' | 'UCL' = 'CUP') => {
      activeCareerMatchRef.current = null;
      activePlayerCareerMatchRef.current = null;
      activeMasterLeagueMatchRef.current = null;
      cupSubContextRef.current = context;
      engineRef.current?.configureLanMatch(null);
      openPreMatch(save.settings.mode, 'CUP', difficulty, 'CUP');
    },
    [openPreMatch, save.settings.mode],
  );

  const handleStartCareerMatch = useCallback(
    (payload: {
      slotId: string;
      fixtureId: string;
      homeClubId: string;
      awayClubId: string;
      homeColor: string;
      awayColor: string;
      weather: SaveData['settings']['weather'];
      difficulty: DifficultyLevel;
    }) => {
      activePlayerCareerMatchRef.current = null;
      activeMasterLeagueMatchRef.current = null;
      activeCareerMatchRef.current = { slotId: payload.slotId, fixtureId: payload.fixtureId };
      setReturnCareerSlotId(payload.slotId);
      setSave((prev) => {
        const next: SaveData = {
          ...prev,
          settings: { ...prev.settings, weather: payload.weather, difficulty: payload.difficulty },
        };
        persistSave(next);
        return next;
      });
      engineRef.current?.configureLanMatch(null);
      launchMatch('11v11', 'FRIENDLY', payload.difficulty);
    },
    [launchMatch],
  );

  const handleStartPlayerCareerMatch = useCallback(
    (payload: {
      fixtureId: string;
      homeTeamId: string;
      awayTeamId: string;
      weather: SaveData['settings']['weather'];
      difficulty: DifficultyLevel;
    }) => {
      activeCareerMatchRef.current = null;
      activeMasterLeagueMatchRef.current = null;
      activePlayerCareerMatchRef.current = { fixtureId: payload.fixtureId };
      setSave((prev) => {
        const next: SaveData = {
          ...prev,
          settings: {
            ...prev.settings,
            homeTeamId: payload.homeTeamId,
            awayTeamId: payload.awayTeamId,
            weather: payload.weather,
            difficulty: payload.difficulty,
          },
        };
        persistSave(next);
        return next;
      });
      engineRef.current?.configureLanMatch(null);
      launchMatch('11v11', 'FRIENDLY', payload.difficulty);
    },
    [launchMatch],
  );

  const handleStartMasterLeagueMatch = useCallback(
    (payload: {
      fixtureId: string;
      homeTeamId: string;
      awayTeamId: string;
      weather: SaveData['settings']['weather'];
      difficulty: DifficultyLevel;
    }) => {
      activeCareerMatchRef.current = null;
      activePlayerCareerMatchRef.current = null;
      activeMasterLeagueMatchRef.current = { fixtureId: payload.fixtureId };
      setSave((prev) => {
        const next: SaveData = {
          ...prev,
          settings: {
            ...prev.settings,
            homeTeamId: payload.homeTeamId,
            awayTeamId: payload.awayTeamId,
            weather: payload.weather,
            difficulty: payload.difficulty,
          },
        };
        persistSave(next);
        return next;
      });
      engineRef.current?.configureLanMatch(null);
      launchMatch('11v11', 'FRIENDLY', payload.difficulty);
    },
    [launchMatch],
  );

  const handleResetCup = useCallback(() => {
    setSave((prev) => resetCup(prev));
  }, []);

  const handleStartLocalMP = useCallback(() => {
    activeCareerMatchRef.current = null;
    activePlayerCareerMatchRef.current = null;
    activeMasterLeagueMatchRef.current = null;
    engineRef.current?.configureLanMatch(null);
    openPreMatch(save.settings.mode, 'LOCAL_MP', undefined, screen === 'MATCH_HUB' ? 'MATCH_HUB' : 'MENU');
  }, [openPreMatch, save.settings.mode, screen]);

  const handleStartOnlineMatch = useCallback(
    (role: 'HOST' | 'GUEST', room: OnlineRoomInfo) => {
      activeCareerMatchRef.current = null;
      activePlayerCareerMatchRef.current = null;
      activeMasterLeagueMatchRef.current = null;
      setSave((prev) => {
        const next: SaveData = {
          ...prev,
          settings: {
            ...prev.settings,
            mode: room.mode,
            weather: room.weather,
            stadiumId: room.stadiumId,
            matchMinutes: room.matchMinutes,
            homeTeamId: room.host?.teamId ?? prev.settings.homeTeamId,
            awayTeamId: room.guest?.teamId ?? prev.settings.awayTeamId,
          },
        };
        persistSave(next);
        return next;
      });
      engineRef.current?.configureLanMatch(role, room.code);
      launchMatch(room.mode, 'REMOTE_LAN');
    },
    [launchMatch],
  );

  const handleStartTraining = useCallback((drill: TrainingDrill = 'FREE_PLAY') => {
    activeCareerMatchRef.current = null;
    activePlayerCareerMatchRef.current = null;
    activeMasterLeagueMatchRef.current = null;
    void requestFullscreenLandscape();
    engineRef.current?.configureLanMatch(null);
    matchContextRef.current = 'TRAINING';
    setScreen('MATCH');
    engineRef.current?.startTraining(drill);
  }, []);

  const handleSetControlMode = useCallback((mode: 'AUTO' | 'TOUCH' | 'DESKTOP') => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, controlMode: mode },
      };
      persistSave(next);
      return next;
    });
  }, []);

  const handleExitToMenu = useCallback(() => {
    if (matchContextRef.current === 'REMOTE_LAN') {
      friendMatchClient.leaveRoom();
      setActiveRoomCode('');
      setAutoJoinRoomCode('');
    }
    engineRef.current?.configureLanMatch(null);
    engineRef.current?.returnToMenu();
    if (activeCareerMatchRef.current) {
      setReturnCareerSlotId(activeCareerMatchRef.current.slotId);
      activeCareerMatchRef.current = null;
      setScreen('MANAGER_CAREER');
      return;
    }
    if (activePlayerCareerMatchRef.current) {
      activePlayerCareerMatchRef.current = null;
      setScreen('PLAYER_CAREER');
      return;
    }
    if (activeMasterLeagueMatchRef.current) {
      activeMasterLeagueMatchRef.current = null;
      setScreen('MASTER_LEAGUE');
      return;
    }
    setScreen(matchContextRef.current === 'CUP' ? 'CUP' : 'MENU');
  }, []);

  const handleRematch = useCallback(() => {
    if (matchContextRef.current === 'TRAINING') {
      engineRef.current?.resetTrainingDrill();
    } else if (matchContextRef.current === 'REMOTE_LAN') {
      friendMatchClient.requestRematch();
      if (friendMatchClient.getRole() === 'HOST') {
        engineRef.current?.startNewMatch(save.settings.mode, 'REMOTE_LAN');
      }
    } else {
      engineRef.current?.startNewMatch(save.settings.mode, matchContextRef.current);
    }
  }, [save.settings.mode]);

  if (controllerMode.active) {
    return (
      <MobileControllerScreen
        initialCode={controllerMode.code}
        initialSlot={controllerMode.slot}
      />
    );
  }

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#070b11]">
      <OrientationGuard isAr={save.settings.language === 'ar'} inMatch={screen === 'MATCH'} />
      {/* 3D Stadium Viewport — Completely hidden while in separated menus */}
      <div className={screen === 'MATCH' ? 'block fixed inset-0 z-0' : 'hidden'}>
        <GameCanvas
          save={save}
          onEngineReady={handleEngineReady}
          onSnapshot={setSnapshot}
          onMatchFinish={handleMatchFinish}
        />
      </div>

      {screen === 'MENU' && (
        <MainMenu
          save={save}
          gamepadConnected={gamepad.connected}
          mobilePadsCount={mobilePads.connectedCount}
          cloudUser={
            cloudUser
              ? { uid: cloudUser.uid, displayName: cloudUser.displayName, email: cloudUser.email }
              : null
          }
          cloudBusy={cloudBusy}
          cloudSynced={cloudSynced}
          pendingFriendAlerts={pendingInvites.length + pendingReqCount}
          onCloudSignIn={handleCloudSignIn}
          onCloudSignOut={handleCloudSignOut}
          onCloudSyncNow={handleCloudSyncNow}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onNavigate={(nextScreen) => {
            if (nextScreen === 'SQUAD') setSquadInitialTab(undefined);
            if (nextScreen === 'MULTIPLAYER') setMultiplayerTab('LOBBY');
            setScreen(nextScreen);
          }}
          onOpenMatchHub={() => {
            setMatchHubTab('OFFLINE');
            setScreen('MATCH_HUB');
          }}
          onOpenFriendLobby={() => {
            setMatchHubTab('ONLINE');
            setScreen('MATCH_HUB');
          }}
          onOpenFriends={() => {
            setMultiplayerTab('FRIENDS');
            setScreen('MULTIPLAYER');
          }}
          onQuickKickoff={() => {
            activeCareerMatchRef.current = null;
            activePlayerCareerMatchRef.current = null;
            activeMasterLeagueMatchRef.current = null;
            engineRef.current?.configureLanMatch(null);
            openPreMatch('11v11', 'FRIENDLY', undefined, 'MENU');
          }}
          onStartTraining={handleStartTraining}
          onStartLocalMP={handleStartLocalMP}
          onOpenKitCustomizer={() => {
            setSquadInitialTab('KIT');
            setScreen('SQUAD');
          }}
          onOpenMobilePads={() => setPadModalOpen(true)}
          onOpenStadiumCreator={() => setStadiumCreatorOpen(true)}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {screen === 'MATCH_HUB' && (
        <MatchHubScreen
          settings={save.settings}
          cloudUser={
            cloudUser
              ? { uid: cloudUser.uid, displayName: cloudUser.displayName }
              : null
          }
          pendingFriendsCount={pendingInvites.length + pendingReqCount}
          customStadiums={save.customStadiums ?? []}
          initialTab={matchHubTab}
          initialRoomCode={inviteRoomCode}
          onUpdateSettings={handleUpdateSettings}
          onUpsertCustomStadium={(st) => {
            setSave((prev) => upsertCustomStadiumInSave(prev, st));
          }}
          onDeleteCustomStadium={(stId) => {
            setSave((prev) => deleteCustomStadiumInSave(prev, stId));
          }}
          onStartFriendly={(m, d) => {
            activeCareerMatchRef.current = null;
            activePlayerCareerMatchRef.current = null;
            activeMasterLeagueMatchRef.current = null;
            engineRef.current?.configureLanMatch(null);
            openPreMatch(m, 'FRIENDLY', d, 'MATCH_HUB');
          }}
          onStartTraining={handleStartTraining}
          onOpenCup={() => setScreen('CUP')}
          onStartLocalMP={handleStartLocalMP}
          onStartOnlineMatch={handleStartOnlineMatch}
          onOpenFriends={() => {
            setMultiplayerTab('FRIENDS');
            setScreen('MULTIPLAYER');
          }}
          onOpenPlayerCareer={() => setScreen('PLAYER_CAREER')}
          onOpenMasterLeague={() => setScreen('MASTER_LEAGUE')}
          onOpenEngineStudio={() => setScreen('ENGINE_STUDIO')}
          onOpenAnimationStudio={() => setScreen('ANIMATION_STUDIO')}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'PRE_MATCH' && pendingPreMatch && (
        <PreMatchScreen
          save={save}
          matchMode={pendingPreMatch.mode}
          matchContext={pendingPreMatch.context}
          difficultyOverride={pendingPreMatch.difficulty}
          onUpdateSettings={handleUpdateSettings}
          onStartMatch={() => {
            launchMatch(
              pendingPreMatch.mode,
              pendingPreMatch.context,
              pendingPreMatch.difficulty,
            );
          }}
          onBack={() => setScreen(pendingPreMatch.returnTo)}
        />
      )}

      {screen === 'MATCH' && snapshot && (
        <MatchHUD
          snap={snapshot}
          language={save.settings.language}
          engine={engineRef.current}
          controlMode={save.settings.controlMode ?? 'AUTO'}
          floatingJoystick={save.settings.floatingJoystick !== false}
          gamepadConnected={gamepad.connected}
          onSetControlMode={handleSetControlMode}
          onExitToMenu={handleExitToMenu}
          onRematch={handleRematch}
        />
      )}

      {screen === 'SQUAD' && (
        <SquadScreen
          save={save}
          initialInspectorTab={squadInitialTab}
          onSaveChange={handleSaveChange}
          onUpdateSettings={handleUpdateSettings}
          onBack={() => {
            setSquadInitialTab(undefined);
            setScreen('MENU');
          }}
        />
      )}

      {screen === 'REWARDS' && (
        <RewardsScreen
          save={save}
          onSaveChange={handleSaveChange}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'PACKS' && (
        <PacksScreen
          save={save}
          onSaveChange={handleSaveChange}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'STORE' && (
        <StoreScreen
          save={save}
          onSaveChange={handleSaveChange}
          onOpenPacks={() => setScreen('PACKS')}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'CUP' && (
        <CupScreen
          save={save}
          onStartCupMatch={handleStartCupMatch}
          onResetCup={handleResetCup}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'MANAGER_CAREER' && (
        <ManagerCareerScreen
          language={save.settings.language}
          initialSlotId={returnCareerSlotId}
          onStartCareerMatch={handleStartCareerMatch}
          onSwitchCareerMode={(mode) => setScreen(mode)}
          onBack={() => {
            setReturnCareerSlotId(null);
            setScreen('MENU');
          }}
        />
      )}

      {screen === 'PLAYER_CAREER' && (
        <PlayerCareerScreen
          language={save.settings.language}
          onStartMatch={handleStartPlayerCareerMatch}
          onSwitchCareerMode={(mode) => setScreen(mode)}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'MASTER_LEAGUE' && (
        <MasterLeagueScreen
          language={save.settings.language}
          onStartMatch={handleStartMasterLeagueMatch}
          onSwitchCareerMode={(mode) => setScreen(mode)}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'ANIMATION_STUDIO' && (
        <AnimationStudioScreen
          save={save}
          onSaveChange={handleSaveChange}
          onOpenEngineStudio={() => setScreen('ENGINE_STUDIO')}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'ANIMATION_PACK_3D' && (
        <Football3DPackScreen
          language={save.settings.language}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'ENGINE_STUDIO' && (
        <EngineStudioScreen
          save={save}
          onSaveChange={handleSaveChange}
          onOpenAnimationStudio={() => setScreen('ANIMATION_STUDIO')}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'MULTIPLAYER' && (
        <MultiplayerScreen
          settings={save.settings}
          save={save}
          cloudUser={
            cloudUser
              ? {
                  uid: cloudUser.uid,
                  displayName: cloudUser.displayName,
                  email: cloudUser.email,
                  emailVerified: cloudUser.emailVerified,
                }
              : null
          }
          cloudBusy={cloudBusy}
          initialTab={multiplayerTab}
          initialRoomCode={inviteRoomCode}
          autoJoinRoomCode={autoJoinRoomCode}
          onCloudSignIn={handleCloudSignIn}
          onStartLocalMP={handleStartLocalMP}
          onStartOnlineMatch={handleStartOnlineMatch}
          onRoomChange={(room) => setActiveRoomCode(room?.code ?? '')}
          onBack={() => {
            setAutoJoinRoomCode('');
            setScreen('MENU');
          }}
        />
      )}

      {screen === 'SETTINGS' && (
        <SettingsModal
          settings={save.settings}
          saveData={save}
          gamepadConnected={gamepad.connected}
          gamepadName={gamepad.name}
          gamepadBrand={gamepad.brand}
          pcTelemetry={snapshot?.pcTelemetry}
          onUpdate={handleUpdateSettings}
          onPatchesChanged={() => engineRef.current?.applyPatchTuning()}
          onPreviewCommentary={() => engineRef.current?.previewCommentary()}
          onBack={() => setScreen('MENU')}
        />
      )}

      {screen === 'ADMIN' && (
        <AdminControlApp
          language={save.settings.language}
          onBackToGame={() => {
            try {
              if (window.location.search.includes('admin=1') || window.location.pathname.toLowerCase().startsWith('/admin')) {
                window.history.replaceState({}, '', '/');
              }
            } catch {
              // ignore
            }
            setScreen('MENU');
          }}
        />
      )}

      {/* Wireless Mobile Gamepad Pairing Modal (QR Codes for P1 & P2) */}
      <MobilePadModal
        open={padModalOpen}
        onClose={() => setPadModalOpen(false)}
        padCode={mobilePads.padCode}
        hosting={mobilePads.hosting}
        p1Status={mobilePads.p1Status}
        p2Status={mobilePads.p2Status}
        error={mobilePads.error}
        onStartHosting={mobilePads.startHosting}
        buildControllerUrl={mobilePads.buildControllerUrl}
        onStartLocalMatch={handleStartLocalMP}
      />

      {/* Global Cloud Leaderboard Modal */}
      <LeaderboardModal
        open={leaderboardOpen}
        isAr={save.settings.language === 'ar'}
        save={save}
        currentUid={cloudUser?.uid ?? null}
        onClose={() => setLeaderboardOpen(false)}
      />

      {/* Live Broadcast Toast pushed from Control App */}
      {lastBroadcast && (
        <button
          type="button"
          onClick={clearBroadcast}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-2xl border-2 shadow-2xl bg-[#041029]/95 text-white text-xs sm:text-sm font-black max-w-[92vw] cursor-pointer"
          style={{ borderColor: lastBroadcast.accent }}
        >
          <span>{save.settings.language === 'ar' ? lastBroadcast.messageAr : lastBroadcast.messageEn}</span>
        </button>
      )}

      {/* Live Friend Challenge Notification Banner */}
      {pendingInvites.length > 0 && screen !== 'MATCH' && screen !== 'MULTIPLAYER' && (
        <div className="fixed bottom-4 end-4 z-50 w-[min(92vw,370px)] rounded-2xl border-2 border-amber-400/70 bg-[#08153d]/95 p-4 shadow-2xl flex flex-col gap-2.5 text-white">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-black text-amber-300 uppercase tracking-wide">
                {save.settings.language === 'ar' ? 'تحدي أونلاين مباشر' : 'Live Friend Challenge'}
              </div>
              <div className="text-sm font-extrabold truncate mt-0.5">
                {pendingInvites[0].fromName} · {pendingInvites[0].fromClub}
              </div>
              <div className="text-[11px] text-cyan-200/85 tabular-nums">
                {save.settings.language === 'ar'
                  ? `غرفة ${pendingInvites[0].roomCode} · ${pendingInvites[0].matchMinutes} دقائق`
                  : `Room ${pendingInvites[0].roomCode} · ${pendingInvites[0].matchMinutes} min`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const inv = pendingInvites[0];
                void respondToMatchInvite(inv.id, 'ACCEPTED').catch(() => undefined);
                setAutoJoinRoomCode(inv.roomCode);
                setMultiplayerTab('LOBBY');
                setScreen('MULTIPLAYER');
              }}
              className="flex-1 py-2 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#051034] font-black text-xs cursor-pointer"
            >
              {save.settings.language === 'ar' ? 'قبول ودخول' : 'Accept & Join'}
            </button>
            <button
              type="button"
              onClick={() => {
                const inv = pendingInvites[0];
                void respondToMatchInvite(inv.id, 'DECLINED').catch(() => undefined);
              }}
              className="py-2 px-3 rounded-xl border border-white/20 hover:bg-white/10 text-xs font-bold text-slate-200 cursor-pointer"
            >
              {save.settings.language === 'ar' ? 'رفض' : 'Decline'}
            </button>
          </div>
        </div>
      )}

      {pcRecoveryNotice && (
        <button
          type="button"
          onClick={() => setPcRecoveryNotice('')}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl border border-emerald-400/50 bg-[#061820]/95 text-emerald-200 text-xs font-bold shadow-xl cursor-pointer"
        >
          {pcRecoveryNotice}
        </button>
      )}

      <StadiumCreatorModal
        open={stadiumCreatorOpen}
        isAr={save.settings.language === 'ar'}
        onClose={() => setStadiumCreatorOpen(false)}
        onSaveStadium={(st) => {
          setSave((prev) => upsertCustomStadiumInSave(prev, st));
          handleUpdateSettings({ stadiumId: st.id });
        }}
      />
    </div>
  );
}
