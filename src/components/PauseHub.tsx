import { useState } from 'react';
import {
  Activity,
  ArrowRightLeft,
  BarChart3,
  CheckCircle2,
  Film,
  Loader2,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trophy,
  Users,
  Wind,
  X,
} from 'lucide-react';
import type { FootballEngine } from '../game/engine';
import { GAMEPLAY_100_FEATURES, type Gameplay100Category } from '../game/gameplay100Expansion';
import { menuAudio } from '../game/menuAudio';
import type { TacticalDecisionAnswers } from '../game/tacticsSystem';
import type { HighlightType, MatchHighlight, MatchSnapshot } from '../types/game';

interface PauseHubProps {
  snap: MatchSnapshot;
  isAr: boolean;
  engine: FootballEngine | null;
  onResume: () => void;
  onRematch: () => void;
  onExitToMenu: () => void;
  onCustomizeControls?: () => void;
}

type PauseTab = 'STATS' | 'TEAM' | 'CLIPS' | 'FEATURES100';

const CATEGORY_META: Record<
  Gameplay100Category,
  { ar: string; en: string; color: string; bg: string }
> = {
  SURFACE_PHYSICS: { ar: 'فيزياء الملعب', en: 'Surface Physics', color: '#34d399', bg: 'rgba(52, 211, 153, 0.15)' },
  SHOOTING_CRAFT: { ar: 'فن التسديد', en: 'Shooting Craft', color: '#f87171', bg: 'rgba(248, 113, 113, 0.15)' },
  PASSING_VISION: { ar: 'الرؤية والتمرير', en: 'Passing Vision', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.15)' },
  DRIBBLING_SKILLS: { ar: 'المراوغات والمهارة', en: 'Dribbling Skills', color: '#fb923c', bg: 'rgba(251, 146, 60, 0.15)' },
  DEFENSIVE_IQ: { ar: 'الذكاء الدفاعي', en: 'Defensive IQ', color: '#a78bfa', bg: 'rgba(167, 139, 250, 0.15)' },
  GOALKEEPER_MASTERY: { ar: 'براعة الحراس', en: 'Goalkeeper Mastery', color: '#facc15', bg: 'rgba(250, 204, 21, 0.15)' },
  PHYSIOLOGY_RHYTHM: { ar: 'اللياقة والإيقاع', en: 'Physiology & Rhythm', color: '#2dd4bf', bg: 'rgba(45, 212, 191, 0.15)' },
  REFEREE_SET_PIECES: { ar: 'الحكم والثوابت', en: 'Referee & Set-Pieces', color: '#e879f9', bg: 'rgba(232, 121, 249, 0.15)' },
  TACTICS_CHEMISTRY: { ar: 'التكتيك والتناغم', en: 'Tactics & Chemistry', color: '#818cf8', bg: 'rgba(129, 140, 248, 0.15)' },
  AUDIO_JUICE_POLISH: { ar: 'الأجواء والمؤثرات', en: 'Audio & Immersion', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.15)' },
};

const HIGHLIGHT_META: Record<
  HighlightType,
  { ar: string; en: string; color: string; bg: string }
> = {
  GOAL: { ar: 'هدف', en: 'GOAL', color: '#fde047', bg: 'rgba(250, 204, 21, 0.16)' },
  SAVE: { ar: 'تصدي', en: 'SAVE', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)' },
  POST_HIT: { ar: 'عارضة', en: 'POST', color: '#fb923c', bg: 'rgba(251, 146, 60, 0.16)' },
  PENALTY: { ar: 'جزاء', en: 'PEN', color: '#f472b6', bg: 'rgba(244, 114, 182, 0.16)' },
  YELLOW_CARD: { ar: 'صفراء', en: 'YELLOW', color: '#facc15', bg: 'rgba(234, 179, 8, 0.18)' },
  RED_CARD: { ar: 'حمراء', en: 'RED', color: '#f87171', bg: 'rgba(239, 68, 68, 0.22)' },
  OFFSIDE: { ar: 'تسلل', en: 'OFFSIDE', color: '#cbd5e1', bg: 'rgba(148, 163, 184, 0.16)' },
  CORNER: { ar: 'ركنية', en: 'CORNER', color: '#34d399', bg: 'rgba(52, 211, 153, 0.16)' },
};

function StatRow({
  label,
  home,
  away,
  suffix = '',
  homeColor,
  awayColor,
}: {
  label: string;
  home: number;
  away: number;
  suffix?: string;
  homeColor: string;
  awayColor: string;
}) {
  const total = Math.max(1, home + away);
  const homePct = Math.round((home / total) * 100);
  return (
    <div className="py-1.5">
      <div className="flex items-center justify-between text-xs font-extrabold tabular-nums mb-1">
        <span className="text-white w-12 text-start">
          {home}
          {suffix}
        </span>
        <span className="text-blue-200 font-bold text-[11px]">{label}</span>
        <span className="text-white w-12 text-end">
          {away}
          {suffix}
        </span>
      </div>
      <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-slate-900">
        <div style={{ width: `${homePct}%`, backgroundColor: homeColor }} />
        <div style={{ width: `${100 - homePct}%`, backgroundColor: awayColor }} />
      </div>
    </div>
  );
}

/** Mini pitch coordinate map highlighting exact moment location */
function ClipPitchPreview({ clip, snap }: { clip: MatchHighlight; snap: MatchSnapshot }) {
  const halfL = snap.minimap.halfL || 35;
  const halfW = snap.minimap.halfW || 23;
  const px = Math.min(96, Math.max(4, ((clip.x + halfL) / (halfL * 2)) * 100));
  const py = Math.min(94, Math.max(6, ((clip.z + halfW) / (halfW * 2)) * 100));
  const meta = HIGHLIGHT_META[clip.type];

  return (
    <div className="relative w-full h-36 rounded-xl border border-emerald-400/35 overflow-hidden bg-[#0e5a2b]">
      {/* Pitch lines */}
      <div className="absolute inset-2 border border-white/45 rounded-sm" />
      <div className="absolute top-2 bottom-2 left-1/2 w-px bg-white/45" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-white/45" />
      <div className="absolute top-1/4 bottom-1/4 left-2 w-10 border border-white/45 border-l-0" />
      <div className="absolute top-1/4 bottom-1/4 right-2 w-10 border border-white/45 border-r-0" />
      {/* Event marker */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white shadow-lg"
        style={{
          left: `${px}%`,
          top: `${py}%`,
          backgroundColor: meta.color,
          boxShadow: `0 0 12px ${meta.color}`,
        }}
      />
    </div>
  );
}

export function PauseHub({ snap, isAr, engine, onResume, onRematch, onExitToMenu, onCustomizeControls }: PauseHubProps) {
  const [tab, setTab] = useState<PauseTab>('STATS');
  const [selectedSubSlot, setSelectedSubSlot] = useState<number | null>(null);
  const [subFeedback, setSubFeedback] = useState('');
  const [clipFilter, setClipFilter] = useState<'ALL' | 'GOAL' | 'SAVE' | 'CARDS'>('ALL');
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [liveTick, setLiveTick] = useState(0);
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionError, setDecisionError] = useState('');
  const [decisionAnswers, setDecisionAnswers] = useState<TacticalDecisionAnswers | null>(null);
  const [featSearch, setFeatSearch] = useState('');
  const [featCategory, setFeatCategory] = useState<string>('ALL');

  const runTacticalDecision = async () => {
    if (!engine || decisionLoading) return;
    setDecisionLoading(true);
    setDecisionError('');
    try {
      const ctx = engine.getTacticalDecisionContext();
      const resp = await fetch('/api/tactics/decide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ctx),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.ok || !data?.answers) {
        menuAudio.playError();
        setDecisionAnswers(null);
        setDecisionError(
          typeof data?.error === 'string' && data.error.trim()
            ? data.error
            : isAr
            ? `تعذّر تقييم التكتيك (HTTP ${resp.status})`
            : `Tactical check failed (HTTP ${resp.status})`,
        );
        return;
      }
      menuAudio.playSuccess();
      setDecisionAnswers(data.answers as TacticalDecisionAnswers);
    } catch (err) {
      menuAudio.playError();
      setDecisionAnswers(null);
      setDecisionError(
        err instanceof Error && err.message
          ? err.message
          : isAr
          ? 'تعذّر الاتصال بخادم القرار التكتيكي.'
          : 'Could not reach the tactical decision server.',
      );
    } finally {
      setDecisionLoading(false);
    }
  };

  const phaseLabel = (choice: string): string => {
    if (choice === 'possession_bait') return isAr ? 'استحواذ وسحب الخصم' : 'Possession Bait';
    if (choice === 'counter_press') return isAr ? 'ضغط عالي على المرتدات' : 'Counter-Press';
    if (choice === 'vertical_transition') return isAr ? 'تحوّل عمودي سريع' : 'Vertical Transition';
    if (choice === 'compact_reset') return isAr ? 'تكتّل دفاعي منظم' : 'Compact Reset';
    return choice;
  };

  void liveTick;
  const totalPoss = Math.max(1, snap.stats.homePossessionTicks + snap.stats.awayPossessionTicks);
  const homePossPct = Math.round((snap.stats.homePossessionTicks / totalPoss) * 100);
  const awayPossPct = 100 - homePossPct;

  const onPitch = engine?.getMatchLineup() ?? [];
  const bench = engine?.getBenchPlayers() ?? [];
  const subsLeft = engine?.getSubsRemaining() ?? snap.subsRemaining ?? 5;

  const allClips = snap.highlights ?? [];
  const filteredClips = allClips.filter((c) => {
    if (clipFilter === 'GOAL') return c.type === 'GOAL';
    if (clipFilter === 'SAVE') return c.type === 'SAVE' || c.type === 'POST_HIT';
    if (clipFilter === 'CARDS') return c.type === 'YELLOW_CARD' || c.type === 'RED_CARD' || c.type === 'PENALTY';
    return true;
  });
  const activeClip =
    filteredClips.find((c) => c.id === selectedClipId) ?? filteredClips[0] ?? null;

  const minuteNow = Math.floor(snap.clockSeconds / 60);
  const tacticLabel =
    snap.tacticStyle === 'HIGH_PRESS'
      ? isAr ? 'ضغط عالي' : 'High Press'
      : snap.tacticStyle === 'COUNTER'
      ? isAr ? 'مرتدات' : 'Counter'
      : snap.tacticStyle === 'TIKI_TAKA'
      ? isAr ? 'تيكي تاكا' : 'Tiki-Taka'
      : snap.tacticStyle === 'WING_PLAY'
      ? isAr ? 'أطراف' : 'Wing Play'
      : snap.tacticStyle === 'LONG_BALL'
      ? isAr ? 'كرات طويلة' : 'Long Ball'
      : snap.tacticStyle === 'LOW_BLOCK'
      ? isAr ? 'تكتل دفاعي' : 'Low Block'
      : isAr ? 'متوازن' : 'Balanced';
  const mentalityLabel =
    snap.tacticMentality === 'ATTACKING'
      ? isAr ? 'هجومي' : 'ATT'
      : snap.tacticMentality === 'DEFENSIVE'
      ? isAr ? 'دفاعي' : 'DEF'
      : isAr ? 'متوازن' : 'BAL';

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-auto flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(5, 10, 28, 0.94)' }}
    >
      <div className="ui-modal-in w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-cyan-400/35 bg-[#09143f] text-white shadow-2xl overflow-hidden">
        {/* Top Header + Score Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#060d2a] border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold">
              <span
                className="px-2.5 py-0.5 rounded text-xs"
                style={{ backgroundColor: snap.homeKit.primary }}
              >
                {snap.homeKit.shortName}
              </span>
              <span
                className="text-2xl sm:text-3xl text-amber-300 tabular-nums leading-none"
                style={{ fontFamily: 'var(--font-score)' }}
              >
                {snap.scoreHome} - {snap.scoreAway}
              </span>
              <span
                className="px-2.5 py-0.5 rounded text-xs"
                style={{ backgroundColor: snap.awayKit.primary }}
              >
                {snap.awayKit.shortName}
              </span>
            </div>
            <div className="text-xs font-bold text-cyan-300 tabular-nums">
              {minuteNow}&apos;
              {snap.addedMinutes && snap.addedMinutes > 0 ? ` +${snap.addedMinutes}'` : ''}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {snap.replayAvailable && engine && (
              <button
                type="button"
                onClick={() => {
                  if ((snap.replayClips?.length ?? 0) > 0) {
                    engine.openHighlightReel(undefined, { autoAdvance: true, speed: 0.5 });
                  } else {
                    engine.startInstantReplay();
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300/55 bg-amber-950/60 hover:bg-amber-900/70 text-amber-200 font-extrabold text-xs cursor-pointer whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5" />
                <span>
                  {(snap.replayClips?.length ?? 0) > 0
                    ? isAr
                      ? `الملخص (${snap.replayClips?.length})`
                      : `Highlights (${snap.replayClips?.length})`
                    : isAr
                    ? 'إعادة اللقطة'
                    : 'Replay'}
                </span>
              </button>
            )}
            {onCustomizeControls && (
              <button
                type="button"
                onClick={onCustomizeControls}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-300/55 bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200 font-extrabold text-xs cursor-pointer whitespace-nowrap"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{isAr ? 'تخصيص الأزرار' : 'Controls'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onResume}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#061036] font-extrabold text-xs sm:text-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isAr ? 'استكمال' : 'Resume'}</span>
            </button>
            <button
              type="button"
              onClick={onResume}
              aria-label="Close"
              className="p-2 rounded-xl border border-white/20 hover:bg-white/10 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs: الإحصائيات / الفريق / اللقطات / موسوعة 100 ميزة */}
        <div className="grid grid-cols-4 border-b border-white/10 bg-[#071036]">
          {(
            [
              { id: 'STATS', icon: BarChart3, ar: 'الإحصائيات', en: 'Stats' },
              { id: 'TEAM', icon: Users, ar: 'الفريق', en: 'Team' },
              { id: 'CLIPS', icon: Film, ar: `اللقطات (${allClips.length})`, en: `Clips (${allClips.length})` },
              { id: 'FEATURES100', icon: Sparkles, ar: 'موسوعة 100 ميزة', en: '100 Features' },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  menuAudio.playClick();
                  setTab(item.id);
                  setLiveTick((v) => v + 1);
                }}
                className={`ui-pressable flex items-center justify-center gap-1.5 sm:gap-2 py-3 text-[11px] sm:text-xs md:text-sm font-extrabold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-cyan-300 text-cyan-300 bg-[#0d1f61]'
                    : 'border-transparent text-blue-200/75 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">{isAr ? item.ar : item.en}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Body */}
        <div className="flex-1 overflow-y-auto pitch-scroll p-4 sm:p-5">
          {tab === 'STATS' && (
            <div className="max-w-xl mx-auto">
              <div className="flex items-center justify-between text-xs font-extrabold mb-3 pb-2 border-b border-white/10">
                <span className="truncate max-w-[40%]">{snap.homeTeamName}</span>
                <span className="text-amber-300">{isAr ? 'إحصائيات المباراة' : 'Match Statistics'}</span>
                <span className="truncate max-w-[40%] text-end">{snap.awayTeamName}</span>
              </div>
              <StatRow
                label={isAr ? 'الاستحواذ' : 'Possession'}
                home={homePossPct}
                away={awayPossPct}
                suffix="%"
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'التسديدات' : 'Shots'}
                home={snap.stats.homeShots}
                away={snap.stats.awayShots}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'على المرمى' : 'On Target'}
                home={snap.stats.homeOnTarget}
                away={snap.stats.awayOnTarget}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'التمريرات' : 'Passes'}
                home={snap.stats.homePasses}
                away={snap.stats.awayPasses}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'التدخلات' : 'Tackles'}
                home={snap.stats.homeTackles}
                away={snap.stats.awayTackles}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'تصديات الحارس' : 'Saves'}
                home={snap.stats.homeSaves}
                away={snap.stats.awaySaves}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'الركنيات' : 'Corners'}
                home={snap.stats.homeCorners}
                away={snap.stats.awayCorners}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'رميات التماس' : 'Throw-ins'}
                home={snap.stats.homeThrowIns}
                away={snap.stats.awayThrowIns}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'الأخطاء' : 'Fouls'}
                home={snap.stats.homeFouls}
                away={snap.stats.awayFouls}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <StatRow
                label={isAr ? 'التسلل' : 'Offsides'}
                home={snap.stats.homeOffsides}
                away={snap.stats.awayOffsides}
                homeColor={snap.homeKit.primary}
                awayColor={snap.awayKit.primary}
              />
              <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-white/10 text-xs font-extrabold tabular-nums">
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#071036] border border-white/10">
                  <span className="flex items-center gap-1.5 text-yellow-300">
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-yellow-400 inline-block" />
                    {snap.stats.homeYellowCards}
                  </span>
                  <span className="text-blue-200 text-[11px]">{isAr ? 'بطاقات' : 'Cards'}</span>
                  <span className="flex items-center gap-1.5 text-rose-400">
                    {snap.stats.homeRedCards}
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-rose-500 inline-block" />
                  </span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#071036] border border-white/10">
                  <span className="flex items-center gap-1.5 text-yellow-300">
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-yellow-400 inline-block" />
                    {snap.stats.awayYellowCards}
                  </span>
                  <span className="text-blue-200 text-[11px]">{isAr ? 'بطاقات الخصم' : 'Opp Cards'}</span>
                  <span className="flex items-center gap-1.5 text-rose-400">
                    {snap.stats.awayRedCards}
                    <span className="w-2.5 h-3.5 rounded-[2px] bg-rose-500 inline-block" />
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === 'TEAM' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10 text-xs">
                <div className="font-extrabold text-cyan-300 tabular-nums">
                  {isAr
                    ? `التبديلات المتبقية: ${subsLeft} · التناغم: ${snap.teamChemistry ?? 80}/100`
                    : `Subs left: ${subsLeft} · Chemistry: ${snap.teamChemistry ?? 80}/100`}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      engine?.setTacticalInstructions({ tacticRunsBehind: true, tacticQuickCounter: true });
                      setSubFeedback(isAr ? 'تم تفعيل الانطلاق خلف الدفاع والمرتد السريع' : 'Runs Behind & Counter ON');
                    }}
                    className="px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 font-bold cursor-pointer"
                  >
                    {isAr ? 'انطلاق + مرتد سريع' : 'Runs + Counter'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      engine?.setTacticalInstructions({ tacticLongShotDefense: true });
                      setSubFeedback(isAr ? 'تم تشديد دفاع التسديد البعيد' : 'Long-Shot Defense ON');
                    }}
                    className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-bold cursor-pointer"
                  >
                    {isAr ? 'تقفيل التسديد البعيد' : 'Block Long Shots'}
                  </button>
                </div>
              </div>

              {subFeedback && (
                <div className="px-3 py-1.5 rounded-lg bg-emerald-950/70 border border-emerald-400/40 text-xs font-bold text-emerald-200 text-center">
                  {subFeedback}
                </div>
              )}

              {/* Real Tactical Instructions Panel */}
              <div className="p-3 rounded-xl bg-[#071036] border border-blue-400/25 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs font-extrabold text-amber-300">
                  <span>{isAr ? 'التكتيكات الحقيقية للفريق' : 'Team Tactical Instructions'}</span>
                  <span className="text-[11px] text-cyan-300 font-bold">
                    {isAr ? `الخط: ${snap.tacticLineHeight ?? 52}% · العرض: ${snap.tacticWidth ?? 56}%` : `Line: ${snap.tacticLineHeight ?? 52}% · Width: ${snap.tacticWidth ?? 56}%`}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="flex flex-col gap-1">
                    <span className="text-blue-200 font-bold">{isAr ? 'ارتفاع خط الدفاع' : 'Defensive Line Height'}</span>
                    <input
                      type="range"
                      min={20}
                      max={85}
                      value={snap.tacticLineHeight ?? 52}
                      onChange={(e) => {
                        engine?.setCustomTactics({ defensiveLineHeight: Number(e.target.value) });
                        setLiveTick((v) => v + 1);
                      }}
                      className="accent-cyan-400 cursor-pointer"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-blue-200 font-bold">{isAr ? 'عرض الفريق' : 'Team Width'}</span>
                    <input
                      type="range"
                      min={30}
                      max={85}
                      value={snap.tacticWidth ?? 56}
                      onChange={(e) => {
                        engine?.setCustomTactics({ teamWidth: Number(e.target.value) });
                        setLiveTick((v) => v + 1);
                      }}
                      className="accent-amber-400 cursor-pointer"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="flex flex-col gap-1">
                    <span className="text-blue-200 font-bold">{isAr ? 'أسلوب الضغط' : 'Pressing Mode'}</span>
                    <div className="grid grid-cols-2 gap-1">
                      {(
                        [
                          { id: 'DROP_BACK', ar: 'تراجع', en: 'Drop Back' },
                          { id: 'BALANCED', ar: 'متزن', en: 'Balanced' },
                          { id: 'PRESS_HEAVY_TOUCH', ar: 'عند الخطأ', en: 'Heavy Touch' },
                          { id: 'CONSTANT_PRESS', ar: 'ضغط مستمر', en: 'Constant' },
                        ] as const
                      ).map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => {
                            engine?.setCustomTactics({ pressingMode: pm.id });
                            setLiveTick((v) => v + 1);
                          }}
                          className={`px-2 py-1 rounded-lg font-bold border cursor-pointer ${
                            (snap.tacticPressing ?? 'BALANCED') === pm.id
                              ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                              : 'bg-[#0b1748] border-white/10 text-blue-200/80'
                          }`}
                        >
                          {isAr ? pm.ar : pm.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-blue-200 font-bold">{isAr ? 'بناء اللعب' : 'Build-Up Play'}</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'POSSESSION', ar: 'استحواذ', en: 'Possession' },
                          { id: 'BALANCED', ar: 'متزن', en: 'Balanced' },
                          { id: 'LONG_DIRECT', ar: 'كرات طولية', en: 'Direct' },
                        ] as const
                      ).map((bu) => (
                        <button
                          key={bu.id}
                          type="button"
                          onClick={() => {
                            engine?.setCustomTactics({ buildUp: bu.id });
                            setLiveTick((v) => v + 1);
                          }}
                          className={`px-2 py-1 rounded-lg font-bold border cursor-pointer ${
                            (snap.tacticBuildUp ?? 'BALANCED') === bu.id
                              ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                              : 'bg-[#0b1748] border-white/10 text-blue-200/80'
                          }`}
                        >
                          {isAr ? bu.ar : bu.en}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <button
                        type="button"
                        onClick={() => {
                          engine?.setCustomTactics({ fullbackJoinAttack: !(snap.tacticFullbackJoin ?? true) });
                          setLiveTick((v) => v + 1);
                        }}
                        className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                          (snap.tacticFullbackJoin ?? true)
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                            : 'bg-[#0b1748] border-white/10 text-blue-200/70'
                        }`}
                      >
                        {isAr ? 'انطلاق الأظهرة' : 'Fullback Overlap'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          engine?.setCustomTactics({ cdmDropBetweenCBs: !(snap.tacticCdmDrop ?? false) });
                          setLiveTick((v) => v + 1);
                        }}
                        className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                          snap.tacticCdmDrop
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                            : 'bg-[#0b1748] border-white/10 text-blue-200/70'
                        }`}
                      >
                        {isAr ? 'سقوط المحور' : 'CDM Drop Back'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Tactical Evaluation (Gemini Decision 2) */}
                {engine && !snap.isTraining && (
                  <div className="pt-2.5 mt-1 border-t border-white/10 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-cyan-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isAr ? 'المحلل التكتيكي اللحظي' : 'Live Tactical Evaluation'}</span>
                      </span>
                      <button
                        type="button"
                        disabled={decisionLoading}
                        onClick={runTacticalDecision}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/60 text-cyan-100 text-[11px] font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        {decisionLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>{isAr ? 'تقييم الخطة الآن' : 'Evaluate Tactics'}</span>
                      </button>
                    </div>

                    {decisionError && (
                      <div className="ui-shake px-2.5 py-1.5 rounded-lg bg-rose-950/70 border border-rose-400/50 text-[11px] font-bold text-rose-200">
                        {decisionError}
                      </div>
                    )}

                    {decisionAnswers && (
                      <div className="p-2.5 rounded-lg bg-[#0b1748] border border-cyan-400/35 flex flex-col gap-2 text-[11px]">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div className="px-2 py-1.5 rounded bg-[#071036] border border-white/10">
                            <div className="text-blue-200/80 font-bold">
                              {isAr ? 'سحب الخصم بالاستحواذ' : 'Drag Out Opponents'}
                            </div>
                            <div className="text-sm font-extrabold text-amber-300 tabular-nums">
                              {Math.round(decisionAnswers.shouldDragOpponents.probability * 100)}%
                            </div>
                          </div>
                          <div className="px-2 py-1.5 rounded bg-[#071036] border border-white/10">
                            <div className="text-blue-200/80 font-bold">
                              {isAr ? 'ضغط عالي على المرتدات' : 'High-Press Counters'}
                            </div>
                            <div className="text-sm font-extrabold text-emerald-300 tabular-nums">
                              {Math.round(decisionAnswers.shouldHighPressCounter.probability * 100)}%
                            </div>
                          </div>
                          <div className="px-2 py-1.5 rounded bg-[#071036] border border-white/10">
                            <div className="text-blue-200/80 font-bold">
                              {isAr ? 'المرحلة المقترحة' : 'Recommended Phase'}
                            </div>
                            <div className="text-xs font-extrabold text-cyan-200">
                              {phaseLabel(decisionAnswers.recommendedPhase.choice)}{' '}
                              <span className="text-white/70 tabular-nums">
                                ({Math.round(decisionAnswers.recommendedPhase.confidence * 100)}%)
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                          <div className="text-blue-200 font-bold">
                            {isAr ? 'حدة الضغط: ' : 'Pressing Intensity: '}
                            <span className="text-white tabular-nums">
                              {decisionAnswers.pressingIntensity.score.toFixed(1)}/3
                            </span>
                            {decisionAnswers.pressingIntensity.label && (
                              <span className="text-cyan-200/90 font-semibold ms-1.5">
                                ({decisionAnswers.pressingIntensity.label.split(':')[0]})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const applied = engine.applyTacticalDecision(decisionAnswers);
                              setSubFeedback(
                                isAr
                                  ? `تم تطبيق التوصية (${applied.style} · ${applied.mentality})`
                                  : `Applied recommendation (${applied.style} · ${applied.mentality})`,
                              );
                              setLiveTick((v) => v + 1);
                            }}
                            className="px-3 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#051034] font-extrabold text-[11px] cursor-pointer"
                          >
                            {isAr ? 'تطبيق التوصية' : 'Apply Recommendation'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <div className="text-xs font-extrabold text-amber-300 mb-0.5">
                    {isAr ? 'التشكيلة داخل الملعب' : 'On Pitch'}
                  </div>
                  {onPitch.map((pl) => {
                    const selected = selectedSubSlot === pl.slotIndex;
                    return (
                      <button
                        key={`${pl.slotIndex}_${pl.id}`}
                        type="button"
                        disabled={pl.sentOff}
                        onClick={() => setSelectedSubSlot(pl.slotIndex)}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl border text-start transition-colors ${
                          pl.sentOff
                            ? 'bg-rose-950/40 border-rose-500/40 opacity-60 cursor-not-allowed'
                            : selected
                            ? 'bg-[#173594] border-amber-300 cursor-pointer'
                            : 'bg-[#071036] border-white/10 hover:border-white/30 cursor-pointer'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate flex items-center gap-1.5">
                            <span>
                              {pl.role} · {isAr ? pl.profile.nameAr : pl.profile.name}
                            </span>
                            {pl.sentOff ? (
                              <span className="w-2.5 h-3.5 rounded-[2px] bg-rose-500 inline-block" title="Red Card" />
                            ) : pl.yellowCards > 0 ? (
                              <span className="w-2.5 h-3.5 rounded-[2px] bg-yellow-400 inline-block" title="Yellow Card" />
                            ) : null}
                          </div>
                          {!pl.sentOff && (
                            <div className="w-24 h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
                              <div
                                className={`h-full ${pl.stamina > 60 ? 'bg-emerald-400' : pl.stamina > 35 ? 'bg-amber-400' : 'bg-rose-500'}`}
                                style={{ width: `${pl.stamina}%` }}
                              />
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-bold text-blue-200 tabular-nums">
                            {pl.sentOff ? (isAr ? 'طرد' : 'RED') : `${pl.stamina}%`}
                          </span>
                          <span className="text-sm font-extrabold text-amber-300 tabular-nums">{pl.profile.ovr}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="text-xs font-extrabold text-cyan-300 mb-0.5">
                    {isAr ? 'دكة البدلاء' : 'Bench'}
                  </div>
                  {bench.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      disabled={selectedSubSlot === null || subsLeft <= 0}
                      onClick={() => {
                        if (selectedSubSlot === null || !engine) return;
                        const ok = engine.makeSubstitution(selectedSubSlot, b.id);
                        if (ok) {
                          setSubFeedback(isAr ? `تم التبديل: دخول ${b.nameAr}` : `Subbed on: ${b.name}`);
                          setSelectedSubSlot(null);
                          setLiveTick((v) => v + 1);
                        }
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-xl border border-white/10 bg-[#071036] hover:bg-[#132a78] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer text-start"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">
                          {b.position} · {isAr ? b.nameAr : b.name}
                        </div>
                        <div className="text-[10px] text-emerald-300 font-bold">{b.club}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-extrabold text-cyan-300 tabular-nums">{b.ovr}</span>
                        <ArrowRightLeft className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                    </button>
                  ))}
                  {bench.length === 0 && (
                    <div className="text-xs text-blue-200/70 py-6 text-center">
                      {isAr ? 'لا يوجد بدلاء متاحون.' : 'No bench players available.'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'CLIPS' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'ALL', ar: 'الكل', en: 'All' },
                    { id: 'GOAL', ar: 'الأهداف', en: 'Goals' },
                    { id: 'SAVE', ar: 'التصديات والعارضة', en: 'Saves & Post' },
                    { id: 'CARDS', ar: 'البطاقات والجزاء', en: 'Cards & Pen' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setClipFilter(f.id)}
                    className={`px-3 py-1 rounded-full text-xs font-extrabold border cursor-pointer ${
                      clipFilter === f.id
                        ? 'bg-cyan-400 text-[#061036] border-cyan-300'
                        : 'bg-[#071036] text-blue-200 border-white/15 hover:border-white/35'
                    }`}
                  >
                    {isAr ? f.ar : f.en}
                  </button>
                ))}
              </div>

              {filteredClips.length === 0 ? (
                <div className="py-12 text-center text-blue-200/75 flex flex-col items-center gap-2">
                  <Film className="w-8 h-8 opacity-40" />
                  <div className="text-sm font-bold">
                    {isAr ? 'لا توجد لقطات مسجلة في هذه الفئة بعد' : 'No highlights recorded yet'}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5 max-h-72 overflow-y-auto pitch-scroll">
                    {filteredClips.map((c) => {
                      const meta = HIGHLIGHT_META[c.type];
                      const selected = activeClip?.id === c.id;
                      const teamColor = c.team === 'home' ? snap.homeKit.primary : snap.awayKit.primary;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedClipId(c.id)}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-start cursor-pointer ${
                            selected
                              ? 'bg-[#122977] border-cyan-300'
                              : 'bg-[#071036] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0"
                              style={{ backgroundColor: meta.bg, color: meta.color }}
                            >
                              {isAr ? meta.ar : meta.en}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold truncate">
                                {isAr ? c.playerNameAr : c.playerName}
                              </div>
                              <div className="text-[10px] text-blue-200/80 truncate">
                                {isAr ? c.detailAr : c.detail}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: teamColor }} />
                            <span className="text-xs font-extrabold text-amber-300 tabular-nums">{c.minute}&apos;</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activeClip && (
                    <div className="p-4 rounded-xl bg-[#071036] border border-white/15 flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {activeClip.type === 'GOAL' ? (
                            <Trophy className="w-4 h-4 text-amber-300" />
                          ) : activeClip.type === 'RED_CARD' || activeClip.type === 'YELLOW_CARD' ? (
                            <ShieldAlert className="w-4 h-4 text-yellow-400" />
                          ) : (
                            <Film className="w-4 h-4 text-cyan-300" />
                          )}
                          <span className="text-sm font-extrabold">
                            {isAr ? activeClip.detailAr : activeClip.detail}
                          </span>
                        </div>
                        <span className="text-sm font-extrabold text-amber-300 tabular-nums">
                          {activeClip.minute}&apos;
                        </span>
                      </div>
                      <ClipPitchPreview clip={activeClip} snap={snap} />
                      <div className="flex items-center justify-between text-xs font-bold text-blue-200">
                        <span>{isAr ? activeClip.playerNameAr : activeClip.playerName}</span>
                        <span>
                          {activeClip.team === 'home' ? snap.homeTeamName : snap.awayTeamName}
                        </span>
                      </div>
                      {activeClip.replayClipId && engine && (
                        <button
                          type="button"
                          onClick={() => engine.openHighlightReel(activeClip.replayClipId, { speed: 0.5 })}
                          className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#050c20] font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Film className="w-3.5 h-3.5" />
                          <span>
                            {isAr ? 'مشاهدة الإعادة البطيئة 3D' : 'Watch 3D Slow-Mo Replay'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'FEATURES100' && (
            <div className="flex flex-col gap-3.5">
              {/* Live Match Environmental Telemetry Banner */}
              <div className="p-3 sm:p-4 rounded-xl bg-[#07113a] border border-cyan-400/30 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs sm:text-sm font-extrabold text-cyan-200">
                      {isAr ? 'حالة الأنظمة البيئية والفيزيائية الحية للمباراة' : 'Live Match Environmental & Physics Telemetry'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-black text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{isAr ? '100 ميزة مفعّلة فيزيائياً' : '100 Active Mechanics'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-extrabold">
                  <div className="p-2 rounded-lg bg-[#0b1b54] border border-white/10 flex flex-col">
                    <span className="text-blue-200/70 text-[10px] font-bold">{isAr ? 'احتكاك العشب' : 'Turf Grip'}</span>
                    <span className="text-cyan-300 text-xs sm:text-sm tabular-nums">
                      {Math.round(snap.gameplay100?.turfGripPct ?? 88)}%
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#0b1b54] border border-white/10 flex flex-col">
                    <span className="text-blue-200/70 text-[10px] font-bold flex items-center gap-1">
                      <Wind className="w-2.5 h-2.5" />
                      <span>{isAr ? 'سرعة الرياح' : 'Wind Speed'}</span>
                    </span>
                    <span className="text-amber-300 text-xs sm:text-sm tabular-nums">
                      {(snap.gameplay100?.windKnots ?? 5.2).toFixed(1)} kts
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#0b1b54] border border-white/10 flex flex-col">
                    <span className="text-blue-200/70 text-[10px] font-bold">{isAr ? 'شخصية الحكم' : 'Referee Style'}</span>
                    <span className="text-rose-300 text-xs sm:text-sm">
                      {(snap.gameplay100?.refereeProfile ?? 'BALANCED') === 'STRICT'
                        ? isAr ? 'صارم' : 'Strict'
                        : (snap.gameplay100?.refereeProfile ?? 'BALANCED') === 'LENIENT'
                        ? isAr ? 'متساهل' : 'Lenient'
                        : isAr ? 'متوازن' : 'Balanced'}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#0b1b54] border border-white/10 flex flex-col">
                    <span className="text-blue-200/70 text-[10px] font-bold">{isAr ? 'تناغم الفريق' : 'Team Chemistry'}</span>
                    <span className="text-emerald-300 text-xs sm:text-sm tabular-nums">
                      {snap.teamChemistry ?? 85}/100
                    </span>
                  </div>
                </div>
              </div>

              {/* Search & Category Filter Controls */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-blue-300 pointer-events-none" />
                  <input
                    type="text"
                    value={featSearch}
                    onChange={(e) => setFeatSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث في الـ 100 ميزة بالاسم أو الرمز (مثال: حارس، تسديد، GP-051)...' : 'Search 100 features by name, keyword or ID...'}
                    className="w-full ps-9 pe-3 py-2 rounded-xl bg-[#061034] border border-white/15 text-white placeholder-blue-200/50 text-xs focus:outline-none focus:border-cyan-400"
                  />
                  {featSearch && (
                    <button
                      type="button"
                      onClick={() => setFeatSearch('')}
                      className="absolute end-2.5 top-1/2 -translate-y-1/2 text-blue-300 hover:text-white text-xs font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pitch-scroll text-xs">
                <button
                  type="button"
                  onClick={() => setFeatCategory('ALL')}
                  className={`px-3 py-1.5 rounded-full font-extrabold whitespace-nowrap transition-colors cursor-pointer text-xs ${
                    featCategory === 'ALL'
                      ? 'bg-cyan-400 text-[#051034] shadow-md'
                      : 'bg-[#081545] border border-white/10 text-blue-200 hover:border-white/30'
                  }`}
                >
                  {isAr ? 'الكل (100)' : 'All (100)'}
                </button>
                {(Object.keys(CATEGORY_META) as Gameplay100Category[]).map((catKey) => {
                  const meta = CATEGORY_META[catKey];
                  const count = GAMEPLAY_100_FEATURES.filter((f) => f.category === catKey).length;
                  const active = featCategory === catKey;
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => setFeatCategory(catKey)}
                      className={`px-2.5 py-1.5 rounded-full font-extrabold whitespace-nowrap transition-colors cursor-pointer text-[11px] ${
                        active
                          ? 'border shadow-md'
                          : 'bg-[#081545] border border-white/10 text-blue-200/80 hover:border-white/30'
                      }`}
                      style={{
                        backgroundColor: active ? meta.bg : undefined,
                        borderColor: active ? meta.color : undefined,
                        color: active ? meta.color : undefined,
                      }}
                    >
                      {isAr ? `${meta.ar} (${count})` : `${meta.en} (${count})`}
                    </button>
                  );
                })}
              </div>

              {/* Feature Cards Grid */}
              {(() => {
                const q = featSearch.trim().toLowerCase();
                const filtered = GAMEPLAY_100_FEATURES.filter((f) => {
                  const matchCat = featCategory === 'ALL' || f.category === featCategory;
                  if (!matchCat) return false;
                  if (!q) return true;
                  return (
                    f.id.toLowerCase().includes(q) ||
                    f.ar.toLowerCase().includes(q) ||
                    f.en.toLowerCase().includes(q)
                  );
                });

                if (filtered.length === 0) {
                  return (
                    <div className="py-12 text-center text-blue-200/60 flex flex-col items-center gap-2">
                      <Search className="w-8 h-8 opacity-40" />
                      <span className="text-xs font-bold">
                        {isAr ? 'لا توجد نتائج مطابقة لبحثك' : 'No matching features found'}
                      </span>
                    </div>
                  );
                }

                const recentTriggers = snap.gameplay100?.recentFeatureIds ?? [];

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[52vh] overflow-y-auto pitch-scroll pe-1">
                    {filtered.map((f) => {
                      const meta = CATEGORY_META[f.category];
                      const isTriggered = recentTriggers.includes(f.id);
                      return (
                        <div
                          key={f.id}
                          className={`p-3 rounded-xl border transition-all text-start flex flex-col justify-between gap-1.5 ${
                            isTriggered
                              ? 'bg-[#12286b] border-amber-300/80 shadow-md'
                              : 'bg-[#081542] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="px-2 py-0.5 rounded text-[10px] font-black tabular-nums tracking-wider"
                                style={{ backgroundColor: meta.bg, color: meta.color }}
                              >
                                {f.id}
                              </span>
                              <span
                                className="text-[10px] font-bold opacity-80"
                                style={{ color: meta.color }}
                              >
                                {isAr ? meta.ar : meta.en}
                              </span>
                            </div>

                            <span className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-300">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              <span>{isAr ? 'مفعّل لحظياً' : 'Active'}</span>
                            </span>
                          </div>

                          <div className="flex flex-col gap-0.5">
                            <div className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                              {isAr ? f.ar : f.en}
                            </div>
                            <div className="text-[11px] font-semibold text-blue-200/70">
                              {isAr ? f.en : f.ar}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Quick In-Match Controls (moved here so live match screen stays completely clean) */}
        {engine && !snap.isTraining && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2.5 bg-[#07113b] border-t border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  engine.cycleTactic();
                  setLiveTick((v) => v + 1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-amber-300/45 bg-amber-950/40 hover:bg-amber-900/50 text-amber-200 text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
              >
                {isAr ? 'التكتيك: ' : 'Tactic: '}
                {tacticLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  engine.cycleMentality();
                  setLiveTick((v) => v + 1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-sky-300/45 bg-sky-950/40 hover:bg-sky-900/50 text-sky-200 text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
              >
                {isAr ? 'العقلية: ' : 'Mentality: '}
                {mentalityLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  engine.triggerOffsideTrap();
                  setLiveTick((v) => v + 1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-cyan-300/45 bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-200 text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
              >
                {isAr ? 'مصيدة تسلل' : 'Offside Trap'}
              </button>
              <button
                type="button"
                onClick={() => {
                  engine.cycleWeather();
                  setLiveTick((v) => v + 1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-indigo-300/45 bg-indigo-950/40 hover:bg-indigo-900/50 text-indigo-200 text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
              >
                {snap.weatherMode === 'RAIN'
                  ? isAr ? '🌧 مطر' : '🌧 Rain'
                  : snap.weatherMode === 'SNOW'
                  ? isAr ? '❄ ثلج' : '❄ Snow'
                  : snap.weatherMode === 'NIGHT'
                  ? isAr ? '🌙 ليل' : '🌙 Night'
                  : snap.weatherMode === 'SUNSET'
                  ? isAr ? '🌅 غروب' : '🌅 Sunset'
                  : isAr ? '☀️ نهار' : '☀️ Day'}
              </button>
              <button
                type="button"
                onClick={() => {
                  engine.cycleCamera();
                  setLiveTick((v) => v + 1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-white/25 bg-white/5 hover:bg-white/15 text-slate-100 text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
              >
                {isAr ? 'تغيير الكاميرا' : 'Camera'}
              </button>
            </div>
            {snap.suggestedSub && subsLeft > 0 && (
              <button
                type="button"
                onClick={() => {
                  engine.acceptSuggestedSub();
                  setLiveTick((v) => v + 1);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#051034] text-[11px] font-black cursor-pointer whitespace-nowrap"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>
                  {isAr
                    ? `تبديل مقترح: ${snap.suggestedSub.outNameAr} ← ${snap.suggestedSub.inNameAr}`
                    : `Sub: ${snap.suggestedSub.outName} → ${snap.suggestedSub.inName}`}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Footer Quick Actions */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 bg-[#060d2a] border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              menuAudio.playTransition();
              onRematch();
            }}
            onMouseEnter={() => menuAudio.playHover()}
            className="ui-pressable flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/20 hover:bg-white/10 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة المباراة' : 'Restart Match'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              menuAudio.playTransition();
              onExitToMenu();
            }}
            onMouseEnter={() => menuAudio.playHover()}
            className="ui-pressable px-4 py-2 rounded-xl border border-rose-400/50 hover:bg-rose-950/60 text-rose-200 text-xs font-bold cursor-pointer"
          >
            {isAr ? 'القائمة الرئيسية' : 'Exit to Menu'}
          </button>
        </div>
      </div>
    </div>
  );
}
