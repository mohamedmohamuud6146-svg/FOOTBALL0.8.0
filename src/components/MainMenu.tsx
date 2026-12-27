import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudCheck,
  Coins,
  Cpu,
  Crown,
  Film,
  Flame,
  Gamepad2,
  Gift,
  Globe,
  LogOut,
  Maximize2,
  Music,
  PackageOpen,
  Palette,
  Play,
  Settings,
  Shield,
  Sliders,
  Smartphone,
  Sparkles,
  Store,
  Swords,
  Target,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { computeUserProgression, resolveActiveHomeKit } from '../data/clubIdentity';
import { getCoachById } from '../data/coaches';
import { getPlayerPortrait } from '../data/playerPortraits';
import { getEffectivePlayer, getPlayerById } from '../data/players';
import { getStadiumById } from '../data/stadiums';
import { getTeamById } from '../data/teams';
import { menuAudio } from '../game/menuAudio';
import { useDeviceProfile } from '../hooks/useDeviceProfile';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useLiveConfig } from '../services/liveConfigClient';
import type { AppScreen, GameSettings, SaveData, TrainingDrill } from '../types/game';
import { getDailyRewardStatus } from '../utils/storage';
import { ClubCrestBadge } from './ClubCrestBadge';
import { MenuStadiumStage3D } from './MenuStadiumStage3D';
import { requestFullscreenLandscape } from './OrientationGuard';
import { PWAInstallButton } from './PWAInstallButton';
import { getSeasonHubBadges } from './SeasonHubModal';

export type MainMenuNavId =
  | 'PLAY'
  | 'MY_TEAM'
  | 'CAREER'
  | 'TRAINING'
  | 'ONLINE'
  | 'FRIEND_MATCH'
  | 'STORE'
  | 'SETTINGS';

interface MainMenuProps {
  save: SaveData;
  gamepadConnected?: boolean;
  mobilePadsCount?: number;
  cloudUser?: { uid: string; displayName: string | null; email: string | null } | null;
  cloudBusy?: boolean;
  cloudSynced?: boolean;
  pendingFriendAlerts?: number;
  onCloudSignIn?: () => void;
  onCloudSignOut?: () => void;
  onCloudSyncNow?: () => void;
  onOpenLeaderboard?: () => void;
  onNavigate: (screen: AppScreen) => void;
  onOpenMatchHub: () => void;
  onOpenFriendLobby?: () => void;
  onOpenFriends?: () => void;
  onQuickKickoff?: () => void;
  onStartTraining?: (drill: TrainingDrill) => void;
  onStartLocalMP?: () => void;
  onOpenKitCustomizer?: () => void;
  onOpenMobilePads?: () => void;
  onOpenStadiumCreator?: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
}

export function MainMenu({
  save,
  gamepadConnected = false,
  mobilePadsCount = 0,
  cloudUser = null,
  cloudBusy = false,
  cloudSynced = false,
  pendingFriendAlerts = 0,
  onCloudSignIn,
  onCloudSignOut,
  onCloudSyncNow,
  onOpenLeaderboard,
  onNavigate,
  onOpenMatchHub,
  onOpenFriendLobby,
  onOpenFriends,
  onQuickKickoff,
  onStartTraining,
  onStartLocalMP,
  onOpenKitCustomizer,
  onOpenMobilePads,
  onOpenStadiumCreator,
  onUpdateSettings,
}: MainMenuProps) {
  const isAr = save.settings.language === 'ar';
  const device = useDeviceProfile();
  const isOnline = useOnlineStatus();
  const isShortLandscape = device.isLandscape && device.height <= 540;

  // Drawer starts CLOSED so the 3D stadium + hero footballer command 80%+ of the viewport
  const [drawerNav, setDrawerNav] = useState<MainMenuNavId | null>(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);

  const activeKit = useMemo(() => resolveActiveHomeKit(save), [save]);
  const activeStadium = useMemo(
    () => getStadiumById(save.settings.stadiumId, save.customStadiums),
    [save.settings.stadiumId, save.customStadiums],
  );
  const awayTeam = useMemo(
    () => getTeamById(save.settings.awayTeamId),
    [save.settings.awayTeamId],
  );
  const activeCoach = useMemo(
    () => getCoachById(save.settings.coachId),
    [save.settings.coachId],
  );

  const lineupPlayers = useMemo(
    () =>
      save.lineup11Ids
        .map((id) => getEffectivePlayer(getPlayerById(id), save.playerLevels[id] ?? 1))
        .sort((a, b) => b.ovr - a.ovr),
    [save.lineup11Ids, save.playerLevels],
  );

  const heroCandidates = useMemo(() => {
    const outfield = lineupPlayers.filter((p) => p.position !== 'GK');
    return outfield.length > 0 ? outfield : lineupPlayers;
  }, [lineupPlayers]);

  const heroPlayer = heroCandidates[heroIdx % Math.max(1, heroCandidates.length)] ?? lineupPlayers[0];

  const teamOvr = Math.round(
    lineupPlayers.reduce((sum, pl) => sum + pl.ovr, 0) / Math.max(1, lineupPlayers.length),
  );

  const progression = useMemo(() => computeUserProgression(save), [save]);
  const { config: liveConfig } = useLiveConfig();
  const dailyStatus = getDailyRewardStatus(save);
  const seasonBadges = getSeasonHubBadges(save);

  const notifications = useMemo(() => {
    const items: Array<{ id: string; title: string; subtitle: string; onAction: () => void }> = [];
    if (!dailyStatus.alreadyClaimed) {
      items.push({
        id: 'daily_reward',
        title: isAr ? 'المكافأة اليومية جاهزة' : 'Daily Login Reward Ready',
        subtitle: isAr ? 'اضغط للاستلام من قسم المكافآت' : 'Claim coins & GP in Rewards',
        onAction: () => onNavigate('REWARDS'),
      });
    }
    if (seasonBadges.freeSpinReady) {
      items.push({
        id: 'free_spin',
        title: isAr ? 'لفة موسم مجانية متاحة' : 'Free Season Wheel Spin Ready',
        subtitle: isAr ? 'جرّب حظك للحصول على كوينز أو باكدج' : 'Spin for bonus coins or packs',
        onAction: () => onNavigate('REWARDS'),
      });
    }
    if (seasonBadges.claimableMissions > 0) {
      items.push({
        id: 'missions',
        title: isAr
          ? `${seasonBadges.claimableMissions} مهام مكتملة`
          : `${seasonBadges.claimableMissions} Completed Missions`,
        subtitle: isAr ? 'اجمع جوائز الموسم الآن' : 'Collect your earned season rewards',
        onAction: () => onNavigate('REWARDS'),
      });
    }
    liveConfig.events.forEach((ev) => {
      if (!(save.claimedEventIds ?? []).includes(ev.id)) {
        items.push({
          id: `ev_${ev.id}`,
          title: isAr ? ev.titleAr : ev.titleEn,
          subtitle: isAr ? ev.descAr : ev.descEn,
          onAction: () => onNavigate('REWARDS'),
        });
      }
    });
    liveConfig.gifts.forEach((g) => {
      if (!(save.claimedGiftIds ?? []).includes(g.id)) {
        items.push({
          id: `gift_${g.id}`,
          title: isAr ? g.titleAr : g.titleEn,
          subtitle: `${g.coins} Coins · ${g.gp} GP`,
          onAction: () => onNavigate('REWARDS'),
        });
      }
    });
    return items;
  }, [
    dailyStatus.alreadyClaimed,
    seasonBadges,
    liveConfig.events,
    liveConfig.gifts,
    save.claimedEventIds,
    save.claimedGiftIds,
    isAr,
    onNavigate,
  ]);

  useEffect(() => {
    menuAudio.configure(
      save.settings.soundEnabled,
      save.settings.soundVolume,
      save.settings.menuMusicEnabled !== false,
    );
  }, [save.settings.soundEnabled, save.settings.soundVolume, save.settings.menuMusicEnabled]);

  useEffect(() => {
    const onFirstGesture = () => {
      menuAudio.unlockFromGesture();
    };
    window.addEventListener('pointerdown', onFirstGesture, { once: true });
    window.addEventListener('keydown', onFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      menuAudio.stopMusicLoop();
    };
  }, []);

  const navItems: Array<{
    id: MainMenuNavId;
    label: string;
    icon: typeof Play;
  }> = [
    { id: 'PLAY', label: isAr ? 'المباريات' : 'Play', icon: Swords },
    { id: 'MY_TEAM', label: isAr ? 'فريقي' : 'My Team', icon: Shield },
    { id: 'CAREER', label: isAr ? 'المسيرة' : 'Career', icon: Briefcase },
    { id: 'STORE', label: isAr ? 'المتجر' : 'Store', icon: Store },
    { id: 'ONLINE', label: isAr ? 'أونلاين' : 'Online', icon: Globe },
    { id: 'FRIEND_MATCH', label: isAr ? 'الأصدقاء' : 'Friends', icon: Users },
    { id: 'TRAINING', label: isAr ? 'التدريب' : 'Training', icon: Target },
    { id: 'SETTINGS', label: isAr ? 'الإعدادات' : 'Settings', icon: Settings },
  ];

  const handleToggleNav = (id: MainMenuNavId) => {
    if (drawerNav === id) {
      menuAudio.playClick();
      setDrawerNav(null);
    } else {
      menuAudio.playTransition();
      setDrawerNav(id);
    }
    setNotifOpen(false);
    setAudioOpen(false);
  };

  const handleAction = (fn: () => void) => {
    menuAudio.playClick();
    setNotifOpen(false);
    setAudioOpen(false);
    setDrawerNav(null);
    fn();
  };

  const playerDisplayName =
    cloudUser?.displayName || (isAr ? activeKit.nameAr : activeKit.name);

  const crestShape = save.customClub?.crestShape ?? 'SHIELD';

  const isLowPowerMenu =
    save.settings.graphicsQuality === 'VERY_LOW' ||
    Boolean(save.settings.mobileBatterySaver) ||
    ((save.settings.graphicsQuality ?? 'AUTO') === 'AUTO' && device.perfTier === 'VERY_LOW');

  return (
    <div className="fixed inset-0 z-30 h-[100dvh] w-screen overflow-hidden flex flex-col justify-between bg-[#050a14] text-[#eef2f7]">
      {/* Real-time 3D Cinematic Stadium + Hero Footballer */}
      <MenuStadiumStage3D
        heroPlayer={heroPlayer}
        kit={activeKit}
        stadiumPrimaryHex={activeStadium.primarySeat}
        stadiumAccentHex={activeStadium.accentGlow}
        customCharacters={save.customCharacters}
        isRtl={isAr}
        lowPower={isLowPowerMenu}
      />

      {/* Subtle directional vignette for crisp readability without dimming the hero */}
      <div
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(180deg, rgba(5,10,20,0.72) 0%, rgba(5,10,20,0.08) 28%, rgba(5,10,20,0.12) 66%, rgba(5,10,20,0.92) 100%)',
        }}
      />

      {/* MINIMAL 3-ZONE TOP BAR */}
      <header
        className={`relative z-20 w-full flex items-center justify-between gap-4 border-b border-white/10 bg-[#050a14]/75 safe-pad-x safe-pad-t shrink-0 ${
          isShortLandscape ? 'px-4 py-1.5' : 'px-5 sm:px-8 py-3'
        }`}
      >
        {/* Zone 1: Club Identity */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <ClubCrestBadge
            primary={activeKit.primary}
            secondary={activeKit.secondary}
            accent={activeKit.accent}
            shortName={activeKit.shortName}
            shape={crestShape}
            size={isShortLandscape ? 'sm' : 'md'}
          />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-white truncate max-w-[160px] sm:max-w-[230px] whitespace-nowrap">
              {playerDisplayName}
            </div>
            {!isShortLandscape && (
              <div className="flex items-center gap-2 text-[11px] text-[#9fb1c8] tabular-nums whitespace-nowrap">
                <span className="text-[#e0b84c] font-bold">OVR {teamOvr}</span>
                <span aria-hidden="true">·</span>
                <span>LV.{progression.level}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[130px]">{isAr ? activeCoach.nameAr : activeCoach.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Zone 2: Clean Wordmark (desktop) */}
        <div
          className="hidden md:flex items-center text-sm lg:text-base font-bold tracking-[0.18em] text-white/90 whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          CARTOON FOOTBALL
        </div>

        {/* Zone 3: Currencies & Minimal Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isOnline && (
            <span
              className="hidden sm:flex items-center gap-1 text-[11px] font-semibold text-amber-300 px-1.5 whitespace-nowrap"
              title={isAr ? 'وضع أوفلاين' : 'Offline'}
            >
              <WifiOff className="w-3.5 h-3.5" />
            </span>
          )}
          {gamepadConnected && (
            <span
              className="hidden sm:flex items-center text-emerald-400 px-1"
              title={isAr ? 'يد التحكم متصلة' : 'Gamepad Connected'}
            >
              <Gamepad2 className="w-4 h-4" />
            </span>
          )}

          {/* Coins & GP Balance — Direct jump to Store */}
          <button
            type="button"
            onMouseEnter={() => menuAudio.playHover()}
            onClick={() => handleAction(() => onNavigate('STORE'))}
            className="flex items-center gap-2.5 px-3 h-9 rounded-lg bg-[#0d182b]/90 hover:bg-[#152642] border border-white/12 text-xs font-bold tabular-nums whitespace-nowrap cursor-pointer transition-colors"
            title={isAr ? 'المتجر والكوينز' : 'Store & Balance'}
          >
            <span className="flex items-center gap-1.5 text-[#f5dfa0]">
              <Coins className="w-3.5 h-3.5 text-[#e0b84c] shrink-0" />
              {save.coins.toLocaleString()}
            </span>
            <span className="text-white/20 hidden sm:inline" aria-hidden="true">|</span>
            <span className="text-[#c8d5e5] hidden sm:inline">{(save.gp ?? 0).toLocaleString()} GP</span>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onMouseEnter={() => menuAudio.playHover()}
              onClick={() => {
                menuAudio.playClick();
                setAudioOpen(false);
                setNotifOpen((v) => !v);
              }}
              aria-label={isAr ? 'الإشعارات' : 'Notifications'}
              className={`relative flex items-center justify-center w-9 h-9 rounded-lg border cursor-pointer transition-colors ${
                notifOpen
                  ? 'bg-[#e0b84c] border-[#f0cf6b] text-[#050a14]'
                  : 'bg-[#0d182b]/90 hover:bg-[#152642] border-white/12 text-[#dce6f2]'
              }`}
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -end-1 min-w-[16px] h-4 px-1 rounded bg-emerald-500 text-[#041219] text-[10px] font-black flex items-center justify-center tabular-nums">
                  {notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute end-0 mt-2 w-72 sm:w-80 rounded-xl bg-[#091222] border border-white/15 shadow-2xl p-3 z-50 anim-slide-up">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                  <span className="text-xs font-bold text-white">
                    {isAr ? 'التنبيهات والمكافآت' : 'Notifications'}
                  </span>
                  <span className="text-[11px] font-semibold text-[#e0b84c] tabular-nums">
                    {notifications.length}
                  </span>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-[#91a5bd] py-3 text-center">
                    {isAr ? 'لا توجد تنبيهات جديدة' : 'All caught up'}
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto pitch-scroll">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleAction(n.onAction)}
                        className="w-full text-start p-2.5 rounded-lg bg-[#101d35] hover:bg-[#182b4d] transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-bold text-white">{n.title}</div>
                        <div className="text-[11px] text-[#9fb1c8] mt-0.5">{n.subtitle}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Stadium Builder */}
          {onOpenStadiumCreator && (
            <button
              type="button"
              onMouseEnter={() => menuAudio.playHover()}
              onClick={() => {
                menuAudio.playClick();
                onOpenStadiumCreator();
              }}
              aria-label={isAr ? 'مصمم الملاعب' : 'Stadium Builder'}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#0d182b]/90 hover:bg-[#152642] border border-white/12 text-cyan-300 cursor-pointer transition-colors"
              title={isAr ? 'مصمم الملاعب ثلاثية الأبعاد' : '3D Custom Stadium Builder'}
            >
              <Building2 className="w-4 h-4" />
            </button>
          )}

          {/* Audio */}
          <div className="relative">
            <button
              type="button"
              onMouseEnter={() => menuAudio.playHover()}
              onClick={() => {
                menuAudio.playClick();
                setNotifOpen(false);
                setAudioOpen((v) => !v);
              }}
              aria-label={isAr ? 'الصوت' : 'Audio'}
              className={`flex items-center justify-center w-9 h-9 rounded-lg border cursor-pointer transition-colors ${
                audioOpen
                  ? 'bg-[#e0b84c] border-[#f0cf6b] text-[#050a14]'
                  : 'bg-[#0d182b]/90 hover:bg-[#152642] border-white/12 text-[#dce6f2]'
              }`}
            >
              {save.settings.soundEnabled && save.settings.soundVolume > 0 ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-rose-400" />
              )}
            </button>

            {audioOpen && (
              <div className="absolute end-0 mt-2 w-64 rounded-xl bg-[#091222] border border-white/15 shadow-2xl p-3.5 z-50 anim-slide-up flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-bold text-white">
                    {isAr ? 'صوت القائمة' : 'Menu Audio'}
                  </span>
                  <span className="text-[11px] font-bold text-[#e0b84c] tabular-nums">
                    {save.settings.soundEnabled ? Math.round(save.settings.soundVolume * 100) : 0}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round((save.settings.soundVolume ?? 0.72) * 100)}
                  onChange={(e) => {
                    const val = Number(e.target.value) / 100;
                    onUpdateSettings({ soundVolume: val, soundEnabled: val > 0 });
                  }}
                  className="accent-[#e0b84c] cursor-pointer"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !save.settings.soundEnabled;
                      onUpdateSettings({ soundEnabled: next });
                      if (next) menuAudio.playClick();
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      save.settings.soundEnabled
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                        : 'bg-[#101d35] border-white/12 text-[#9fb1c8]'
                    }`}
                  >
                    {save.settings.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    <span>{isAr ? 'الأصوات' : 'SFX'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !(save.settings.menuMusicEnabled !== false);
                      onUpdateSettings({ menuMusicEnabled: next });
                      menuAudio.playClick();
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      save.settings.menuMusicEnabled !== false
                        ? 'bg-[#e0b84c]/20 border-[#e0b84c]/55 text-[#f2d06b]'
                        : 'bg-[#101d35] border-white/12 text-[#9fb1c8]'
                    }`}
                  >
                    <Music className="w-3.5 h-3.5" />
                    <span>{isAr ? 'الموسيقى' : 'Music'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Cloud */}
          {onCloudSignIn && !cloudUser && (
            <button
              type="button"
              disabled={cloudBusy}
              onMouseEnter={() => menuAudio.playHover()}
              onClick={() => handleAction(onCloudSignIn)}
              title={isAr ? 'الحفظ السحابي' : 'Cloud Save'}
              className="hidden sm:flex items-center justify-center w-9 h-9 rounded-lg border border-white/12 bg-[#0d182b]/90 hover:bg-[#152642] text-[#cbd8e6] cursor-pointer disabled:opacity-50"
            >
              <Cloud className="w-4 h-4" />
            </button>
          )}
          {cloudUser && (
            <div className="hidden sm:flex items-center gap-1">
              <button
                type="button"
                disabled={cloudBusy}
                onClick={() => onCloudSyncNow && handleAction(onCloudSyncNow)}
                title={cloudSynced ? (isAr ? 'متزامن' : 'Synced') : isAr ? 'مزامنة' : 'Sync Now'}
                className="flex items-center justify-center w-9 h-9 rounded-lg border border-emerald-400/35 bg-emerald-950/60 text-emerald-300 cursor-pointer disabled:opacity-50"
              >
                <CloudCheck className="w-4 h-4" />
              </button>
              {onCloudSignOut && (
                <button
                  type="button"
                  onClick={() => handleAction(onCloudSignOut)}
                  title={isAr ? 'خروج' : 'Sign Out'}
                  className="flex items-center justify-center w-9 h-9 rounded-lg border border-white/12 bg-[#0d182b]/90 hover:bg-[#152642] text-[#cbd8e6] cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Language */}
          <button
            type="button"
            onMouseEnter={() => menuAudio.playHover()}
            onClick={() => handleAction(() => onUpdateSettings({ language: isAr ? 'en' : 'ar' }))}
            className="flex items-center justify-center px-2.5 h-9 rounded-lg border border-white/12 bg-[#0d182b]/90 hover:bg-[#152642] text-xs font-bold text-white cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'EN' : 'AR'}
          </button>
        </div>
      </header>

      {/* OPEN CENTER 3D STAGE — Clean Editorial Hero Typography Only */}
      <main
        className={`relative z-10 flex-1 min-h-0 w-full flex flex-col justify-between safe-pad-x ${
          isShortLandscape ? 'px-5 py-2' : 'px-6 sm:px-10 lg:px-14 py-5 sm:py-8'
        }`}
        onClick={() => {
          if (notifOpen) setNotifOpen(false);
          if (audioOpen) setAudioOpen(false);
        }}
      >
        {/* Quiet Headline & Stadium Context floating on the open start side */}
        <div className="flex flex-col gap-1.5 max-w-md pointer-events-none">
          <div className="text-[11px] sm:text-xs font-medium tracking-wide text-[#e0b84c]/95">
            {isAr ? activeStadium.nameAr : activeStadium.name} · {save.settings.formation11} · {isAr ? activeCoach.tacticLabelAr : activeCoach.tacticLabel}
          </div>
          <h1
            className={`${
              isShortLandscape ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-5xl lg:text-6xl'
            } font-bold tracking-tight text-white leading-[1.02] drop-shadow-md`}
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            {isAr ? 'مباراة اليوم' : 'Matchday'}
          </h1>
          {!isShortLandscape && (
            <div className="text-xs sm:text-sm text-[#cbd8e6] tabular-nums mt-0.5">
              {isAr ? activeKit.nameAr : activeKit.name}
              <span className="mx-2 text-white/35">vs</span>
              {isAr ? awayTeam.nameAr : awayTeam.name}
              <span className="mx-2 text-white/30">·</span>
              <span className="text-[#9fb1c8]">
                {save.wins}W - {save.draws}D - {save.losses}L
              </span>
            </div>
          )}
        </div>

        {/* Bottom-edge minimal Hero Star Switcher floating subtly on open flank */}
        {heroPlayer && !drawerNav && (
          <div className="flex items-end justify-between gap-4 pb-1 pointer-events-none">
            <div className="pointer-events-auto hidden sm:flex items-center gap-3">
              <button
                type="button"
                onMouseEnter={() => menuAudio.playHover()}
                onClick={() => handleAction(() => onNavigate('PACKS'))}
                className="flex items-center gap-2 text-xs font-semibold text-[#f5dfa0] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <PackageOpen className="w-4 h-4 text-[#e0b84c]" />
                <span>{isAr ? 'باكدجات الأساطير والمدربين' : 'Legends & Manager Packs'}</span>
              </button>
              <span className="text-white/25" aria-hidden="true">·</span>
              <button
                type="button"
                onMouseEnter={() => menuAudio.playHover()}
                onClick={() => handleAction(() => onNavigate('SQUAD'))}
                className="flex items-center gap-2 text-xs font-semibold text-[#c8d5e5] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shield className="w-4 h-4 text-emerald-400" />
                <span>{isAr ? 'التشكيلة والتكتيك' : 'Squad & Tactics'}</span>
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-3 ms-auto">
              <button
                type="button"
                onMouseEnter={() => menuAudio.playHover()}
                onClick={() => {
                  menuAudio.playClick();
                  setHeroIdx((i) => (i - 1 + heroCandidates.length) % heroCandidates.length);
                }}
                aria-label={isAr ? 'اللاعب السابق' : 'Previous Star'}
                className="w-8 h-8 rounded-lg bg-[#091222]/75 hover:bg-[#152642] border border-white/15 flex items-center justify-center text-[#dce6f2] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="text-end min-w-[130px]">
                <div className="text-[11px] font-semibold text-[#e0b84c] tabular-nums">
                  #{heroPlayer.number} · {heroPlayer.position} · OVR {heroPlayer.ovr}
                </div>
                <div className="text-sm sm:text-base font-bold text-white truncate max-w-[180px]">
                  {isAr ? heroPlayer.nameAr : heroPlayer.name}
                </div>
              </div>
              <button
                type="button"
                onMouseEnter={() => menuAudio.playHover()}
                onClick={() => {
                  menuAudio.playClick();
                  setHeroIdx((i) => (i + 1) % heroCandidates.length);
                }}
                aria-label={isAr ? 'اللاعب التالي' : 'Next Star'}
                className="w-8 h-8 rounded-lg bg-[#091222]/75 hover:bg-[#152642] border border-white/15 flex items-center justify-center text-[#dce6f2] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>

      {/* SLIDE-UP CONTEXTUAL DRAWER (Only visible when user picks a tab) */}
      {drawerNav && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-center px-3 sm:px-6 pb-[84px] sm:pb-[88px]"
          onClick={() => setDrawerNav(null)}
        >
          <section
            key={drawerNav}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-2xl bg-[#08101f]/95 border border-white/15 shadow-2xl p-4 sm:p-5 anim-slide-up max-h-[58dvh] overflow-y-auto pitch-scroll"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3.5">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white">
                  {drawerNav === 'PLAY' && (isAr ? 'أوضاع اللعب الرسمية' : 'Match Modes')}
                  {drawerNav === 'MY_TEAM' && (isAr ? 'إدارة الفريق والتكتيك' : 'My Team & Tactics')}
                  {drawerNav === 'CAREER' && (isAr ? 'أطوار المسيرة والماستر ليج' : 'Career & Master League')}
                  {drawerNav === 'TRAINING' && (isAr ? 'التدريب والمهارات' : 'Training Arena')}
                  {drawerNav === 'ONLINE' && (isAr ? 'اللعب عبر الإنترنت' : 'Online Arena')}
                  {drawerNav === 'FRIEND_MATCH' && (isAr ? 'مباراة مع الأصدقاء' : 'Friend Match')}
                  {drawerNav === 'STORE' && (isAr ? 'المتجر والباكدجات والمكافآت' : 'Store, Packs & Rewards')}
                  {drawerNav === 'SETTINGS' && (isAr ? 'الإعدادات والاستوديو' : 'Settings & Studio')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerNav(null)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {drawerNav === 'PLAY' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleAction(onOpenMatchHub)}
                  className="flex flex-col items-start gap-1 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-start cursor-pointer transition-colors"
                >
                  <Swords className="w-5 h-5 text-[#e0b84c]" />
                  <span className="text-sm font-bold text-white mt-1">{isAr ? 'مباراة 11 ضد 11' : '11v11 Match'}</span>
                  <span className="text-[11px] text-[#9fb1c8]">{isAr ? 'اختيار الأندية، الملعب والصعوبة' : 'Choose clubs, stadium & difficulty'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigate('CUP'))}
                  className="flex flex-col items-start gap-1 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-start cursor-pointer transition-colors"
                >
                  <Trophy className="w-5 h-5 text-[#e0b84c]" />
                  <span className="text-sm font-bold text-white mt-1">{isAr ? 'البطولات والكأس' : 'Tournament & Cup'}</span>
                  <span className="text-[11px] text-[#9fb1c8] tabular-nums">{isAr ? `الكؤوس: ${save.cup.titles}` : `Titles won: ${save.cup.titles}`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(onOpenMatchHub)}
                  className="flex flex-col items-start gap-1 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-start cursor-pointer transition-colors"
                >
                  <Sliders className="w-5 h-5 text-sky-400" />
                  <span className="text-sm font-bold text-white mt-1">{isAr ? 'مباراة مخصصة' : 'Custom Match'}</span>
                  <span className="text-[11px] text-[#9fb1c8]">{isAr ? 'الطقس، الوقت وإعدادات الملاعب' : 'Weather, time & stadium presets'}</span>
                </button>
              </div>
            )}

            {drawerNav === 'MY_TEAM' && (
              <div className="flex flex-col gap-3.5">
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {lineupPlayers.slice(0, 6).map((pl) => {
                    const portrait = getPlayerPortrait(pl.id);
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => handleAction(() => onNavigate('SQUAD'))}
                        className="flex flex-col rounded-lg overflow-hidden bg-[#0f1c33] border border-white/10 hover:border-[#e0b84c]/70 transition-colors cursor-pointer text-start"
                      >
                        <div className="relative aspect-[4/4.2] bg-[#0a1426] overflow-hidden">
                          {portrait ? (
                            <img
                              src={portrait.src}
                              alt={isAr ? pl.nameAr : pl.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-sm font-black text-[#e0b84c]">
                              {pl.number}
                            </div>
                          )}
                          <span className="absolute top-1 start-1 px-1 rounded bg-[#050a14]/90 text-[10px] font-bold text-[#e0b84c] tabular-nums">
                            {pl.ovr}
                          </span>
                        </div>
                        <div className="px-1.5 py-1 text-[10px] font-semibold text-white truncate">
                          {isAr ? pl.nameAr.split(' ').slice(-1)[0] : pl.shirtName}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleAction(() => onNavigate('SQUAD'))}
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#e0b84c] hover:bg-[#ebca66] text-[#050a14] font-bold text-xs cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Shield className="w-4 h-4" />
                      <span>{isAr ? 'التشكيلة، التكتيك والمدرب' : 'Squad, Tactics & Coach'}</span>
                    </span>
                    <ChevronRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(() => (onOpenKitCustomizer ? onOpenKitCustomizer() : onNavigate('SQUAD')))}
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-bold text-white cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Palette className="w-4 h-4 text-[#e0b84c]" />
                      <span>{isAr ? 'تخصيص القميص والشعار' : 'Customize Kit & Crest'}</span>
                    </span>
                    <span
                      className="w-4 h-4 rounded-sm border border-white/40 shrink-0"
                      style={{ background: `linear-gradient(135deg, ${activeKit.primary} 50%, ${activeKit.secondary} 50%)` }}
                    />
                  </button>
                </div>
              </div>
            )}

            {drawerNav === 'CAREER' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigate('MASTER_LEAGUE'))}
                  className="flex flex-col items-start gap-1.5 p-3.5 rounded-xl bg-[#e0b84c] hover:bg-[#ebca66] text-[#050a14] text-start cursor-pointer transition-colors"
                >
                  <Crown className="w-5 h-5" />
                  <span className="text-sm font-bold">{isAr ? 'الماستر ليج' : 'Master League'}</span>
                  <span className="text-[11px] opacity-85">{isAr ? 'اصعد بالنادي مع الكشافين والرعاية' : 'Climb divisions with scouting & sponsors'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigate('MANAGER_CAREER'))}
                  className="flex flex-col items-start gap-1.5 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-start cursor-pointer transition-colors"
                >
                  <Briefcase className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm font-bold text-white">{isAr ? 'مسيرة مدرب' : 'Manager Career'}</span>
                  <span className="text-[11px] text-[#9fb1c8]">{isAr ? 'الانتقالات والميزانية والمواسم' : 'Transfers, budget & seasons'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigate('PLAYER_CAREER'))}
                  className="flex flex-col items-start gap-1.5 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-start cursor-pointer transition-colors"
                >
                  <User className="w-5 h-5 text-sky-400" />
                  <span className="text-sm font-bold text-white">{isAr ? 'مسيرة لاعب' : 'Player Career'}</span>
                  <span className="text-[11px] text-[#9fb1c8]">{isAr ? 'طوّر نجمك وانتقل لأكبر الأندية' : 'Build your pro & sign for top clubs'}</span>
                </button>
              </div>
            )}

            {drawerNav === 'TRAINING' && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  [
                    { id: 'FREE_PLAY', ar: 'تدريب حر', en: 'Free Play', icon: Target },
                    { id: 'SHOOTING', ar: 'التسديد', en: 'Shooting', icon: Flame },
                    { id: 'FREE_KICKS', ar: 'الركلات الحرة', en: 'Free Kicks', icon: Sparkles },
                    { id: 'CORNERS', ar: 'العرضيات والركنيات', en: 'Crossing', icon: Award },
                    { id: 'PENALTIES', ar: 'ركلات الجزاء', en: 'Penalties', icon: Shield },
                  ] as const
                ).map((drill) => {
                  const DIcon = drill.icon;
                  return (
                    <button
                      key={drill.id}
                      type="button"
                      onClick={() => handleAction(() => (onStartTraining ? onStartTraining(drill.id) : onOpenMatchHub()))}
                      className="flex flex-col items-center gap-2 p-3 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-center cursor-pointer transition-colors"
                    >
                      <DIcon className="w-5 h-5 text-emerald-400" />
                      <span className="text-xs font-bold text-white">{isAr ? drill.ar : drill.en}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {drawerNav === 'ONLINE' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigate('MULTIPLAYER'))}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#041219] font-bold text-xs cursor-pointer"
                >
                  <Wifi className="w-5 h-5 shrink-0" />
                  <span className="text-start">
                    <span className="block text-sm">{isAr ? 'غرف اللعب أونلاين' : 'Online Lobbies'}</span>
                    <span className="block text-[11px] opacity-80">{isOnline ? (isAr ? 'متصل الآن' : 'Connected') : isAr ? 'غير متصل' : 'Offline'}</span>
                  </span>
                </button>
                {onOpenFriends && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenFriends)}
                    className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-bold text-white cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Users className="w-5 h-5 text-sky-400" />
                      <span>{isAr ? 'الأصدقاء والتحديات' : 'Friends & Invites'}</span>
                    </span>
                    {pendingFriendAlerts > 0 && (
                      <span className="text-xs font-bold text-rose-400 tabular-nums">{pendingFriendAlerts}</span>
                    )}
                  </button>
                )}
                {onOpenLeaderboard && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenLeaderboard)}
                    className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-bold text-white cursor-pointer"
                  >
                    <Award className="w-5 h-5 text-[#e0b84c]" />
                    <span>{isAr ? 'لوحة المتصدرين' : 'Leaderboard'}</span>
                  </button>
                )}
              </div>
            )}

            {drawerNav === 'FRIEND_MATCH' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {onOpenFriends && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenFriends)}
                    className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-[#e0b84c] hover:bg-[#ebca66] text-[#050a14] font-bold text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Users className="w-5 h-5" />
                      <span>{isAr ? 'قائمة الأصدقاء' : 'Friends List'}</span>
                    </span>
                    {pendingFriendAlerts > 0 && (
                      <span className="text-xs font-black tabular-nums">{pendingFriendAlerts}</span>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleAction(() => (onOpenFriendLobby ? onOpenFriendLobby() : onNavigate('MULTIPLAYER')))}
                  className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-bold text-white cursor-pointer"
                >
                  <Wifi className="w-5 h-5 text-sky-400" />
                  <span>{isAr ? 'غرفة بكود دعوة' : 'Invite Code Room'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(() => (onStartLocalMP ? onStartLocalMP() : onNavigate('MULTIPLAYER')))}
                  className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-bold text-white cursor-pointer"
                >
                  <Gamepad2 className="w-5 h-5 text-emerald-400" />
                  <span>{isAr ? 'لعب محلي 2P' : 'Local 2P Clash'}</span>
                </button>
                {onOpenMobilePads && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenMobilePads)}
                    className="sm:col-span-3 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-semibold text-[#cbd8e6] cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4 text-sky-400" />
                    <span>
                      {isAr ? 'ربط دراعات الهاتف اللاسلكية' : 'Pair Wireless Mobile Pads'}
                      {mobilePadsCount > 0 ? ` (${mobilePadsCount})` : ''}
                    </span>
                  </button>
                )}
              </div>
            )}

            {drawerNav === 'STORE' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigate('PACKS'))}
                  className="flex flex-col items-start gap-1.5 p-3.5 rounded-xl bg-[#e0b84c] hover:bg-[#ebca66] text-[#050a14] text-start cursor-pointer"
                >
                  <PackageOpen className="w-5 h-5" />
                  <span className="text-sm font-bold">{isAr ? 'باكدجات النجوم والمدربين' : 'Star & Manager Packs'}</span>
                  <span className="text-[11px] opacity-85">{isAr ? 'افتح باكدج مع مشهد ظهور داخل الملعب' : 'Open packs with 3D stadium walkout'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigate('STORE'))}
                  className="flex flex-col items-start gap-1.5 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-start cursor-pointer"
                >
                  <Store className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm font-bold text-white">{isAr ? 'متجر الكوينز و GP' : 'Coins & GP Store'}</span>
                  <span className="text-[11px] text-[#9fb1c8] tabular-nums">{save.coins.toLocaleString()} Coins · {(save.gp ?? 0).toLocaleString()} GP</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigate('REWARDS'))}
                  className="flex flex-col items-start gap-1.5 p-3.5 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-start cursor-pointer"
                >
                  <Gift className="w-5 h-5 text-amber-300" />
                  <span className="text-sm font-bold text-white">{isAr ? 'المهام والمكافآت' : 'Missions & Rewards'}</span>
                  <span className="text-[11px] text-[#9fb1c8] tabular-nums">
                    {notifications.length > 0
                      ? isAr ? `${notifications.length} مكافآت جاهزة` : `${notifications.length} ready to claim`
                      : isAr ? 'هدايا يومية وموسمية' : 'Daily & season gifts'}
                  </span>
                </button>
              </div>
            )}

            {drawerNav === 'SETTINGS' && (
              <div className="flex flex-col gap-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAction(() => onNavigate('SETTINGS'))}
                    className="flex items-center gap-2 px-3.5 py-3 rounded-xl bg-[#e0b84c] hover:bg-[#ebca66] text-[#050a14] font-bold text-xs cursor-pointer"
                  >
                    <Settings className="w-4 h-4 shrink-0" />
                    <span>{isAr ? 'إعدادات اللعبة' : 'Game Settings'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(() => onNavigate('ANIMATION_PACK_3D'))}
                    className="flex items-center gap-2 px-3.5 py-3 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-bold text-white cursor-pointer"
                  >
                    <Film className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>{isAr ? 'حركات 3D' : '3D Motions'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(() => onNavigate('ANIMATION_STUDIO'))}
                    className="flex items-center gap-2 px-3.5 py-3 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-bold text-white cursor-pointer"
                  >
                    <Film className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{isAr ? 'استوديو الحركة' : 'Animation Studio'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(() => onNavigate('ENGINE_STUDIO'))}
                    className="flex items-center gap-2 px-3.5 py-3 rounded-xl bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-bold text-white cursor-pointer"
                  >
                    <Cpu className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{isAr ? 'المحرك والفيزياء' : 'Engine Studio'}</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleAction(() => void requestFullscreenLandscape())}
                    className="flex items-center gap-1.5 py-2 px-3 rounded-lg bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-semibold text-[#cbd8e6] cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'ملء الشاشة' : 'Fullscreen'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(() => onNavigate('ADMIN'))}
                    className="flex items-center gap-1.5 py-2 px-3 rounded-lg bg-[#0f1c33] hover:bg-[#16294a] border border-white/10 text-xs font-semibold text-[#cbd8e6] cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>{isAr ? 'لوحة الإدارة' : 'Live Ops'}</span>
                  </button>
                  <PWAInstallButton isAr={isAr} compact={isShortLandscape} />
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* SLEEK SINGLE BOTTOM DOCK: Primary Play CTA + Clean Single-Line Nav Tabs */}
      <footer
        className={`relative z-40 w-full border-t border-white/12 bg-[#050a14]/90 safe-pad-x safe-pad-b shrink-0 ${
          isShortLandscape ? 'px-4 py-2' : 'px-4 sm:px-8 py-3'
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Primary CTA: Quick Match */}
          <button
            type="button"
            onMouseEnter={() => menuAudio.playHover()}
            onClick={() =>
              handleAction(() => (onQuickKickoff ? onQuickKickoff() : onOpenMatchHub()))
            }
            className={`ui-pressable flex items-center gap-2.5 ${
              isShortLandscape ? 'px-4 py-2' : 'px-5 sm:px-6 py-2.5 sm:py-3'
            } rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#041219] font-extrabold text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition-colors`}
          >
            <Play className="w-4 h-4 fill-[#041219] shrink-0" />
            <span>{isAr ? 'العب الآن' : 'Quick Match'}</span>
          </button>

          {/* Horizontal Single-Line Navigation Tabs */}
          <nav
            aria-label={isAr ? 'القائمة الرئيسية' : 'Main Navigation'}
            className="flex items-center gap-1 overflow-x-auto no-scrollbar"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = drawerNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => menuAudio.playHover()}
                  onClick={() => handleToggleNav(item.id)}
                  className={`flex items-center gap-1.5 px-3 ${
                    isShortLandscape ? 'py-2' : 'py-2.5'
                  } rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#e0b84c] text-[#050a14]'
                      : 'text-[#cbd8e6] hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </footer>
    </div>
  );
}
