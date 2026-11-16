// Shapes returned by https://valorant-api.com (only the fields this app uses).

export interface DamageRange {
  rangeStartMeters: number;
  rangeEndMeters: number;
  headDamage: number;
  bodyDamage: number;
  legDamage: number;
}

export interface WeaponStats {
  fireRate: number;
  magazineSize: number;
  runSpeedMultiplier: number;
  equipTimeSeconds: number;
  reloadTimeSeconds: number;
  firstBulletAccuracy: number;
  shotgunPelletCount: number;
  wallPenetration: string | null;
  feature: string | null;
  fireMode: string | null;
  altFireType: string | null;
  adsStats: {
    zoomMultiplier: number;
    fireRate: number;
    runSpeedMultiplier: number;
    burstCount: number;
    firstBulletAccuracy: number;
  } | null;
  altShotgunStats: { shotgunPelletCount: number; burstRate: number } | null;
  airBurstStats: { shotgunPelletCount: number; burstDistance: number } | null;
  damageRanges: DamageRange[];
}

export interface SkinChroma {
  uuid: string;
  displayName: string;
  displayIcon: string | null;
  fullRender: string | null;
  swatch: string | null;
  streamedVideo: string | null;
}

export interface SkinLevel {
  uuid: string;
  displayName: string;
  levelItem: string | null;
  displayIcon: string | null;
  streamedVideo: string | null;
}

export interface Skin {
  uuid: string;
  displayName: string;
  themeUuid: string | null;
  contentTierUuid: string | null;
  displayIcon: string | null;
  wallpaper: string | null;
  chromas: SkinChroma[];
  levels: SkinLevel[];
}

export interface Weapon {
  uuid: string;
  displayName: string;
  category: string;
  defaultSkinUuid: string;
  displayIcon: string;
  killStreamIcon: string;
  weaponStats: WeaponStats | null;
  shopData: {
    cost: number;
    category: string;
    categoryText: string;
    newImage: string | null;
  } | null;
  skins: Skin[];
}

export interface ContentTier {
  uuid: string;
  displayName: string;
  devName: string;
  rank: number;
  highlightColor: string;
  displayIcon: string;
}

export interface Ability {
  slot: 'Ability1' | 'Ability2' | 'Grenade' | 'Ultimate' | 'Passive' | string;
  displayName: string;
  description: string;
  displayIcon: string | null;
}

export interface Role {
  uuid: string;
  displayName: string;
  description: string;
  displayIcon: string;
}

export interface Agent {
  uuid: string;
  displayName: string;
  description: string;
  developerName: string;
  displayIcon: string;
  displayIconSmall: string;
  bustPortrait: string | null;
  fullPortrait: string | null;
  fullPortraitV2: string | null;
  killfeedPortrait: string | null;
  background: string | null;
  backgroundGradientColors: string[];
  isPlayableCharacter: boolean;
  role: Role | null;
  abilities: Ability[];
  characterTags: string[] | null;
}

export interface PlayerCard {
  uuid: string;
  displayName: string;
  displayIcon: string;
  smallArt: string;
  wideArt: string;
  largeArt: string;
  isHiddenIfNotOwned: boolean;
  /** e.g. ShooterGame/Content/Personalization/PlayerCards/<Source>/... — the folder hints at where the card comes from */
  assetPath: string;
}

export interface ContractReward {
  type: string;
  uuid: string;
}

export interface Contract {
  uuid: string;
  displayName: string;
  content: {
    relationType: 'Agent' | 'Event' | 'Season' | null;
    chapters: { levels: { reward: ContractReward }[]; freeRewards: ContractReward[] | null }[] | null;
  };
}

export interface PlayerTitle {
  uuid: string;
  displayName: string;
  titleText: string | null;
}

export interface LevelBorder {
  uuid: string;
  displayName: string;
  startingLevel: number;
  levelNumberAppearance: string;
  smallPlayerCardAppearance: string;
}

export interface Buddy {
  uuid: string;
  displayName: string;
  displayIcon: string;
  levels: { uuid: string; displayIcon: string }[];
}

export interface Spray {
  uuid: string;
  displayName: string;
  isNullSpray: boolean;
  displayIcon: string;
  fullTransparentIcon: string | null;
  animationGif: string | null;
}
