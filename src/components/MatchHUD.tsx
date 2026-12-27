import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Camera,
  FastForward,
  Film,
  Flame,
  Gamepad2,
  HelpCircle,
  LogOut,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Smartphone,
  Smile,
  Target,
  Trophy,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import {
  loadControlsLayout,
  type ControlWidgetId,
  type ControlsLayoutConfig,
} from '../game/controlsLayout';
import type { FootballEngine } from '../game/engine';
import { calibrateAnalogInput } from '../game/movementPhysics';
import { useDeviceProfile } from '../hooks/useDeviceProfile';
import { friendMatchClient } from '../services/friendMatchClient';
import type {
  ControlMode,
  Language,
  MatchSnapshot,
  OnlineEmoteEvent,
  ShotAnglePreset,
  TrainingDrill,
} from '../types/game';
import { triggerHaptic } from '../utils/haptics';
import { ControlsLayoutEditor } from './ControlsLayoutEditor';
import { HighlightReelScreen } from './HighlightReelScreen';
import { Minimap } from './Minimap';
import { PauseHub } from './PauseHub';
import { PlayerCard } from './PlayerCard';
import { getPesPositionBadgeClass } from './SquadScreen';

const QUICK_EMOTES = ['🔥', '👏', '😱', '⚽', '💪', 'GG', 'يلا!', 'جووول!'];

interface MatchHUDProps {
  snap: MatchSnapshot;
  language: Language;
  engine: FootballEngine | null;
  controlMode?: ControlMode;
  floatingJoystick?: boolean;
  gamepadConnected?: boolean;
  onSetControlMode?: (mode: ControlMode) => void;
  onExitToMenu: () => void;
  onRematch: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MatchHUD({
  snap,
  language,
  engine,
  controlMode = 'AUTO',
  floatingJoystick = true,
  gamepadConnected = false,
  onSetControlMode,
  onExitToMenu,
  onRematch,
}: MatchHUDProps) {
  const isAr = language === 'ar';
  const device = useDeviceProfile();
  const useTouchControls =
    controlMode === 'TOUCH'
      ? true
      : controlMode === 'DESKTOP'
      ? false
      : device.isMobile || device.isTablet || device.isTouch;

  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickPointerId = useRef<number | null>(null);
  const stickOriginRef = useRef<{ x: number; y: number } | null>(null);
  const lastSprintTapRef = useRef<number>(0);
  const [stickKnob, setStickKnob] = useState({ x: 0, y: 0 });
  const [floatingCenter, setFloatingCenter] = useState<{ x: number; y: number } | null>(null);
  const passSwipeRef = useRef<{ pointerId: number | null; startY: number; swipedUp: boolean }>({
    pointerId: null,
    startY: 0,
    swipedUp: false,
  });
  const [passSwipedUp, setPassSwipedUp] = useState(false);
  const thruSwipeRef = useRef<{ pointerId: number | null; startY: number; swipedUp: boolean }>({
    pointerId: null,
    startY: 0,
    swipedUp: false,
  });
  const [thruSwipedUp, setThruSwipedUp] = useState(false);
  const shootSwipeRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    gesture: 'NONE' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
    fakeFired: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    gesture: 'NONE',
    fakeFired: false,
  });
  const [shootGesture, setShootGesture] = useState<'NONE' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'>('NONE');
  const [shootPressed, setShootPressed] = useState(false);
  const [controlsLayout, setControlsLayout] = useState<ControlsLayoutConfig>(() => loadControlsLayout());
  const [controlsEditorOpen, setControlsEditorOpen] = useState(false);

  const getWidgetStyle = (id: ControlWidgetId) => {
    const w = controlsLayout[id];
    const tx = Math.round(w.offsetX * (typeof window !== 'undefined' ? window.innerWidth : 800));
    const ty = Math.round(w.offsetY * (typeof window !== 'undefined' ? window.innerHeight : 450));
    return {
      transform: `translate(${tx}px, ${ty}px) scale(${w.scale})`,
      opacity: w.opacity,
    };
  };
  const setPieceDragRef = useRef<{ pointerId: number | null; lastX: number; lastY: number }>({
    pointerId: null,
    lastX: 0,
    lastY: 0,
  });
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [floatingEmote, setFloatingEmote] = useState<OnlineEmoteEvent | null>(null);
  const [quickSubOpen, setQuickSubOpen] = useState(false);
  const [subPickedReserve, setSubPickedReserve] = useState<string | null>(null);
  const [subDragReserve, setSubDragReserve] = useState<string | null>(null);
  const [subFeedback, setSubFeedback] = useState('');
  const [showKeysHint, setShowKeysHint] = useState(false);

  useEffect(() => {
    if (!snap.onlineRole) return;
    let hideTimer: number | null = null;
    const unsub = friendMatchClient.on('emote', (ev) => {
      setFloatingEmote(ev);
      if (hideTimer !== null) clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setFloatingEmote(null), 2600);
    });
    return () => {
      unsub();
      if (hideTimer !== null) clearTimeout(hideTimer);
    };
  }, [snap.onlineRole]);

  const inSetPieceAim = Boolean(snap.inFreeKickHuman || snap.inPenaltyHuman);
  const curElev = snap.shotElevation ?? 0;
  const curCurve = snap.shotCurve ?? 0;

  const curTactic = snap.tacticStyle ?? 'BALANCED';
  const tacticLabel =
    curTactic === 'HIGH_PRESS'
      ? isAr
        ? 'ضغط'
        : 'PRESS'
      : curTactic === 'COUNTER'
      ? isAr
        ? 'مرتدة'
        : 'CNTR'
      : curTactic === 'TIKI_TAKA'
      ? isAr
        ? 'تيكي'
        : 'TIKI'
      : curTactic === 'WING_PLAY'
      ? isAr
        ? 'أطراف'
        : 'WING'
      : curTactic === 'LONG_BALL'
      ? isAr
        ? 'طويلة'
        : 'LONG'
      : curTactic === 'LOW_BLOCK'
      ? isAr
        ? 'تكتل'
        : 'BLOCK'
      : isAr
      ? 'متوازن'
      : 'BAL';

  const curMentality = snap.tacticMentality ?? 'BALANCED';
  const mentalityLabel =
    curMentality === 'ATTACKING'
      ? isAr
        ? 'هجومي'
        : 'ATT'
      : curMentality === 'DEFENSIVE'
      ? isAr
        ? 'دفاعي'
        : 'DEF'
      : isAr
      ? 'متزن'
      : 'BAL';

  const fpsTierShort =
    snap.graphicsTier === 'ULTRA'
      ? 'ULTRA'
      : snap.graphicsTier === 'VERY_LOW'
      ? 'LITE'
      : snap.graphicsTier === 'SMOOTH'
      ? 'FAST'
      : 'BAL';

  const safeSetPointerCapture = (el: HTMLElement | null, pointerId: number) => {
    if (!el) return;
    try {
      el.setPointerCapture(pointerId);
    } catch {
      // Ignore Android WebView / synthetic pointer capture errors
    }
  };

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!engine) return;
    const rect = el?.getBoundingClientRect();
    const fallbackR = 46 * (controlsLayout.joystick?.scale || 1);
    const maxR =
      rect && rect.width > 20
        ? Math.max(40, Math.min(64, rect.width * 0.45))
        : Math.max(40, Math.min(64, fallbackR));
    const origin = stickOriginRef.current;
    const cx = origin ? origin.x : rect && rect.width > 0 ? rect.left + rect.width / 2 : clientX;
    const cy = origin ? origin.y : rect && rect.height > 0 ? rect.top + rect.height / 2 : clientY;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 2 ? Math.sin(angle) * clamped : 0;
    setStickKnob({ x: kx, y: ky });
    const cal = calibrateAnalogInput(kx / maxR, ky / maxR, 0.12);
    engine.setVirtualInput({
      moveX: cal.x,
      moveZ: cal.z,
    });
  };

  const resetStick = () => {
    stickPointerId.current = null;
    stickOriginRef.current = null;
    setFloatingCenter(null);
    setStickKnob({ x: 0, y: 0 });
    engine?.setVirtualInput({ moveX: 0, moveZ: 0 });
  };

  // Global window pointer fallback + automatic state recovery if pause/replay/mode changes mid-drag
  useEffect(() => {
    const onWindowMove = (e: PointerEvent) => {
      if (stickPointerId.current === e.pointerId) {
        updateStick(e.clientX, e.clientY);
      }
    };
    const onWindowUpOrCancel = (e: PointerEvent) => {
      if (stickPointerId.current === e.pointerId) {
        resetStick();
      }
    };
    const onBlur = () => {
      if (stickPointerId.current !== null) {
        resetStick();
      }
    };
    window.addEventListener('pointermove', onWindowMove, { passive: true });
    window.addEventListener('pointerup', onWindowUpOrCancel);
    window.addEventListener('pointercancel', onWindowUpOrCancel);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUpOrCancel);
      window.removeEventListener('pointercancel', onWindowUpOrCancel);
      window.removeEventListener('blur', onBlur);
    };
  });

  useEffect(() => {
    if (snap.paused || snap.replayActive || snap.phase === 'INTRO_CINEMATIC' || controlsEditorOpen || !useTouchControls) {
      resetStick();
    }
  }, [snap.paused, snap.replayActive, snap.phase, controlsEditorOpen, useTouchControls, floatingJoystick]);

  const handleSprintDown = () => {
    const now = performance.now();
    // Double-tap Dash while dribbling triggers authentic PES Double Touch!
    if (snap.activePlayerHasBall && now - lastSprintTapRef.current < 320) {
      triggerHaptic([12, 10, 18]);
      engine?.triggerDoubleTouch();
    }
    lastSprintTapRef.current = now;
    engine?.setVirtualInput({ sprint: true });
  };

  const totalPoss = Math.max(1, snap.stats.homePossessionTicks + snap.stats.awayPossessionTicks);
  const homePossPct = Math.round((snap.stats.homePossessionTicks / totalPoss) * 100);
  const awayPossPct = 100 - homePossPct;

  const isAttacking =
    snap.activePlayerHasBall ||
    snap.inThrowInHuman ||
    snap.inCornerHuman ||
    snap.inKickoffHuman ||
    snap.inFreeKickHuman ||
    snap.inPenaltyHuman ||
    snap.inGoalKickHuman ||
    snap.hasTeamPossession;
  const isIntro = snap.phase === 'INTRO_CINEMATIC';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Interactive Pitch Drag Surface during Free Kicks & Penalties (PES 2027 blue strip steering!) */}
      {inSetPieceAim && !snap.paused && !snap.replayActive && (
        <div
          className="fixed inset-0 z-0 pointer-events-auto touch-control-area cursor-crosshair"
          onPointerDown={(e) => {
            setPieceDragRef.current = { pointerId: e.pointerId, lastX: e.clientX, lastY: e.clientY };
          }}
          onPointerMove={(e) => {
            const st = setPieceDragRef.current;
            if (st.pointerId !== e.pointerId) return;
            const dx = e.clientX - st.lastX;
            const dy = e.clientY - st.lastY;
            st.lastX = e.clientX;
            st.lastY = e.clientY;
            // Drag right/left steers target & subtle curve; drag up/down raises/lowers blue strip height!
            engine?.nudgeSetPieceAim(dx * 0.022, -dy * 0.0085, dx * 0.0045);
          }}
          onPointerUp={(e) => {
            if (setPieceDragRef.current.pointerId === e.pointerId) {
              setPieceDragRef.current.pointerId = null;
            }
          }}
          onPointerCancel={() => {
            setPieceDragRef.current.pointerId = null;
          }}
        />
      )}

      {/* Top Minimal Broadcast Score Bug OR Training Stats & Drill Bar */}
      <div className={`relative z-10 w-full flex items-start justify-between px-3 sm:px-5 pt-2.5 sm:pt-3 safe-pad-x safe-pad-t gap-2 ${snap.replayActive ? 'hidden' : ''}`}>
        {snap.isTraining && snap.trainingStats ? (
          <div
            className="pointer-events-auto flex items-center gap-2 sm:gap-3 rounded-md px-3 py-1.5 border border-lime-300/45 shadow-lg text-white shrink-0"
            style={{ backgroundColor: 'rgba(6, 14, 42, 0.92)' }}
          >
            <div className="flex items-center gap-1.5 text-lime-300">
              <Target className="w-4 h-4" />
              <span className="text-[11px] font-black hidden sm:inline">
                {isAr ? 'تدريب' : 'TRAIN'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-xs font-extrabold tabular-nums">
              <span className="text-emerald-300">
                {snap.trainingStats.goals}/{snap.trainingStats.attempts}
              </span>
              <span className="text-cyan-200 hidden sm:inline">
                {Math.round(
                  (snap.trainingStats.goals / Math.max(1, snap.trainingStats.attempts)) * 100,
                )}
                %
              </span>
              <span className="text-amber-300">
                {isAr ? 'سلسلة' : 'STRK'} {snap.trainingStats.streak}
              </span>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto flex flex-col items-stretch gap-1 shrink-0">
            <div
              className="pes-slant-badge flex items-center rounded overflow-hidden border border-cyan-400/35 shadow-[0_4px_24px_rgba(0,0,0,0.65)] text-white relative"
              style={{
                background: 'linear-gradient(135deg, rgba(8, 20, 56, 0.96) 0%, rgba(4, 10, 32, 0.98) 100%)',
              }}
            >
              {/* Home Team Badge & Score */}
              <div
                className="flex items-center gap-2 px-3 py-1.5 pes-slant-text"
                style={{
                  background: `linear-gradient(90deg, ${snap.homeKit.primary}ee 0%, ${snap.homeKit.primary}aa 100%)`,
                }}
              >
                {(snap.stats.homeRedCards > 0 || snap.stats.homeYellowCards > 0) && (
                  <span className="flex items-center gap-0.5">
                    {snap.stats.homeYellowCards > 0 && (
                      <span className="inline-block w-2 h-2.5 rounded-[1px] bg-amber-300 border border-amber-500/80 shadow-[0_0_6px_rgba(252,211,77,0.5)]" />
                    )}
                    {snap.stats.homeRedCards > 0 && (
                      <span className="inline-block w-2 h-2.5 rounded-[1px] bg-rose-500 border border-rose-200/80 shadow-[0_0_6px_rgba(244,63,94,0.6)]" />
                    )}
                  </span>
                )}
                <span className="text-[11px] sm:text-xs font-black tracking-wider uppercase drop-shadow">
                  {snap.homeKit.shortName}
                </span>
                <span
                  className="text-base sm:text-xl font-black tabular-nums leading-none text-white drop-shadow"
                  style={{ fontFamily: 'var(--font-score)' }}
                >
                  {snap.scoreHome}
                </span>
              </div>

              {/* Central Broadcast Clock & Half Indicator */}
              <div className="px-2.5 py-1 text-center border-x border-cyan-400/25 bg-[#050e2c] pes-slant-text">
                <div
                  className="text-xs sm:text-sm font-black tabular-nums leading-none text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]"
                  style={{ fontFamily: 'var(--font-score)' }}
                >
                  {formatClock(snap.clockSeconds)}
                </div>
                <div className="text-[8.5px] font-black text-amber-300 leading-none mt-0.5 tabular-nums tracking-wider uppercase">
                  {snap.half === 1 ? '1ST' : '2ND'}
                  {snap.addedMinutes && snap.addedMinutes > 0 ? ` +${snap.addedMinutes}'` : ''}
                </div>
              </div>

              {/* Away Team Score & Badge */}
              <div
                className="flex items-center gap-2 px-3 py-1.5 pes-slant-text"
                style={{
                  background: `linear-gradient(90deg, ${snap.awayKit.primary}aa 0%, ${snap.awayKit.primary}ee 100%)`,
                }}
              >
                <span
                  className="text-base sm:text-xl font-black tabular-nums leading-none text-white drop-shadow"
                  style={{ fontFamily: 'var(--font-score)' }}
                >
                  {snap.scoreAway}
                </span>
                <span className="text-[11px] sm:text-xs font-black tracking-wider uppercase drop-shadow">
                  {snap.awayKit.shortName}
                </span>
                {(snap.stats.awayYellowCards > 0 || snap.stats.awayRedCards > 0) && (
                  <span className="flex items-center gap-0.5">
                    {snap.stats.awayYellowCards > 0 && (
                      <span className="inline-block w-2 h-2.5 rounded-[1px] bg-amber-300 border border-amber-500/80 shadow-[0_0_6px_rgba(252,211,77,0.5)]" />
                    )}
                    {snap.stats.awayRedCards > 0 && (
                      <span className="inline-block w-2 h-2.5 rounded-[1px] bg-rose-500 border border-rose-200/80 shadow-[0_0_6px_rgba(244,63,94,0.6)]" />
                    )}
                  </span>
                )}
              </div>

              {/* PES Neon Bottom Accent Strip */}
              <div className="absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-r from-cyan-400 via-amber-400 to-cyan-400 opacity-80" />
            </div>

            {/* Live Tactical Quick-Bar (Mentality / Style / Team Fire Surge) */}
            {!isIntro && !snap.paused && engine && snap.phase !== 'FULLTIME' && (
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => engine.cycleMentality()}
                  title={isAr ? 'تغيير العقلية (دفاعي / متزن / هجومي)' : 'Switch Mentality'}
                  className={`px-2 py-0.5 rounded border text-[9.5px] font-black tracking-wide transition-colors cursor-pointer backdrop-blur-md ${
                    curMentality === 'ATTACKING'
                      ? 'bg-rose-500/80 border-rose-300/80 text-white'
                      : curMentality === 'DEFENSIVE'
                      ? 'bg-sky-600/80 border-sky-300/80 text-white'
                      : 'bg-[#060f2b]/85 border-white/20 text-slate-100 hover:bg-white/15'
                  }`}
                >
                  {mentalityLabel}
                </button>
                <button
                  type="button"
                  onClick={() => engine.cycleTactic()}
                  title={isAr ? 'تغيير الأسلوب التكتيكي' : 'Switch Tactic Style'}
                  className="px-2 py-0.5 rounded border border-cyan-400/35 bg-[#060f2b]/85 hover:bg-cyan-500/20 text-[9.5px] font-black text-cyan-200 tracking-wide transition-colors cursor-pointer backdrop-blur-md"
                >
                  {tacticLabel}
                </button>
                {snap.homeFireActive ? (
                  <span className="px-2 py-0.5 rounded border border-amber-300 bg-gradient-to-r from-orange-500 to-amber-400 text-[#071122] text-[9.5px] font-black flex items-center gap-1 animate-pulse">
                    <Flame className="w-2.5 h-2.5 fill-current" />
                    {isAr ? 'حماس!' : 'FIRE!'}
                  </span>
                ) : (snap.fireReady || (snap.homeMomentum ?? 0) >= 65) ? (
                  <button
                    type="button"
                    onClick={() => engine.triggerTeamFire()}
                    className="px-2 py-0.5 rounded border border-amber-300 bg-amber-500/90 hover:bg-amber-400 text-[#071122] text-[9.5px] font-black flex items-center gap-1 cursor-pointer shadow-[0_0_12px_rgba(251,191,36,0.55)] animate-pulse"
                  >
                    <Flame className="w-2.5 h-2.5 fill-current" />
                    {isAr ? 'شعل الفريق' : 'FIRE SURGE'}
                  </button>
                ) : null}
              </div>
            )}

            {/* Ultra-slim Live Possession & Momentum Bar */}
            {!isIntro && !snap.paused && snap.phase !== 'FULLTIME' && (() => {
              const hTicks = snap.stats.homePossessionTicks;
              const aTicks = snap.stats.awayPossessionTicks;
              const total = hTicks + aTicks;
              const homePct = total > 0 ? Math.round((hTicks / total) * 100) : 50;
              const awayPct = 100 - homePct;
              const mom = Math.max(0, Math.min(100, Math.round(snap.homeMomentum ?? 50)));
              return (
                <div className="flex flex-col gap-0.5 w-full max-w-[235px] px-0.5 pointer-events-none">
                  <div className="h-[3px] w-full rounded-full overflow-hidden bg-slate-800/80 flex">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${homePct}%`,
                        backgroundColor: snap.homeKit.primary,
                      }}
                    />
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${awayPct}%`,
                        backgroundColor: snap.awayKit.primary,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[8.5px] font-black tabular-nums text-white/80 drop-shadow px-0.5">
                    <span>{homePct}%</span>
                    <span
                      className={
                        snap.homeFireActive || mom >= 65
                          ? 'text-amber-300'
                          : 'text-cyan-200/80'
                      }
                    >
                      {isAr ? `الزخم ${mom}%` : `MOM ${mom}%`}
                    </span>
                    <span>{awayPct}%</span>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Training Drill Switcher (only shown in Training Mode) */}
        {snap.isTraining ? (
          <div
            className="pointer-events-auto flex items-center gap-1 p-1 rounded-md border border-white/20 overflow-x-auto no-scrollbar max-w-full"
            style={{ backgroundColor: 'rgba(6, 12, 34, 0.88)' }}
          >
            {(
              [
                ['FREE_PLAY', isAr ? 'لعب حر' : 'Free Play'],
                ['SHOOTING', isAr ? 'تسديد' : 'Shooting'],
                ['CORNERS', isAr ? 'ركنيات' : 'Corners'],
                ['FREE_KICKS', isAr ? 'حرة' : 'Free Kick'],
                ['PENALTIES', isAr ? 'جزاء' : 'Penalty'],
              ] as Array<[TrainingDrill, string]>
            ).map(([drill, label]) => (
              <button
                key={drill}
                type="button"
                onClick={() => engine?.setTrainingDrill(drill)}
                className={`px-2 sm:px-2.5 py-1 rounded text-[10px] sm:text-[11px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                  snap.trainingDrill === drill
                    ? 'bg-lime-400 text-[#051034]'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
            <span className="w-px h-5 bg-white/15 mx-0.5 shrink-0" aria-hidden="true" />
            <div className="flex items-center gap-0.5 shrink-0">
              {(
                [
                  ['SOLO', isAr ? 'انفرادي' : 'Solo'],
                  ['AI', isAr ? 'ضد الذكاء' : 'VS AI'],
                ] as const
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => engine?.setTrainingOpponentMode(mode)}
                  className={`px-2 py-1 rounded text-[10px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                    (snap.trainingOpponentMode ?? 'AI') === mode
                      ? 'bg-amber-400 text-[#0b1626]'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            {(snap.trainingDrill === 'SHOOTING' || snap.trainingDrill === 'FREE_PLAY') && (
              <>
                <span className="w-px h-5 bg-white/15 mx-0.5 shrink-0" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => engine?.toggleTrainingAutoAngles()}
                  className={`px-2 py-1 rounded text-[10px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                    snap.trainingAutoAngles
                      ? 'bg-sky-400 text-[#051034]'
                      : 'bg-sky-500/20 text-sky-200 border border-sky-400/40 hover:bg-sky-500/30'
                  }`}
                >
                  {isAr ? 'استعراض كل الزوايا' : 'Auto Angles'}
                </button>
                {(
                  [
                    ['LOW_DRIVEN_R', isAr ? 'أرضي يمين ↓' : 'Low R ↓'],
                    ['LOW_DRIVEN_L', isAr ? 'أرضي يسار ↓' : 'Low L ↓'],
                    ['TOP_90_R', isAr ? '90 يمين ↗' : 'Top-90 R'],
                    ['TOP_90_L', isAr ? '90 يسار ↖' : 'Top-90 L'],
                    ['FINESSE_CURVE', isAr ? 'مقوسة' : 'Curl'],
                    ['CHIP_LOB', isAr ? 'لوب' : 'Chip'],
                    ['CENTER_POWER', isAr ? 'صاروخية' : 'Power'],
                  ] as Array<[ShotAnglePreset, string]>
                ).map(([preset, lbl]) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => engine?.fireTrainingAngleShot(preset)}
                    className={`px-2 py-1 rounded text-[10px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                      snap.trainingShotPreset === preset
                        ? 'bg-cyan-400 text-[#051034]'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-wrap items-center gap-2">
            {snap.onlineRole && (
              <div
                className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-400/50 text-[10px] font-black text-emerald-200 shadow-lg"
                style={{ backgroundColor: 'rgba(6, 14, 42, 0.90)' }}
              >
                <Wifi className={`w-3 h-3 ${snap.onlineConnected ? 'text-emerald-400' : 'text-rose-400'}`} />
                <span>{snap.onlineRoomCode}</span>
                <span className="text-cyan-300">{snap.onlineRole === 'HOST' ? 'P1' : 'P2'}</span>
                {(snap.onlinePingMs ?? 0) > 0 && (
                  <span
                    className={`tabular-nums ${
                      (snap.onlinePingMs ?? 0) < 80
                        ? 'text-emerald-300'
                        : (snap.onlinePingMs ?? 0) < 180
                        ? 'text-amber-300'
                        : 'text-rose-300'
                    }`}
                  >
                    {snap.onlinePingMs}ms
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setEmoteOpen((o) => !o)}
                  className="ms-1 p-0.5 rounded hover:bg-white/15 text-amber-300 cursor-pointer"
                  aria-label="Emotes"
                >
                  <Smile className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {snap.onlinePeerLeft && (
              <div className="px-2.5 py-1 rounded-md bg-rose-500/85 border border-rose-300 text-[10px] font-black text-white shadow-lg">
                {isAr ? 'انقطع اتصال صديقك' : 'Friend disconnected'}
              </div>
            )}
          </div>
        )}

        {/* Top-Right Compact Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 shrink-0 max-w-[58vw] sm:max-w-none">
          {snap.isTraining && (
            <>
              <button
                type="button"
                onClick={() => engine?.resetTrainingDrill()}
                title={isAr ? 'إعادة الكرة' : 'Reset Ball'}
                className="p-2 rounded-md border border-lime-300/45 text-lime-200 hover:bg-lime-500/20 cursor-pointer"
                style={{ backgroundColor: 'rgba(6, 12, 34, 0.88)' }}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                title={isAr ? 'خروج للقائمة' : 'Exit Training'}
                className="p-2 rounded-md border border-rose-400/50 text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                style={{ backgroundColor: 'rgba(6, 12, 34, 0.88)' }}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}

          {isIntro && (
            <button
              type="button"
              onClick={() => engine?.skipIntro()}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-cyan-300/70 text-[11px] font-extrabold text-cyan-200 hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: 'rgba(6, 14, 42, 0.90)' }}
            >
              <span>{isAr ? 'تخطي' : 'Skip'}</span>
              <FastForward className="w-3.5 h-3.5" />
            </button>
          )}
          {/* Minimal clean top-right bar: keep Pause always accessible while hiding distracting live HUD buttons */}
          <span className="hidden" aria-hidden="true">
            {tacticLabel} {mentalityLabel} {fpsTierShort} {gamepadConnected ? 'PAD' : ''}
            {onSetControlMode && useTouchControls ? 'T' : 'D'}
          </span>
          <button
            type="button"
            onClick={() => engine?.togglePause()}
            title={isAr ? 'إيقاف مؤقت' : 'Pause'}
            className="min-w-[40px] min-h-[40px] p-2 rounded-md border border-white/20 text-slate-100 hover:bg-white/10 cursor-pointer flex items-center justify-center"
            style={{ backgroundColor: 'rgba(6, 12, 34, 0.85)' }}
          >
            {snap.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Smart Fatigue Substitution Alert (1-click swap when player stamina < 42%) */}
      {!snap.replayActive && !snap.paused && !isIntro && snap.suggestedSub && engine && (
        <div
          className="fixed top-[58px] end-3 sm:end-5 z-20 pointer-events-auto flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-emerald-400/55 shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md max-w-[260px]"
          style={{ backgroundColor: 'rgba(6, 16, 38, 0.92)' }}
        >
          <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <div className="min-w-0 leading-tight">
            <div className="text-[10px] font-black text-rose-300 truncate tabular-nums">
              {isAr ? snap.suggestedSub.outNameAr : snap.suggestedSub.outName} · {snap.suggestedSub.outStamina}%
            </div>
            <div className="text-[9.5px] font-bold text-emerald-300 truncate tabular-nums">
              ↳ {isAr ? snap.suggestedSub.inNameAr : snap.suggestedSub.inName} ({snap.suggestedSub.inOvr})
            </div>
          </div>
          <button
            type="button"
            onClick={() => engine.acceptSuggestedSub()}
            className="px-2 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#041028] text-[10px] font-black cursor-pointer shrink-0"
          >
            {isAr ? 'تبديل' : 'Sub'}
          </button>
          <button
            type="button"
            onClick={() => engine.dismissSuggestedSub()}
            aria-label={isAr ? 'تجاهل' : 'Dismiss'}
            className="p-0.5 rounded text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Full Broadcast 3D Replay & Post-Match Highlight Reel Overlay */}
      {snap.replayActive && engine && (
        <HighlightReelScreen snap={snap} isAr={isAr} engine={engine} />
      )}

      {/* Live Goal Probability (xG %) Badge hidden during open play for an unobstructed pitch */}
      {false && !snap.replayActive && !isIntro && (snap.goalProbabilityPct ?? 0) > 0 && <div />}

      {/* Advanced Corner Routine Quick Switcher (1-4) + Taker Swap */}
      {!snap.replayActive && snap.inCornerHuman && (
        <div
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-1 px-2 py-1.5 rounded-xl border border-amber-300/60 shadow-2xl max-w-[96vw] overflow-x-auto"
          style={{ backgroundColor: 'rgba(8, 16, 36, 0.94)' }}
        >
          {(
            [
              { id: 'NEAR_POST', key: '1', ar: 'قريب', en: 'Near' },
              { id: 'FAR_POST', key: '2', ar: 'بعيد', en: 'Far' },
              { id: 'SHORT', key: '3', ar: 'قصيرة', en: 'Short' },
              { id: 'ROUTINE', key: '4', ar: 'تكتيك', en: 'Routine' },
            ] as const
          ).map((r) => {
            const active = (snap.cornerRoutine ?? 'NEAR_POST') === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  triggerHaptic(12);
                  engine?.setCornerRoutine(r.id);
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-extrabold border transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                  active
                    ? 'bg-amber-400 text-[#07113b] border-amber-200 shadow'
                    : 'bg-white/5 text-slate-100 border-white/15 hover:bg-white/15'
                }`}
              >
                <span className="opacity-70 text-[9px] tabular-nums">{r.key}</span>
                <span>{isAr ? r.ar : r.en}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              triggerHaptic(12);
              engine?.cycleSetPieceTaker();
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-extrabold border bg-sky-500/20 text-sky-200 border-sky-400/50 hover:bg-sky-500/35 cursor-pointer active:scale-95 whitespace-nowrap"
          >
            <span>↻ {snap.setPieceTakerName || (isAr ? 'تبديل المنفذ' : 'Taker')}</span>
          </button>
        </div>
      )}

      {/* Free Kick Tactical Style & Taker Switcher */}
      {!snap.replayActive && snap.inFreeKickHuman && (
        <div
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-1 px-2 py-1.5 rounded-xl border border-sky-300/60 shadow-2xl max-w-[96vw] overflow-x-auto"
          style={{ backgroundColor: 'rgba(8, 16, 36, 0.94)' }}
        >
          {(
            [
              { id: 'AUTO', ar: 'تلقائي', en: 'Auto' },
              { id: 'CURLED', ar: 'مقوسة', en: 'Curl' },
              { id: 'POWER', ar: 'قوة', en: 'Power' },
              { id: 'KNUCKLEBALL', ar: 'متعرجة', en: 'Knuckle' },
              { id: 'LOW', ar: 'أرضية', en: 'Low' },
              { id: 'INDIRECT', ar: 'تمريرة', en: 'Lay-Off' },
            ] as const
          ).map((fk) => {
            const active = (snap.freeKickStyle ?? 'AUTO') === fk.id;
            return (
              <button
                key={fk.id}
                type="button"
                onClick={() => {
                  triggerHaptic(12);
                  engine?.setFreeKickStyle(fk.id);
                }}
                className={`px-2 py-1 rounded-lg text-[10px] sm:text-xs font-extrabold border transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                  active
                    ? 'bg-sky-400 text-[#07113b] border-sky-200 shadow'
                    : 'bg-white/5 text-slate-100 border-white/15 hover:bg-white/15'
                }`}
              >
                {isAr ? fk.ar : fk.en}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              triggerHaptic(12);
              engine?.cycleSetPieceTaker();
            }}
            className="px-2 py-1 rounded-lg text-[10px] sm:text-xs font-extrabold border bg-amber-500/20 text-amber-200 border-amber-400/50 hover:bg-amber-500/35 cursor-pointer active:scale-95 whitespace-nowrap"
          >
            ↻ {snap.setPieceTakerName || (isAr ? 'المنفذ' : 'Taker')}
          </button>
        </div>
      )}

      {/* Penalty Run-Up Style & Taker Switcher */}
      {!snap.replayActive && snap.inPenaltyHuman && (
        <div
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-1 px-2 py-1.5 rounded-xl border border-emerald-300/60 shadow-2xl max-w-[96vw] overflow-x-auto"
          style={{ backgroundColor: 'rgba(8, 16, 36, 0.94)' }}
        >
          {(
            [
              { id: 'STANDARD', ar: 'ركض عادي', en: 'Standard' },
              { id: 'STUTTER', ar: 'تمويه متردد', en: 'Stutter' },
              { id: 'POWER_RUNUP', ar: 'انطلاقة صاروخية', en: 'Power Run' },
            ] as const
          ).map((pk) => {
            const active = (snap.penaltyRunUpStyle ?? 'STANDARD') === pk.id;
            return (
              <button
                key={pk.id}
                type="button"
                onClick={() => {
                  triggerHaptic(12);
                  engine?.setPenaltyRunUpStyle(pk.id);
                }}
                className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-extrabold border transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                  active
                    ? 'bg-emerald-400 text-[#07113b] border-emerald-200 shadow'
                    : 'bg-white/5 text-slate-100 border-white/15 hover:bg-white/15'
                }`}
              >
                {isAr ? pk.ar : pk.en}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              triggerHaptic(12);
              engine?.cycleSetPieceTaker();
            }}
            className="px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-extrabold border bg-sky-500/20 text-sky-200 border-sky-400/50 hover:bg-sky-500/35 cursor-pointer active:scale-95 whitespace-nowrap"
          >
            ↻ {snap.setPieceTakerName || (isAr ? 'المنفذ' : 'Taker')}
          </button>
        </div>
      )}

      {/* Smart Substitution Suggestion kept tucked away in Pause menu for a clean pitch screen */}

      {/* Broadcast VAR Check Overlay with Mini-Pitch Offside Line Visual */}
      {!snap.replayActive && snap.varReview && (
        <div
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none w-[min(92vw,320px)] rounded-xl border-2 border-amber-300/80 shadow-2xl overflow-hidden text-white"
          style={{ backgroundColor: 'rgba(10, 18, 34, 0.96)' }}
        >
          <div className="flex items-center justify-between px-3 py-1.5 bg-[#060c18] border-b border-amber-300/30">
            <span className="text-xs font-black tracking-wider text-amber-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              {isAr ? 'فحص الـ VAR' : 'VAR CHECK'}
            </span>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded ${
                snap.varReview.verdict === 'OFFSIDE'
                  ? 'bg-rose-500/85 text-white'
                  : 'bg-emerald-500/85 text-[#061224]'
              }`}
            >
              {snap.varReview.verdict === 'OFFSIDE'
                ? isAr
                  ? `تسلل (${snap.varReview.marginCm} سم)`
                  : `OFFSIDE (${snap.varReview.marginCm}cm)`
                : snap.varReview.verdict === 'PENALTY_CONFIRMED'
                ? isAr
                  ? 'ركلة جزاء مؤكدة'
                  : 'PENALTY CONFIRMED'
                : isAr
                ? 'هدف صحيح'
                : 'GOAL CONFIRMED'}
            </span>
          </div>
          <div className="p-2.5">
            <div className="relative h-14 rounded-lg bg-[#1c6e38] border border-white/30 overflow-hidden">
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/35" />
              {/* Defender blue VAR line */}
              <div
                className="absolute inset-y-0 w-[2px] bg-sky-300 shadow-[0_0_8px_#38bdf8]"
                style={{
                  left: `${Math.min(92, Math.max(8, 50 + (snap.varReview.offsideLineX / (snap.minimap.halfL || 35)) * 42))}%`,
                }}
              />
              {/* Attacker red/emerald VAR line */}
              <div
                className={`absolute inset-y-0 w-[2px] ${
                  snap.varReview.verdict === 'OFFSIDE'
                    ? 'bg-rose-400 shadow-[0_0_8px_#fb7185]'
                    : 'bg-emerald-300 shadow-[0_0_8px_#34d399]'
                }`}
                style={{
                  left: `${Math.min(94, Math.max(6, 50 + (snap.varReview.attackerX / (snap.minimap.halfL || 35)) * 42))}%`,
                }}
              />
              <span className="absolute bottom-1 start-1.5 text-[9px] font-bold text-sky-200 bg-black/50 px-1 rounded">
                {isAr ? 'خط المدافع' : 'DEF'}
              </span>
              <span className="absolute bottom-1 end-1.5 text-[9px] font-bold text-rose-200 bg-black/50 px-1 rounded">
                {isAr ? 'المهاجم' : 'ATT'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3-ACT INTRO_CINEMATIC: Act 1 Locker Room -> Act 2 Tunnel Walk-Out -> Act 3 Stadium Flyover */}
      {isIntro && (
        <>
          {snap.introProgress < 0.36 && (
            <div className="pointer-events-none fixed inset-0 z-[28] flex flex-col justify-between overflow-hidden">
              {/* Subtle top/bottom vignette only — center stays crystal clear to reveal the real 3D Locker Room */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-28"
                style={{ background: 'linear-gradient(180deg, rgba(4,9,20,0.68) 0%, rgba(4,9,20,0) 100%)' }}
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-44"
                style={{ background: 'linear-gradient(0deg, rgba(4,9,20,0.88) 0%, rgba(4,9,20,0.42) 55%, rgba(4,9,20,0) 100%)' }}
              />
              <div className="relative z-10 flex items-center justify-between px-5 pt-4 safe-pad-x safe-pad-t">
                <div className="flex items-center gap-2 rounded-full border border-amber-400/60 bg-[#050b18]/75 px-3.5 py-1 text-xs font-extrabold tracking-widest text-amber-300 shadow-lg">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                  <span>{isAr ? 'غرفة الملابس · قبل صافرة البداية' : 'LOCKER ROOM · LIVE 3D'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => engine?.skipIntro()}
                  className="pointer-events-auto rounded-lg border border-white/25 bg-[#050b18]/75 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/15 cursor-pointer shadow-lg"
                >
                  {isAr ? 'تخطي ⏭' : 'Skip ⏭'}
                </button>
              </div>
              <div className="relative z-10 px-6 pb-6 sm:pb-8 flex flex-col items-center text-center gap-1.5 safe-pad-x">
                <div className="text-[11px] font-extrabold tracking-[0.22em] text-cyan-300 uppercase drop-shadow">
                  {isAr ? 'اللاعبون يستعدون للخروج إلى أرضية الملعب' : 'PLAYERS PREPARING TO WALK OUT'}
                </div>
                <div className="flex items-center gap-4 sm:gap-7">
                  <div className="text-lg sm:text-2xl font-black text-white drop-shadow">{snap.homeTeamName}</div>
                  <div
                    className="rounded-lg bg-amber-400 px-3.5 py-0.5 text-lg sm:text-2xl font-black text-[#07113b] shadow-xl"
                    style={{ fontFamily: 'var(--font-score)' }}
                  >
                    VS
                  </div>
                  <div className="text-lg sm:text-2xl font-black text-white drop-shadow">{snap.awayTeamName}</div>
                </div>
                <p className="max-w-lg text-[11px] sm:text-xs font-bold text-slate-200/95 drop-shadow">
                  {isAr
                    ? '"الليلة لا مجال للتراجع — ادخلوا الملعب بروح الأبطال!"'
                    : '"Step onto the pitch with the spirit of champions!"'}
                </p>
                <div className="mt-1.5 h-1 w-full max-w-md overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all"
                    style={{ width: `${Math.min(100, Math.round((snap.introProgress / 0.36) * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {snap.introProgress >= 0.36 && (
            <div className="w-full px-4 pb-5 sm:pb-8 flex flex-col items-center justify-end">
              <div
                className="w-full max-w-2xl rounded-2xl overflow-hidden border border-cyan-300/50 shadow-2xl"
                style={{ background: 'linear-gradient(90deg, rgba(11,25,87,0.94) 0%, rgba(18,37,120,0.96) 50%, rgba(11,25,87,0.94) 100%)' }}
              >
                <div className="px-4 py-1.5 bg-[#060d2b] text-center text-[10px] sm:text-xs font-extrabold tracking-widest text-cyan-300 uppercase">
                  {snap.introProgress < 0.68
                    ? isAr ? 'نفق اللاعبين · الدخول إلى الملعب' : 'TUNNEL WALKOUT · LIVE'
                    : isAr ? 'أجواء الملعب · لحظات قبل الانطلاق' : 'STADIUM FLYOVER · KICKOFF'}
                </div>
                <div className="px-5 py-3 flex items-center justify-between gap-3 text-white">
                  <div className="flex-1 text-center font-extrabold text-sm sm:text-xl truncate">
                    {snap.homeTeamName}
                  </div>
                  <div
                    className="px-3.5 py-1 rounded-lg bg-amber-400 text-[#07113b] font-extrabold text-lg sm:text-2xl tabular-nums shrink-0"
                    style={{ fontFamily: 'var(--font-score)' }}
                  >
                    VS
                  </div>
                  <div className="flex-1 text-center font-extrabold text-sm sm:text-xl truncate">
                    {snap.awayTeamName}
                  </div>
                </div>
                <div className="w-full h-1 bg-[#060d2b]">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-all"
                    style={{ width: `${Math.round(snap.introProgress * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Center Goal Celebration Banner + Interactive 3D Celebration Picker */}
      {!snap.replayActive && snap.phase === 'GOAL_CELEBRATION' && (
        <div className="flex flex-col items-center gap-3 px-4 anim-goal-banner">
          <div className="flex flex-wrap items-center justify-center gap-4">
            {snap.lastScorerPlayer && (
              <div className="shadow-2xl scale-95 sm:scale-100">
                <PlayerCard
                  player={snap.lastScorerPlayer}
                  isAr={isAr}
                  kitColor={(snap.lastScorerTeam === 'away' ? snap.awayKit : snap.homeKit).primary}
                  accentColor={(snap.lastScorerTeam === 'away' ? snap.awayKit : snap.homeKit).accent}
                  size="sm"
                />
              </div>
            )}
            <div
              className="px-7 sm:px-11 py-4 sm:py-5 rounded-2xl border-2 border-cyan-300 text-center shadow-2xl"
              style={{ backgroundColor: 'rgba(6, 14, 42, 0.94)' }}
            >
              <div
                className="text-4xl sm:text-6xl font-extrabold text-amber-300 tracking-wide leading-none"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isAr ? 'هدف!' : 'GOAL!'}
              </div>
              <div className="text-base sm:text-lg font-extrabold text-white mt-2">{snap.lastScorerName}</div>
              <div className="text-xs sm:text-sm font-bold text-cyan-200 mt-1 tabular-nums">
                {snap.homeKit.shortName} {snap.scoreHome} - {snap.scoreAway} {snap.awayKit.shortName}
              </div>
            </div>
          </div>

          {snap.lastScorerTeam === 'home' && engine && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300/50 bg-[#050c24]/92 shadow-xl">
              <span className="text-[10px] font-extrabold text-amber-300 me-1">
                {isAr ? 'اختر الاحتفالية:' : 'Celebrate:'}
              </span>
              {(
                [
                  ['SIUUU_JUMP', isAr ? 'سيووو!' : 'SIUUU'],
                  ['BACKFLIP_HOP', isAr ? 'شقلبة' : 'Flip'],
                  ['HEART_HANDS', isAr ? 'قلب' : 'Heart'],
                  ['CALMA_DOWN', isAr ? 'كالما' : 'Calma'],
                  ['SHUSH_RUN', isAr ? 'اسكت!' : 'Shush'],
                ] as const
              ).map(([st, lbl]) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => engine.setCelebrationStyle(st)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                    snap.celebrationStyle === st
                      ? 'bg-amber-400 text-[#050e2b]'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
          {engine && snap.replayAvailable && (
            <button
              type="button"
              onClick={() => engine.startInstantReplay()}
              className="pointer-events-auto flex items-center gap-1.5 px-4 py-1.5 rounded-xl border border-amber-300/70 bg-[#0b1626]/92 hover:bg-amber-500/25 text-amber-200 text-xs font-black cursor-pointer shadow-xl"
            >
              <Film className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعادة اللقطة' : 'WATCH REPLAY'}</span>
            </button>
          )}
        </div>
      )}

      {/* Live Floating Emote Toast in Online Friend Match */}
      {floatingEmote && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 anim-goal-banner pointer-events-none">
          <div
            className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-300/80 shadow-2xl text-white"
            style={{ backgroundColor: 'rgba(6, 14, 42, 0.94)' }}
          >
            <span className="text-[11px] font-black text-cyan-300">{floatingEmote.fromName}</span>
            <span className="text-lg font-black">{floatingEmote.emote}</span>
          </div>
        </div>
      )}

      {/* Quick Emote Picker Drawer (Online Friend Match) */}
      {emoteOpen && snap.onlineRole && !snap.paused && (
        <div className="fixed top-16 start-4 z-30 pointer-events-auto flex flex-wrap gap-1.5 p-2 rounded-xl border border-cyan-300/45 shadow-2xl max-w-[260px]"
          style={{ backgroundColor: 'rgba(6, 14, 42, 0.95)' }}
        >
          {QUICK_EMOTES.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => {
                friendMatchClient.sendEmote(em);
                setEmoteOpen(false);
              }}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-cyan-500/30 text-sm font-black text-white cursor-pointer"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      {/* Compact In-Match Quick Substitutions Drawer (Drag & Drop or Tap) */}
      {quickSubOpen && !snap.isTraining && engine && (
        <div
          className="fixed top-16 end-3 z-30 pointer-events-auto w-[min(92vw,360px)] max-h-[68vh] flex flex-col rounded-xl border border-emerald-400/55 shadow-2xl overflow-hidden text-white"
          style={{ backgroundColor: 'rgba(4, 12, 36, 0.96)' }}
        >
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>
                {isAr
                  ? `التبديلات (${engine.getSubsRemaining()} متبقي)`
                  : `Subs (${engine.getSubsRemaining()} left)`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuickSubOpen(false);
                setSubPickedReserve(null);
              }}
              aria-label="Close"
              className="p-1 rounded hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {subFeedback && (
            <div className="px-3 py-1 bg-emerald-950/80 text-[11px] font-bold text-emerald-200 text-center">
              {subFeedback}
            </div>
          )}
          <div className="p-2.5 overflow-y-auto pitch-scroll flex flex-col gap-2.5 text-[11px]">
            <div>
              <div className="text-[10px] font-bold text-cyan-300 mb-1">
                {isAr ? 'الاحتياط (اسحب أو اضغط)' : 'Bench (Drag or tap)'}
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {engine.getBenchPlayers().map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', b.id);
                      setSubDragReserve(b.id);
                    }}
                    onDragEnd={() => setSubDragReserve(null)}
                    onClick={() => setSubPickedReserve((cur) => (cur === b.id ? null : b.id))}
                    className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-start cursor-grab active:cursor-grabbing ${
                      subPickedReserve === b.id
                        ? 'bg-emerald-500/30 border-emerald-300'
                        : 'bg-[#081744] border-white/15 hover:border-cyan-300/60'
                    }`}
                  >
                    <div className="font-extrabold whitespace-nowrap max-w-[92px] truncate">
                      {isAr ? b.nameAr : b.name}
                    </div>
                    <div className="text-[9px] text-amber-300 tabular-nums">
                      {b.position} · {b.ovr}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold text-amber-300 mb-1">
                {isAr ? 'التشكيلة داخل الملعب (أفلت هنا للتبديل)' : 'On Pitch (Drop or tap to swap)'}
              </div>
              <div className="flex flex-col gap-1">
                {engine.getMatchLineup().map((pl) => (
                  <button
                    key={`${pl.slotIndex}_${pl.id}`}
                    type="button"
                    disabled={pl.sentOff || engine.getSubsRemaining() <= 0}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const rid = e.dataTransfer.getData('text/plain') || subDragReserve;
                      if (!rid) return;
                      const ok = engine.makeSubstitution(pl.slotIndex, rid);
                      if (ok) {
                        setSubFeedback(isAr ? 'تم التبديل بنجاح' : 'Substitution made');
                        setSubDragReserve(null);
                        setSubPickedReserve(null);
                      }
                    }}
                    onClick={() => {
                      if (!subPickedReserve) return;
                      const ok = engine.makeSubstitution(pl.slotIndex, subPickedReserve);
                      if (ok) {
                        setSubFeedback(isAr ? 'تم التبديل بنجاح' : 'Substitution made');
                        setSubPickedReserve(null);
                      }
                    }}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-start cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      subPickedReserve || subDragReserve
                        ? 'bg-[#0b234e] border-emerald-400/50 hover:bg-emerald-900/40'
                        : 'bg-[#071336] border-white/10'
                    }`}
                  >
                    <span className="font-bold truncate">
                      {pl.role} · {isAr ? pl.profile.nameAr : pl.profile.name}
                    </span>
                    <span className="tabular-nums text-cyan-200 font-bold shrink-0">
                      {pl.stamina}% · {pl.profile.ovr}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Minimal Kickoff Cue (top-center under scorebug, unobstructed pitch) */}
      {snap.inKickoffHuman && !snap.paused && (
        <div className="fixed top-[58px] sm:top-[68px] inset-x-0 flex justify-center px-4 pointer-events-none z-20">
          <div
            className="px-4 py-1.5 rounded-full border border-cyan-300 text-cyan-100 text-xs sm:text-sm font-extrabold shadow-xl"
            style={{ backgroundColor: 'rgba(6, 14, 42, 0.90)' }}
          >
            {isAr ? 'اضغط باص لبدء المباراة' : 'PASS TO KICK OFF'}
          </div>
        </div>
      )}

      {/* Manual Goal Kick Cue Banner (top-center under scorebug so penalty box stays clear) */}
      {snap.inGoalKickHuman && !snap.paused && (
        <div className="fixed top-[58px] sm:top-[68px] inset-x-0 flex justify-center px-4 pointer-events-none z-20">
          <div
            className="px-3.5 py-1 rounded-full border border-sky-300/80 text-sky-100 text-[10.5px] sm:text-xs font-extrabold shadow-[0_0_20px_rgba(56,189,248,0.3)]"
            style={{ backgroundColor: 'rgba(6, 16, 48, 0.90)' }}
          >
            {isAr
              ? 'ركلة مرمى · وجّه الشريط · باص (قصيرة) أو تسديد (طويلة)'
              : 'GOAL KICK · AIM RIBBON · PASS (SHORT) OR SHOOT (LONG)'}
          </div>
        </div>
      )}

      {/* Fleeting Impact / Skill / Shot-Speed Flash Badge (top-center under scorebug) */}
      {!snap.replayActive &&
        (snap.activeSkillLabel || snap.skillSlowMoActive) &&
        !snap.paused &&
        snap.phase !== 'GOAL_CELEBRATION' &&
        !snap.inKickoffHuman &&
        !snap.inGoalKickHuman &&
        !snap.inFreeKickHuman && (
          <div className="fixed top-[58px] sm:top-[68px] inset-x-0 flex justify-center px-4 pointer-events-none z-20">
            <div
              className={`px-4 py-1 rounded-full border text-xs sm:text-sm font-extrabold shadow-lg tracking-wide tabular-nums flex items-center gap-2 ${
                snap.skillSlowMoActive
                  ? 'border-cyan-300 text-cyan-100'
                  : 'border-amber-300/80 text-amber-200'
              }`}
              style={{ backgroundColor: 'rgba(6, 14, 42, 0.90)' }}
            >
              {snap.skillSlowMoActive && (
                <span className="text-[10px] font-black text-cyan-300 uppercase">
                  {isAr ? 'سلو موشن' : 'SLOW-MO'}
                </span>
              )}
              {snap.activeSkillLabel && <span>{snap.activeSkillLabel}</span>}
            </div>
          </div>
        )}

      {/* Bottom Controls & Broadcast Scoreboard Ribbon (Hidden during intro walkout & replay) */}
      {!isIntro && !snap.replayActive && (
        <div className="fixed bottom-0 inset-x-0 pointer-events-none z-10 h-[215px] sm:h-[235px]" dir="ltr">
          {/* Expanded Floating Left-Thumb Capture Zone when floatingJoystick is active */}
          {useTouchControls && floatingJoystick && (
            <div
              onPointerDown={(e) => {
                e.preventDefault();
                safeSetPointerCapture(e.currentTarget, e.pointerId);
                stickPointerId.current = e.pointerId;
                stickOriginRef.current = { x: e.clientX, y: e.clientY };
                setFloatingCenter({ x: e.clientX, y: e.clientY });
                updateStick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (stickPointerId.current === e.pointerId) {
                  updateStick(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (stickPointerId.current === e.pointerId) resetStick();
              }}
              onPointerCancel={(e) => {
                if (stickPointerId.current === e.pointerId || stickPointerId.current !== null) {
                  resetStick();
                }
              }}
              onLostPointerCapture={() => {
                // Window listener continues tracking until pointerup/pointercancel
              }}
              onContextMenu={(e) => e.preventDefault()}
              style={{ touchAction: 'none' }}
              className="pointer-events-auto touch-control-area fixed bottom-0 left-0 w-[46vw] max-w-[360px] h-[58vh] min-h-[220px] z-[15]"
              aria-label={isAr ? 'منطقة التحكم بالحركة' : 'Touch Movement Zone'}
            />
          )}

          {/* Active floating joystick ring rendered directly under finger during drag */}
          {useTouchControls && floatingJoystick && floatingCenter && (
            <div
              className="pointer-events-none fixed w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-cyan-300/75 flex items-center justify-center z-20"
              style={{
                left: floatingCenter.x,
                top: floatingCenter.y,
                transform: 'translate(-50%, -50%)',
                backgroundColor: 'rgba(8, 18, 52, 0.56)',
              }}
            >
              <div
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-cyan-200 shadow-lg"
                style={{
                  backgroundColor: 'rgba(34, 211, 238, 0.46)',
                  transform: `translate(${stickKnob.x}px, ${stickKnob.y}px)`,
                }}
              />
            </div>
          )}

          {/* Left: Virtual 360 Analog Stick + Active Player Strip */}
          <div className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] sm:bottom-4 sm:left-5 flex flex-col items-start gap-1.5 z-[16]">
            {useTouchControls && (
              <div
                ref={stickRef}
                onPointerDown={
                  floatingJoystick
                    ? undefined
                    : (e) => {
                        e.preventDefault();
                        safeSetPointerCapture(e.currentTarget, e.pointerId);
                        stickPointerId.current = e.pointerId;
                        stickOriginRef.current = null;
                        updateStick(e.clientX, e.clientY);
                      }
                }
                onPointerMove={
                  floatingJoystick
                    ? undefined
                    : (e) => {
                        if (stickPointerId.current === e.pointerId) {
                          updateStick(e.clientX, e.clientY);
                        }
                      }
                }
                onPointerUp={
                  floatingJoystick
                    ? undefined
                    : (e) => {
                        if (stickPointerId.current === e.pointerId) resetStick();
                      }
                }
                onPointerCancel={floatingJoystick ? undefined : resetStick}
                className={`${
                  floatingJoystick ? 'pointer-events-none' : 'pointer-events-auto touch-control-area'
                } relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-white/30 flex items-center justify-center transition-opacity ${
                  floatingCenter ? 'opacity-20' : 'opacity-100'
                }`}
                style={{ backgroundColor: 'rgba(8, 18, 52, 0.45)', touchAction: 'none', ...getWidgetStyle('joystick') }}
              >
                <div
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-cyan-300 shadow-lg pointer-events-none"
                  style={{
                    backgroundColor: 'rgba(34, 211, 238, 0.34)',
                    transform: floatingCenter ? 'translate(0px, 0px)' : `translate(${stickKnob.x}px, ${stickKnob.y}px)`,
                  }}
                />
              </div>
            )}

            <div
              className="pes-slant-badge px-3 py-1.5 rounded border border-cyan-400/35 shadow-[0_4px_20px_rgba(0,0,0,0.65)] min-w-[130px] sm:min-w-[170px] relative overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, rgba(7, 16, 46, 0.94) 0%, rgba(4, 10, 30, 0.98) 100%)',
              }}
            >
              <div className="pes-slant-text">
                <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-black text-white">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`px-1 py-0.5 rounded border text-[8.5px] font-black leading-none uppercase ${getPesPositionBadgeClass(
                        snap.activePlayerRole || 'MF',
                      )}`}
                    >
                      {snap.activePlayerRole || 'MF'}
                    </span>
                    <span className="text-cyan-300 tabular-nums font-black leading-none">
                      #{snap.activePlayerNumber}
                    </span>
                    <span className="truncate max-w-[90px] sm:max-w-[120px] font-black tracking-wide uppercase leading-none">
                      {snap.activePlayerName}
                    </span>
                  </div>
                  {snap.activePlayerHasBall && (
                    <span
                      className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-pulse shrink-0"
                      title="Possession"
                    />
                  )}
                </div>

                {/* PES-style Stamina Bar */}
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="flex-1 h-1.5 bg-[#08122c] rounded-full overflow-hidden border border-white/10">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        snap.activePlayerStamina > 60
                          ? 'bg-gradient-to-r from-emerald-400 to-green-500 shadow-[0_0_6px_rgba(52,211,153,0.5)]'
                          : snap.activePlayerStamina > 25
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-500 shadow-[0_0_6px_rgba(251,191,36,0.5)]'
                          : 'bg-gradient-to-r from-rose-500 to-red-600 animate-pulse shadow-[0_0_6px_rgba(244,63,94,0.6)]'
                      }`}
                      style={{ width: `${Math.max(4, Math.min(100, snap.activePlayerStamina))}%` }}
                    />
                  </div>
                  <span className="text-[8.5px] font-extrabold tabular-nums text-slate-300 leading-none">
                    {snap.activePlayerStamina}%
                  </span>
                </div>

                {snap.isLocalMP && snap.awayActiveName && (
                  <div className="text-[10px] font-bold text-amber-300 mt-1 truncate border-t border-white/10 pt-0.5">
                    {snap.awayActiveName}
                  </div>
                )}
              </div>

              {/* Bottom Subtle Cyan Accent Line */}
              <div className="absolute bottom-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-cyan-400/80 via-transparent to-transparent" />
            </div>
          </div>

          {/* Center: Power Bar + Radar (mathematically dead-center on desktop) */}
          <div className="hidden md:flex absolute bottom-4 left-1/2 -translate-x-1/2 flex-col items-center gap-1.5 pointer-events-none">
            {snap.chargeType !== 'NONE' && (
              <div
                className="w-32 px-2 py-0.5 rounded border border-white/20"
                style={{ backgroundColor: 'rgba(6, 12, 34, 0.88)' }}
              >
                <div className="flex items-center justify-between text-[8.5px] font-extrabold text-white mb-0.5 tabular-nums leading-none">
                  <span>
                    {snap.inCornerHuman && snap.chargeType === 'CROSS'
                      ? isAr
                        ? 'ركنية'
                        : 'CORNER'
                      : snap.inFreeKickHuman && snap.chargeType === 'SHOT'
                      ? isAr
                        ? 'حرة'
                        : 'FK'
                      : snap.chargeType === 'SHOT'
                      ? isAr
                        ? 'تسديد'
                        : 'SHOT'
                      : snap.chargeType === 'THROW'
                      ? isAr
                        ? 'رمية'
                        : 'THROW'
                      : snap.chargeType === 'THROUGH'
                      ? isAr
                        ? 'بينية'
                        : 'THRU'
                      : snap.chargeType === 'CROSS'
                      ? isAr
                        ? 'عرضية'
                        : 'CROSS'
                      : isAr
                      ? 'تمرير'
                      : 'PASS'}
                  </span>
                  <span>{Math.round(snap.chargePower * 100)}%</span>
                </div>
                <div className="relative w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-sky-400/30">
                  {snap.chargeType === 'SHOT' && (
                    <>
                      <div
                        className="pointer-events-none absolute inset-y-0 border-x border-emerald-300/90 bg-emerald-400/20 z-10"
                        style={{ left: '66%', width: '15%' }}
                      />
                      <div
                        className="pointer-events-none absolute inset-y-0 bg-purple-500/35 z-10"
                        style={{ left: '86%', width: '14%' }}
                      />
                    </>
                  )}
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${Math.round(snap.chargePower * 100)}%`,
                      background:
                        snap.chargeType === 'SHOT' && snap.chargePower >= 0.86
                          ? 'linear-gradient(90deg, #0ea5e9, #38bdf8, #a855f7)'
                          : snap.chargeType === 'SHOT' && snap.chargePower >= 0.66 && snap.chargePower <= 0.81
                          ? 'linear-gradient(90deg, #06b6d4, #4ade80)'
                          : snap.chargePower > 0.55
                          ? 'linear-gradient(90deg, #0284c7, #22d3ee, #38bdf8)'
                          : 'linear-gradient(90deg, #0369a1, #0ea5e9)',
                    }}
                  />
                </div>
              </div>
            )}

            {/* Minimap hidden for a clean, distraction-free broadcast match screen */}
          </div>

          {/* Mobile Compact Power Bar + Mini Radar (lifts clear of thumb zones on narrow portrait phones) */}
          <div
            className={`md:hidden fixed left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none z-10 ${
              device.width < 520
                ? 'bottom-[184px]'
                : 'bottom-[max(0.5rem,env(safe-area-inset-bottom))]'
            }`}
          >
            {snap.chargeType !== 'NONE' && (
              <div
                className="w-24 px-1.5 py-0.5 rounded border border-white/25 shadow-md"
                style={{ backgroundColor: 'rgba(6, 12, 34, 0.90)' }}
              >
                <div className="flex items-center justify-between text-[8px] font-black text-white mb-0.5 tabular-nums leading-none">
                  <span>{snap.chargeType === 'SHOT' ? (isAr ? 'تسديد' : 'SHOT') : isAr ? 'تمرير' : 'PASS'}</span>
                  <span>{Math.round(snap.chargePower * 100)}%</span>
                </div>
                <div className="relative w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-sky-400/30">
                  {snap.chargeType === 'SHOT' && (
                    <>
                      <div
                        className="pointer-events-none absolute inset-y-0 border-x border-emerald-300/90 bg-emerald-400/25 z-10"
                        style={{ left: '66%', width: '15%' }}
                      />
                      <div
                        className="pointer-events-none absolute inset-y-0 bg-purple-500/35 z-10"
                        style={{ left: '86%', width: '14%' }}
                      />
                    </>
                  )}
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.round(snap.chargePower * 100)}%`,
                      background:
                        snap.chargeType === 'SHOT' && snap.chargePower >= 0.86
                          ? 'linear-gradient(90deg, #0ea5e9, #38bdf8, #a855f7)'
                          : snap.chargeType === 'SHOT' && snap.chargePower >= 0.66 && snap.chargePower <= 0.81
                          ? 'linear-gradient(90deg, #06b6d4, #4ade80)'
                          : 'linear-gradient(90deg, #0284c7, #38bdf8)',
                    }}
                  />
                </div>
              </div>
            )}
            {/* Mobile minimap hidden for a clean, distraction-free match screen */}
          </div>

          {/* Right: Clean 4-Button PES/eFootball Contextual Diamond + Compact Quick Action Strip */}
          {useTouchControls ? (
            <div className="pointer-events-auto touch-control-area absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] sm:bottom-4 sm:right-5 w-[166px] h-[142px] sm:w-[196px] sm:h-[168px]">
              {/* Compact contextual strip above the diamond: Quick Skills when attacking, GK Rush & Tifo when defending */}
              <div className="absolute -top-9 right-0 flex items-center gap-1.5 whitespace-nowrap">
                {snap.passCombo && snap.passCombo >= 2 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/90 text-[#07113b] text-[10px] font-black shadow">
                    {isAr ? `كومبو ×${snap.passCombo}` : `×${snap.passCombo}`}
                  </span>
                )}
                {isAttacking && snap.activePlayerHasBall ? (
                  <>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        triggerHaptic(16);
                        engine?.triggerLowDrivenShot();
                      }}
                      className="px-2.5 py-1 rounded-full border border-rose-300/80 bg-rose-950/85 text-rose-100 text-[10px] font-extrabold active:scale-95 cursor-pointer shadow"
                    >
                      {isAr ? 'أرضي ↓' : 'LOW'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        triggerHaptic(14);
                        engine?.triggerFakeShot();
                      }}
                      className="px-2.5 py-1 rounded-full border border-amber-300/80 bg-amber-950/85 text-amber-100 text-[10px] font-extrabold active:scale-95 cursor-pointer shadow"
                    >
                      {isAr ? 'فيك شوت' : 'FAKE'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        triggerHaptic(14);
                        engine?.triggerDoubleTouch();
                      }}
                      className="px-2.5 py-1 rounded-full border border-emerald-300/80 bg-emerald-950/85 text-emerald-100 text-[10px] font-extrabold active:scale-95 cursor-pointer shadow"
                    >
                      {isAr ? 'دابل' : 'DT'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        triggerHaptic(14);
                        engine?.setShieldHeld(true);
                        engine?.triggerShoulderCharge();
                      }}
                      onPointerUp={() => engine?.setShieldHeld(false)}
                      onPointerCancel={() => engine?.setShieldHeld(false)}
                      onPointerLeave={() => engine?.setShieldHeld(false)}
                      className="px-2.5 py-1 rounded-full border border-orange-300/80 bg-orange-950/85 text-orange-100 text-[10px] font-extrabold active:scale-95 cursor-pointer shadow"
                    >
                      {isAr ? 'حماية' : 'SHIELD'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        triggerHaptic(14);
                        engine?.triggerSkillMove();
                      }}
                      className="px-2.5 py-1 rounded-full border border-cyan-300/80 bg-cyan-950/85 text-cyan-100 text-[10px] font-extrabold active:scale-95 cursor-pointer shadow"
                      style={getWidgetStyle('skill')}
                    >
                      {isAr ? 'مهارة' : 'SKILL'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        triggerHaptic(14);
                        engine?.triggerShoulderCharge();
                      }}
                      className="px-2.5 py-1 rounded-full border border-orange-300/80 bg-orange-950/85 text-orange-100 text-[10px] font-extrabold active:scale-95 cursor-pointer shadow"
                    >
                      {isAr ? 'كتف' : 'BARGE'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        triggerHaptic(14);
                        engine?.setGkRushHeld(true);
                      }}
                      onPointerUp={() => engine?.setGkRushHeld(false)}
                      onPointerCancel={() => engine?.setGkRushHeld(false)}
                      onPointerLeave={() => engine?.setGkRushHeld(false)}
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-extrabold active:scale-95 cursor-pointer shadow ${
                        snap.gkRushing
                          ? 'border-amber-200 bg-amber-500 text-[#07113b]'
                          : 'border-sky-300/80 bg-sky-950/85 text-sky-100'
                      }`}
                    >
                      {isAr ? 'خروج الحارس' : 'GK RUSH'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        triggerHaptic(16);
                        engine?.triggerTifoShow();
                      }}
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-extrabold active:scale-95 cursor-pointer shadow ${
                        snap.tifoActive
                          ? 'border-fuchsia-200 bg-fuchsia-600/90 text-white'
                          : 'border-fuchsia-300/75 bg-fuchsia-950/85 text-fuchsia-100'
                      }`}
                    >
                      {isAr ? 'دخلة' : 'TIFO'}
                    </button>
                  </>
                )}
              </div>
              {/* 1. DASH (Attack: hold sprint / ×2 Double Touch) | MATCH-UP (Defense: smart jockey + 2nd defender double press) */}
              <button
                type="button"
                onPointerDown={() => {
                  if (isAttacking) {
                    handleSprintDown();
                  } else {
                    triggerHaptic(14);
                    engine?.setVirtualInput({ matchUpHeld: true });
                  }
                }}
                onPointerUp={() => engine?.setVirtualInput({ sprint: false, matchUpHeld: false })}
                onPointerCancel={() => engine?.setVirtualInput({ sprint: false, matchUpHeld: false })}
                onPointerLeave={() => engine?.setVirtualInput({ sprint: false, matchUpHeld: false })}
                className={`absolute right-0 top-0 w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full border-2 text-[11px] sm:text-xs font-extrabold flex flex-col items-center justify-center active:scale-95 cursor-pointer shadow-lg leading-tight transition-transform ${
                  isAttacking
                    ? 'border-amber-300/90 text-amber-100'
                    : 'border-indigo-300/90 text-indigo-100'
                }`}
                style={{
                  backgroundColor: isAttacking
                    ? 'rgba(120, 53, 15, 0.84)'
                    : 'rgba(49, 46, 129, 0.88)',
                  ...getWidgetStyle('sprint'),
                }}
              >
                <span>{isAttacking ? (isAr ? 'جري' : 'DASH') : isAr ? 'مراقبة' : 'MATCH'}</span>
                <span className="text-[7.5px] sm:text-[8px] font-bold opacity-85">
                  {isAttacking
                    ? snap.activePlayerHasBall
                      ? isAr
                        ? '×2 دابل'
                        : '×2 DT'
                      : isAr
                      ? 'سرعة'
                      : 'sprint'
                    : isAr
                    ? '+ضغط2'
                    : '+2nd def'}
                </span>
              </button>

              {/* 2. THROUGH (Attack: tap thru / swipe ↑ whipping cross) | SWITCH (Defense: instant nearest defender) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  if (isAttacking) {
                    safeSetPointerCapture(e.currentTarget, e.pointerId);
                    thruSwipeRef.current = { pointerId: e.pointerId, startY: e.clientY, swipedUp: false };
                    setThruSwipedUp(false);
                    engine?.setVirtualInput({ throughHeld: true, crossHeld: false });
                  } else {
                    triggerHaptic(12);
                    engine?.triggerSwitch();
                  }
                }}
                onPointerMove={(e) => {
                  const st = thruSwipeRef.current;
                  if (st.pointerId !== e.pointerId || !isAttacking || st.swipedUp) return;
                  if (st.startY - e.clientY > 22) {
                    st.swipedUp = true;
                    setThruSwipedUp(true);
                    engine?.setVirtualInput({ throughHeld: false, crossHeld: true });
                  }
                }}
                onPointerUp={(e) => {
                  if (thruSwipeRef.current.pointerId === e.pointerId) {
                    thruSwipeRef.current.pointerId = null;
                  }
                  setThruSwipedUp(false);
                  engine?.setVirtualInput({ throughHeld: false, crossHeld: false });
                }}
                onPointerCancel={() => {
                  thruSwipeRef.current.pointerId = null;
                  setThruSwipedUp(false);
                  engine?.setVirtualInput({ throughHeld: false, crossHeld: false });
                }}
                className={`absolute left-2 top-3 w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full border-2 text-[11px] sm:text-xs font-extrabold flex flex-col items-center justify-center active:scale-95 cursor-pointer shadow-lg leading-tight transition-colors ${
                  thruSwipedUp
                    ? 'border-lime-300 text-lime-50 ring-2 ring-lime-300/80'
                    : isAttacking
                    ? 'border-sky-300/90 text-sky-100'
                    : 'border-cyan-300/90 text-cyan-100'
                }`}
                style={{
                  backgroundColor: thruSwipedUp
                    ? 'rgba(16, 185, 129, 0.92)'
                    : isAttacking
                    ? 'rgba(12, 74, 110, 0.86)'
                    : 'rgba(15, 23, 42, 0.88)',
                  ...getWidgetStyle(isAttacking ? 'through' : 'switch'),
                }}
              >
                <span>
                  {thruSwipedUp
                    ? isAr
                      ? '▲ عرضية'
                      : '▲ CROSS'
                    : isAttacking
                    ? isAr
                      ? 'بينية'
                      : 'THRU'
                    : isAr
                    ? 'تبديل'
                    : 'SWITCH'}
                </span>
                {isAttacking && !thruSwipedUp && (
                  <span className="text-[7.5px] sm:text-[8px] opacity-85">
                    {isAr ? '↑ عرضية' : '↑ cross'}
                  </span>
                )}
              </button>

              {/* 3. SHOOT (Attack: ↑ Lob/Chip, ← Power Shot, → Fake Shot, ↓ Finesse/Arto) | TACKLE (Defense: slide tackle) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  safeSetPointerCapture(e.currentTarget, e.pointerId);
                  shootSwipeRef.current = {
                    pointerId: e.pointerId,
                    startX: e.clientX,
                    startY: e.clientY,
                    gesture: 'NONE',
                    fakeFired: false,
                  };
                  setShootGesture('NONE');
                  setShootPressed(true);
                  if (isAttacking) {
                    engine?.setVirtualInput({
                      shootHeld: true,
                      finesseShot: false,
                      blitzCurlHeld: false,
                      chipHeld: false,
                      drivenHeld: false,
                      stunningHeld: false,
                      shotElevation: inSetPieceAim ? curElev : 0,
                      shotCurve: inSetPieceAim ? curCurve : 0,
                    });
                  } else {
                    triggerHaptic(22);
                    engine?.triggerSlide();
                  }
                }}
                onPointerMove={(e) => {
                  const st = shootSwipeRef.current;
                  if (st.pointerId !== e.pointerId || !isAttacking) return;
                  const dx = e.clientX - st.startX;
                  const dy = e.clientY - st.startY;
                  if (Math.hypot(dx, dy) < 18) return;
                  if (Math.abs(dy) >= Math.abs(dx)) {
                    if (dy < -18) {
                      // ↑ UP = LOB / CHIP
                      st.gesture = 'UP';
                      setShootGesture('UP');
                      const elev = Math.min(1, Math.abs(dy) / 52);
                      engine?.setShotModifiers(Math.max(0.75, elev), 0, 'CHIP');
                      engine?.setVirtualInput({
                        shootHeld: true,
                        chipHeld: true,
                        drivenHeld: false,
                        finesseShot: false,
                        blitzCurlHeld: false,
                        stunningHeld: false,
                      });
                    } else if (dy > 18) {
                      // ↓ DOWN = FINESSE / ARTO
                      st.gesture = 'DOWN';
                      setShootGesture('DOWN');
                      const curveDir = snap.minimap.ballZ >= 0 ? -0.78 : 0.78;
                      engine?.setShotModifiers(0.22, curveDir, 'FINESSE');
                      engine?.setVirtualInput({
                        shootHeld: true,
                        finesseShot: true,
                        blitzCurlHeld: false,
                        chipHeld: false,
                        drivenHeld: false,
                        stunningHeld: false,
                      });
                    }
                  } else if (dx < -18) {
                    // ← LEFT = POWER SHOT
                    st.gesture = 'LEFT';
                    setShootGesture('LEFT');
                    engine?.setShotModifiers(0.14, 0, 'STUNNING');
                    engine?.setVirtualInput({
                      shootHeld: true,
                      stunningHeld: true,
                      finesseShot: false,
                      blitzCurlHeld: false,
                      chipHeld: false,
                      drivenHeld: false,
                    });
                  } else if (dx > 18 && !st.fakeFired) {
                    // → RIGHT = FAKE SHOT (trigger immediately and cancel held shot)
                    st.gesture = 'RIGHT';
                    st.fakeFired = true;
                    setShootGesture('RIGHT');
                    triggerHaptic(16);
                    engine?.triggerFakeShot();
                    engine?.setVirtualInput({
                      shootHeld: false,
                      finesseShot: false,
                      blitzCurlHeld: false,
                      chipHeld: false,
                      drivenHeld: false,
                      stunningHeld: false,
                    });
                  }
                }}
                onPointerUp={(e) => {
                  const st = shootSwipeRef.current;
                  setShootPressed(false);
                  if (st.pointerId === e.pointerId) {
                    st.pointerId = null;
                    setShootGesture('NONE');
                    if (st.fakeFired) {
                      st.fakeFired = false;
                      return;
                    }
                    engine?.setVirtualInput({ shootHeld: false, blitzCurlHeld: false, stunningHeld: false });
                  }
                }}
                onPointerCancel={() => {
                  shootSwipeRef.current.pointerId = null;
                  shootSwipeRef.current.fakeFired = false;
                  setShootPressed(false);
                  setShootGesture('NONE');
                  engine?.setVirtualInput({
                    shootHeld: false,
                    finesseShot: false,
                    blitzCurlHeld: false,
                    chipHeld: false,
                    drivenHeld: false,
                    stunningHeld: false,
                  });
                }}
                className={`absolute right-0 bottom-0 w-18 h-18 sm:w-[82px] sm:h-[82px] rounded-full border-2 text-[11px] sm:text-xs font-extrabold flex flex-col items-center justify-center active:scale-95 cursor-pointer shadow-xl leading-tight transition-colors ${
                  snap.acrobaticReady
                    ? 'border-amber-200 text-[#07113b] ring-2 ring-amber-300/90 animate-pulse'
                    : shootGesture === 'RIGHT'
                    ? 'border-amber-200 text-[#07113b] ring-2 ring-amber-300/90'
                    : shootGesture !== 'NONE'
                    ? 'border-emerald-200 text-white ring-2 ring-emerald-300/90'
                    : snap.chargeType === 'SHOT' && snap.chargePower >= 0.86
                    ? 'border-purple-300 text-white ring-2 ring-purple-400/90'
                    : 'border-rose-300 text-white'
                }`}
                style={{
                  backgroundColor: snap.acrobaticReady
                    ? 'rgba(251, 191, 36, 0.96)'
                    : shootGesture === 'UP'
                    ? 'rgba(14, 165, 233, 0.95)'
                    : shootGesture === 'DOWN'
                    ? 'rgba(16, 185, 129, 0.95)'
                    : shootGesture === 'LEFT'
                    ? 'rgba(147, 51, 234, 0.95)'
                    : shootGesture === 'RIGHT'
                    ? 'rgba(245, 158, 11, 0.95)'
                    : snap.chargeType === 'SHOT' && snap.chargePower >= 0.86
                    ? 'rgba(126, 34, 206, 0.94)'
                    : snap.chargeType === 'SHOT'
                    ? 'rgba(239, 68, 68, 0.94)'
                    : 'rgba(185, 28, 28, 0.9)',
                  ...getWidgetStyle('shoot'),
                }}
              >
                <span>
                  {snap.acrobaticReady
                    ? isAr
                      ? 'مقصية!'
                      : 'BIKE!'
                    : shootGesture === 'UP'
                    ? isAr
                      ? '↑ لوب'
                      : '↑ LOB'
                    : shootGesture === 'LEFT'
                    ? isAr
                      ? '← باور'
                      : '← POWER'
                    : shootGesture === 'RIGHT'
                    ? isAr
                      ? '→ فيك'
                      : '→ FAKE'
                    : shootGesture === 'DOWN'
                    ? isAr
                      ? '↓ أرتو'
                      : '↓ FINESSE'
                    : inSetPieceAim
                    ? isAr
                      ? 'تسديد'
                      : 'KICK'
                    : isAttacking
                    ? isAr
                      ? 'تسديد'
                      : 'SHOOT'
                    : isAr
                    ? 'تاكلنج'
                    : 'TACKLE'}
                </span>
                {snap.chargeType === 'SHOT' ? (
                  <span className="text-[10px] tabular-nums">
                    {snap.chargePower >= 0.86 ? '⚡ ' : ''}
                    {Math.round(snap.chargePower * 100)}%
                  </span>
                ) : (
                  isAttacking &&
                  !snap.acrobaticReady && (
                    <span className="text-[6.5px] text-rose-100/90 tracking-tighter">
                      {isAr ? '↑لوب ←باور →فيك ↓أرتو' : '↑L ←P →F ↓C'}
                    </span>
                  )
                )}
                {isAttacking && !snap.acrobaticReady && (shootPressed || shootGesture !== 'NONE') && (
                  <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                    <span
                      className={`absolute -top-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded text-[9px] font-black whitespace-nowrap border transition-transform duration-150 ${
                        shootGesture === 'UP'
                          ? 'bg-sky-500 border-white text-white scale-110 shadow-lg'
                          : 'bg-slate-950/85 border-sky-400/50 text-sky-200 opacity-85'
                      }`}
                    >
                      {isAr ? '↑ لوب' : '↑ LOB'}
                    </span>
                    <span
                      className={`absolute top-1/2 -left-11 -translate-y-1/2 px-1.5 py-0.5 rounded text-[9px] font-black whitespace-nowrap border transition-transform duration-150 ${
                        shootGesture === 'LEFT'
                          ? 'bg-purple-600 border-white text-white scale-110 shadow-lg'
                          : 'bg-slate-950/85 border-purple-400/50 text-purple-200 opacity-85'
                      }`}
                    >
                      {isAr ? '← باور' : '← PWR'}
                    </span>
                    <span
                      className={`absolute top-1/2 -right-10 -translate-y-1/2 px-1.5 py-0.5 rounded text-[9px] font-black whitespace-nowrap border transition-transform duration-150 ${
                        shootGesture === 'RIGHT'
                          ? 'bg-amber-500 border-white text-slate-950 scale-110 shadow-lg'
                          : 'bg-slate-950/85 border-amber-400/50 text-amber-200 opacity-85'
                      }`}
                    >
                      {isAr ? '→ فيك' : '→ FAKE'}
                    </span>
                    <span
                      className={`absolute -bottom-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded text-[9px] font-black whitespace-nowrap border transition-transform duration-150 ${
                        shootGesture === 'DOWN'
                          ? 'bg-emerald-500 border-white text-white scale-110 shadow-lg'
                          : 'bg-slate-950/85 border-emerald-400/50 text-emerald-200 opacity-85'
                      }`}
                    >
                      {isAr ? '↓ أرتو' : '↓ CURL'}
                    </span>
                  </div>
                )}
              </button>

              {/* 4. PASS (Attack: tap ground pass / swipe ↑ lofted switch/cross) | PRESS (Defense: chase & win ball) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  safeSetPointerCapture(e.currentTarget, e.pointerId);
                  passSwipeRef.current = {
                    pointerId: e.pointerId,
                    startY: e.clientY,
                    swipedUp: false,
                  };
                  setPassSwipedUp(false);
                  if (isAttacking) {
                    engine?.setVirtualInput({ passHeld: true, crossHeld: false });
                  } else {
                    engine?.setVirtualInput({ pressHeld: true });
                  }
                }}
                onPointerMove={(e) => {
                  const st = passSwipeRef.current;
                  if (st.pointerId !== e.pointerId || !isAttacking || st.swipedUp) return;
                  if (st.startY - e.clientY > 22) {
                    st.swipedUp = true;
                    setPassSwipedUp(true);
                    engine?.setVirtualInput({ passHeld: false, crossHeld: true });
                  }
                }}
                onPointerUp={(e) => {
                  if (passSwipeRef.current.pointerId === e.pointerId) {
                    passSwipeRef.current.pointerId = null;
                  }
                  setPassSwipedUp(false);
                  engine?.setVirtualInput({ passHeld: false, crossHeld: false, pressHeld: false });
                }}
                onPointerCancel={() => {
                  passSwipeRef.current.pointerId = null;
                  setPassSwipedUp(false);
                  engine?.setVirtualInput({ passHeld: false, crossHeld: false, pressHeld: false });
                }}
                className={`absolute left-0 bottom-1 w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full border-2 text-[11px] sm:text-xs font-extrabold text-white flex flex-col items-center justify-center active:scale-95 cursor-pointer shadow-lg leading-tight ${
                  passSwipedUp || snap.inKickoffHuman
                    ? 'border-lime-300 ring-2 ring-lime-300/75'
                    : 'border-cyan-300'
                } ${snap.inKickoffHuman ? 'animate-pulse' : ''}`}
                style={{
                  backgroundColor:
                    passSwipedUp || snap.inKickoffHuman
                      ? 'rgba(16, 185, 129, 0.92)'
                      : isAttacking
                      ? 'rgba(8, 145, 178, 0.88)'
                      : 'rgba(15, 118, 110, 0.88)',
                  ...getWidgetStyle('pass'),
                }}
              >
                <span>
                  {passSwipedUp
                    ? isAr
                      ? '▲ عالي'
                      : '▲ LOFT'
                    : snap.inKickoffHuman
                    ? isAr
                      ? 'بداية'
                      : 'KICK OFF'
                    : snap.inCornerHuman
                    ? isAr
                      ? 'عرضية'
                      : 'CROSS'
                    : isAttacking
                    ? isAr
                      ? 'باص'
                      : 'PASS'
                    : isAr
                    ? 'ضغط'
                    : 'PRESS'}
                </span>
                {isAttacking && !passSwipedUp && !snap.inKickoffHuman && !snap.inCornerHuman && (
                  <span className="text-[7.5px] sm:text-[8px] text-cyan-100/85">
                    {isAr ? '↑ تحويل' : '↑ loft'}
                  </span>
                )}
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex flex-col items-end gap-1.5 relative pointer-events-auto shrink-0">
              {showKeysHint && (
                <div
                  className="flex flex-wrap justify-end items-center gap-1.5 max-w-[360px] p-2.5 rounded-lg border border-amber-300/30 text-[10px] font-bold text-slate-100 shadow-2xl"
                  style={{ backgroundColor: 'rgba(11, 22, 38, 0.95)' }}
                >
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-cyan-300 font-black">WASD</span>
                  <span>{isAr ? 'تحرك' : 'Move'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-amber-300 font-black">Shift</span>
                  <span>{isAr ? 'سرعة' : 'Sprint'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-cyan-200 font-black">J</span>
                  <span>{isAr ? 'باص' : 'Pass'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-sky-200 font-black">U</span>
                  <span>{isAr ? 'بينية' : 'Thru'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-rose-300 font-black">L</span>
                  <span>{isAr ? 'تسديد' : 'Shoot'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-emerald-300 font-black">O</span>
                  <span>{isAr ? 'بلتز' : 'Blitz'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-orange-300 font-black">P</span>
                  <span>{isAr ? 'باور' : 'Power'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-amber-200 font-black">H</span>
                  <span>{isAr ? 'لوب' : 'Lob'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-cyan-300 font-black">Z</span>
                  <span>{isAr ? 'أرتو' : 'Curl'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-emerald-300 font-black">C</span>
                  <span>{isAr ? 'أرضية' : 'Driven'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-lime-300 font-black">I</span>
                  <span>{isAr ? 'عرضية' : 'Cross'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-sky-300 font-black">Q</span>
                  <span>{isAr ? 'دابل تاتش' : 'Double Touch'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-fuchsia-300 font-black">K/R</span>
                  <span>{isAr ? 'مهارة/رينبو' : 'Skill'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-orange-300 font-black">M</span>
                  <span>{isAr ? 'حماية/كتف' : 'Shield/Barge'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-sky-300 font-black">E</span>
                  <span>{isAr ? 'مراقبة' : 'MatchUp'}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-amber-200 font-black">1-4</span>
                  <span>{isAr ? 'تكتيك/ركنية' : 'Tactic/Corner'}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowKeysHint((v) => !v)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/20 text-[10px] font-bold text-slate-100 hover:bg-white/10 cursor-pointer shadow-md"
                style={{ backgroundColor: 'rgba(11, 22, 38, 0.85)' }}
              >
                <HelpCircle className="w-3.5 h-3.5 text-amber-300" />
                <span>{isAr ? 'مفاتيح' : 'Keys'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Half-Time Overlay */}
      {snap.phase === 'HALFTIME' && !snap.replayActive && !snap.paused && (
        <div className="fixed inset-0 z-20 pointer-events-auto flex items-center justify-center p-6" style={{ backgroundColor: 'rgba(6, 11, 28, 0.88)' }}>
          <div className="w-full max-w-md p-6 rounded-2xl border border-cyan-300/35 bg-[#0b1749] text-center ui-modal-in">
            <div className="text-xs font-bold text-cyan-300 mb-1">{isAr ? 'نهاية الشوط الأول' : 'HALF-TIME'}</div>
            <div className="text-4xl font-extrabold text-white tabular-nums my-3 ui-score-pop" style={{ fontFamily: 'var(--font-score)' }}>
              {snap.homeKit.shortName} {snap.scoreHome} - {snap.scoreAway} {snap.awayKit.shortName}
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs text-blue-100 my-4 tabular-nums">
              <div>{homePossPct}%</div>
              <div className="text-blue-300 font-bold">{isAr ? 'الاستحواذ' : 'Possession'}</div>
              <div>{awayPossPct}%</div>
              <div>{snap.stats.homeShots}</div>
              <div className="text-blue-300 font-bold">{isAr ? 'التسديدات' : 'Shots'}</div>
              <div>{snap.stats.awayShots}</div>
              <div>{snap.stats.homePasses}</div>
              <div className="text-blue-300 font-bold">{isAr ? 'التمريرات' : 'Passes'}</div>
              <div>{snap.stats.awayPasses}</div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => engine?.startSecondHalf()}
                className="w-full py-3 bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#07113b] font-extrabold text-sm rounded-xl cursor-pointer ui-pressable"
              >
                {isAr ? 'ابدأ الشوط الثاني' : 'Start Second Half'}
              </button>
              <div className="flex items-center gap-2">
                {engine && (
                  <button
                    type="button"
                    onClick={() => engine.togglePause()}
                    className="flex-1 py-2.5 rounded-xl border border-white/20 hover:bg-white/10 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>{isAr ? 'التشكيلة والتبديلات' : 'Tactics & Subs'}</span>
                  </button>
                )}
                {engine && ((snap.replayClips?.length ?? 0) > 0 || snap.replayAvailable) && (
                  <button
                    type="button"
                    onClick={() => engine.openHighlightReel(undefined, { autoAdvance: true, speed: 0.5 })}
                    className="flex-1 py-2.5 rounded-xl border border-amber-300/60 bg-amber-950/60 hover:bg-amber-900/70 text-amber-200 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? `ملخص الشوط (${snap.replayClips?.length ?? 0})`
                        : `Highlights (${snap.replayClips?.length ?? 0})`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-Time Match Report Overlay (hidden while watching 3D Replay Highlight Reel!) */}
      {snap.phase === 'FULLTIME' && !snap.replayActive && (() => {
        const goalHighlights = (snap.highlights ?? []).filter((h) => h.type === 'GOAL').slice().reverse();
        const homeGoalList = goalHighlights.filter((g) => g.team === 'home');
        const awayGoalList = goalHighlights.filter((g) => g.team === 'away');
        const allClips = snap.replayClips ?? [];
        const goalClipCount = allClips.filter((c) => c.type === 'GOAL').length;
        const canOpenReel = Boolean(engine && (allClips.length > 0 || snap.replayAvailable));
        return (
          <div className="fixed inset-0 z-20 pointer-events-auto flex items-center justify-center p-4 sm:p-6 overflow-y-auto" style={{ backgroundColor: 'rgba(6, 11, 28, 0.93)' }}>
            <div className="w-full max-w-lg p-5 sm:p-6 rounded-2xl border border-amber-300/40 bg-[#0b1749] text-center shadow-2xl ui-modal-in">
              <Trophy className="w-8 h-8 text-amber-400 mx-auto mb-1.5" />
              <div className="text-xs font-extrabold text-amber-300 tracking-wider uppercase">
                {snap.scoreHome > snap.scoreAway
                  ? isAr
                    ? 'انتصار مستحق!'
                    : 'VICTORY!'
                  : snap.scoreHome === snap.scoreAway
                  ? isAr
                    ? 'تعادل'
                    : 'DRAW'
                  : isAr
                  ? 'نهاية المباراة'
                  : 'FULL-TIME'}
              </div>
              <div className="flex items-center justify-center gap-4 my-2.5 ui-score-pop">
                <span className="text-xs sm:text-sm font-extrabold text-blue-100 truncate max-w-[110px]">
                  {snap.homeKit.shortName}
                </span>
                <span className="text-4xl sm:text-5xl font-extrabold text-white tabular-nums" style={{ fontFamily: 'var(--font-score)' }}>
                  {snap.scoreHome} - {snap.scoreAway}
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-blue-100 truncate max-w-[110px]">
                  {snap.awayKit.shortName}
                </span>
              </div>

              {/* Goal Scorers Timeline */}
              {goalHighlights.length > 0 && (
                <div className="grid grid-cols-2 gap-3 text-[11px] mb-3 px-2 py-2 rounded-lg bg-[#071036]/85 border border-white/10">
                  <div className="flex flex-col gap-0.5 text-start">
                    {homeGoalList.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        disabled={!g.replayClipId || !engine}
                        onClick={() => g.replayClipId && engine?.openHighlightReel(g.replayClipId, { speed: 0.5 })}
                        className={`flex items-center gap-1.5 truncate ${
                          g.replayClipId ? 'text-cyan-200 hover:text-amber-300 cursor-pointer' : 'text-slate-200 cursor-default'
                        }`}
                      >
                        <span className="tabular-nums font-bold text-amber-300">{g.minute}&apos;</span>
                        <span className="truncate font-semibold">{isAr ? g.playerNameAr : g.playerName}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col gap-0.5 text-end items-end">
                    {awayGoalList.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        disabled={!g.replayClipId || !engine}
                        onClick={() => g.replayClipId && engine?.openHighlightReel(g.replayClipId, { speed: 0.5 })}
                        className={`flex items-center gap-1.5 truncate ${
                          g.replayClipId ? 'text-rose-200 hover:text-amber-300 cursor-pointer' : 'text-slate-200 cursor-default'
                        }`}
                      >
                        <span className="truncate font-semibold">{isAr ? g.playerNameAr : g.playerName}</span>
                        <span className="tabular-nums font-bold text-amber-300">{g.minute}&apos;</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-xs sm:text-sm font-extrabold text-cyan-300 mb-3 tabular-nums">
                +{snap.coinsAwarded} {isAr ? 'كوينز مكافأة المباراة' : 'Coins Awarded'}
                {(snap.bonusCoinsEarned ?? 0) > 0 && (
                  <div className="text-[11px] font-bold text-amber-300 mt-0.5">
                    {isAr
                      ? `(تشمل +${snap.bonusCoinsEarned} من تحديات المباراة!)`
                      : `(Includes +${snap.bonusCoinsEarned} mini-challenge bonus!)`}
                  </div>
                )}
              </div>
              {snap.motmName && (snap.motmRating ?? 0) > 0 && (
                <div className="mb-3 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-400/15 to-amber-500/20 border border-amber-300/45 flex items-center justify-between text-xs">
                  <div className="text-start">
                    <div className="text-[9px] font-black tracking-wider text-amber-300 uppercase">
                      {isAr ? 'رجل المباراة (MOTM)' : 'Man of the Match'}
                    </div>
                    <div className="font-extrabold text-white truncate max-w-[200px]">{snap.motmName}</div>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-amber-400 text-[#051034] font-black text-sm tabular-nums">
                    {snap.motmRating?.toFixed(1)}
                  </div>
                </div>
              )}

              {/* Visual Broadcast Comparison Bars */}
              <div className="flex flex-col gap-1.5 text-[11px] mb-4 border-y border-white/10 py-3 tabular-nums">
                {[
                  { label: isAr ? 'الاستحواذ' : 'Possession', h: homePossPct, a: awayPossPct, suffix: '%' },
                  { label: isAr ? 'التسديدات' : 'Shots', h: snap.stats.homeShots, a: snap.stats.awayShots, suffix: '' },
                  { label: isAr ? 'على المرمى' : 'On Target', h: snap.stats.homeOnTarget, a: snap.stats.awayOnTarget, suffix: '' },
                  { label: isAr ? 'تصديات الحارس' : 'Saves', h: snap.stats.homeSaves, a: snap.stats.awaySaves, suffix: '' },
                  { label: isAr ? 'التمريرات' : 'Passes', h: snap.stats.homePasses, a: snap.stats.awayPasses, suffix: '' },
                  { label: isAr ? 'التدخلات' : 'Tackles', h: snap.stats.homeTackles, a: snap.stats.awayTackles, suffix: '' },
                  { label: isAr ? 'الركنيات' : 'Corners', h: snap.stats.homeCorners, a: snap.stats.awayCorners, suffix: '' },
                  { label: isAr ? 'رميات التماس' : 'Throw-ins', h: snap.stats.homeThrowIns, a: snap.stats.awayThrowIns, suffix: '' },
                  { label: isAr ? 'الأخطاء' : 'Fouls', h: snap.stats.homeFouls, a: snap.stats.awayFouls, suffix: '' },
                  { label: isAr ? 'التسلل' : 'Offsides', h: snap.stats.homeOffsides, a: snap.stats.awayOffsides, suffix: '' },
                ].map((row) => {
                  const tot = Math.max(1, row.h + row.a);
                  const hPct = row.h + row.a === 0 ? 50 : Math.round((row.h / tot) * 100);
                  return (
                    <div key={row.label}>
                      <div className="flex items-center justify-between font-bold mb-0.5">
                        <span className="text-white w-12 text-start">{row.h}{row.suffix}</span>
                        <span className="text-blue-200">{row.label}</span>
                        <span className="text-white w-12 text-end">{row.a}{row.suffix}</span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden flex bg-slate-900/90">
                        <div style={{ width: `${hPct}%`, backgroundColor: snap.homeKit.primary || '#38bdf8' }} />
                        <div style={{ width: `${100 - hPct}%`, backgroundColor: snap.awayKit.primary || '#f43f5e' }} />
                      </div>
                    </div>
                  );
                })}
                <div className="flex items-center justify-between pt-1 text-[10px] font-bold text-blue-200">
                  <span>
                    {snap.stats.homeYellowCards}Y / {snap.stats.homeRedCards}R
                  </span>
                  <span>{isAr ? 'البطاقات' : 'Discipline'}</span>
                  <span>
                    {snap.stats.awayYellowCards}Y / {snap.stats.awayRedCards}R
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {canOpenReel && (
                  <button
                    type="button"
                    onClick={() =>
                      engine?.openHighlightReel(undefined, {
                        filter: goalClipCount > 0 ? 'GOALS' : 'ALL',
                        autoAdvance: true,
                        speed: 0.5,
                      })
                    }
                    className="w-full py-2.5 px-4 rounded-xl border border-amber-300/70 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Film className="w-4 h-4" />
                    <span>
                      {goalClipCount > 0
                        ? isAr
                          ? `ملخص الأهداف (${goalClipCount})`
                          : `Watch Goals Reel (${goalClipCount})`
                        : allClips.length > 0
                        ? isAr
                          ? `ملخص أبرز اللقطات (${allClips.length})`
                          : `Watch Match Moments (${allClips.length})`
                        : isAr
                        ? 'إعادة آخر لقطة'
                        : 'Replay Last Moment'}
                    </span>
                  </button>
                )}
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onRematch}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#07113b] font-extrabold text-sm rounded-xl cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{isAr ? 'إعادة المباراة' : 'Rematch'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExitToMenu}
                    className="flex-1 py-2.5 border border-white/25 hover:bg-white/10 text-white font-bold text-sm rounded-xl cursor-pointer"
                  >
                    {isAr ? 'العودة' : 'Continue'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Animated Referee Card Flash Banner (Yellow / Second Yellow / Red) */}
      {!snap.replayActive && snap.lastCardEvent && !snap.paused && snap.phase !== 'FULLTIME' && (
        <div
          key={snap.lastCardEvent.id}
          className="fixed top-24 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex items-center gap-3 px-4 py-2.5 rounded-xl border shadow-2xl animate-bounce"
          style={{
            backgroundColor: 'rgba(6, 11, 28, 0.94)',
            borderColor:
              snap.lastCardEvent.type === 'YELLOW'
                ? 'rgba(250, 204, 21, 0.85)'
                : 'rgba(244, 63, 94, 0.90)',
          }}
        >
          <div className="relative flex items-center">
            {snap.lastCardEvent.type === 'SECOND_YELLOW' && (
              <span className="inline-block w-4 h-6 rounded-[2px] bg-amber-300 border border-amber-100 -rotate-12 -me-2" />
            )}
            <span
              className={`inline-block w-5 h-7 rounded-[2px] shadow-md border ${
                snap.lastCardEvent.type === 'YELLOW'
                  ? 'bg-amber-400 border-amber-100'
                  : 'bg-rose-500 border-rose-100'
              }`}
            />
          </div>
          <div className="text-start leading-tight">
            <div
              className={`text-[10px] font-black tracking-wide ${
                snap.lastCardEvent.type === 'YELLOW' ? 'text-amber-300' : 'text-rose-300'
              }`}
            >
              {snap.lastCardEvent.type === 'SECOND_YELLOW'
                ? isAr
                  ? 'إنذار ثانٍ وطرد!'
                  : 'SECOND YELLOW · RED!'
                : snap.lastCardEvent.type === 'RED'
                ? isAr
                  ? 'بطاقة حمراء مباشرة!'
                  : 'DIRECT RED CARD!'
                : isAr
                ? 'بطاقة صفراء'
                : 'YELLOW CARD'}
            </div>
            <div className="text-sm font-extrabold text-white">{snap.lastCardEvent.playerName}</div>
            <div className="text-[10px] font-bold text-slate-300">
              {snap.lastCardEvent.team === 'home' ? snap.homeTeamName : snap.awayTeamName}
            </div>
          </div>
        </div>
      )}

      {/* Floating player name labels above heads disabled — names appear cleanly at the bottom bar only */}

      {/* Developer-only AI Tactical Visualization Overlay (toggled via Alt+D) */}
      {snap.aiDebugOverlay?.enabled && (
        <div className="fixed inset-0 pointer-events-none z-[6] overflow-hidden" aria-hidden="true">
          <div className="absolute top-14 left-3 px-2 py-1 rounded bg-black/80 border border-white/20 text-[9px] font-mono text-white">
            HOME clusters:{snap.aiDebugOverlay.homeClusters} avg:{snap.aiDebugOverlay.homeAvgSpacing.toFixed(1)}m · AWAY clusters:{snap.aiDebugOverlay.awayClusters} avg:{snap.aiDebugOverlay.awayAvgSpacing.toFixed(1)}m
          </div>
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {snap.aiDebugOverlay.passingLinks.map((lk, idx) => (
              <line
                key={`pl_${idx}`}
                x1={lk.fromX * 100}
                y1={lk.fromY * 100}
                x2={lk.toX * 100}
                y2={lk.toY * 100}
                stroke={lk.open ? '#34d399' : '#f97316'}
                strokeWidth={lk.open ? '0.24' : '0.16'}
                strokeDasharray={lk.open ? '1.2 0.6' : '0.5 0.6'}
                opacity="0.72"
              />
            ))}
            {snap.aiDebugOverlay.players.map((p) => (
              <g key={p.id}>
                <line
                  x1={p.screenX * 100}
                  y1={p.screenY * 100}
                  x2={p.targetScreenX * 100}
                  y2={p.targetScreenY * 100}
                  stroke={p.team === 'home' ? '#38bdf8' : '#fb7185'}
                  strokeWidth="0.2"
                  strokeDasharray="0.8 0.5"
                  opacity="0.78"
                />
                {p.markScreenX !== undefined && p.markScreenY !== undefined && (
                  <line
                    x1={p.screenX * 100}
                    y1={p.screenY * 100}
                    x2={p.markScreenX * 100}
                    y2={p.markScreenY * 100}
                    stroke="#facc15"
                    strokeWidth="0.18"
                    opacity="0.85"
                  />
                )}
                {p.crowded && (
                  <circle
                    cx={p.screenX * 100}
                    cy={p.screenY * 100}
                    r="1.9"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="0.28"
                  />
                )}
              </g>
            ))}
          </svg>
          {snap.aiDebugOverlay.players.map((p) => (
            <div
              key={`${p.id}_txt`}
              className="absolute left-0 top-0 -translate-x-1/2 -translate-y-full px-1 py-px rounded bg-black/75 border border-white/20 text-[8px] font-mono leading-tight whitespace-nowrap text-white"
              style={{
                transform: `translate3d(${(p.screenX * 100).toFixed(2)}vw, ${(p.screenY * 100).toFixed(2)}vh, 0) translate(-50%, 6px)`,
              }}
            >
              {p.position} · {p.role} ({Math.round(p.confidence * 100)}%)
            </div>
          ))}
        </div>
      )}

      {/* Interactive Controls Layout Editor Modal */}
      {controlsEditorOpen && (
        <ControlsLayoutEditor
          language={language}
          initialLayout={controlsLayout}
          onSave={(next) => {
            setControlsLayout(next);
            setControlsEditorOpen(false);
          }}
          onCancel={() => setControlsEditorOpen(false)}
        />
      )}

      {/* Dedicated Full-Screen Pause Hub (Stats / Team / Highlights Clips) */}
      {snap.paused && snap.phase !== 'FULLTIME' && (
        <PauseHub
          snap={snap}
          isAr={isAr}
          engine={engine}
          onResume={() => engine?.togglePause()}
          onRematch={onRematch}
          onExitToMenu={onExitToMenu}
          onCustomizeControls={() => setControlsEditorOpen(true)}
        />
      )}
    </div>
  );
}
