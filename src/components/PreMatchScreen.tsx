import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Palette,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  CloudRain,
  CloudSnow,
  Sunset,
  Moon,
} from 'lucide-react';
import { menuAudio } from '../game/menuAudio';
import { resolveActiveHomeKit } from '../data/clubIdentity';
import { HOME_KIT, AWAY_KIT, getPlayerById } from '../data/players';
import { REAL_STADIUMS, getStadiumById } from '../data/stadiums';
import {
  applyKitVariantToKit,
  buildClubRoster,
  computeKitColorDistance,
  detectKitClash,
  getTeamById,
  resolveTeamKitVariant,
  teamToKit,
} from '../data/teams';
import { getEffectiveFormationSlots } from '../game/tacticsSystem';
import { getConditionMeta } from '../utils/playerForm';
import type {
  DifficultyLevel,
  GameSettings,
  KitVariantSlot,
  MatchContextType,
  MatchMode,
  SaveData,
  TeamKit,
  WeatherMode,
} from '../types/game';
import pitchTacticsBg from '../assets/images/efootball_pitch_tactics_1797683396693.jpg';

interface PreMatchScreenProps {
  save: SaveData;
  matchMode: MatchMode;
  matchContext: MatchContextType;
  difficultyOverride?: DifficultyLevel;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onStartMatch: () => void;
  onBack: () => void;
}

const KIT_SLOTS: Array<{ id: KitVariantSlot; en: string; ar: string }> = [
  { id: 'HOME', en: 'Home Kit', ar: 'الأساسي' },
  { id: 'AWAY', en: 'Away Kit', ar: 'الاحتياطي' },
  { id: 'THIRD', en: '3rd Kit', ar: 'الثالث' },
  { id: 'CUSTOM', en: 'Custom', ar: 'مخصص' },
];

const SHIRT_SWATCHES = [
  '#f8fafc',
  '#111827',
  '#dc2626',
  '#991b1b',
  '#1d4ed8',
  '#0f1d45',
  '#0284c7',
  '#15803d',
  '#facc15',
  '#7c3aed',
  '#d97706',
  '#701a37',
];

const SHORTS_SWATCHES = ['#f8fafc', '#111827', '#1e3a8a', '#991b1b', '#065f46', '#eab308'];

const GK_SWATCHES = ['#15803d', '#eab308', '#0284c7', '#111827', '#dc2626', '#7c3aed', '#f97316'];

const WEATHER_OPTIONS: Array<{ id: WeatherMode; en: string; ar: string }> = [
  { id: 'NIGHT', en: 'Night', ar: 'ليلي' },
  { id: 'DAY', en: 'Day', ar: 'نهاري' },
  { id: 'SUNSET', en: 'Sunset', ar: 'غروب' },
  { id: 'RAIN', en: 'Rain', ar: 'مطر' },
  { id: 'SNOW', en: 'Snow', ar: 'ثلج' },
];

const DIFFICULTIES: Array<{ id: DifficultyLevel; en: string; ar: string }> = [
  { id: 'BEGINNER', en: 'Beginner', ar: 'مبتدئ' },
  { id: 'EASY', en: 'Easy', ar: 'سهل' },
  { id: 'NORMAL', en: 'Normal', ar: 'عادي' },
  { id: 'HARD', en: 'Hard', ar: 'صعب' },
  { id: 'PRO', en: 'Pro', ar: 'محترف' },
  { id: 'LEGEND', en: 'Legend', ar: 'أسطوري' },
];

/** Full PES-style 2D Football Uniform SVG (Shirt + Shorts + Socks + Secondary GK Uniform) */
function FullKitPreviewSvg({
  kit,
  shortName,
  gkLabel,
}: {
  kit: TeamKit;
  shortName: string;
  gkLabel: string;
}) {
  return (
    <div className="relative flex items-end justify-center gap-4 select-none py-2">
      {/* Main Outfield Player Kit */}
      <svg viewBox="0 0 180 230" className="w-40 h-52 sm:w-44 sm:h-56 drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]">
        <defs>
          <linearGradient id={`shade-${shortName}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
            <stop offset="55%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        {/* Ground Shadow */}
        <ellipse cx="90" cy="218" rx="44" ry="7" fill="#000000" fillOpacity="0.45" />

        {/* Socks */}
        <rect x="64" y="176" width="17" height="36" rx="4" fill={kit.socks} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <rect x="99" y="176" width="17" height="36" rx="4" fill={kit.socks} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <rect x="64" y="180" width="17" height="4" fill={kit.secondary} />
        <rect x="99" y="180" width="17" height="4" fill={kit.secondary} />

        {/* Shorts */}
        <path
          d="M57 126 L123 126 L129 170 L95 170 L90 148 L85 170 L51 170 Z"
          fill={kit.shorts}
          stroke="rgba(255,255,255,0.24)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <rect x="53" y="164" width="32" height="3" fill={kit.secondary} opacity="0.85" />
        <rect x="95" y="164" width="32" height="3" fill={kit.secondary} opacity="0.85" />

        {/* Jersey Torso + Sleeves */}
        <path
          d="M62 20 L118 20 L154 46 L142 78 L123 68 L123 126 L57 126 L57 68 L38 78 L26 46 Z"
          fill={kit.primary}
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Chest Diagonal Sash / Center Trim */}
        <path d="M57 58 L123 58 L123 68 L57 68 Z" fill={kit.secondary} opacity="0.92" />
        {/* Sleeve Cuffs */}
        <path d="M35 74 L43 78 L53 50 L45 46 Z" fill={kit.secondary} opacity="0.9" />
        <path d="M145 74 L137 78 L127 50 L135 46 Z" fill={kit.secondary} opacity="0.9" />

        {/* Collar */}
        <path d="M75 20 Q90 34 105 20 L100 17 Q90 27 80 17 Z" fill={kit.secondary} />

        {/* Subtle 3D shading */}
        <path
          d="M62 20 L118 20 L154 46 L142 78 L123 68 L123 126 L57 126 L57 68 L38 78 L26 46 Z"
          fill={`url(#shade-${shortName})`}
        />

        {/* Club Code Chest Badge */}
        <rect x="96" y="34" width="20" height="14" rx="3" fill={kit.accent} stroke="#ffffff" strokeWidth="1" />
        <text
          x="106"
          y="44"
          textAnchor="middle"
          fontSize="7.5"
          fontWeight="800"
          fill="#ffffff"
          fontFamily="ui-sans-serif, system-ui"
        >
          {shortName.slice(0, 3)}
        </text>
      </svg>

      {/* Goalkeeper Kit Mini Preview */}
      <div className="flex flex-col items-center gap-1 pb-2">
        <svg viewBox="0 0 90 110" className="w-16 h-20 drop-shadow-[0_8px_14px_rgba(0,0,0,0.55)]">
          <path
            d="M28 12 L62 12 L82 28 L74 46 L63 40 L63 76 L27 76 L27 40 L16 46 L8 28 Z"
            fill={kit.gkPrimary}
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M36 12 Q45 21 54 12" fill="none" stroke={kit.gkSecondary} strokeWidth="2.4" />
          <rect x="28" y="76" width="34" height="24" rx="3" fill="#0f172a" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
        </svg>
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{gkLabel}</span>
      </div>
    </div>
  );
}

function WeatherIcon({ mode }: { mode: WeatherMode }) {
  if (mode === 'DAY') return <Sun className="w-3.5 h-3.5" />;
  if (mode === 'SUNSET') return <Sunset className="w-3.5 h-3.5" />;
  if (mode === 'RAIN') return <CloudRain className="w-3.5 h-3.5" />;
  if (mode === 'SNOW') return <CloudSnow className="w-3.5 h-3.5" />;
  return <Moon className="w-3.5 h-3.5" />;
}

export function PreMatchScreen({
  save,
  matchMode,
  matchContext,
  difficultyOverride,
  onUpdateSettings,
  onStartMatch,
  onBack,
}: PreMatchScreenProps) {
  const settings = save.settings;
  const isAr = settings.language === 'ar';
  const [customizeSide, setCustomizeSide] = useState<'HOME' | 'AWAY'>('HOME');
  const [pieceTarget, setPieceTarget] = useState<'PRIMARY' | 'SECONDARY' | 'SHORTS' | 'GK'>('PRIMARY');

  const homeTeamInfo = useMemo(
    () => getTeamById(settings.homeTeamId ?? 'team_real_madrid'),
    [settings.homeTeamId],
  );
  const awayTeamInfo = useMemo(
    () => getTeamById(settings.awayTeamId ?? 'team_barcelona'),
    [settings.awayTeamId],
  );

  const homeBaseKit = useMemo(() => {
    if (!settings.homeUseClubSquad && save.customClub) {
      return resolveActiveHomeKit(save);
    }
    return settings.homeTeamId ? teamToKit(homeTeamInfo) : HOME_KIT;
  }, [homeTeamInfo, save, settings.homeTeamId, settings.homeUseClubSquad]);

  const homeSlot: KitVariantSlot = settings.homeKitSlot ?? 'HOME';
  const awaySlot: KitVariantSlot = settings.awayKitSlot ?? 'HOME';

  const resolvedHomeKit = useMemo(
    () =>
      applyKitVariantToKit(
        homeBaseKit,
        homeSlot,
        {
          primary: settings.homeKitColorOverride,
          secondary: settings.homeSecondaryColorOverride,
          shorts: settings.homeShortsColorOverride,
          gkPrimary: settings.homeGkColorOverride,
        },
        settings.homeTeamId ?? 'home_custom',
      ),
    [
      homeBaseKit,
      homeSlot,
      settings.homeGkColorOverride,
      settings.homeKitColorOverride,
      settings.homeSecondaryColorOverride,
      settings.homeShortsColorOverride,
      settings.homeTeamId,
    ],
  );

  const resolvedAwayKit = useMemo(
    () =>
      settings.awayTeamId
        ? resolveTeamKitVariant(awayTeamInfo, awaySlot, {
            primary: settings.awayKitColorOverride,
            secondary: settings.awaySecondaryColorOverride,
            shorts: settings.awayShortsColorOverride,
            gkPrimary: settings.awayGkColorOverride,
          })
        : applyKitVariantToKit(
            AWAY_KIT,
            awaySlot,
            {
              primary: settings.awayKitColorOverride,
              secondary: settings.awaySecondaryColorOverride,
              shorts: settings.awayShortsColorOverride,
              gkPrimary: settings.awayGkColorOverride,
            },
            'away_default',
          ),
    [
      awaySlot,
      awayTeamInfo,
      settings.awayGkColorOverride,
      settings.awayKitColorOverride,
      settings.awaySecondaryColorOverride,
      settings.awayShortsColorOverride,
      settings.awayTeamId,
    ],
  );

  const hasClash = useMemo(
    () => detectKitClash(resolvedHomeKit, resolvedAwayKit),
    [resolvedHomeKit, resolvedAwayKit],
  );

  const stadium = useMemo(
    () => getStadiumById(settings.stadiumId, save.customStadiums),
    [save.customStadiums, settings.stadiumId],
  );
  const allStadiums = useMemo(
    () => [...REAL_STADIUMS, ...(save.customStadiums ?? [])],
    [save.customStadiums],
  );

  const activeDifficulty = difficultyOverride ?? settings.difficulty;

  // Star Players + Live Matchday Form Preview
  const homeStars = useMemo(() => {
    const roles = getEffectiveFormationSlots(settings).map((s) => s.role);
    const list =
      settings.homeUseClubSquad && settings.homeTeamId
        ? buildClubRoster(homeTeamInfo, roles)
        : save.lineup11Ids.map((id) => getPlayerById(id));
    return [...list].sort((a, b) => b.ovr - a.ovr).slice(0, 3);
  }, [homeTeamInfo, save.lineup11Ids, settings]);

  const awayStars = useMemo(() => {
    const roles = getEffectiveFormationSlots(settings).map((s) => s.role);
    const list = buildClubRoster(awayTeamInfo, roles);
    return [...list].sort((a, b) => b.ovr - a.ovr).slice(0, 3);
  }, [awayTeamInfo]);

  const selectSlot = (side: 'HOME' | 'AWAY', slot: KitVariantSlot) => {
    if (side === 'HOME') {
      if (slot === 'CUSTOM') {
        onUpdateSettings({
          homeKitSlot: 'CUSTOM',
          homeKitColorOverride: settings.homeKitColorOverride ?? resolvedHomeKit.primary,
          homeSecondaryColorOverride: settings.homeSecondaryColorOverride ?? resolvedHomeKit.secondary,
          homeShortsColorOverride: settings.homeShortsColorOverride ?? resolvedHomeKit.shorts,
          homeGkColorOverride: settings.homeGkColorOverride ?? resolvedHomeKit.gkPrimary,
        });
      } else {
        onUpdateSettings({
          homeKitSlot: slot,
          homeKitColorOverride: undefined,
          homeSecondaryColorOverride: undefined,
          homeShortsColorOverride: undefined,
          homeGkColorOverride: undefined,
        });
      }
      setCustomizeSide('HOME');
    } else {
      if (slot === 'CUSTOM') {
        onUpdateSettings({
          awayKitSlot: 'CUSTOM',
          awayKitColorOverride: settings.awayKitColorOverride ?? resolvedAwayKit.primary,
          awaySecondaryColorOverride: settings.awaySecondaryColorOverride ?? resolvedAwayKit.secondary,
          awayShortsColorOverride: settings.awayShortsColorOverride ?? resolvedAwayKit.shorts,
          awayGkColorOverride: settings.awayGkColorOverride ?? resolvedAwayKit.gkPrimary,
        });
      } else {
        onUpdateSettings({
          awayKitSlot: slot,
          awayKitColorOverride: undefined,
          awaySecondaryColorOverride: undefined,
          awayShortsColorOverride: undefined,
          awayGkColorOverride: undefined,
        });
      }
      setCustomizeSide('AWAY');
    }
  };

  const applyColorChoice = (hex: string) => {
    if (customizeSide === 'HOME') {
      if (pieceTarget === 'PRIMARY') {
        onUpdateSettings({ homeKitSlot: 'CUSTOM', homeKitColorOverride: hex });
      } else if (pieceTarget === 'SECONDARY') {
        onUpdateSettings({ homeKitSlot: 'CUSTOM', homeSecondaryColorOverride: hex });
      } else if (pieceTarget === 'SHORTS') {
        onUpdateSettings({ homeKitSlot: 'CUSTOM', homeShortsColorOverride: hex });
      } else {
        onUpdateSettings({ homeKitSlot: 'CUSTOM', homeGkColorOverride: hex });
      }
    } else {
      if (pieceTarget === 'PRIMARY') {
        onUpdateSettings({ awayKitSlot: 'CUSTOM', awayKitColorOverride: hex });
      } else if (pieceTarget === 'SECONDARY') {
        onUpdateSettings({ awayKitSlot: 'CUSTOM', awaySecondaryColorOverride: hex });
      } else if (pieceTarget === 'SHORTS') {
        onUpdateSettings({ awayKitSlot: 'CUSTOM', awayShortsColorOverride: hex });
      } else {
        onUpdateSettings({ awayKitSlot: 'CUSTOM', awayGkColorOverride: hex });
      }
    }
  };

  const autoFixContrast = () => {
    const baseAway = settings.awayTeamId ? teamToKit(awayTeamInfo) : AWAY_KIT;
    const awayAlt = applyKitVariantToKit(baseAway, 'AWAY', undefined, awayTeamInfo.id);
    const awayThird = applyKitVariantToKit(baseAway, 'THIRD', undefined, awayTeamInfo.id);
    const dAway = computeKitColorDistance(resolvedHomeKit.primary, awayAlt.primary);
    const dThird = computeKitColorDistance(resolvedHomeKit.primary, awayThird.primary);
    const bestSlot: KitVariantSlot = dThird > dAway ? 'THIRD' : 'AWAY';
    onUpdateSettings({
      awayKitSlot: bestSlot,
      awayKitColorOverride: undefined,
      awaySecondaryColorOverride: undefined,
      awayShortsColorOverride: undefined,
      awayGkColorOverride: undefined,
    });
  };

  const resetAllKits = () => {
    onUpdateSettings({
      homeKitSlot: 'HOME',
      awayKitSlot: 'HOME',
      homeKitColorOverride: undefined,
      homeSecondaryColorOverride: undefined,
      homeShortsColorOverride: undefined,
      homeGkColorOverride: undefined,
      awayKitColorOverride: undefined,
      awaySecondaryColorOverride: undefined,
      awayShortsColorOverride: undefined,
      awayGkColorOverride: undefined,
    });
  };

  const homeDisplayName =
    !settings.homeUseClubSquad && save.customClub?.clubName
      ? isAr
        ? save.customClub.clubNameAr || save.customClub.clubName
        : save.customClub.clubName
      : isAr
      ? homeTeamInfo.nameAr
      : homeTeamInfo.name;
  const awayDisplayName = isAr ? awayTeamInfo.nameAr : awayTeamInfo.name;

  const activeCustomKit = customizeSide === 'HOME' ? resolvedHomeKit : resolvedAwayKit;
  const activeSwatchList =
    pieceTarget === 'SHORTS'
      ? SHORTS_SWATCHES
      : pieceTarget === 'GK'
      ? GK_SWATCHES
      : SHIRT_SWATCHES;
  const activePieceHex =
    pieceTarget === 'PRIMARY'
      ? activeCustomKit.primary
      : pieceTarget === 'SECONDARY'
      ? activeCustomKit.secondary
      : pieceTarget === 'SHORTS'
      ? activeCustomKit.shorts
      : activeCustomKit.gkPrimary;

  const contextLabel =
    matchContext === 'LOCAL_MP'
      ? isAr
        ? 'مباراة محلية P1 ضد P2'
        : 'LOCAL VERSUS 1P vs 2P'
      : matchContext === 'CUP'
      ? isAr
        ? 'بطولة الكأس والدوري'
        : 'TOURNAMENT FIXTURE'
      : isAr
      ? 'مباراة ودية — اختيار الأطقم'
      : 'PRE-MATCH KIT SELECTION';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative w-full h-full overflow-y-auto bg-[#070b14] text-slate-100 select-none"
    >
      {/* Stadium Pitch Backdrop */}
      <div
        className="fixed inset-0 bg-cover bg-center opacity-20 pointer-events-none"
        style={{ backgroundImage: `url(${pitchTacticsBg})` }}
      />
      <div className="fixed inset-0 bg-gradient-to-b from-[#070b14]/95 via-[#0b1324]/90 to-[#060911]/98 pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col gap-4 min-h-full">
        {/* Top Broadcast Bar */}
        <header className="anim-slide-up flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                menuAudio.playTransition();
                onBack();
              }}
              onMouseEnter={() => menuAudio.playHover()}
              className="ui-pressable flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-white/10 text-xs font-bold text-slate-200 whitespace-nowrap transition-colors"
            >
              <ArrowLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
              <span>{isAr ? 'رجوع' : 'Back'}</span>
            </button>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-cyan-400">
                {contextLabel}
              </p>
              <h1 className="pes-title-bar text-lg sm:text-xl font-black tracking-tight text-white">
                {isAr ? 'غرفة الملابس واختيار ألوان الأطقم' : 'Matchday Dressing Room & Uniforms'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                menuAudio.playClick();
                resetAllKits();
              }}
              onMouseEnter={() => menuAudio.playHover()}
              className="ui-pressable flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-slate-300 whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعادة الأطقم' : 'Reset Kits'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                menuAudio.playSuccess();
                onStartMatch();
              }}
              onMouseEnter={() => menuAudio.playHover()}
              className="pes-btn-kickoff flex items-center gap-2 px-6 py-2.5 rounded-xl text-[#030a1c] font-black text-sm tracking-wider uppercase cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isAr ? 'انطلاق المباراة' : 'KICK OFF'}</span>
            </button>
          </div>
        </header>

        {/* Clash Warning / Clear Contrast Indicator */}
        {hasClash ? (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {isAr
                  ? 'تنبيه: ألوان القميص الأساسي للفريقين متقاربة داخل الملعب — يفضل تغيير لون أحد الطقمين.'
                  : 'Kit clash detected: both teams share similar shirt colors on the pitch.'}
              </span>
            </div>
            <button
              type="button"
              onClick={autoFixContrast}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black whitespace-nowrap transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'إصلاح التداخل تلقائياً' : 'Auto-Fix Contrast'}</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-300">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              {isAr
                ? 'تباين الألوان ممتاز وجاهز للبث التلفزيوني'
                : 'Kit contrast verified — clear broadcast separation on turf'}
            </span>
            <span className="tabular-nums text-[11px] text-slate-400">{matchMode}</span>
          </div>
        )}

        {/* PES Dual Kit Showcase (HOME vs AWAY) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* HOME TEAM PANEL */}
          <section
            onClick={() => setCustomizeSide('HOME')}
            className={`rounded-2xl border p-4 transition-colors cursor-pointer ${
              customizeSide === 'HOME'
                ? 'bg-slate-900/90 border-sky-400/50 shadow-[0_0_30px_rgba(56,189,248,0.12)]'
                : 'bg-slate-900/60 border-white/10 hover:border-white/20'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                  {isAr ? 'صاحب الأرض • P1' : 'HOME SIDE • P1'}
                </p>
                <h2 className="text-lg font-black text-white truncate">{homeDisplayName}</h2>
              </div>
              <div className="text-end tabular-nums">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 block">OVR</span>
                <span className="text-xl font-black text-sky-300">{homeTeamInfo.ovr}</span>
              </div>
            </div>

            <FullKitPreviewSvg
              kit={resolvedHomeKit}
              shortName={resolvedHomeKit.shortName || homeTeamInfo.shortName}
              gkLabel={isAr ? 'الحارس' : 'GK'}
            />

            {/* Kit Slot Buttons */}
            <div className="grid grid-cols-4 gap-1.5 mt-2">
              {KIT_SLOTS.map((slot) => {
                const active = homeSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      menuAudio.playClick();
                      selectSlot('HOME', slot.id);
                    }}
                    className={`ui-pressable py-2 px-1.5 rounded-lg text-xs font-bold border transition-all whitespace-nowrap ${
                      active
                        ? 'bg-sky-500 text-slate-950 border-sky-300 shadow-sm'
                        : 'bg-slate-800/80 text-slate-300 border-white/10 hover:bg-slate-700'
                    }`}
                  >
                    {isAr ? slot.ar : slot.en}
                  </button>
                );
              })}
            </div>

            {/* Key Players Form Preview */}
            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
              <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                {isAr ? 'الفورمة:' : 'Form:'}
              </span>
              <div className="flex items-center gap-2 overflow-x-auto">
                {homeStars.map((pl) => {
                  const meta = getConditionMeta(pl.id, pl.rarity);
                  return (
                    <div
                      key={pl.id}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/90 border border-white/10 shrink-0"
                    >
                      <span className="font-bold text-slate-200 truncate max-w-[78px]">{pl.shirtName}</span>
                      <span className="font-black" style={{ color: meta.color }}>
                        {meta.arrow}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* AWAY TEAM PANEL */}
          <section
            onClick={() => setCustomizeSide('AWAY')}
            className={`rounded-2xl border p-4 transition-colors cursor-pointer ${
              customizeSide === 'AWAY'
                ? 'bg-slate-900/90 border-rose-400/50 shadow-[0_0_30px_rgba(251,113,133,0.12)]'
                : 'bg-slate-900/60 border-white/10 hover:border-white/20'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-rose-400">
                  {matchContext === 'LOCAL_MP'
                    ? isAr
                      ? 'الضيف • P2'
                      : 'AWAY SIDE • P2'
                    : isAr
                    ? 'الضيف • الخصم'
                    : 'AWAY SIDE • CPU'}
                </p>
                <h2 className="text-lg font-black text-white truncate">{awayDisplayName}</h2>
              </div>
              <div className="text-end tabular-nums">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 block">OVR</span>
                <span className="text-xl font-black text-rose-300">{awayTeamInfo.ovr}</span>
              </div>
            </div>

            <FullKitPreviewSvg
              kit={resolvedAwayKit}
              shortName={resolvedAwayKit.shortName || awayTeamInfo.shortName}
              gkLabel={isAr ? 'الحارس' : 'GK'}
            />

            {/* Kit Slot Buttons */}
            <div className="grid grid-cols-4 gap-1.5 mt-2">
              {KIT_SLOTS.map((slot) => {
                const active = awaySlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      menuAudio.playClick();
                      selectSlot('AWAY', slot.id);
                    }}
                    className={`ui-pressable py-2 px-1.5 rounded-lg text-xs font-bold border transition-all whitespace-nowrap ${
                      active
                        ? 'bg-rose-500 text-slate-950 border-rose-300 shadow-sm'
                        : 'bg-slate-800/80 text-slate-300 border-white/10 hover:bg-slate-700'
                    }`}
                  >
                    {isAr ? slot.ar : slot.en}
                  </button>
                );
              })}
            </div>

            {/* Key Players Form Preview */}
            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
              <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                {isAr ? 'الفورمة:' : 'Form:'}
              </span>
              <div className="flex items-center gap-2 overflow-x-auto">
                {awayStars.map((pl) => {
                  const meta = getConditionMeta(pl.id, pl.rarity);
                  return (
                    <div
                      key={pl.id}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800/90 border border-white/10 shrink-0"
                    >
                      <span className="font-bold text-slate-200 truncate max-w-[78px]">{pl.shirtName}</span>
                      <span className="font-black" style={{ color: meta.color }}>
                        {meta.arrow}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Custom Color Swatches Studio */}
        <section className="rounded-2xl bg-slate-900/80 border border-white/10 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-black text-white">
                {isAr
                  ? `تعديل ألوان ${customizeSide === 'HOME' ? homeDisplayName : awayDisplayName}`
                  : `Customize ${customizeSide === 'HOME' ? homeDisplayName : awayDisplayName} Colors`}
              </h3>
            </div>

            {/* Switch Editing Team + Uniform Part */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg bg-slate-800 p-0.5 border border-white/10">
                <button
                  type="button"
                  onClick={() => setCustomizeSide('HOME')}
                  className={`px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap ${
                    customizeSide === 'HOME' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  {isAr ? 'الفريق الأول' : 'Home'}
                </button>
                <button
                  type="button"
                  onClick={() => setCustomizeSide('AWAY')}
                  className={`px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap ${
                    customizeSide === 'AWAY' ? 'bg-rose-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  {isAr ? 'الخصم' : 'Away'}
                </button>
              </div>

              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'PRIMARY', en: 'Jersey', ar: 'القميص' },
                    { id: 'SECONDARY', en: 'Trim', ar: 'التفاصيل' },
                    { id: 'SHORTS', en: 'Shorts', ar: 'الشورت' },
                    { id: 'GK', en: 'Goalkeeper', ar: 'الحارس' },
                  ] as const
                ).map((part) => (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => setPieceTarget(part.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border whitespace-nowrap transition-colors ${
                      pieceTarget === part.id
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-slate-800/80 border-white/10 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {isAr ? part.ar : part.en}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Swatch Palette + Native Color Wheel */}
          <div className="flex flex-wrap items-center gap-2.5">
            {activeSwatchList.map((hex) => {
              const selected = activePieceHex.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select color ${hex}`}
                  onClick={() => applyColorChoice(hex)}
                  className={`w-8 h-8 rounded-lg border-2 transition-transform hover:scale-105 ${
                    selected ? 'border-emerald-400 scale-110 shadow-[0_0_12px_rgba(52,211,153,0.5)]' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
            <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 border border-white/15 cursor-pointer hover:bg-slate-700 text-xs font-bold text-slate-200">
              <input
                type="color"
                value={activePieceHex}
                onChange={(e) => applyColorChoice(e.target.value)}
                className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
              />
              <span>{isAr ? 'لون حر' : 'Picker'}</span>
            </label>
          </div>
        </section>

        {/* Matchday Settings Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl bg-slate-900/75 border border-white/10 p-4">
          {/* Stadium */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {isAr ? 'الملعب' : 'Stadium'}
            </label>
            <select
              value={stadium.id}
              onChange={(e) => onUpdateSettings({ stadiumId: e.target.value })}
              className="bg-slate-800 border border-white/15 rounded-lg px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
            >
              {allStadiums.map((st) => (
                <option key={st.id} value={st.id}>
                  {isAr ? st.nameAr : st.name}
                </option>
              ))}
            </select>
          </div>

          {/* Weather */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {isAr ? 'الطقس والإضاءة' : 'Weather & Time'}
            </label>
            <div className="grid grid-cols-5 gap-1">
              {WEATHER_OPTIONS.map((w) => {
                const active = settings.weather === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    title={isAr ? w.ar : w.en}
                    onClick={() => onUpdateSettings({ weather: w.id })}
                    className={`flex flex-col items-center justify-center py-1.5 rounded-lg border text-[10px] font-bold transition-colors ${
                      active
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-slate-800 text-slate-300 border-white/10 hover:bg-slate-700'
                    }`}
                  >
                    <WeatherIcon mode={w.id} />
                    <span className="mt-0.5 truncate max-w-full">{isAr ? w.ar : w.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Match Length */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {isAr ? 'مدة المباراة' : 'Match Length'}
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[3, 5, 8, 10].map((mins) => {
                const active = settings.matchMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdateSettings({ matchMinutes: mins })}
                    className={`py-2 rounded-lg text-xs font-black tabular-nums border transition-colors ${
                      active
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-slate-800 text-slate-300 border-white/10 hover:bg-slate-700'
                    }`}
                  >
                    {mins}m
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {isAr ? 'مستوى الذكاء' : 'Match Level'}
            </label>
            <select
              value={activeDifficulty}
              onChange={(e) => onUpdateSettings({ difficulty: e.target.value as DifficultyLevel })}
              className="bg-slate-800 border border-white/15 rounded-lg px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d.id} value={d.id}>
                  {isAr ? d.ar : d.en}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Bottom Primary Kick Off Action */}
        <footer className="mt-auto pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-400 font-medium">
            {isAr
              ? `${stadium.nameAr} • ${settings.matchMinutes} دقائق • ${homeDisplayName} ضد ${awayDisplayName}`
              : `${stadium.name} • ${settings.matchMinutes} min • ${homeDisplayName} vs ${awayDisplayName}`}
          </div>
          <button
            type="button"
            onClick={() => {
              menuAudio.playSuccess();
              onStartMatch();
            }}
            onMouseEnter={() => menuAudio.playHover()}
            className="pes-btn-kickoff w-full sm:w-auto flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl text-[#030a1c] font-black text-base tracking-wider uppercase cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{isAr ? 'ابدأ المباراة الآن' : 'START MATCH'}</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
