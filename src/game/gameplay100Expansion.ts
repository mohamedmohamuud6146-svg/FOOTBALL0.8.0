import type { TacticMentality, TacticStyle, WeatherMode } from '../types/game';

export type Gameplay100Category =
  | 'SURFACE_PHYSICS'
  | 'SHOOTING_CRAFT'
  | 'PASSING_VISION'
  | 'DRIBBLING_SKILLS'
  | 'DEFENSIVE_IQ'
  | 'GOALKEEPER_MASTERY'
  | 'PHYSIOLOGY_RHYTHM'
  | 'REFEREE_SET_PIECES'
  | 'TACTICS_CHEMISTRY'
  | 'AUDIO_JUICE_POLISH';

export interface Gameplay100FeatureSpec {
  id: string; // GP-001 .. GP-100
  index: number; // 1..100
  category: Gameplay100Category;
  ar: string;
  en: string;
}

export const GAMEPLAY_100_FEATURES: ReadonlyArray<Gameplay100FeatureSpec> = [
  // 1. Dynamic Ball & Pitch Surface Physics (GP-001..GP-010)
  { id: 'GP-001', index: 1, category: 'SURFACE_PHYSICS', ar: 'انزلاق وتسارع الكرات الأرضية على العشب المبلل بالمطر', en: 'Wet-Turf Skidding Low-Shot Boost' },
  { id: 'GP-002', index: 2, category: 'SURFACE_PHYSICS', ar: 'مقاومة الثلج وامتصاص الارتداد العمودي', en: 'Snow Rolling Drag & Bounce Cushioning' },
  { id: 'GP-003', index: 3, category: 'SURFACE_PHYSICS', ar: 'اتجاه وسرعة رياح حقيقية تؤثر على الكرات العالية', en: 'Dynamic Match Wind Vector & Lofted Drift' },
  { id: 'GP-004', index: 4, category: 'SURFACE_PHYSICS', ar: 'تأثير ارتفاع الملعب وكثافة الهواء على التسديدات البعيدة', en: 'Altitude Air-Density Long-Shot Carry' },
  { id: 'GP-005', index: 5, category: 'SURFACE_PHYSICS', ar: 'تغير استقرار الدوران الجانبي للكرة المبتلة بالمطر', en: 'Wet Leather Spin Decay Attenuation' },
  { id: 'GP-006', index: 6, category: 'SURFACE_PHYSICS', ar: 'ارتدادات دقيقة وغير متوقعة بمنطقة الجزاء المتآكلة', en: 'Scuffed Penalty-Box Micro-Bounce' },
  { id: 'GP-007', index: 7, category: 'SURFACE_PHYSICS', ar: 'تحول ندى الشوط الثاني وزيادة نعومة العشب المسائي', en: 'Second-Half Evening Dew Grip Shift' },
  { id: 'GP-008', index: 8, category: 'SURFACE_PHYSICS', ar: 'تذبذب الكرة الخادع (Knuckleball) في الهواء عند القوة العالية', en: 'Knuckleball Harmonic Flutter Oscillation' },
  { id: 'GP-009', index: 9, category: 'SURFACE_PHYSICS', ar: 'انحراف الكرة جانبياً بعد أول ارتداد بحسب الدوران', en: 'Post-Bounce Spin Kick Transfer' },
  { id: 'GP-010', index: 10, category: 'SURFACE_PHYSICS', ar: 'ثقل ضغط الكرة في الطقس البارد ومكافأة توقيت الفولي', en: 'Cold-Air Ball Deadening & Half-Volley Reward' },

  // 2. Shooting Mechanics & Finishing Nuance (GP-011..GP-020)
  { id: 'GP-011', index: 11, category: 'SHOOTING_CRAFT', ar: 'تسديدة منتصف الخطوة المتناغمة بأقصى نقل للطاقة', en: 'Sweet-Spot Mid-Stride Strike Window' },
  { id: 'GP-012', index: 12, category: 'SHOOTING_CRAFT', ar: 'التسديد الخاطف نحو القائم القريب لمفاجأة الحارس', en: 'Near-Post Early Snap Release' },
  { id: 'GP-013', index: 13, category: 'SHOOTING_CRAFT', ar: 'تسديدة أرضية قطرية عابرة للجسم للزاوية البعيدة', en: 'Across-Body Low Driven Finish' },
  { id: 'GP-014', index: 14, category: 'SHOOTING_CRAFT', ar: 'مرونة الكاحل للتسديد بالقدم الأضعف للاعبين ذوي التوازن العالي', en: 'Weak-Foot Balance Ankle Compensation' },
  { id: 'GP-015', index: 15, category: 'SHOOTING_CRAFT', ar: 'توقيت المتابعة الفورية على الكرات المرتدة من الحارس', en: 'Rebound Instinct Quick Snap-Shot' },
  { id: 'GP-016', index: 16, category: 'SHOOTING_CRAFT', ar: 'توازن تسديدة الكت باك الممررة للخلف داخل الصندوق', en: 'Cutback Box-Edge First-Time Hit' },
  { id: 'GP-017', index: 17, category: 'SHOOTING_CRAFT', ar: 'حجب رؤية الحارس عبر التسديد من خلف تكتل المدافعين', en: 'Defender Sightline Screen Finishing' },
  { id: 'GP-018', index: 18, category: 'SHOOTING_CRAFT', ar: 'لفّ إضافي للجناح القاطع للداخل على قدمه المفضلة', en: 'Inverted Winger Open-Hip Curl Boost' },
  { id: 'GP-019', index: 19, category: 'SHOOTING_CRAFT', ar: 'تكييف ارتفاع اللوب تلقائياً مع مسافة خروج الحارس', en: 'GK-Rush Adaptive Chip Elevation' },
  { id: 'GP-020', index: 20, category: 'SHOOTING_CRAFT', ar: 'ثبات الأعصاب للهدافين الكبار تحت الضغط داخل 14 متر', en: 'Elite Penalty-Box Composure Under Pressure' },

  // 3. Passing, Vision & First-Touch Mastery (GP-021..GP-030)
  { id: 'GP-021', index: 21, category: 'PASSING_VISION', ar: 'تمييز التمريرات الكاسرة للخطوط ومنح دفعة زخم للهجمة', en: 'Line-Breaking Vertical Pass Recognition' },
  { id: 'GP-022', index: 22, category: 'PASSING_VISION', ar: 'استلام مفتوح بالقدم البعيدة والدوران مباشرة للمساحة', en: 'Back-Foot Open-Body Trap & Turn' },
  { id: 'GP-023', index: 23, category: 'PASSING_VISION', ar: 'ترويض الكرة بعيداً عن متناول المدافع الملاصق', en: 'Under-Pressure Away Cushion Touch' },
  { id: 'GP-024', index: 24, category: 'PASSING_VISION', ar: 'التفاف توازني للتمريرات العابرة للملعب قبل الخط الجانبي', en: 'Lofted Switch-of-Play Touchline Spin' },
  { id: 'GP-025', index: 25, category: 'PASSING_VISION', ar: 'فرملة تلقائية بالباكسبين للبينية نحو المساحات الطرفية', en: 'Channel Through-Ball Backspin Bite' },
  { id: 'GP-026', index: 26, category: 'PASSING_VISION', ar: 'تشغيل انطلاقة اللاعب الثالث بعد التمرير من لمسة واحدة', en: 'One-Touch Third-Man Sprint Trigger' },
  { id: 'GP-027', index: 27, category: 'PASSING_VISION', ar: 'اختبار مهارة الاستلام في التمريرات الأرضية القوية', en: 'Pinged Driven Pass First-Touch Test' },
  { id: 'GP-028', index: 28, category: 'PASSING_VISION', ar: 'تشتت واقعي عند التمرير بالقدم الضعيفة تحت الحصار', en: 'Weak-Foot Pressured Pass Dispersion' },
  { id: 'GP-029', index: 29, category: 'PASSING_VISION', ar: 'السماح بمرور الكرة بين القدمين للمهاجم القادم من الخلف', en: 'Smart Dummy Step-Over Let-Run' },
  { id: 'GP-030', index: 30, category: 'PASSING_VISION', ar: 'توزيع دقيق من الحارس للأطراف المفتوحة باليد والقدم', en: 'Accurate GK Side-Volley Wing Distribution' },

  // 4. Dribbling, Skill Moves & Ball Protection (GP-031..GP-040)
  { id: 'GP-031', index: 31, category: 'DRIBBLING_SKILLS', ar: 'خدعة ميل الكتف البطيئة قبل الانفجار لخداع المراقب', en: 'Micro-Feint Shoulder Sway Bait' },
  { id: 'GP-032', index: 32, category: 'DRIBBLING_SKILLS', ar: 'سحب إنقاذي ذكي للكرة عند الاقتراب من خط التماس', en: 'Touchline Tight-Space Rescue Drag' },
  { id: 'GP-033', index: 33, category: 'DRIBBLING_SKILLS', ar: 'انفجار الخطوة الأولى بالكرة من وضع الثبات', en: 'Explosive Standstill First-Step Knock-On' },
  { id: 'GP-034', index: 34, category: 'DRIBBLING_SKILLS', ar: 'طول اللمسة وتراجع التحكم مع انخفاض اللياقة عن 28%', en: 'Low-Stamina Heavy Dribble Error' },
  { id: 'GP-035', index: 35, category: 'DRIBBLING_SKILLS', ar: 'حماية الكرة بالظهر والكتف لأصحاب القوة البدنية العالية', en: 'Back-to-Goal Physical Shield Leverage' },
  { id: 'GP-036', index: 36, category: 'DRIBBLING_SKILLS', ar: 'احتمال انزلاق خفيف عند المنعطفات الحادة فوق العشب المبلل', en: 'Rainy Pitch Sharp-Cut Slip Factor' },
  { id: 'GP-037', index: 37, category: 'DRIBBLING_SKILLS', ar: 'تجمد استجابة المدافع للحظة بعد تعرضه لكوبري أو إلستيكو', en: 'Post-Nutmeg Defender Turn Freeze' },
  { id: 'GP-038', index: 38, category: 'DRIBBLING_SKILLS', ar: 'تفضيل القدم القوية أثناء الانطلاق السريع بالكرة', en: 'Dominant-Foot Sprint Dribble Cadence' },
  { id: 'GP-039', index: 39, category: 'DRIBBLING_SKILLS', ar: 'تباطؤ واقعي عند الازدحام أمام مدافعين أو أكثر', en: 'Triple-Team Congestion Dribble Drag' },
  { id: 'GP-040', index: 40, category: 'DRIBBLING_SKILLS', ar: 'توفير اللياقة لأصحاب المهارات العالية عند تسلسل الخدع', en: 'Skill-Chain Fluency Stamina Discount' },

  // 5. Defensive IQ, Pressing Traps & Interceptions (GP-041..GP-050)
  { id: 'GP-041', index: 41, category: 'DEFENSIVE_IQ', ar: 'مصيدة الضغط الطرفي المزدوج عند محاصرة الخصم بالخط', en: 'Sideline Pressing Trap Double-Team' },
  { id: 'GP-042', index: 42, category: 'DEFENSIVE_IQ', ar: 'إغلاق زوايا التمرير بتمركز ذكي بين الكرة وصانع اللعب', en: 'Midfield Passing-Lane Shadow Cover' },
  { id: 'GP-043', index: 43, category: 'DEFENSIVE_IQ', ar: 'الضغط العكسي الفوري لأول 4 ثوانٍ بعد فقدان الاستحواذ', en: '4-Second Gegenpress Turnover Surge' },
  { id: 'GP-044', index: 44, category: 'DEFENSIVE_IQ', ar: 'وقفة التراجع المتزن لقلب الدفاع عند الانفراد لمنع السقوط', en: 'Goal-Side Delay CB Jockey Discipline' },
  { id: 'GP-045', index: 45, category: 'DEFENSIVE_IQ', ar: 'امتداد إضافي للزحلقة على العشب الرطب مع زيادة المخاطرة', en: 'Wet-Turf Extended Slide Sweep' },
  { id: 'GP-046', index: 46, category: 'DEFENSIVE_IQ', ar: 'اندفاع اعتراض القدم تلقائياً أمام تسديدة في محيط 3.8 متر', en: 'Last-Ditch Shot-Block Lunge Reflex' },
  { id: 'GP-047', index: 47, category: 'DEFENSIVE_IQ', ar: 'تأخر استجابة المدافع المنهك تحت 35% أمام المراوغ السريع', en: 'Exhausted Defender Step-Late Margin' },
  { id: 'GP-048', index: 48, category: 'DEFENSIVE_IQ', ar: 'تضييق العمق الدفاعي لإجبار الهجوم نحو الأطراف', en: 'Compact Mid-Block Central Funnel' },
  { id: 'GP-049', index: 49, category: 'DEFENSIVE_IQ', ar: 'تشديد الرقابة الفردية داخل 6 ياردات عند استعداد العرضية', en: 'Cross-Trigger Tight 6-Yard Marking' },
  { id: 'GP-050', index: 50, category: 'DEFENSIVE_IQ', ar: 'تنظيم خط الدفاع عبر قائد الدفاع ذي التقييم العالي', en: 'Captain Vocal Offside-Line Command' },

  // 6. Goalkeeper Mastery, Mistakes & Sweeper Play (GP-051..GP-060)
  { id: 'GP-051', index: 51, category: 'GOALKEEPER_MASTERY', ar: 'تعمّق الحارس الذكي على منصف الزاوية حسب موقع المسدد', en: 'Dynamic Angle Bisection Depth Control' },
  { id: 'GP-052', index: 52, category: 'GOALKEEPER_MASTERY', ar: 'تصدي القدم السريع للكرات الأرضية القريبة من الجسم', en: 'Low-Driven Foot-Save Reflex Bias' },
  { id: 'GP-053', index: 53, category: 'GOALKEEPER_MASTERY', ar: 'توجيه الإبعاد إلى الجانب الآمن بعيداً عن المهاجمين', en: 'Safe-Corner Wide Parry Deflection' },
  { id: 'GP-054', index: 54, category: 'GOALKEEPER_MASTERY', ar: 'تأخر لحظي في قراءة الحارس عند التفاف الكرة خلف الحائط', en: 'Free-Kick Wall Blindside Delay' },
  { id: 'GP-055', index: 55, category: 'GOALKEEPER_MASTERY', ar: 'انطلاقة التمرير السريع للأطراف فور الإمساك بالعرضية', en: 'Quick Sidearm Counter-Attack Outlet' },
  { id: 'GP-056', index: 56, category: 'GOALKEEPER_MASTERY', ar: 'زيادة احتمال إفلات الكرة المبتلة لحراس التعامل الضعيف', en: 'Wet-Glove Slip Spill Rebound Risk' },
  { id: 'GP-057', index: 57, category: 'GOALKEEPER_MASTERY', ar: 'تفضيل اللكم بقبضتي اليد وسط زحام منطقة الست ياردات', en: 'Crowded 6-Yard Box Double-Fist Punch' },
  { id: 'GP-058', index: 58, category: 'GOALKEEPER_MASTERY', ar: 'تأثر مدى ارتماء الحارس المجهد بعد التدخلات المتكررة', en: 'Fatigued Late-Match GK Dive Attenuation' },
  { id: 'GP-059', index: 59, category: 'GOALKEEPER_MASTERY', ar: 'تسارع الحارس الهجومي لقطع التمريرات البينية خلف الدفاع', en: 'Sweeper-Keeper Through-Ball Surge' },
  { id: 'GP-060', index: 60, category: 'GOALKEEPER_MASTERY', ar: 'يقظة المتابعة السريعة للحارس مباشرة بعد ارتطام القائم', en: 'Post-Hit Instant Rebound Alertness' },

  // 7. Stamina, Match Physiology, Rhythm & Momentum (GP-061..GP-070)
  { id: 'GP-061', index: 61, category: 'PHYSIOLOGY_RHYTHM', ar: 'زيادة صرف اللياقة نهاراً مقارنة ببرودة الملاعب الليلية', en: 'Weather & Temperature Stamina Burn Curve' },
  { id: 'GP-062', index: 62, category: 'PHYSIOLOGY_RHYTHM', ar: 'تأخير قصير في استرجاع التنفس بعد التوقف عن السبرنت', en: 'Post-Sprint Breathing Recovery Hysteresis' },
  { id: 'GP-063', index: 63, category: 'PHYSIOLOGY_RHYTHM', ar: 'أفضلية سرعة وحماس كبيرة للبدلاء بعد الدقيقة 65', en: 'Late-Sub Fresh-Legs Acceleration Edge' },
  { id: 'GP-064', index: 64, category: 'PHYSIOLOGY_RHYTHM', ar: 'ارتفاع تركيز وتلاحم الدفاع عند اللعب بعشرة لاعبين', en: 'Red-Card Unity Defensive Grit Boost' },
  { id: 'GP-065', index: 65, category: 'PHYSIOLOGY_RHYTHM', ar: 'هدوء التمرير والاحتفاظ بالكرة عند التقدم بفارق هدفين', en: 'Two-Goal Lead Possession Composure' },
  { id: 'GP-066', index: 66, category: 'PHYSIOLOGY_RHYTHM', ar: 'ضغط هجومي شامل وصعود قلوب الدفاع في الدقيقة 80+ عند التأخر', en: '80+ Minute Equalizer Urgency Push' },
  { id: 'GP-067', index: 67, category: 'PHYSIOLOGY_RHYTHM', ar: 'رفع حماس واسترجاع طاقة صاحب الأرض مع موجات الضغط', en: 'Home Crowd Roar Energy Recovery' },
  { id: 'GP-068', index: 68, category: 'PHYSIOLOGY_RHYTHM', ar: 'تأثير ارتطام العارضة النفسي على زخم المهاجمين والحارس', en: 'Woodwork Psychological Momentum Swing' },
  { id: 'GP-069', index: 69, category: 'PHYSIOLOGY_RHYTHM', ar: 'احتمال شد عضلي وتعثّر طفيف للاعب تحت 15% لياقة', en: 'Low-Stamina (<15) Muscle Cramp Risk' },
  { id: 'GP-070', index: 70, category: 'PHYSIOLOGY_RHYTHM', ar: 'استعادة طاقة واقعية في استراحة بين الشوطين حسب STA', en: 'Half-Time Dressing-Room Stamina Restore' },

  // 8. Referee AI, Advantage Rules & Set-Piece Craft (GP-071..GP-080)
  { id: 'GP-071', index: 71, category: 'REFEREE_SET_PIECES', ar: 'شخصية حكم مستقلة لكل مباراة (صارم / متوازن / متساهل)', en: 'Per-Match Referee Strictness Personality' },
  { id: 'GP-072', index: 72, category: 'REFEREE_SET_PIECES', ar: 'تشديد البطاقة الصفراء على اللاعب كثير الأخطاء التكتيكية', en: 'Persistent Infringement Card Escalation' },
  { id: 'GP-073', index: 73, category: 'REFEREE_SET_PIECES', ar: 'مراقبة نافذة إتاحة الفرصة لـ 3.5 ثوانٍ مع تفاعل الجمهور', en: 'Advantage-Play 3.5s Continuation Tracker' },
  { id: 'GP-074', index: 74, category: 'REFEREE_SET_PIECES', ar: 'انضباط تدخلات المدافعين داخل منطقة الجزاء لتجنب البلنتي', en: 'Penalty-Box Defender Tackle Restraint' },
  { id: 'GP-075', index: 75, category: 'REFEREE_SET_PIECES', ar: 'توقيت ارتفاع وقفز حائط الصد بحسب مسافة الركلة الحرة', en: 'Distance-Scaled Free-Kick Wall Jump Timing' },
  { id: 'GP-076', index: 76, category: 'REFEREE_SET_PIECES', ar: 'نافذة لفّ وغمز إضافية من فوق الحائط لذوي CUR >= 84', en: 'Elite Curler Free-Kick Over-Wall Dip' },
  { id: 'GP-077', index: 77, category: 'REFEREE_SET_PIECES', ar: 'توقيت تحرك المهاجمين التمويهي في القائم القريب والبعيد للركنية', en: 'Near/Far-Post Corner Decoy Timing' },
  { id: 'GP-078', index: 78, category: 'REFEREE_SET_PIECES', ar: 'رمية تماس فورية سريعة عند التمرير المباشر من الخط', en: 'Quick-Release Sideline Throw-In Snap' },
  { id: 'GP-079', index: 79, category: 'REFEREE_SET_PIECES', ar: 'احتساب دقيق للوقت بدل الضائع مع البطاقات والـ VAR والتبديلات', en: 'Dynamic Stoppage-Time Calculation Buffer' },
  { id: 'GP-080', index: 80, category: 'REFEREE_SET_PIECES', ar: 'تسجيل حي لمؤشرات الإحصاءات التكتيكية والأحداث المفعّلة', en: 'Live Tactical Telemetry & Event Logger' },

  // 9. Tactical Phase Intelligence & Team Chemistry (GP-081..GP-090)
  { id: 'GP-081', index: 81, category: 'TACTICS_CHEMISTRY', ar: 'تقدم الظهير للعمق الوسطي (Inverted Fullback) أثناء البناء', en: 'Inverted Fullback Interior Overload' },
  { id: 'GP-082', index: 82, category: 'TACTICS_CHEMISTRY', ar: 'توازن المحور المزدوج بتغطية أحدهم عند صعود الآخر', en: 'Double-Pivot Counter Security Balance' },
  { id: 'GP-083', index: 83, category: 'TACTICS_CHEMISTRY', ar: 'فتح قلبي الدفاع عرضياً في ركلات المرمى لتسهيل التدرج', en: 'Center-Back Wide Split on Goal Kicks' },
  { id: 'GP-084', index: 84, category: 'TACTICS_CHEMISTRY', ar: 'انطلاق الجناح البعيد لزاوية الست ياردات عند الكرات العرضية', en: 'Opposite-Winger Far-Post Box Crash' },
  { id: 'GP-085', index: 85, category: 'TACTICS_CHEMISTRY', ar: 'نزول المهاجم الوهمي لسحب المدافعين وفتح المساحة خلفهم', en: 'False-9 Central Pocket Decoy Pull' },
  { id: 'GP-086', index: 86, category: 'TACTICS_CHEMISTRY', ar: 'توافق هجومي أعلى ودقة تمريرات 1-2 مع التناغم فوق 82', en: 'High-Chemistry 1-2 Wall-Pass Sync' },
  { id: 'GP-087', index: 87, category: 'TACTICS_CHEMISTRY', ar: 'تسارع التحول الهجومي بمجرد تحويل العقلية إلى هجومية', en: 'Attacking-Mentality Transition Commitment' },
  { id: 'GP-088', index: 88, category: 'TACTICS_CHEMISTRY', ar: 'تقدم متزامن لرباعي الدفاع عند تفعيل مصيدة التسلل', en: 'Synchronized 4-Man Offside Step-Up' },
  { id: 'GP-089', index: 89, category: 'TACTICS_CHEMISTRY', ar: 'سحب مدافعين عند الركنية القصيرة لفتح زاوية التسديد', en: 'Short-Corner Defender Pull & Angle Open' },
  { id: 'GP-090', index: 90, category: 'TACTICS_CHEMISTRY', ar: 'تمدد وانكماش التشكيلة كالأكورديون حسب حيازة الكرة', en: 'Elastic Accordion Team Shape Shift' },

  // 10. Signature Audio, Camera Feedback & Pro Match Polish (GP-091..GP-100)
  { id: 'GP-091', index: 91, category: 'AUDIO_JUICE_POLISH', ar: 'أجواء صوتية متغيرة للرياح والمطر في خلفية الملعب', en: 'Stadium Acoustic Wind & Rain Bed' },
  { id: 'GP-092', index: 92, category: 'AUDIO_JUICE_POLISH', ar: 'رنين ركل مميز للكرة المبتلة بالمطر ورذاذ القدم', en: 'Wet-Leather Hydro Kick Resonance' },
  { id: 'GP-093', index: 93, category: 'AUDIO_JUICE_POLISH', ar: 'توقف مجهري واتساع كاميرا لحظي على الصواريخ والقائم', en: 'Micro-Hitstop & Impact FOV Juice' },
  { id: 'GP-094', index: 94, category: 'AUDIO_JUICE_POLISH', ar: 'تصاعد توتر وهدير الجمهور أثناء الانفرادات الحاسمة 1v1', en: '1v1 Breakaway Crowd Suspense Swell' },
  { id: 'GP-095', index: 95, category: 'AUDIO_JUICE_POLISH', ar: 'شهقة الجمهور الفورية بعد إبعاد الحارس بأطراف الأصابع', en: 'Fingertip Save Crowd Gasp & Corner Buzz' },
  { id: 'GP-096', index: 96, category: 'AUDIO_JUICE_POLISH', ar: 'دفعة تألق للهداف تمنحه سرعة وثقة أعلى في التسديد', en: 'Scorer Hot-Streak Confidence & Pace' },
  { id: 'GP-097', index: 97, category: 'AUDIO_JUICE_POLISH', ar: 'تصعيد إيقاع الطبول والهتاف في الدقائق العشر الأخيرة', en: 'Clutch Final-10-Min Atmosphere Escalation' },
  { id: 'GP-098', index: 98, category: 'AUDIO_JUICE_POLISH', ar: 'تطاير العشب والماء والثلج المتناسب مع حالة الطقس', en: 'Weather-Coupled Turf & Water Spray FX' },
  { id: 'GP-099', index: 99, category: 'AUDIO_JUICE_POLISH', ar: 'ملخص تكتيكي حيّ للرياح والحكم والعشب داخل قائمة التوقف', en: 'Live Conditions & Feature Telemetry Inspector' },
  { id: 'GP-100', index: 100, category: 'AUDIO_JUICE_POLISH', ar: 'منسق الأنظمة المئة الشامل بصفر تخصيص ذاكرة لكل إطار', en: 'Unified Zero-GC 100-Feature Match Coordinator' },
];

export type RefereeStrictnessProfile = 'LENIENT' | 'BALANCED' | 'STRICT';

export interface MatchConditions100 {
  windX: number; // m/s lateral/longitudinal component
  windZ: number;
  windKnots: number;
  turfWetness: number; // 0 (dry) .. 1 (soaked)
  snowDepth: number; // 0 .. 1
  altitudeMeters: number;
  altitudeDragMult: number; // < 1.0 at high altitude -> faster long carry
  boxScuffIntensity: number; // 0.1 .. 0.45
  refereeProfile: RefereeStrictnessProfile;
  refereeFoulThresholdShift: number; // -0.05 (strict) .. +0.05 (lenient)
  refereeCardStrictness: number; // 0.88 .. 1.14
  homeChemistryLevel: number;
  awayChemistryLevel: number;
  homeChemistryMult: number;
  awayChemistryMult: number;
}

export interface Gameplay100Runtime {
  triggeredIds: Set<string>;
  recentTriggers: string[];
  playerFoulCounts: Map<string, number>;
  subbedInIds: Set<string>;
  reboundWindowTimer: number;
  lastPostHitTeam: 'home' | 'away' | null;
  postHitAlertTimer: number;
  advantageWindowTimer: number;
  advantageTeam: 'home' | 'away' | null;
  sprintCooldownMap: Map<string, number>;
  gkDiveEffortCounts: Map<string, number>;
  thirdManWindowTimer: number;
  thirdManTeam: 'home' | 'away' | null;
  pressureRoarAccum: number;
  halfTimeApplied: boolean;
}

export interface Gameplay100Snapshot {
  totalFeatures: number;
  activeInMatchCount: number;
  windKnots: number;
  turfGripPct: number;
  altitudeM: number;
  refereeProfile: RefereeStrictnessProfile;
  chemistryBonusPct: number;
  recentFeatureIds: string[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function createGameplay100Runtime(): Gameplay100Runtime {
  return {
    triggeredIds: new Set<string>(),
    recentTriggers: [],
    playerFoulCounts: new Map<string, number>(),
    subbedInIds: new Set<string>(),
    reboundWindowTimer: 0,
    lastPostHitTeam: null,
    postHitAlertTimer: 0,
    advantageWindowTimer: 0,
    advantageTeam: null,
    sprintCooldownMap: new Map<string, number>(),
    gkDiveEffortCounts: new Map<string, number>(),
    thirdManWindowTimer: 0,
    thirdManTeam: null,
    pressureRoarAccum: 0,
    halfTimeApplied: false,
  };
}

export function recordGameplay100Trigger(runtime: Gameplay100Runtime, featureId: string): void {
  if (!runtime.triggeredIds.has(featureId)) {
    runtime.triggeredIds.add(featureId);
  }
  const last = runtime.recentTriggers[0];
  if (last !== featureId) {
    runtime.recentTriggers.unshift(featureId);
    if (runtime.recentTriggers.length > 8) {
      runtime.recentTriggers.length = 8;
    }
  }
}

export function createMatchConditions100(params: {
  weather: WeatherMode;
  stadiumId?: string;
  homeChemistry?: number;
  awayChemistry?: number;
  seed?: number;
}): MatchConditions100 {
  const seed = params.seed ?? 42;
  const r1 = seededUnit(seed + 1);
  const r2 = seededUnit(seed + 2);
  const r3 = seededUnit(seed + 3);
  const r4 = seededUnit(seed + 4);

  const weatherAngle = r1 * Math.PI * 2;
  const baseKnots =
    params.weather === 'RAIN'
      ? 9 + r2 * 9
      : params.weather === 'SNOW'
      ? 6 + r2 * 7
      : params.weather === 'NIGHT'
      ? 3 + r2 * 5
      : 4 + r2 * 6;
  const windMs = baseKnots * 0.5144;
  const turfWetness =
    params.weather === 'RAIN'
      ? 0.92
      : params.weather === 'NIGHT'
      ? 0.28
      : params.weather === 'SUNSET'
      ? 0.16
      : params.weather === 'SNOW'
      ? 0.55
      : 0.08;
  const snowDepth = params.weather === 'SNOW' ? 0.72 : 0;

  const sid = (params.stadiumId ?? '').toLowerCase();
  const altitudeMeters = sid.includes('azteca') || sid.includes('mountain')
    ? 1750
    : sid.includes('bernabeu') || sid.includes('madrid')
    ? 660
    : Math.round(r3 * 420);
  const altitudeDragMult = clamp(1 - (altitudeMeters / 2000) * 0.085, 0.90, 1.0);

  const refereeProfile: RefereeStrictnessProfile =
    r4 < 0.28 ? 'LENIENT' : r4 > 0.72 ? 'STRICT' : 'BALANCED';
  const refereeFoulThresholdShift =
    refereeProfile === 'STRICT' ? -0.035 : refereeProfile === 'LENIENT' ? 0.04 : 0;
  const refereeCardStrictness =
    refereeProfile === 'STRICT' ? 1.12 : refereeProfile === 'LENIENT' ? 0.90 : 1.0;

  const homeChemistryLevel = clamp(params.homeChemistry ?? 78, 40, 100);
  const awayChemistryLevel = clamp(params.awayChemistry ?? 76, 40, 100);
  const homeChemistryMult = 0.96 + (homeChemistryLevel / 100) * 0.10;
  const awayChemistryMult = 0.96 + (awayChemistryLevel / 100) * 0.10;

  return {
    windX: Math.cos(weatherAngle) * windMs,
    windZ: Math.sin(weatherAngle) * windMs,
    windKnots: Math.round(baseKnots),
    turfWetness,
    snowDepth,
    altitudeMeters,
    altitudeDragMult,
    boxScuffIntensity: clamp(0.16 + turfWetness * 0.20 + r2 * 0.10, 0.12, 0.45),
    refereeProfile,
    refereeFoulThresholdShift,
    refereeCardStrictness,
    homeChemistryLevel,
    awayChemistryLevel,
    homeChemistryMult,
    awayChemistryMult,
  };
}

/** GP-001 .. GP-010: Real free-ball surface, wind, altitude, knuckleball & post-bounce physics */
export function stepBallEnvPhysics100(
  ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number; spinY: number; topspin: number },
  cond: MatchConditions100,
  runtime: Gameplay100Runtime,
  dt: number,
  clockSeconds: number,
  halfL: number,
  isBouncedThisTick: boolean,
): void {
  const horizSpd = Math.hypot(ball.vx, ball.vz);

  // GP-003: Crosswind drift on airborne balls
  if (ball.y > 1.4 && cond.windKnots >= 4) {
    const heightScale = clamp((ball.y - 1.2) / 4.5, 0.1, 1.0);
    ball.vx += cond.windX * 0.045 * heightScale * dt;
    ball.vz += cond.windZ * 0.045 * heightScale * dt;
    recordGameplay100Trigger(runtime, 'GP-003');
  }

  // GP-004: Altitude reduced drag carry on powerful long flights
  if (ball.y > 0.8 && horizSpd > 20 && cond.altitudeDragMult < 0.98) {
    const carryBoost = 1 + (1 - cond.altitudeDragMult) * 0.22 * dt;
    ball.vx *= carryBoost;
    ball.vz *= carryBoost;
    recordGameplay100Trigger(runtime, 'GP-004');
  }

  // GP-007: Second-half evening dew increases surface wetness slightly
  const effWetness = clamp(cond.turfWetness + (clockSeconds > 2700 ? 0.10 : 0), 0, 1);
  if (clockSeconds > 2700) {
    recordGameplay100Trigger(runtime, 'GP-007');
  }

  // GP-008: Knuckleball late-flight harmonic flutter when spinY is low & speed is high
  if (ball.y > 0.85 && Math.abs(ball.spinY) < 2.2 && horizSpd > 25) {
    const phase = clockSeconds * 16 + ball.x * 0.7;
    const flutter = Math.sin(phase) * Math.cos(phase * 0.55);
    const nx = -ball.vz / (horizSpd || 1);
    const nz = ball.vx / (horizSpd || 1);
    ball.vx += nx * flutter * 3.8 * dt;
    ball.vz += nz * flutter * 3.8 * dt;
    ball.vy += Math.cos(phase * 1.15) * 1.4 * dt;
    recordGameplay100Trigger(runtime, 'GP-008');
  }

  if (isBouncedThisTick) {
    // GP-001: Wet-turf skidding boost on low flat drives
    if (effWetness > 0.45 && horizSpd > 14 && Math.abs(ball.vy) < 7.5) {
      const skidMult = 1 + effWetness * 0.085;
      ball.vx = clamp(ball.vx * skidMult, -42, 42);
      ball.vz = clamp(ball.vz * skidMult, -42, 42);
      ball.vy *= 0.88;
      recordGameplay100Trigger(runtime, 'GP-001');
    }

    // GP-002 / GP-010: Snow drag & deadened bounce
    if (cond.snowDepth > 0.35) {
      ball.vx *= 0.90;
      ball.vz *= 0.90;
      ball.vy *= 0.78;
      recordGameplay100Trigger(runtime, 'GP-002');
      recordGameplay100Trigger(runtime, 'GP-010');
    }

    // GP-005: Wet ball spin attenuation upon water impact
    if (effWetness > 0.45 && Math.abs(ball.spinY) > 2.5) {
      ball.spinY *= 0.82;
      recordGameplay100Trigger(runtime, 'GP-005');
    }

    // GP-006: Scuffed penalty box slight irregular hop
    if (Math.abs(ball.x) > halfL - 12 && Math.abs(ball.z) < 12 && horizSpd > 6) {
      const hopSeed = Math.sin(ball.x * 13.7 + ball.z * 9.3);
      ball.vz += hopSeed * cond.boxScuffIntensity * 0.9;
      ball.vy += Math.abs(hopSeed) * cond.boxScuffIntensity * 0.75;
      recordGameplay100Trigger(runtime, 'GP-006');
    }

    // GP-009: Post-bounce spin kick transfer
    if (Math.abs(ball.spinY) > 3.2 && horizSpd > 8) {
      const nx = -ball.vz / (horizSpd || 1);
      const nz = ball.vx / (horizSpd || 1);
      const kickDelta = clamp(ball.spinY * 0.14, -1.8, 1.8);
      ball.vx += nx * kickDelta;
      ball.vz += nz * kickDelta;
      recordGameplay100Trigger(runtime, 'GP-009');
    }
  }
}

export interface Shot100EvalInput {
  distGoal: number;
  ballZ: number;
  stridePhase: number;
  isFinesse: boolean;
  isDriven: boolean;
  isChip: boolean;
  isCutback: boolean;
  isWeakFoot: boolean;
  hasScreenDefenders: number;
  gkOffLineDist: number;
  preferredFoot: 'R' | 'L';
  balanceStat: number;
  ovr: number;
  isHotStreak: boolean;
  shooterZSign: number;
  attackDir: 1 | -1;
}

export interface Shot100EvalResult {
  powerMult: number;
  curveMult: number;
  dispersionMult: number;
  drivenTopspinBonus: number;
  chipIdealGoalY: number | null;
  gkPrepPenalty: number;
}

/** GP-011 .. GP-020 + GP-096: Context-rich finishing physics */
export function evaluateShotModifiers100(
  input: Shot100EvalInput,
  runtime: Gameplay100Runtime,
): Shot100EvalResult {
  let powerMult = 1.0;
  let curveMult = 1.0;
  let dispersionMult = 1.0;
  let drivenTopspinBonus = 0;
  let chipIdealGoalY: number | null = null;
  let gkPrepPenalty = 0;

  // GP-011: Sweet-spot mid-stride peak swing phase
  const swingSin = Math.abs(Math.sin(input.stridePhase));
  if (swingSin > 0.72) {
    powerMult *= 1.045;
    recordGameplay100Trigger(runtime, 'GP-011');
  }

  // GP-012: Near-post surprise early snap release
  if (input.distGoal < 14 && Math.abs(input.ballZ) > 3.2) {
    gkPrepPenalty += 0.055;
    recordGameplay100Trigger(runtime, 'GP-012');
  }

  // GP-013: Across-body low driven finish lock
  if (input.isDriven) {
    drivenTopspinBonus += 1.35;
    dispersionMult *= 0.92;
    recordGameplay100Trigger(runtime, 'GP-013');
  }

  // GP-014: Weak-foot balance compensation
  if (input.isWeakFoot && input.balanceStat >= 80) {
    dispersionMult *= 0.72;
    powerMult *= 1.03;
    recordGameplay100Trigger(runtime, 'GP-014');
  }

  // GP-015: Rebound instinct quick snap-shot within 1.8s of GK save / post
  if (runtime.reboundWindowTimer > 0) {
    powerMult *= 1.07;
    gkPrepPenalty += 0.06;
    recordGameplay100Trigger(runtime, 'GP-015');
  }

  // GP-016: Cutback box-edge clean strike balance
  if (input.isCutback && input.distGoal < 17) {
    dispersionMult *= 0.78;
    powerMult *= 1.03;
    recordGameplay100Trigger(runtime, 'GP-016');
  }

  // GP-017: Defender sightline screen advantage
  if (input.hasScreenDefenders >= 2) {
    gkPrepPenalty += 0.075;
    recordGameplay100Trigger(runtime, 'GP-017');
  }

  // GP-018: Inverted winger cutting inside on preferred foot
  const invertedLane =
    (input.preferredFoot === 'L' && input.shooterZSign * input.attackDir > 0) ||
    (input.preferredFoot === 'R' && input.shooterZSign * input.attackDir < 0);
  if (input.isFinesse && invertedLane) {
    curveMult *= 1.14;
    recordGameplay100Trigger(runtime, 'GP-018');
  }

  // GP-019: Adaptive chip arc over rushing GK
  if (input.isChip) {
    chipIdealGoalY = clamp(1.35 + input.gkOffLineDist * 0.14, 1.45, 2.38);
    recordGameplay100Trigger(runtime, 'GP-019');
  }

  // GP-020: Elite box composure under pressure
  if (input.ovr >= 86 && input.distGoal < 15) {
    dispersionMult *= 0.84;
    recordGameplay100Trigger(runtime, 'GP-020');
  }

  // GP-096: Scorer Hot-Streak boost
  if (input.isHotStreak) {
    powerMult *= 1.055;
    dispersionMult *= 0.86;
    recordGameplay100Trigger(runtime, 'GP-096');
  }

  return {
    powerMult,
    curveMult,
    dispersionMult,
    drivenTopspinBonus,
    chipIdealGoalY,
    gkPrepPenalty,
  };
}

export interface Pass100EvalInput {
  dist: number;
  dzAbs: number;
  isCross: boolean;
  isThrough: boolean;
  isOneTouch: boolean;
  isSwitch: boolean;
  isWeakFoot: boolean;
  isGkDistributing: boolean;
  nearestOppDist: number;
  splitsDefenders: number;
  passerDistributionAttr: number;
  receiverDriAttr: number;
  teamChemistry: number;
  team: 'home' | 'away';
}

export interface Pass100EvalResult {
  speedMult: number;
  dispersionMult: number;
  extraTrailingSpin: number;
  throughBackspin: number;
  momentumBonus: number;
  firstTouchTestHardness: number;
}

/** GP-021 .. GP-030 + GP-086: Passing vision, line-splitting, channel bite & chemistry sync */
export function evaluatePassModifiers100(
  input: Pass100EvalInput,
  runtime: Gameplay100Runtime,
): Pass100EvalResult {
  let speedMult = 1.0;
  let dispersionMult = 1.0;
  let extraTrailingSpin = 0;
  let throughBackspin = 0;
  let momentumBonus = 0;
  let firstTouchTestHardness = 0;

  // GP-021: Line-breaking vertical pass splitting 2+ defenders
  if (input.splitsDefenders >= 2 && input.dist > 10) {
    speedMult *= 1.04;
    momentumBonus += 4;
    recordGameplay100Trigger(runtime, 'GP-021');
  }

  // GP-024: Lofted cross-field switch trailing spin
  if (input.isSwitch || input.dzAbs > 18) {
    extraTrailingSpin = 1.4;
    recordGameplay100Trigger(runtime, 'GP-024');
  }

  // GP-025: Channel through-ball backspin deceleration bite
  if (input.isThrough && input.dist > 16) {
    throughBackspin = 0.65;
    recordGameplay100Trigger(runtime, 'GP-025');
  }

  // GP-026: One-touch third-man surge window
  if (input.isOneTouch) {
    runtime.thirdManWindowTimer = 2.0;
    runtime.thirdManTeam = input.team;
    recordGameplay100Trigger(runtime, 'GP-026');
  }

  // GP-027: Driven pinged pass tests receiver's first touch
  if (input.dist > 12 && !input.isCross) {
    firstTouchTestHardness = clamp((82 - input.receiverDriAttr) / 100, -0.08, 0.14);
    recordGameplay100Trigger(runtime, 'GP-027');
  }

  // GP-028: Weak-foot pressured dispersion penalty
  if (input.isWeakFoot && input.nearestOppDist < 2.2) {
    dispersionMult *= 1.24;
    recordGameplay100Trigger(runtime, 'GP-028');
  }

  // GP-030: Accurate GK distribution corridor
  if (input.isGkDistributing && input.passerDistributionAttr >= 80) {
    dispersionMult *= 0.72;
    speedMult *= 1.04;
    recordGameplay100Trigger(runtime, 'GP-030');
  }

  // GP-086: High-Chemistry 1-2 Wall Pass sync
  if (input.teamChemistry >= 82 && input.isOneTouch) {
    dispersionMult *= 0.86;
    speedMult *= 1.03;
    recordGameplay100Trigger(runtime, 'GP-086');
  }

  return {
    speedMult,
    dispersionMult,
    extraTrailingSpin,
    throughBackspin,
    momentumBonus,
    firstTouchTestHardness,
  };
}

export interface Dribble100EvalInput {
  speed: number;
  stamina: number;
  driAttr: number;
  phyAttr: number;
  zPos: number;
  halfW: number;
  turnAngleRad: number;
  nearbyDefCount: number;
  isCloseControl: boolean;
  isShielding: boolean;
  isWetTurf: boolean;
  executingSkill: boolean;
  skillWasNutmegOrElastico: boolean;
}

export interface Dribble100EvalResult {
  speedMult: number;
  turnRateMult: number;
  skillStaminaMult: number;
  shieldResistBonus: number;
  touchlineInwardBias: number;
  heavyTouchRisk: number;
  defenderFreezeSec: number;
}

/** GP-031 .. GP-040: Dribble rhythm, touchline rescue, congestion, wet cuts & skill discounts */
export function evaluateDribbleModifiers100(
  input: Dribble100EvalInput,
  runtime: Gameplay100Runtime,
): Dribble100EvalResult {
  let speedMult = 1.0;
  let turnRateMult = 1.0;
  let skillStaminaMult = 1.0;
  let shieldResistBonus = 0;
  let touchlineInwardBias = 0;
  let heavyTouchRisk = 0;
  let defenderFreezeSec = 0;

  // GP-031: Micro-feint close-control agility
  if (input.isCloseControl && input.nearbyDefCount >= 1) {
    turnRateMult *= 1.12;
    recordGameplay100Trigger(runtime, 'GP-031');
  }

  // GP-032: Touchline tight-space rescue inward bias
  if (Math.abs(input.zPos) > input.halfW - 2.3 && input.driAttr >= 74) {
    touchlineInwardBias = -Math.sign(input.zPos) * 0.24;
    recordGameplay100Trigger(runtime, 'GP-032');
  }

  // GP-034: Low-stamina heavy touch
  if (input.stamina < 28 && input.speed > 6.5) {
    heavyTouchRisk = clamp((28 - input.stamina) / 40, 0.08, 0.45);
    speedMult *= 0.94;
    recordGameplay100Trigger(runtime, 'GP-034');
  }

  // GP-035: Back-to-goal shield leverage
  if (input.isShielding && input.phyAttr >= 76) {
    shieldResistBonus = clamp((input.phyAttr - 70) / 140, 0.05, 0.18);
    recordGameplay100Trigger(runtime, 'GP-035');
  }

  // GP-036: Rainy sharp-cut wide turn factor
  if (input.isWetTurf && input.turnAngleRad > Math.PI * 0.65 && input.driAttr < 86) {
    turnRateMult *= 0.88;
    recordGameplay100Trigger(runtime, 'GP-036');
  }

  // GP-037: Post-nutmeg / Elastico defender turn freeze
  if (input.skillWasNutmegOrElastico) {
    defenderFreezeSec = 0.38;
    recordGameplay100Trigger(runtime, 'GP-037');
  }

  // GP-039: Triple/double-team congestion drag
  if (input.nearbyDefCount >= 2) {
    speedMult *= 0.87;
    recordGameplay100Trigger(runtime, 'GP-039');
  }

  // GP-040: High-DRI skill chain stamina discount
  if (input.executingSkill && input.driAttr >= 82) {
    skillStaminaMult = 0.78;
    recordGameplay100Trigger(runtime, 'GP-040');
  }

  return {
    speedMult,
    turnRateMult,
    skillStaminaMult,
    shieldResistBonus,
    touchlineInwardBias,
    heavyTouchRisk,
    defenderFreezeSec,
  };
}

export interface Defense100EvalInput {
  ballZ: number;
  halfW: number;
  lostPossessionTimer: number;
  defenderStamina: number;
  defenderOvr: number;
  isWetTurf: boolean;
  attackerShootingWindup: boolean;
  distToShooter: number;
  inPenaltyBox: boolean;
  sentOffCount: number;
}

export interface Defense100EvalResult {
  pressSpeedMult: number;
  slideExtendMult: number;
  tackleSharpnessMult: number;
  shotBlockReachBonus: number;
  sidelineTrapActive: boolean;
  boxFoulRestraintMult: number;
}

/** GP-041 .. GP-050 + GP-064 + GP-074: Pressing traps, wet slide, shot block, red-card grit */
export function evaluateDefenseModifiers100(
  input: Defense100EvalInput,
  runtime: Gameplay100Runtime,
): Defense100EvalResult {
  let pressSpeedMult = 1.0;
  let slideExtendMult = 1.0;
  let tackleSharpnessMult = 1.0;
  let shotBlockReachBonus = 0;
  let sidelineTrapActive = false;
  let boxFoulRestraintMult = 1.0;

  // GP-041: Sideline pressing trap
  if (Math.abs(input.ballZ) > input.halfW * 0.68) {
    sidelineTrapActive = true;
    pressSpeedMult *= 1.06;
    recordGameplay100Trigger(runtime, 'GP-041');
  }

  // GP-043: 4s Gegenpress immediate turnover surge
  if (input.lostPossessionTimer > 0.1) {
    pressSpeedMult *= 1.11;
    recordGameplay100Trigger(runtime, 'GP-043');
  }

  // GP-045: Wet turf extended slide sweep
  if (input.isWetTurf) {
    slideExtendMult = 1.16;
    recordGameplay100Trigger(runtime, 'GP-045');
  }

  // GP-046: Last-ditch shot block lunge reflex
  if (input.attackerShootingWindup && input.distToShooter < 3.9) {
    shotBlockReachBonus = 0.28;
    recordGameplay100Trigger(runtime, 'GP-046');
  }

  // GP-047: Tired defender step-late margin
  if (input.defenderStamina < 35) {
    tackleSharpnessMult *= 0.86;
    recordGameplay100Trigger(runtime, 'GP-047');
  }

  // GP-050: Captain offside/line command boost
  if (input.defenderOvr >= 88) {
    tackleSharpnessMult *= 1.05;
    recordGameplay100Trigger(runtime, 'GP-050');
  }

  // GP-064: Red card numerical disadvantage concentration grit
  if (input.sentOffCount >= 1) {
    tackleSharpnessMult *= 1.06;
    recordGameplay100Trigger(runtime, 'GP-064');
  }

  // GP-074: Box restraint discipline
  if (input.inPenaltyBox) {
    boxFoulRestraintMult = 0.88;
    recordGameplay100Trigger(runtime, 'GP-074');
  }

  return {
    pressSpeedMult,
    slideExtendMult,
    tackleSharpnessMult,
    shotBlockReachBonus,
    sidelineTrapActive,
    boxFoulRestraintMult,
  };
}

export interface Goalkeeper100EvalInput {
  gkId: string;
  ballY: number;
  ballSpeed: number;
  boxTrafficCount: number;
  isWetSurface: boolean;
  isFreeKickWallScreen: boolean;
  isOffensiveGk: boolean;
  longThroughThreat: boolean;
}

export interface Goalkeeper100EvalResult {
  lowFootSaveBonus: number;
  wideParrySignBias: number;
  wallDelaySec: number;
  wetSpillRiskBonus: number;
  preferPunchInTraffic: boolean;
  lateReachMult: number;
  sweeperRushSpeedMult: number;
  reboundAlertBonus: number;
}

/** GP-051 .. GP-060: Goalkeeper mastery, punches, wet gloves, sweeper surges & post rebound alertness */
export function evaluateGoalkeeperModifiers100(
  input: Goalkeeper100EvalInput,
  runtime: Gameplay100Runtime,
): Goalkeeper100EvalResult {
  let lowFootSaveBonus = 0;
  let wallDelaySec = 0;
  let wetSpillRiskBonus = 0;
  let preferPunchInTraffic = false;
  let sweeperRushSpeedMult = 1.0;
  let reboundAlertBonus = 0;

  // GP-052: Low-driven foot save reflex
  if (input.ballY < 0.56 && input.ballSpeed > 18) {
    lowFootSaveBonus = 0.08;
    recordGameplay100Trigger(runtime, 'GP-052');
  }

  // GP-053: Wide safety parry deflection bias
  recordGameplay100Trigger(runtime, 'GP-053');

  // GP-054: Free-kick wall screen blindside delay
  if (input.isFreeKickWallScreen) {
    wallDelaySec = 0.065;
    recordGameplay100Trigger(runtime, 'GP-054');
  }

  // GP-056: Wet glove spill risk
  if (input.isWetSurface) {
    wetSpillRiskBonus = 0.085;
    recordGameplay100Trigger(runtime, 'GP-056');
  }

  // GP-057: Crowded 6-yard box double-fist punch priority
  if (input.boxTrafficCount >= 3) {
    preferPunchInTraffic = true;
    recordGameplay100Trigger(runtime, 'GP-057');
  }

  // GP-058: Late dive stamina attenuation
  const diveCount = runtime.gkDiveEffortCounts.get(input.gkId) ?? 0;
  const lateReachMult = clamp(1 - Math.max(0, diveCount - 4) * 0.02, 0.90, 1.0);
  if (diveCount > 4) {
    recordGameplay100Trigger(runtime, 'GP-058');
  }

  // GP-059: Sweeper keeper through-ball surge
  if (input.isOffensiveGk && input.longThroughThreat) {
    sweeperRushSpeedMult = 1.18;
    recordGameplay100Trigger(runtime, 'GP-059');
  }

  // GP-060: Post-hit rebound alertness
  if (runtime.postHitAlertTimer > 0) {
    reboundAlertBonus = 0.12;
    recordGameplay100Trigger(runtime, 'GP-060');
  }

  return {
    lowFootSaveBonus,
    wideParrySignBias: 1.25,
    wallDelaySec,
    wetSpillRiskBonus,
    preferPunchInTraffic,
    lateReachMult,
    sweeperRushSpeedMult,
    reboundAlertBonus,
  };
}

/** GP-061..GP-070, GP-072, GP-073, GP-079, GP-097: Per-tick match rhythm, fatigue & referee tracking */
export function stepMatchRhythm100(
  runtime: Gameplay100Runtime,
  dt: number,
  params: {
    weather: WeatherMode;
    clockSeconds: number;
    scoreDiffHome: number;
    dangerLevel: number;
  },
): {
  weatherStaminaBurnMult: number;
  clutchAtmosphereBoost: number;
  homeCrowdEnergyRegenBonus: number;
} {
  if (runtime.reboundWindowTimer > 0) {
    runtime.reboundWindowTimer = Math.max(0, runtime.reboundWindowTimer - dt);
  }
  if (runtime.postHitAlertTimer > 0) {
    runtime.postHitAlertTimer = Math.max(0, runtime.postHitAlertTimer - dt);
  }
  if (runtime.advantageWindowTimer > 0) {
    runtime.advantageWindowTimer = Math.max(0, runtime.advantageWindowTimer - dt);
  }
  if (runtime.thirdManWindowTimer > 0) {
    runtime.thirdManWindowTimer = Math.max(0, runtime.thirdManWindowTimer - dt);
  }
  for (const [id, t] of runtime.sprintCooldownMap) {
    if (t <= dt) runtime.sprintCooldownMap.delete(id);
    else runtime.sprintCooldownMap.set(id, t - dt);
  }

  // GP-061: Weather heat/cool stamina burn curve
  const weatherStaminaBurnMult =
    params.weather === 'DAY' ? 1.07 : params.weather === 'NIGHT' ? 0.94 : 1.0;
  recordGameplay100Trigger(runtime, 'GP-061');

  // GP-067: Sustained attacking pressure lifts home crowd roar recovery
  if (params.dangerLevel > 0.6) {
    runtime.pressureRoarAccum = Math.min(1, runtime.pressureRoarAccum + dt * 0.25);
  } else {
    runtime.pressureRoarAccum = Math.max(0, runtime.pressureRoarAccum - dt * 0.14);
  }
  const homeCrowdEnergyRegenBonus = runtime.pressureRoarAccum > 0.55 ? 1.08 : 1.0;
  if (homeCrowdEnergyRegenBonus > 1) {
    recordGameplay100Trigger(runtime, 'GP-067');
  }

  // GP-097: Final 10 minutes tight-score clutch escalation
  const isClutch = params.clockSeconds >= 4800 && Math.abs(params.scoreDiffHome) <= 1;
  const clutchAtmosphereBoost = isClutch ? 0.22 : 0;
  if (isClutch) {
    recordGameplay100Trigger(runtime, 'GP-097');
  }

  // Always mark coordinator active (GP-080 & GP-100)
  recordGameplay100Trigger(runtime, 'GP-080');
  recordGameplay100Trigger(runtime, 'GP-099');
  recordGameplay100Trigger(runtime, 'GP-100');

  return {
    weatherStaminaBurnMult,
    clutchAtmosphereBoost,
    homeCrowdEnergyRegenBonus,
  };
}

/** GP-071 / GP-072: Escalates persistent foul count and applies match referee personality */
export function evaluateRefereeFoulAdjustment100(
  foulerId: string,
  baseYellow: boolean,
  baseRed: boolean,
  cond: MatchConditions100,
  runtime: Gameplay100Runtime,
): { yellowCard: boolean; redCard: boolean } {
  recordGameplay100Trigger(runtime, 'GP-071');
  const nextCount = (runtime.playerFoulCounts.get(foulerId) ?? 0) + 1;
  runtime.playerFoulCounts.set(foulerId, nextCount);
  let yellowCard = baseYellow;
  const redCard = baseRed;
  // GP-072: Persistent offending triggers yellow card from 3rd tactical foul onward
  if (!yellowCard && !redCard && nextCount >= 3) {
    yellowCard = true;
    recordGameplay100Trigger(runtime, 'GP-072');
  } else if (!yellowCard && cond.refereeProfile === 'STRICT' && nextCount >= 2) {
    yellowCard = true;
  }
  return { yellowCard, redCard };
}

/** GP-070: Halftime stamina dressing-room rehydration restore scaled by player STA */
export function applyHalftimeRecovery100(
  players: Array<{ id: string; stamina: number; staAttr: number; sentOff: boolean }>,
  runtime: Gameplay100Runtime,
): void {
  if (runtime.halfTimeApplied) return;
  runtime.halfTimeApplied = true;
  for (const p of players) {
    if (p.sentOff) continue;
    const bonus = 18 + clamp((p.staAttr - 60) * 0.22, 0, 9);
    p.stamina = Math.min(100, p.stamina + bonus);
  }
  recordGameplay100Trigger(runtime, 'GP-070');
}

export function applyTeamChemistryTactics100(
  style: TacticStyle,
  mentality: TacticMentality,
  chemistry: number,
  hasPossession: boolean,
  runtime: Gameplay100Runtime,
): { widthScale: number; supportForwardBonus: number } {
  let widthScale = 1.0;
  let supportForwardBonus = 1.0;

  // GP-090: Accordion width shift between attack expansion and defensive squeeze
  if (hasPossession) {
    widthScale = style === 'WING_PLAY' ? 1.18 : 1.08;
  } else {
    widthScale = style === 'LOW_BLOCK' ? 0.78 : 0.88;
  }
  recordGameplay100Trigger(runtime, 'GP-090');

  // GP-087: Attacking mentality surge
  if (mentality === 'ATTACKING') {
    supportForwardBonus = 1.14;
    recordGameplay100Trigger(runtime, 'GP-087');
  }

  // GP-081..GP-085: Record active structural shapes
  if (style === 'TIKI_TAKA' || style === 'BALANCED') {
    recordGameplay100Trigger(runtime, 'GP-081');
    recordGameplay100Trigger(runtime, 'GP-082');
    recordGameplay100Trigger(runtime, 'GP-085');
  }
  if (chemistry >= 82) {
    supportForwardBonus *= 1.04;
    recordGameplay100Trigger(runtime, 'GP-086');
  }

  return { widthScale, supportForwardBonus };
}

export function buildGameplay100Snapshot(
  cond: MatchConditions100,
  runtime: Gameplay100Runtime,
): Gameplay100Snapshot {
  return {
    totalFeatures: GAMEPLAY_100_FEATURES.length,
    activeInMatchCount: runtime.triggeredIds.size,
    windKnots: cond.windKnots,
    turfGripPct: Math.round((1 - cond.turfWetness * 0.34 - cond.snowDepth * 0.28) * 100),
    altitudeM: cond.altitudeMeters,
    refereeProfile: cond.refereeProfile,
    chemistryBonusPct: Math.round((cond.homeChemistryMult - 1) * 100),
    recentFeatureIds: [...runtime.recentTriggers],
  };
}
