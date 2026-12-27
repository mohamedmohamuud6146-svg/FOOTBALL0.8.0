import { useCallback, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bone,
  Camera,
  Download,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
  CloudRain,
  Sparkles,
} from 'lucide-react';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { PlayerViewport3D } from './PlayerViewport3D';
import { ANIMATIONS, KIT_PRESETS, POSITIONS, getAnimationMeta, getPositionMeta } from '../engine/catalog';
import type { AnimationId, KitConfig, PositionId } from '../engine/types';
import { buildThreeAnimationClip } from '../engine3d/animations3d';
import { create3DFootball, createFootballerRig, disposeObject3D } from '../engine3d/rig3d';
import type { CameraPreset3D, StadiumTheme3D } from '../engine3d/types3d';

interface Football3DPackScreenProps {
  language?: 'ar' | 'en';
  onBack: () => void;
}

const CAMERAS: { id: CameraPreset3D; labelAr: string; labelEn: string }[] = [
  { id: 'broadcast', labelAr: 'زاوية البث', labelEn: 'Broadcast' },
  { id: 'side', labelAr: 'جانبية', labelEn: 'Side' },
  { id: 'behind', labelAr: 'خلف اللاعب', labelEn: 'Behind' },
  { id: 'front', labelAr: 'أمامية', labelEn: 'Front' },
  { id: 'orbit', labelAr: 'دوران 360°', labelEn: '360° Orbit' },
];

const STADIUM_THEMES: { id: StadiumTheme3D; labelAr: string; labelEn: string; Icon: typeof Moon }[] = [
  { id: 'night', labelAr: 'ليلي', labelEn: 'Night', Icon: Moon },
  { id: 'day', labelAr: 'نهاري', labelEn: 'Day', Icon: Sun },
  { id: 'rain', labelAr: 'ممطر', labelEn: 'Rain', Icon: CloudRain },
  { id: 'studio', labelAr: 'استوديو', labelEn: 'Studio', Icon: Sparkles },
];

export function Football3DPackScreen({ language = 'ar', onBack }: Football3DPackScreenProps) {
  const isAr = language === 'ar';

  const [position, setPosition] = useState<PositionId>('GK');
  const [action, setAction] = useState<AnimationId>('gk_dive_high');
  const [kit, setKit] = useState<KitConfig>(() => ({
    ...getPositionMeta('GK').defaultKit,
    jersey: '#0891B2',
    number: 1,
  }));
  const [stadiumTheme, setStadiumTheme] = useState<StadiumTheme3D>('night');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset3D>('broadcast');
  const [cameraTrigger, setCameraTrigger] = useState(0);

  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [flipX, setFlipX] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [showAll28, setShowAll28] = useState(true);
  const [progressOverride, setProgressOverride] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [phaseLabel, setPhaseLabel] = useState('انطلاق وامتداد');

  const activeMeta = useMemo(() => getAnimationMeta(action), [action]);
  const visibleAnimations = useMemo(
    () => (showAll28 ? ANIMATIONS : ANIMATIONS.filter((a) => a.position === position)),
    [showAll28, position]
  );

  const handleSelectPosition = useCallback((nextPos: PositionId) => {
    const meta = getPositionMeta(nextPos);
    setPosition(nextPos);
    setAction(meta.defaultAnimation);
    setKit({ ...meta.defaultKit });
    setProgressOverride(null);
    setPlaying(true);
  }, []);

  const handleSelectAnimation = useCallback((nextId: AnimationId) => {
    const meta = getAnimationMeta(nextId);
    setAction(nextId);
    if (meta.position !== position) {
      const posMeta = getPositionMeta(meta.position);
      setPosition(meta.position);
      setKit({ ...posMeta.defaultKit });
    }
    setProgressOverride(null);
    setPlaying(true);
  }, [position]);

  const handleExportGlb = useCallback(() => {
    const rig = createFootballerRig(kit, position === 'GK', 4);
    const ball = create3DFootball(4);
    rig.root.add(ball);
    const clip = buildThreeAnimationClip(action);
    const exporter = new GLTFExporter();
    exporter.parse(
      rig.root,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${action}_kit${kit.number}.glb`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        disposeObject3D(rig.root);
      },
      () => {
        disposeObject3D(rig.root);
      },
      { binary: true, animations: [clip] }
    );
  }, [action, kit, position]);

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="w-screen h-[100dvh] bg-[#081018] text-white flex flex-col overflow-hidden select-none">
      {/* Top Bar */}
      <header className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0b1521]/95 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#0891B2] hover:bg-cyan-500 text-white cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>{isAr ? 'العودة للعبة' : 'Back to Game'}</span>
          </button>

          {POSITIONS.map((pos) => (
            <button
              key={pos.id}
              type="button"
              onClick={() => handleSelectPosition(pos.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                position === pos.id
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              {isAr ? pos.nameAr : pos.nameEn}
            </button>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-2 text-xs text-slate-300 tabular-nums">
          <span className="font-bold text-cyan-300">
            {position} #{kit.number}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-white">{isAr ? activeMeta.nameAr : activeMeta.nameEn}</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-300">{phaseLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-cyan-300">t={progress.toFixed(2)}</span>
        </div>

        {/* Camera Presets + 360 Orbit */}
        <div className="flex flex-wrap items-center gap-1">
          {CAMERAS.map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => {
                setCameraPreset(cam.id);
                setCameraTrigger((n) => n + 1);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer whitespace-nowrap transition-colors ${
                cameraPreset === cam.id
                  ? 'bg-sky-400 text-slate-950 font-bold'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              {cam.id === 'orbit' && <Camera className="w-3.5 h-3.5" />}
              <span>{isAr ? cam.labelAr : cam.labelEn}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={handleExportGlb}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white/10 hover:bg-white/20 text-cyan-200 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>GLB</span>
          </button>
        </div>
      </header>

      {/* Main 3D Viewport */}
      <div className="flex-1 relative min-h-0">
        <PlayerViewport3D
          animationId={action}
          isGoalkeeper={position === 'GK'}
          kit={kit}
          stadiumTheme={stadiumTheme}
          cameraPreset={cameraPreset}
          cameraTrigger={cameraTrigger}
          playing={playing}
          speed={speed}
          loop={true}
          flipX={flipX}
          showSkeleton={showSkeleton}
          showGoal={activeMeta.usesGoal !== false}
          showBall={true}
          soundEnabled={soundEnabled}
          progressOverride={progressOverride}
          onProgress={(p, label) => {
            setProgress(p);
            setPhaseLabel(label);
          }}
        />

        {/* Compact Floating Controls Overlay */}
        <div className="pointer-events-auto fixed bottom-[74px] inset-x-3 sm:inset-x-6 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/80 border border-white/10 px-3 py-2 backdrop-blur-sm">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setProgressOverride(null);
                setPlaying((p) => !p);
              }}
              className="w-8 h-8 rounded-lg bg-[#0891B2] hover:bg-cyan-500 flex items-center justify-center text-white cursor-pointer"
              aria-label={playing ? (isAr ? 'إيقاف' : 'Pause') : isAr ? 'تشغيل' : 'Play'}
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setProgressOverride(0);
                setTimeout(() => {
                  setProgressOverride(null);
                  setPlaying(true);
                }, 16);
              }}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              aria-label={isAr ? 'إعادة' : 'Replay'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowSkeleton((s) => !s)}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                showSkeleton ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-slate-200'
              }`}
            >
              <Bone className="w-3.5 h-3.5" />
              <span>{isAr ? 'هيكل' : 'Rig'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className={`p-1.5 rounded-lg cursor-pointer ${
                soundEnabled ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-slate-200'
              }`}
              aria-label={isAr ? 'الصوت' : 'Sound'}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setFlipX((f) => !f)}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                flipX ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-slate-200'
              }`}
            >
              {isAr ? 'عكس' : 'Flip'}
            </button>
          </div>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={progressOverride ?? progress}
            onChange={(e) => {
              const v = Number(e.target.value);
              setPlaying(false);
              setProgressOverride(v);
              setProgress(v);
            }}
            aria-label={isAr ? 'شريط التوقيت' : 'Timeline'}
            className="flex-1 min-w-[120px] accent-[#0891B2] cursor-pointer h-1.5"
          />

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <div className="flex items-center gap-1">
              {[0.25, 0.5, 1].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeed(spd)}
                  className={`px-2 py-1 rounded font-mono tabular-nums cursor-pointer ${
                    speed === spd ? 'bg-cyan-500/30 text-cyan-200 font-bold' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1 text-slate-300">
              <span>#</span>
              <input
                type="number"
                min={1}
                max={99}
                value={kit.number}
                onChange={(e) =>
                  setKit((prev) => ({
                    ...prev,
                    number: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                  }))
                }
                className="w-11 rounded bg-slate-900 border border-white/15 px-1 py-0.5 text-center font-mono text-white tabular-nums"
              />
            </label>

            <div className="flex items-center gap-1">
              {KIT_PRESETS.slice(0, 5).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setKit((prev) => ({ ...prev, ...preset.kit }))}
                  title={preset.labelAr}
                  className="w-4 h-4 rounded-full border border-white/40 cursor-pointer"
                  style={{ backgroundColor: preset.kit.jersey }}
                />
              ))}
            </div>

            <div className="flex items-center gap-1 bg-slate-900 rounded-lg p-0.5 border border-white/10">
              {STADIUM_THEMES.map(({ id, labelAr, labelEn, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStadiumTheme(id)}
                  className={`flex items-center gap-1 px-2 py-1 rounded cursor-pointer whitespace-nowrap ${
                    stadiumTheme === id ? 'bg-[#0891B2] text-white font-bold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{isAr ? labelAr : labelEn}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 28-Animation Switcher Strip */}
      <footer className="px-3 py-2.5 flex items-center gap-2 overflow-x-auto border-t border-white/10 bg-[#0b1521]/95 shrink-0">
        <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-0.5 border border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setShowAll28(true)}
            className={`px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap cursor-pointer ${
              showAll28 ? 'bg-[#0891B2] text-white' : 'text-slate-300'
            }`}
          >
            {isAr ? 'الكل (28)' : 'All (28)'}
          </button>
          <button
            type="button"
            onClick={() => setShowAll28(false)}
            className={`px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap cursor-pointer ${
              !showAll28 ? 'bg-[#0891B2] text-white' : 'text-slate-300'
            }`}
          >
            {position}
          </button>
        </div>

        {visibleAnimations.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => handleSelectAnimation(a.id)}
            className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap cursor-pointer transition-colors ${
              action === a.id
                ? 'bg-emerald-400 text-slate-950 font-bold'
                : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            {isAr ? a.nameAr : a.nameEn}
          </button>
        ))}
      </footer>
    </div>
  );
}
