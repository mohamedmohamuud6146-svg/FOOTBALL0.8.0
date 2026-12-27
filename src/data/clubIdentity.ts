import { HOME_KIT } from './players';
import { getTeamById, teamToKit } from './teams';
import type { ClubCrestShape, CustomClubIdentity, SaveData, TeamKit } from '../types/game';

export const DEFAULT_CUSTOM_CLUB: CustomClubIdentity = {
  clubName: HOME_KIT.name,
  clubNameAr: HOME_KIT.nameAr,
  shortName: HOME_KIT.shortName,
  primaryColor: HOME_KIT.primary,
  secondaryColor: HOME_KIT.secondary,
  shortsColor: HOME_KIT.shorts,
  socksColor: HOME_KIT.socks,
  gkPrimaryColor: HOME_KIT.gkPrimary,
  accentColor: HOME_KIT.accent,
  crestShape: 'SHIELD',
};

const VALID_CRESTS: readonly ClubCrestShape[] = ['SHIELD', 'CROWN', 'STAR', 'HEX'];

export function normalizeCustomClub(input?: Partial<CustomClubIdentity> | null): CustomClubIdentity {
  const safeHex = (v: unknown, fb: string) =>
    typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fb;
  const safeText = (v: unknown, fb: string, maxLen: number) => {
    if (typeof v !== 'string') return fb;
    const t = v.trim().slice(0, maxLen);
    return t.length > 0 ? t : fb;
  };
  const crestShape =
    input?.crestShape && VALID_CRESTS.includes(input.crestShape)
      ? input.crestShape
      : DEFAULT_CUSTOM_CLUB.crestShape;

  return {
    clubName: safeText(input?.clubName, DEFAULT_CUSTOM_CLUB.clubName, 32),
    clubNameAr: safeText(input?.clubNameAr, DEFAULT_CUSTOM_CLUB.clubNameAr, 32),
    shortName: safeText(input?.shortName, DEFAULT_CUSTOM_CLUB.shortName, 4).toUpperCase(),
    primaryColor: safeHex(input?.primaryColor, DEFAULT_CUSTOM_CLUB.primaryColor),
    secondaryColor: safeHex(input?.secondaryColor, DEFAULT_CUSTOM_CLUB.secondaryColor),
    shortsColor: safeHex(input?.shortsColor, DEFAULT_CUSTOM_CLUB.shortsColor),
    socksColor: safeHex(input?.socksColor, DEFAULT_CUSTOM_CLUB.socksColor),
    gkPrimaryColor: safeHex(input?.gkPrimaryColor, DEFAULT_CUSTOM_CLUB.gkPrimaryColor),
    accentColor: safeHex(input?.accentColor, DEFAULT_CUSTOM_CLUB.accentColor),
    crestShape,
  };
}

/** Resolves the effective home kit: real club kit when homeUseClubSquad=true, otherwise user's custom club kit */
export function resolveActiveHomeKit(save: SaveData): TeamKit {
  if (save.settings.homeUseClubSquad && save.settings.homeTeamId) {
    return teamToKit(getTeamById(save.settings.homeTeamId));
  }
  if (!save.customClub) return HOME_KIT;
  const club = normalizeCustomClub(save.customClub);
  return {
    name: club.clubName,
    nameAr: club.clubNameAr,
    shortName: club.shortName,
    primary: club.primaryColor,
    secondary: club.secondaryColor,
    shorts: club.shortsColor,
    socks: club.socksColor,
    gkPrimary: club.gkPrimaryColor,
    gkSecondary: '#e2e8f0',
    accent: club.accentColor,
  };
}

export interface UserProfileProgression {
  level: number;
  xp: number;
  nextLevelXp: number;
  progressPct: number;
  rankAr: string;
  rankEn: string;
}

export function computeUserProgression(save: SaveData): UserProfileProgression {
  const xp =
    save.matchesPlayed * 120 +
    save.wins * 180 +
    save.goalsScored * 35 +
    save.cup.titles * 450 +
    Math.max(0, save.ownedPlayerIds.length - 11) * 40;
  const xpPerLevel = 450;
  const level = Math.max(1, Math.min(99, 1 + Math.floor(xp / xpPerLevel)));
  const currentXp = xp % xpPerLevel;
  const progressPct = Math.round((currentXp / xpPerLevel) * 100);

  let rankEn = 'Academy Captain';
  let rankAr = 'قائد الأكاديمية';
  if (level >= 35) {
    rankEn = 'World Legend';
    rankAr = 'أسطورة عالمية';
  } else if (level >= 20) {
    rankEn = 'Continental Elite';
    rankAr = 'نخبة القارة';
  } else if (level >= 10) {
    rankEn = 'First Team Pro';
    rankAr = 'محترف الفريق الأول';
  } else if (level >= 4) {
    rankEn = 'Rising Contender';
    rankAr = 'منافس صاعد';
  }

  return {
    level,
    xp: currentXp,
    nextLevelXp: xpPerLevel,
    progressPct,
    rankAr,
    rankEn,
  };
}
