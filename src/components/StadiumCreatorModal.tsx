import { useState } from 'react';
import { Building2, Check, Sparkles, Upload, X } from 'lucide-react';
import type { StadiumSignature } from '../data/stadiums';
import type { CustomStadiumData } from '../types/game';

interface StadiumCreatorModalProps {
  open: boolean;
  isAr: boolean;
  onClose: () => void;
  onSaveStadium: (stadium: CustomStadiumData) => void;
}

const ARCHITECTURES: Array<{
  id: StadiumSignature;
  ar: string;
  en: string;
}> = [
  { id: 'LOUVERED_ROOF', ar: 'واجهة معدنية (البرنابيو)', en: 'Metallic Louvered Roof' },
  { id: 'WEMBLEY_ARCH', ar: 'قوس عملاق (ويمبلي)', en: 'Wembley Sky Arch' },
  { id: 'GLOW_SHELL', ar: 'غلاف مضيء (أليانز)', en: 'Glowing Diamond Shell' },
  { id: 'BOWL_RIM', ar: 'مدرجات مفتوحة واسعة (كامب نو)', en: 'Open Grand Bowl' },
  { id: 'RED_TRUSSES', ar: 'دعامات تقليدية فخمة (أولد ترافورد)', en: 'Classic Red Trusses' },
  { id: 'SPIRAL_TOWERS', ar: 'أبراج لولبية (سان سيرو)', en: 'Spiral Towers' },
  { id: 'RETRACTABLE_DOME', ar: 'قبة سقف قابل للفتح', en: 'Retractable Dome' },
  { id: 'COLOSSEUM_BOWL', ar: 'مدرج كولوسيوم عملاق', en: 'Colosseum Bowl' },
  { id: 'MODERN_AERO', ar: 'سقف عصري انسيابي', en: 'Modern Aero Roof' },
  { id: 'CYBER_NIGHT', ar: 'ملعب ليلي مضيء', en: 'Cyber Night Bowl' },
  { id: 'CLASSIC_TRUSS', ar: 'ملعب كلاسيكي عريق', en: 'Classic Truss Arena' },
  { id: 'TRAINING_GROUND', ar: 'أكاديمية تدريب احترافية', en: 'Pro Training Ground' },
];

const TURF_PRESETS: Array<{
  id: string;
  ar: string;
  en: string;
  tint: string;
}> = [
  { id: 'emerald', ar: 'عشب أوروبي زمردي', en: 'European Emerald', tint: '#166534' },
  { id: 'vivid', ar: 'عشب ساطع حديث', en: 'Vivid Hybrid Turf', tint: '#15803d' },
  { id: 'deep', ar: 'عشب داكن كلاسيكي', en: 'Classic Deep Pitch', tint: '#14532d' },
  { id: 'warm', ar: 'عشب ملاعب دافئة', en: 'Warm Arena Cut', tint: '#1e6b38' },
];

const COLOR_SWATCHES = [
  '#1d4ed8',
  '#dc2626',
  '#059669',
  '#d97706',
  '#7c3aed',
  '#0284c7',
  '#e11d48',
  '#0f172a',
  '#facc15',
  '#22d3ee',
];

const VALID_SIGNATURES = new Set<StadiumSignature>(ARCHITECTURES.map((a) => a.id));

export function StadiumCreatorModal({
  open,
  isAr,
  onClose,
  onSaveStadium,
}: StadiumCreatorModalProps) {
  const [nameEn, setNameEn] = useState('Legends Arena');
  const [nameAr, setNameAr] = useState('ملعب الأساطير');
  const [cityEn, setCityEn] = useState('Custom City');
  const [cityAr, setCityAr] = useState('مدينة مخصصة');
  const [capacity, setCapacity] = useState('72,000');
  const [signature, setSignature] = useState<StadiumSignature>('WEMBLEY_ARCH');
  const [primarySeat, setPrimarySeat] = useState('#1d4ed8');
  const [secondarySeat, setSecondarySeat] = useState('#facc15');
  const [accentGlow, setAccentGlow] = useState('#38bdf8');
  const [turfIdx, setTurfIdx] = useState(0);
  const [jsonMode, setJsonMode] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState('');

  if (!open) return null;

  const selectedTurf = TURF_PRESETS[turfIdx] ?? TURF_PRESETS[0];

  const handleSave = () => {
    const cleanEn = nameEn.trim() || 'Custom Stadium';
    const cleanAr = nameAr.trim() || cleanEn;
    const stadium: CustomStadiumData = {
      id: `custom_stadium_${Date.now().toString(36)}`,
      name: cleanEn,
      nameAr: cleanAr,
      city: cityEn.trim() || 'Arena City',
      cityAr: cityAr.trim() || 'مدينة الملعب',
      capacity: capacity.trim() || '65,000',
      primarySeat,
      secondarySeat,
      roofColor: '#111c32',
      concreteColor: '#1e293b',
      accentGlow,
      turfTint: selectedTurf.tint,
      crowdColors: [primarySeat, secondarySeat, '#f8fafc', '#1e293b'],
      signature,
    };
    onSaveStadium(stadium);
    onClose();
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<CustomStadiumData>;
      if (!parsed || typeof parsed !== 'object') {
        setJsonError(isAr ? 'صيغة JSON غير صالحة' : 'Invalid JSON object');
        return;
      }
      const sigCandidate = parsed.signature as StadiumSignature;
      const stadium: CustomStadiumData = {
        id:
          typeof parsed.id === 'string' && parsed.id.trim()
            ? parsed.id.slice(0, 48)
            : `custom_stadium_${Date.now().toString(36)}`,
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.slice(0, 48) : 'Imported Arena',
        nameAr:
          typeof parsed.nameAr === 'string' && parsed.nameAr.trim()
            ? parsed.nameAr.slice(0, 48)
            : typeof parsed.name === 'string'
            ? parsed.name.slice(0, 48)
            : 'ملعب مستورد',
        city: typeof parsed.city === 'string' ? parsed.city.slice(0, 32) : 'Custom City',
        cityAr: typeof parsed.cityAr === 'string' ? parsed.cityAr.slice(0, 32) : 'مخصص',
        capacity: typeof parsed.capacity === 'string' ? parsed.capacity.slice(0, 20) : '60,000',
        primarySeat: typeof parsed.primarySeat === 'string' ? parsed.primarySeat : '#1d4ed8',
        secondarySeat: typeof parsed.secondarySeat === 'string' ? parsed.secondarySeat : '#facc15',
        roofColor: typeof parsed.roofColor === 'string' ? parsed.roofColor : '#111c32',
        concreteColor: typeof parsed.concreteColor === 'string' ? parsed.concreteColor : '#1e293b',
        accentGlow: typeof parsed.accentGlow === 'string' ? parsed.accentGlow : '#38bdf8',
        turfTint: typeof parsed.turfTint === 'string' ? parsed.turfTint : '#166534',
        crowdColors: Array.isArray(parsed.crowdColors)
          ? parsed.crowdColors.slice(0, 4).map((c) => String(c))
          : ['#1d4ed8', '#facc15', '#f8fafc', '#1e293b'],
        signature: VALID_SIGNATURES.has(sigCandidate) ? sigCandidate : 'LOUVERED_ROOF',
      };
      setJsonError('');
      onSaveStadium(stadium);
      onClose();
    } catch {
      setJsonError(isAr ? 'تعذر قراءة JSON — تأكد من الأقواس' : 'Invalid JSON syntax');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto pitch-scroll rounded-2xl border border-cyan-400/40 bg-[#081236] text-white shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-400/20 border border-cyan-300/40 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black">
                {isAr ? 'مصمم الملاعب ثلاثية الأبعاد' : '3D Custom Stadium Designer'}
              </h3>
              <p className="text-[11px] text-blue-200/75">
                {isAr
                  ? 'صمّم ملعبك الخاص بألوان المدرجات والهندسة والعشب والعب عليه فوراً'
                  : 'Create and play in your custom 3D stadium with seats, lighting, roof architecture & turf.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Color & Stadium Banner Swatch */}
        <div
          className="rounded-xl p-4 border border-white/15 flex items-center justify-between gap-3"
          style={{
            background: `linear-gradient(125deg, ${primarySeat}55 0%, #060f30 55%, ${accentGlow}44 100%)`,
          }}
        >
          <div className="min-w-0">
            <div className="text-sm font-black truncate">{isAr ? nameAr || nameEn : nameEn}</div>
            <div className="text-[11px] text-cyan-200/90">
              {isAr ? cityAr : cityEn} · {capacity} · {archLabel(ARCHITECTURES, signature, isAr)}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-5 h-5 rounded-full border border-white/60" style={{ backgroundColor: primarySeat }} />
            <span className="w-5 h-5 rounded-full border border-white/60" style={{ backgroundColor: secondarySeat }} />
            <span className="w-5 h-5 rounded-full border border-white/60" style={{ backgroundColor: accentGlow }} />
            <span className="w-5 h-5 rounded-full border border-white/60" style={{ backgroundColor: selectedTurf.tint }} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setJsonMode(false)}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
              !jsonMode ? 'bg-cyan-400 text-[#051034]' : 'bg-white/10 text-slate-300'
            }`}
          >
            {isAr ? 'التصميم المرئي' : 'Visual Builder'}
          </button>
          <button
            type="button"
            onClick={() => setJsonMode(true)}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer flex items-center gap-1 ${
              jsonMode ? 'bg-amber-400 text-[#051034]' : 'bg-white/10 text-slate-300'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isAr ? 'استيراد JSON' : 'Import JSON'}</span>
          </button>
        </div>

        {jsonMode ? (
          <div className="space-y-2.5">
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={7}
              placeholder='{"name":"Cairo Dome","nameAr":"ستاد القاهرة الدولي","primarySeat":"#dc2626","accentGlow":"#facc15","signature":"GLOW_SHELL"}'
              className="w-full rounded-xl bg-[#040920] border border-white/20 p-3 text-xs font-mono text-cyan-100"
            />
            {jsonError && <div className="text-xs font-bold text-rose-300">{jsonError}</div>}
            <button
              type="button"
              onClick={handleImportJson}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#051034] font-black text-xs cursor-pointer"
            >
              {isAr ? 'استيراد وحفظ الملعب' : 'Import & Save Stadium'}
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  {isAr ? 'اسم الملعب (عربي)' : 'Stadium Name (Arabic)'}
                </label>
                <input
                  type="text"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#040a24] border border-white/20 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  {isAr ? 'اسم الملعب (إنجليزي)' : 'Stadium Name (English)'}
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#040a24] border border-white/20 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  {isAr ? 'المدينة (عربي)' : 'City (English)'}
                </label>
                <input
                  type="text"
                  value={isAr ? cityAr : cityEn}
                  onChange={(e) => (isAr ? setCityAr(e.target.value) : setCityEn(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#040a24] border border-white/20 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  {isAr ? 'السعة الجماهيرية' : 'Capacity'}
                </label>
                <input
                  type="text"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#040a24] border border-white/20 text-xs text-white font-mono"
                />
              </div>
            </div>

            {/* Architecture 3D Style */}
            <div>
              <span className="block text-[11px] text-slate-300 mb-1.5">
                {isAr ? 'الهيكل المعماري ثلاثي الأبعاد' : '3D Roof & Bowl Architecture'}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {ARCHITECTURES.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSignature(a.id)}
                    className={`px-2 py-2 rounded-lg border text-[10px] font-bold text-start cursor-pointer ${
                      signature === a.id
                        ? 'bg-cyan-400 border-cyan-300 text-[#051034]'
                        : 'bg-[#050d2a] border-white/15 text-slate-200 hover:border-white/35'
                    }`}
                  >
                    {isAr ? a.ar : a.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Colors */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <span className="block text-[11px] text-slate-300 mb-1">{isAr ? 'لون المقاعد الرئيسي' : 'Primary Seats'}</span>
                <div className="flex flex-wrap gap-1">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={`p_${c}`}
                      type="button"
                      onClick={() => setPrimarySeat(c)}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        primarySeat === c ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <span className="block text-[11px] text-slate-300 mb-1">{isAr ? 'لون الجمهور الثانوي' : 'Secondary Crowd'}</span>
                <div className="flex flex-wrap gap-1">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={`s_${c}`}
                      type="button"
                      onClick={() => setSecondarySeat(c)}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        secondarySeat === c ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <span className="block text-[11px] text-slate-300 mb-1">{isAr ? 'إضاءة الكشافات والأطراف' : 'Floodlight Glow'}</span>
                <div className="flex flex-wrap gap-1">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={`a_${c}`}
                      type="button"
                      onClick={() => setAccentGlow(c)}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        accentGlow === c ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Turf Finish */}
            <div>
              <span className="block text-[11px] text-slate-300 mb-1">{isAr ? 'نوع عشب الملعب' : 'Turf Finish'}</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {TURF_PRESETS.map((tp, idx) => (
                  <button
                    key={tp.id}
                    type="button"
                    onClick={() => setTurfIdx(idx)}
                    className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 cursor-pointer ${
                      turfIdx === idx
                        ? 'bg-emerald-400 border-emerald-300 text-[#051034]'
                        : 'bg-[#050d2a] border-white/15 text-slate-200'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tp.tint }} />
                    <span className="truncate">{isAr ? tp.ar : tp.en}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-[#051034] font-black text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{isAr ? 'حفظ واختيار الملعب' : 'Save & Select Stadium'}</span>
                <Sparkles className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function archLabel(
  list: Array<{ id: StadiumSignature; ar: string; en: string }>,
  id: StadiumSignature,
  isAr: boolean,
): string {
  const item = list.find((a) => a.id === id);
  return item ? (isAr ? item.ar : item.en) : id;
}
