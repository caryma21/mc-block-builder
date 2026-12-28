import type { MobId } from '../core/types';
import type { ItemId } from '../items/itemGuide';

export type KirbyAbilityId =
  | 'creeper'
  | 'enderman'
  | 'dragon'
  | 'fire'
  | 'ice'
  | 'sword'
  | 'archer'
  | 'giant'
  | 'water'
  | 'speed'
  | 'fly_nature'
  | 'magic'
  | 'bounce'
  | 'hypernova';

export interface KirbyAbilityDef {
  id: KirbyAbilityId;
  nameZh: string;
  icon: string;
  skillNameZh: string;
  descZh: string;
  bodyColor: string;
  accentColor: string;
  auraColor: string;
  baseMobVisual: MobId;
  heldItem?: ItemId;
  flying: boolean;
  speedMult: number;
  scaleMult: number;
  jumpBoost: number;
}

export const KIRBY_ABILITY_MAP: Record<KirbyAbilityId, KirbyAbilityDef> = {
  creeper: {
    id: 'creeper',
    nameZh: '爆破苦力怕卡比',
    icon: '💣',
    skillNameZh: '彩虹礼花爆破',
    descZh: '戴上苦力怕绿兜帽！发动技能可绽放满天彩虹烟花，安全不炸坏房子！',
    bodyColor: '#ff8fab',
    accentColor: '#56c750',
    auraColor: '#4ade80',
    baseMobVisual: 'kirby_creeper',
    flying: false,
    speedMult: 1.15,
    scaleMult: 1.05,
    jumpBoost: 1.0,
  },
  enderman: {
    id: 'enderman',
    nameZh: '瞬移末影卡比',
    icon: '👾',
    skillNameZh: '紫光瞬间移动',
    descZh: '戴上暗紫末影兜帽！点地面或放技能可瞬间闪现穿梭大世界！',
    bodyColor: '#e879f9',
    accentColor: '#7c3aed',
    auraColor: '#c084fc',
    baseMobVisual: 'kirby_enderman',
    heldItem: 'ender_pearl',
    flying: false,
    speedMult: 1.35,
    scaleMult: 1.05,
    jumpBoost: 1.2,
  },
  dragon: {
    id: 'dragon',
    nameZh: '末影龙飞翔卡比',
    icon: '🐉',
    skillNameZh: '龙息星爆飞翔',
    descZh: '展开黑紫巨龙翅膀腾空飞翔！发动技能喷射炫酷紫金龙息！',
    bodyColor: '#c084fc',
    accentColor: '#312e81',
    auraColor: '#a855f7',
    baseMobVisual: 'kirby',
    flying: true,
    speedMult: 1.6,
    scaleMult: 1.18,
    jumpBoost: 1.8,
  },
  fire: {
    id: 'fire',
    nameZh: '烈焰火焰卡比',
    icon: '🔥',
    skillNameZh: '烈焰星火环',
    descZh: '头戴烈焰金冠、烈焰棒环绕！发动技能放出璀璨火环照亮黑夜！',
    bodyColor: '#fb923c',
    accentColor: '#ef4444',
    auraColor: '#f97316',
    baseMobVisual: 'kirby',
    flying: true,
    speedMult: 1.3,
    scaleMult: 1.06,
    jumpBoost: 1.2,
  },
  ice: {
    id: 'ice',
    nameZh: '冰雪魔法卡比',
    icon: '❄️',
    skillNameZh: '冰雪铺地魔法',
    descZh: '戴上闪亮冰晶王冠！发动技能在脚下铺出晶莹雪地与冰花！',
    bodyColor: '#7dd3fc',
    accentColor: '#e0f2fe',
    auraColor: '#38bdf8',
    baseMobVisual: 'kirby',
    flying: false,
    speedMult: 1.2,
    scaleMult: 1.05,
    jumpBoost: 1.1,
  },
  sword: {
    id: 'sword',
    nameZh: '钻石剑士卡比',
    icon: '⚔️',
    skillNameZh: '旋风星光剑舞',
    descZh: '戴上蓝色骑士帽、手持发光钻石剑！发动技能旋转冲刺放出剑气！',
    bodyColor: '#ff8fab',
    accentColor: '#2563eb',
    auraColor: '#38bdf8',
    baseMobVisual: 'kirby',
    heldItem: 'diamond_sword',
    flying: false,
    speedMult: 1.35,
    scaleMult: 1.05,
    jumpBoost: 1.15,
  },
  archer: {
    id: 'archer',
    nameZh: '星光射手卡比',
    icon: '🏹',
    skillNameZh: '三星连射箭雨',
    descZh: '戴上绿色游侠帽、手持星星弓！发动技能连射三颗闪亮星光箭！',
    bodyColor: '#ff8fab',
    accentColor: '#16a34a',
    auraColor: '#86efac',
    baseMobVisual: 'kirby',
    heldItem: 'bow',
    flying: false,
    speedMult: 1.25,
    scaleMult: 1.04,
    jumpBoost: 1.1,
  },
  giant: {
    id: 'giant',
    nameZh: '巨力铁傀儡卡比',
    icon: '💪',
    skillNameZh: '超级震地欢呼',
    descZh: '体型暴涨变成威风巨型卡比！重重落地震出星波让全场伙伴欢呼蹦跳！',
    bodyColor: '#f472b6',
    accentColor: '#94a3b8',
    auraColor: '#fbbf24',
    baseMobVisual: 'kirby',
    flying: false,
    speedMult: 1.05,
    scaleMult: 1.52,
    jumpBoost: 1.35,
  },
  water: {
    id: 'water',
    nameZh: '美西螈水精灵卡比',
    icon: '🫧',
    skillNameZh: '梦幻泡泡花泉',
    descZh: '长出六片粉红水鳃、能在水面自由漫步！释放技能喷洒梦幻泡泡！',
    bodyColor: '#fda4af',
    accentColor: '#38bdf8',
    auraColor: '#67e8f9',
    baseMobVisual: 'kirby_axolotl',
    heldItem: 'trident',
    flying: false,
    speedMult: 1.3,
    scaleMult: 1.04,
    jumpBoost: 1.1,
  },
  speed: {
    id: 'speed',
    nameZh: '闪电萌宠卡比',
    icon: '🐾',
    skillNameZh: '超级闪电冲刺',
    descZh: '长出可爱尖耳朵、跑速翻倍！发动技能像小猫小狐狸一样疾风冲刺！',
    bodyColor: '#ff8fab',
    accentColor: '#f59e0b',
    auraColor: '#fde047',
    baseMobVisual: 'kirby',
    flying: false,
    speedMult: 1.9,
    scaleMult: 1.02,
    jumpBoost: 1.4,
  },
  fly_nature: {
    id: 'fly_nature',
    nameZh: '花仙翅膀卡比',
    icon: '🌸',
    skillNameZh: '樱花鲜花雨',
    descZh: '长出透明小翅膀在空中轻盈飞舞！释放技能在草地上变出美丽花海！',
    bodyColor: '#fbcfe8',
    accentColor: '#f472b6',
    auraColor: '#f9a8d4',
    baseMobVisual: 'kirby',
    flying: true,
    speedMult: 1.45,
    scaleMult: 1.02,
    jumpBoost: 1.5,
  },
  magic: {
    id: 'magic',
    nameZh: '魔法师卡比',
    icon: '🧙',
    skillNameZh: '蛋糕魔法变变变',
    descZh: '戴上高高的紫色魔法帽！挥动魔法凭空变出大蛋糕和星光烟花！',
    bodyColor: '#f0abfc',
    accentColor: '#6d28d9',
    auraColor: '#c084fc',
    baseMobVisual: 'kirby',
    heldItem: 'enchanted_apple',
    flying: false,
    speedMult: 1.2,
    scaleMult: 1.05,
    jumpBoost: 1.1,
  },
  bounce: {
    id: 'bounce',
    nameZh: '果冻弹簧卡比',
    icon: '🟢',
    skillNameZh: '超级弹簧飞跃',
    descZh: '变成弹性十足的果冻卡比！发动技能一飞冲天轻松跳上屋顶！',
    bodyColor: '#86efac',
    accentColor: '#22c55e',
    auraColor: '#4ade80',
    baseMobVisual: 'kirby',
    flying: false,
    speedMult: 1.25,
    scaleMult: 1.1,
    jumpBoost: 2.8,
  },
  hypernova: {
    id: 'hypernova',
    nameZh: '彩虹传送之星卡比',
    icon: '🌈',
    skillNameZh: '超级彩虹星雨',
    descZh: '踏上金色传送之星、六颗彩虹星环绕！全屏彩虹星雨与超高速飞行！',
    bodyColor: '#ff70a6',
    accentColor: '#facc15',
    auraColor: '#fde047',
    baseMobVisual: 'kirby_star',
    heldItem: 'warp_star',
    flying: true,
    speedMult: 1.85,
    scaleMult: 1.12,
    jumpBoost: 1.8,
  },
};

const MOB_TO_ABILITY: Record<MobId, KirbyAbilityId> = {
  // Heroes
  steve: 'sword',
  alex: 'sword',
  villager: 'magic',
  wandering_trader: 'magic',
  iron_golem: 'giant',
  snow_golem: 'ice',
  // Animals
  cat: 'speed',
  wolf: 'speed',
  sheep: 'bounce',
  pig: 'bounce',
  cow: 'bounce',
  chicken: 'fly_nature',
  fox: 'speed',
  panda: 'giant',
  bee: 'fly_nature',
  axolotl: 'water',
  rabbit: 'speed',
  allay: 'fly_nature',
  // Overworld Mobs
  creeper: 'creeper',
  enderman: 'enderman',
  zombie: 'sword',
  skeleton: 'archer',
  spider: 'speed',
  slime: 'bounce',
  witch: 'magic',
  drowned: 'water',
  phantom: 'dragon',
  warden: 'giant',
  // Nether & End
  piglin: 'sword',
  zombified_piglin: 'sword',
  blaze: 'fire',
  ghast: 'dragon',
  magma_cube: 'fire',
  wither_skeleton: 'sword',
  wither: 'giant',
  ender_dragon: 'dragon',
  // Kirby Family
  kirby: 'hypernova',
  kirby_star: 'hypernova',
  kirby_creeper: 'creeper',
  kirby_enderman: 'enderman',
  kirby_axolotl: 'water',
  kirby_hypernova: 'hypernova',
};

export function getKirbyAbilityForMob(mobId: MobId): KirbyAbilityDef {
  const id = MOB_TO_ABILITY[mobId] ?? 'hypernova';
  return KIRBY_ABILITY_MAP[id];
}

export function isValidKirbyAbilityId(value: unknown): value is KirbyAbilityId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(KIRBY_ABILITY_MAP, value);
}
