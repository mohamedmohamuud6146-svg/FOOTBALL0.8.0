# مكتبة حركات لاعبي كرة القدم 3D (Three.js + React + TypeScript)

حزمة 3D متكاملة تضم **5 مراكز** (حارس مرمى، مدافع، وسط، جناح، مهاجم) و**28 حركة واقعية ثلاثية الأبعاد** مع ملعب 3D وإضاءة PBR وكرة ومرمى بشبكة تفاعلية.

## التثبيت في Google AI Studio أو أي مشروع React / Vite

1. ثبّت مكتبة Three.js:
```bash
npm install three @types/three lucide-react
```

2. انسخ مجلدات `src/engine/` و `src/engine3d/` و `src/components/PlayerViewport3D.tsx` إلى مجلد `src/` في مشروعك.

3. استخدم `<PlayerViewport3D />` كما هو موضح في `src/App.tsx`.

## ملفات GLB المرفقة
يحتوي ملف `.glb` المصدّر على المجسم 3D الكامل للاعب والكرة مع `THREE.AnimationClip` الجاهزة للاستخدام في Blender و Unity و Unreal Engine و Three.js `GLTFLoader`.
