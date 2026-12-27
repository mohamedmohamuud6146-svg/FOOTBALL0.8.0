import { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Film,
  ListVideo,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Trophy,
  X,
} from 'lucide-react';
import type { FootballEngine } from '../game/engine';
import type {
  MatchSnapshot,
  ReplayCameraMode,
  ReplayClipSummary,
  ShotStyle,
} from '../types/game';

interface HighlightReelScreenProps {
  snap: MatchSnapshot;
  isAr: boolean;
  engine: FootballEngine;
}

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1] as const;

const CAMERA_OPTIONS: Array<{
  id: ReplayCameraMode;
  ar: string;
  en: string;
}> = [
  { id: 'TV', ar: 'بث تلفزيوني', en: 'TV Cam' },
  { id: 'BEHIND_GOAL', ar: 'خلف المرمى', en: 'Goal-Line' },
  { id: 'ORBIT', ar: 'دوران سينمائي', en: 'Orbit' },
  { id: 'AERIAL', ar: 'تكتيكية علوية', en: 'Aerial' },
];

const SHOT_STYLE_LABELS: Record<ShotStyle, { ar: string; en: string }> = {
  NORMAL: { ar: 'تسديدة مباشرة', en: 'Strike' },
  FINESSE: { ar: 'مقوّسة', en: 'Finesse' },
  CHIP: { ar: 'ساقطة', en: 'Chip' },
  DRIVEN: { ar: 'أرضية قوية', en: 'Low Driven' },
  STUNNING: { ar: 'صاروخية', en: 'Stunning' },
  RISING: { ar: 'صاعدة', en: 'Rising' },
  DIPPING: { ar: 'هابطة', en: 'Dipping' },
  BLITZ_CURLER: { ar: 'بليتز كيرلر', en: 'Blitz Curler' },
};

function formatClipTime(sec: number): string {
  const safe = Math.max(0, sec);
  const whole = Math.floor(safe);
  const tenths = Math.floor((safe - whole) * 10);
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${String(s).padStart(2, '0')}.${tenths}`;
}

export function HighlightReelScreen({
  snap,
  isAr,
  engine,
}: HighlightReelScreenProps) {
  const [stripExpanded, setStripExpanded] = useState(true);
  const state = snap.replayState;
  const allClips = snap.replayClips ?? [];
  const goalClips = useMemo(
    () => allClips.filter((c) => c.type === 'GOAL'),
    [allClips],
  );
  const activeFilter = state?.filter ?? (goalClips.length > 0 ? 'GOALS' : 'ALL');
  const visibleClips = useMemo(() => {
    if (activeFilter === 'GOALS' && goalClips.length > 0) return goalClips;
    return allClips;
  }, [activeFilter, goalClips, allClips]);

  const activeClip: ReplayClipSummary | null = useMemo(() => {
    if (!state?.clipId) return visibleClips[0] ?? null;
    return allClips.find((c) => c.id === state.clipId) ?? visibleClips[0] ?? null;
  }, [state?.clipId, allClips, visibleClips]);

  const progress = state?.progress ?? 0;
  const speed = state?.speed ?? 0.5;
  const isPaused = Boolean(state?.paused);
  const camera = state?.camera ?? 'TV';
  const loop = Boolean(state?.loop);
  const autoAdvance = state?.autoAdvance !== false;
  const clipDuration = activeClip?.durationSec ?? 5.0;
  const elapsedSec = clipDuration * progress;

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (ev.code === 'Space') {
        ev.preventDefault();
        engine.toggleReplayPaused();
      } else if (ev.code === 'Escape') {
        ev.preventDefault();
        engine.closeHighlightReel();
      } else if (ev.code === 'ArrowRight') {
        ev.preventDefault();
        if (isAr) engine.playPrevReplayClip();
        else engine.playNextReplayClip();
      } else if (ev.code === 'ArrowLeft') {
        ev.preventDefault();
        if (isAr) engine.playNextReplayClip();
        else engine.playPrevReplayClip();
      } else if (ev.key === '1') {
        engine.setReplaySpeed(0.25);
      } else if (ev.key === '2') {
        engine.setReplaySpeed(0.5);
      } else if (ev.key === '3') {
        engine.setReplaySpeed(0.75);
      } else if (ev.key === '4') {
        engine.setReplaySpeed(1);
      } else if (ev.code === 'KeyC') {
        const idx = CAMERA_OPTIONS.findIndex((o) => o.id === camera);
        const next = CAMERA_OPTIONS[(idx + 1) % CAMERA_OPTIONS.length];
        engine.setReplayCamera(next.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, camera, isAr]);

  const clipTypeLabel = (clip: ReplayClipSummary) => {
    if (clip.type === 'GOAL') return isAr ? 'هدف' : 'Goal';
    if (clip.type === 'SAVE') return isAr ? 'تصدي' : 'Save';
    return isAr ? 'القائم' : 'Woodwork';
  };

  const clipAccentClass = (clip: ReplayClipSummary) => {
    if (clip.type === 'GOAL') return 'text-amber-300';
    if (clip.type === 'SAVE') return 'text-cyan-300';
    return 'text-rose-300';
  };

  const activeIndex = activeClip
    ? Math.max(0, visibleClips.findIndex((c) => c.id === activeClip.id))
    : 0;

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between text-white"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Top Broadcast Strip */}
      <div className="pointer-events-auto flex items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-gradient-to-b from-[#04091a]/92 via-[#04091a]/68 to-transparent border-b border-white/10">
        {/* Left: Compact Score Bug & Active Clip Meta */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-2 shrink-0 bg-[#08122e]/90 border border-white/15 px-3 py-1.5 rounded-lg tabular-nums">
            <span
              className="w-2 h-4 rounded-[2px] shrink-0"
              style={{ backgroundColor: snap.homeKit.primary || '#38bdf8' }}
            />
            <span className="text-xs font-bold tracking-wide text-slate-100 whitespace-nowrap">
              {snap.homeKit.shortName}
            </span>
            <span
              className="text-lg font-extrabold leading-none text-white px-1"
              style={{ fontFamily: 'var(--font-score)' }}
            >
              {activeClip
                ? `${activeClip.scoreHomeAtMoment} - ${activeClip.scoreAwayAtMoment}`
                : `${snap.scoreHome} - ${snap.scoreAway}`}
            </span>
            <span className="text-xs font-bold tracking-wide text-slate-100 whitespace-nowrap">
              {snap.awayKit.shortName}
            </span>
            <span
              className="w-2 h-4 rounded-[2px] shrink-0"
              style={{ backgroundColor: snap.awayKit.primary || '#f43f5e' }}
            />
          </div>

          {activeClip ? (
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-200 min-w-0 truncate">
              <span className={`font-extrabold whitespace-nowrap ${clipAccentClass(activeClip)}`}>
                {clipTypeLabel(activeClip)}
              </span>
              <span className="text-white/35" aria-hidden="true">·</span>
              <span className="tabular-nums font-bold whitespace-nowrap">{activeClip.minute}&apos;</span>
              <span className="text-white/35" aria-hidden="true">·</span>
              <span className="font-bold text-white truncate">
                {isAr ? activeClip.scorerNameAr : activeClip.scorerName}
              </span>
              {activeClip.shotKmh > 0 && (
                <>
                  <span className="text-white/35" aria-hidden="true">·</span>
                  <span className="tabular-nums text-cyan-200 whitespace-nowrap">
                    {activeClip.shotKmh} {isAr ? 'كم/س' : 'km/h'}
                  </span>
                </>
              )}
              {activeClip.shotStyle && activeClip.type === 'GOAL' && (
                <>
                  <span className="text-white/35" aria-hidden="true">·</span>
                  <span className="text-slate-300 whitespace-nowrap">
                    {isAr
                      ? SHOT_STYLE_LABELS[activeClip.shotStyle].ar
                      : SHOT_STYLE_LABELS[activeClip.shotStyle].en}
                  </span>
                </>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-200">
              <Film className="w-4 h-4 text-amber-300" />
              <span className="font-bold whitespace-nowrap">
                {isAr ? 'ملخص آخر لحظة' : 'Last Moment Replay'}
              </span>
            </div>
          )}
        </div>

        {/* Right: Filter Switch & Close */}
        <div className="flex items-center gap-2 shrink-0">
          {allClips.length > 0 && goalClips.length > 0 && goalClips.length !== allClips.length && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#08122e]/90 border border-white/15">
              <button
                type="button"
                onClick={() => engine.setReplayFilter('GOALS')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeFilter === 'GOALS'
                    ? 'bg-amber-400 text-[#050c20]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {isAr ? `الأهداف (${goalClips.length})` : `Goals (${goalClips.length})`}
              </button>
              <button
                type="button"
                onClick={() => engine.setReplayFilter('ALL')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeFilter === 'ALL'
                    ? 'bg-cyan-400 text-[#050c20]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {isAr ? `الكل (${allClips.length})` : `All (${allClips.length})`}
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => engine.closeHighlightReel()}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#08122e]/90 hover:bg-white/15 border border-white/20 text-xs font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{isAr ? 'العودة للتقرير' : 'Back to Report'}</span>
          </button>
        </div>
      </div>

      {/* Zero-Goals Empty Notice (when no clip frames exist at all) */}
      {visibleClips.length === 0 && !snap.replayProgress && (
        <div className="pointer-events-none self-center px-5 py-3.5 rounded-xl bg-[#060e26]/88 border border-white/15 text-center max-w-md mx-4">
          <div className="text-sm font-bold text-white">
            {isAr ? 'لم تُسجّل أهداف خلال هذه المباراة' : 'No goals scored in this match'}
          </div>
          <div className="text-xs text-slate-300 mt-1">
            {isAr
              ? 'يمكنك العودة لتقرير المباراة أو متابعة إعادة آخر لقطة مسجلة.'
              : 'Return to the match report or watch the last recorded action.'}
          </div>
        </div>
      )}

      {/* Bottom Broadcast Control Deck */}
      <div className="pointer-events-auto bg-gradient-to-t from-[#030714]/96 via-[#050c20]/88 to-transparent pt-6 pb-3 sm:pb-4 px-3 sm:px-6 border-t border-white/10">
        {/* Mobile Active Clip Line */}
        {activeClip && (
          <div className="flex sm:hidden items-center justify-between gap-2 text-xs text-slate-200 mb-2">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span className={`font-extrabold ${clipAccentClass(activeClip)}`}>
                {clipTypeLabel(activeClip)}
              </span>
              <span className="text-white/35">·</span>
              <span className="tabular-nums font-bold">{activeClip.minute}&apos;</span>
              <span className="text-white/35">·</span>
              <span className="font-bold text-white truncate">
                {isAr ? activeClip.scorerNameAr : activeClip.scorerName}
              </span>
            </div>
            {activeClip.shotKmh > 0 && (
              <span className="tabular-nums text-cyan-200 font-bold shrink-0">
                {activeClip.shotKmh} {isAr ? 'كم/س' : 'km/h'}
              </span>
            )}
          </div>
        )}

        {/* Selectable Goal/Clip Reel Strip */}
        {visibleClips.length > 0 && stripExpanded && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2.5 mb-2 pitch-scroll">
            {visibleClips.map((clip, i) => {
              const selected = activeClip?.id === clip.id;
              const teamColor = clip.team === 'home' ? snap.homeKit.primary : snap.awayKit.primary;
              return (
                <button
                  key={clip.id}
                  type="button"
                  onClick={() => engine.playReplayClip(clip.id)}
                  className={`shrink-0 min-w-[168px] max-w-[210px] px-3 py-2 rounded-lg border text-start transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#102458]/95 border-amber-300/85'
                      : 'bg-[#08122e]/85 border-white/12 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                    <span className={`font-extrabold whitespace-nowrap ${clipAccentClass(clip)}`}>
                      {i + 1}. {clipTypeLabel(clip)}
                    </span>
                    <span className="tabular-nums font-bold text-slate-200">
                      {clip.minute}&apos;
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-1.5 h-3.5 rounded-[1px] shrink-0"
                        style={{ backgroundColor: teamColor || '#38bdf8' }}
                      />
                      <span className="text-xs font-bold text-white truncate">
                        {isAr ? clip.scorerNameAr : clip.scorerName}
                      </span>
                    </div>
                    <span className="text-xs font-extrabold tabular-nums text-amber-200 shrink-0">
                      {clip.scoreHomeAtMoment}-{clip.scoreAwayAtMoment}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Scrubber Timeline */}
        <div className="flex items-center gap-3 mb-2.5">
          <span className="text-xs font-bold tabular-nums text-slate-200 w-11 text-start">
            {formatClipTime(elapsedSec)}
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(progress * 1000)}
            onChange={(e) => engine.seekReplay(Number(e.target.value) / 1000)}
            aria-label={isAr ? 'شريط التقدم' : 'Replay timeline'}
            className="flex-1 h-2 rounded-lg appearance-none bg-white/18 accent-amber-400 cursor-pointer"
          />
          <span className="text-xs font-bold tabular-nums text-slate-300 w-11 text-end">
            {formatClipTime(clipDuration)}
          </span>
        </div>

        {/* Transport, Speed, & Camera Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Playback Transport */}
          <div className="flex items-center gap-1.5">
            {visibleClips.length > 1 && (
              <button
                type="button"
                onClick={() => engine.playPrevReplayClip()}
                title={isAr ? 'اللقطة السابقة' : 'Previous clip'}
                className="min-w-[40px] min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                {isAr ? <SkipForward className="w-4 h-4" /> : <SkipBack className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => engine.toggleReplayPaused()}
              title={isPaused ? (isAr ? 'تشغيل' : 'Play') : isAr ? 'إيقاف مؤقت' : 'Pause'}
              className="min-h-[40px] px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#050c20] font-extrabold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
              <span>{isPaused ? (isAr ? 'تشغيل' : 'Play') : isAr ? 'إيقاف' : 'Pause'}</span>
            </button>
            {visibleClips.length > 1 && (
              <button
                type="button"
                onClick={() => engine.playNextReplayClip()}
                title={isAr ? 'اللقطة التالية' : 'Next clip'}
                className="min-w-[40px] min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center cursor-pointer"
              >
                {isAr ? <SkipBack className="w-4 h-4" /> : <SkipForward className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => engine.setReplayLoop(!loop)}
              title={isAr ? 'تكرار اللقطة' : 'Loop clip'}
              className={`min-h-[40px] px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                loop
                  ? 'bg-cyan-400/20 border-cyan-300 text-cyan-200'
                  : 'bg-white/5 border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{isAr ? 'تكرار' : 'Loop'}</span>
            </button>
            {visibleClips.length > 1 && (
              <button
                type="button"
                onClick={() => engine.setReplayAutoAdvance(!autoAdvance)}
                title={isAr ? 'تشغيل متواصل للأهداف' : 'Auto-play reel'}
                className={`min-h-[40px] px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  autoAdvance
                    ? 'bg-emerald-400/20 border-emerald-300 text-emerald-200'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{isAr ? 'متواصل' : 'Auto Reel'}</span>
              </button>
            )}
            {visibleClips.length > 0 && (
              <button
                type="button"
                onClick={() => setStripExpanded((v) => !v)}
                className="min-h-[40px] px-2.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ListVideo className="w-3.5 h-3.5" />
                <span className="tabular-nums">
                  {activeIndex + 1}/{visibleClips.length}
                </span>
              </button>
            )}
          </div>

          {/* Slow-Motion Speed Selector */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#08122e]/90 border border-white/15">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => engine.setReplaySpeed(opt)}
                className={`min-h-[32px] px-2.5 rounded-md text-xs font-extrabold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  Math.abs(speed - opt) < 0.01
                    ? 'bg-amber-400 text-[#050c20]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {opt}x
              </button>
            ))}
          </div>

          {/* Broadcast Camera Angles */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#08122e]/90 border border-white/15 overflow-x-auto max-w-full">
            <Camera className="w-3.5 h-3.5 text-slate-400 mx-1.5 shrink-0" />
            {CAMERA_OPTIONS.map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => engine.setReplayCamera(cam.id)}
                className={`min-h-[32px] px-2.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  camera === cam.id
                    ? 'bg-cyan-400 text-[#050c20]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {isAr ? cam.ar : cam.en}
              </button>
            ))}
          </div>
        </div>

        {/* Keyboard navigation cue on desktop */}
        <div className="hidden lg:flex items-center justify-center gap-3 mt-2 text-[11px] text-slate-400">
          <span>Space · {isAr ? 'تشغيل / إيقاف' : 'Play / Pause'}</span>
          <span aria-hidden="true">·</span>
          <span>1–4 · {isAr ? 'السرعة' : 'Speed'}</span>
          <span aria-hidden="true">·</span>
          <span>C · {isAr ? 'الكاميرا' : 'Camera'}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-0.5">
            <ChevronLeft className="w-3 h-3" />
            <ChevronRight className="w-3 h-3" />
            {isAr ? 'تبديل الهدف' : 'Switch clip'}
          </span>
          <span aria-hidden="true">·</span>
          <span>Esc · {isAr ? 'إغلاق' : 'Close'}</span>
        </div>
      </div>
    </div>
  );
}
