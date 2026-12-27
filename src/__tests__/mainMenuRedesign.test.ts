import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_CUSTOM_CLUB,
  computeUserProgression,
  normalizeCustomClub,
  resolveActiveHomeKit,
} from '../data/clubIdentity';
import { HOME_KIT, getPlayerById } from '../data/players';
import { menuAudio } from '../game/menuAudio';
import { buildPlayerRig } from '../game/models';
import { createContactShadowTexture } from '../game/textures';
import { createDefaultSave, loadSave, upsertCustomClubInSave } from '../utils/storage';

describe('Main Menu Redesign & Club Kit Customization', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
      setInterval: vi.fn(() => 1),
      clearInterval: vi.fn(),
    });
  });

  it('computes player profile level, XP progress, and rank tiers accurately', () => {
    const baseSave = createDefaultSave();
    const lv1 = computeUserProgression(baseSave);
    expect(lv1.level).toBe(1);
    expect(lv1.xp).toBe(Math.max(0, baseSave.ownedPlayerIds.length - 11) * 40);
    expect(lv1.rankEn).toBe('Academy Captain');

    const veteranSave = {
      ...baseSave,
      matchesPlayed: 80,
      wins: 55,
      goalsScored: 160,
      cup: { ...baseSave.cup, titles: 4 },
      ownedPlayerIds: [...baseSave.ownedPlayerIds, 'p_extra_1', 'p_extra_2'],
    };
    const vet = computeUserProgression(veteranSave);
    expect(vet.level).toBeGreaterThanOrEqual(35);
    expect(vet.rankEn).toBe('World Legend');
    expect(vet.progressPct).toBeGreaterThanOrEqual(0);
    expect(vet.progressPct).toBeLessThan(100);
  });

  it('normalizes custom club inputs safely against invalid hex and overly long tags', () => {
    const normalized = normalizeCustomClub({
      clubName: '  Atlas Champions FC Extra Long Name Exceeding Limit ',
      clubNameAr: '   نادي أبطال الأطلس   ',
      shortName: 'atlas9',
      primaryColor: 'not-a-hex',
      secondaryColor: '#d4af37',
      crestShape: 'CROWN',
    });

    expect(normalized.clubName.length).toBeLessThanOrEqual(32);
    expect(normalized.clubNameAr).toBe('نادي أبطال الأطلس');
    expect(normalized.shortName).toBe('ATLA');
    expect(normalized.primaryColor).toBe(DEFAULT_CUSTOM_CLUB.primaryColor);
    expect(normalized.secondaryColor).toBe('#d4af37');
    expect(normalized.crestShape).toBe('CROWN');
  });

  it('persists customClub via upsertCustomClubInSave and resolves active home kit properly', () => {
    const initial = createDefaultSave();
    expect(resolveActiveHomeKit(initial)).toEqual(HOME_KIT);

    const next = upsertCustomClubInSave(initial, {
      ...DEFAULT_CUSTOM_CLUB,
      clubName: 'Cairo Royals',
      clubNameAr: 'ملكي القاهرة',
      shortName: 'CRY',
      primaryColor: '#991b1b',
      secondaryColor: '#fbbf24',
      shortsColor: '#7f1d1d',
      socksColor: '#991b1b',
      gkPrimaryColor: '#0ea5e9',
      accentColor: '#fbbf24',
      crestShape: 'STAR',
    });

    const reloaded = loadSave();
    expect(reloaded.customClub?.shortName).toBe('CRY');
    expect(reloaded.customClub?.crestShape).toBe('STAR');

    const kitCustom = resolveActiveHomeKit({
      ...next,
      settings: { ...next.settings, homeUseClubSquad: false },
    });
    expect(kitCustom.primary).toBe('#991b1b');
    expect(kitCustom.shortName).toBe('CRY');

    const kitClubOverride = resolveActiveHomeKit({
      ...next,
      settings: { ...next.settings, homeUseClubSquad: true, homeTeamId: 'team_real_madrid' },
    });
    expect(kitClubOverride.shortName).not.toBe('CRY');
  });

  it('menuAudio never auto-plays or allocates audio context when sound is disabled or volume is zero', () => {
    const ctorSpy = vi.fn();
    vi.stubGlobal('window', {
      AudioContext: ctorSpy,
      setInterval: vi.fn(() => 1),
      clearInterval: vi.fn(),
    });

    menuAudio.dispose();
    menuAudio.configure(false, 0.8, true);
    menuAudio.unlockFromGesture();
    menuAudio.playClick();
    menuAudio.playTransition();
    expect(ctorSpy).not.toHaveBeenCalled();

    menuAudio.configure(true, 0, true);
    menuAudio.unlockFromGesture();
    expect(ctorSpy).not.toHaveBeenCalled();
  });

  it('builds a realistic human hero footballer rig with active custom kit colors', () => {
    const createCanvasMock = () => {
      const ctx = {
        fillStyle: '#000',
        strokeStyle: '#000',
        lineWidth: 1,
        font: '12px sans-serif',
        textAlign: 'center',
        textBaseline: 'middle',
        globalAlpha: 1,
        fillRect: vi.fn(),
        strokeRect: vi.fn(),
        clearRect: vi.fn(),
        beginPath: vi.fn(),
        closePath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        arc: vi.fn(),
        roundRect: vi.fn(),
        ellipse: vi.fn(),
        quadraticCurveTo: vi.fn(),
        bezierCurveTo: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(),
        fillText: vi.fn(),
        strokeText: vi.fn(),
        measureText: vi.fn(() => ({ width: 20 })),
        createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
        createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
        save: vi.fn(),
        restore: vi.fn(),
        translate: vi.fn(),
        rotate: vi.fn(),
        scale: vi.fn(),
        getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(16) })),
        putImageData: vi.fn(),
      };
      return {
        width: 256,
        height: 256,
        getContext: vi.fn(() => ctx),
      };
    };

    vi.stubGlobal('document', {
      createElement: vi.fn((tag: string) =>
        tag === 'img'
          ? { addEventListener: vi.fn(), removeEventListener: vi.fn(), style: {} }
          : createCanvasMock(),
      ),
      createElementNS: vi.fn((_ns: string, tag: string) =>
        tag === 'canvas'
          ? createCanvasMock()
          : { addEventListener: vi.fn(), removeEventListener: vi.fn(), style: {} },
      ),
    });

    vi.stubGlobal(
      'Image',
      class {
        crossOrigin = '';
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        src = '';
      },
    );

    const save = upsertCustomClubInSave(createDefaultSave(), {
      ...DEFAULT_CUSTOM_CLUB,
      primaryColor: '#0f172a',
      secondaryColor: '#10b981',
      crestShape: 'HEX',
    });
    const kit = resolveActiveHomeKit(save);
    const star = getPlayerById(save.lineup11Ids[9] ?? save.lineup11Ids[0]);
    const shadowTex = createContactShadowTexture();
    const rig = buildPlayerRig(star, kit, false, true, shadowTex, 2);

    expect(rig.root).toBeDefined();
    expect(rig.jerseyHem).toBeDefined();
    expect(rig.leftEye).toBeDefined();
    expect(rig.rightEye).toBeDefined();
    expect(rig.totalHeightScale).toBeGreaterThan(0.8);
  });

  it('MainMenu does not advertise unimplemented 5v5 mode or cartoon menu character labels', () => {
    const mainMenuSrc = readFileSync(resolve(process.cwd(), 'src/components/MainMenu.tsx'), 'utf8');
    const renderedMarkup = mainMenuSrc.replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
    expect(renderedMarkup).not.toMatch(/\b5v5\b/i);
    expect(renderedMarkup).not.toMatch(/5 ضد 5/);
    expect(mainMenuSrc).toContain('CARTOON FOOTBALL');
    expect(mainMenuSrc).toContain('MenuStadiumStage3D');
    expect(mainMenuSrc).toContain('PLAY');
    expect(mainMenuSrc).toContain('MY_TEAM');
    expect(mainMenuSrc).toContain('CAREER');
    expect(mainMenuSrc).toContain('TRAINING');
    expect(mainMenuSrc).toContain('ONLINE');
    expect(mainMenuSrc).toContain('FRIEND_MATCH');
    expect(mainMenuSrc).toContain('STORE');
    expect(mainMenuSrc).toContain('SETTINGS');
  });
});
