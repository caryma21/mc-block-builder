import type { SoundKind } from '../render/audio';

export type ItemCategory = 'weapons' | 'tools' | 'magic' | 'daily';
export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'legendary';
export type ItemFilterKey = 'all' | ItemCategory | ItemRarity;

export type ItemId =
  // weapons (6)
  | 'diamond_sword'
  | 'netherite_sword'
  | 'bow'
  | 'shield'
  | 'trident'
  | 'diamond_armor'
  // tools (6)
  | 'diamond_pickaxe'
  | 'iron_axe'
  | 'iron_shovel'
  | 'shears'
  | 'fishing_rod'
  | 'flint_and_steel'
  // magic (6)
  | 'enchanted_apple'
  | 'ender_pearl'
  | 'elytra'
  | 'lantern'
  | 'potion'
  | 'totem'
  | 'warp_star'
  | 'copy_ability'
  // daily (6)
  | 'crafting_table'
  | 'furnace'
  | 'enchanting_table'
  | 'chest'
  | 'cake'
  | 'water_bucket';

export interface ItemGuideEntry {
  id: ItemId;
  nameZh: string;
  nameEn: string;
  category: ItemCategory;
  rarity: ItemRarity;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  recipeZh: string;
  usageZh: string;
  tipZh: string;
  funFactZh: string;
  demoTextZh: string;
  soundKind: SoundKind;
}

export const ITEM_CATEGORIES: readonly { id: ItemCategory; labelZh: string; icon: string }[] = [
  { id: 'weapons', labelZh: '武器与防具', icon: '⚔️' },
  { id: 'tools', labelZh: '采集工具', icon: '⛏️' },
  { id: 'magic', labelZh: '神奇道具', icon: '✨' },
  { id: 'daily', labelZh: '建筑与生活', icon: '🏠' },
] as const;

export const RARITY_LABELS: Record<ItemRarity, { labelZh: string; color: string }> = {
  common: { labelZh: '日常必备', color: '#64748b' },
  uncommon: { labelZh: '进阶装备', color: '#22c55e' },
  rare: { labelZh: '珍贵宝物', color: '#0ea5e9' },
  legendary: { labelZh: '传奇神器', color: '#a855f7' },
};

export const ITEM_FILTERS: readonly { key: ItemFilterKey; labelZh: string; icon: string }[] = [
  { key: 'all', labelZh: '全部物品', icon: '🎒' },
  { key: 'weapons', labelZh: '武器防具', icon: '⚔️' },
  { key: 'tools', labelZh: '采集工具', icon: '⛏️' },
  { key: 'magic', labelZh: '神奇道具', icon: '✨' },
  { key: 'daily', labelZh: '生活建筑', icon: '🏠' },
  { key: 'legendary', labelZh: '传奇神器', icon: '🌟' },
  { key: 'rare', labelZh: '珍贵宝物', icon: '💎' },
] as const;

export const ITEM_GUIDE_LIST: readonly ItemGuideEntry[] = [
  // ======================== 武器与防具 (6) ========================
  {
    id: 'diamond_sword',
    nameZh: '钻石剑',
    nameEn: 'Diamond Sword',
    category: 'weapons',
    rarity: 'rare',
    primaryColor: '#3be8dc',
    secondaryColor: '#1ca8a8',
    accentColor: '#7a5228',
    recipeZh: '工作台合成：2 颗钻石（竖放）+ 1 根木棍',
    usageZh: '《我的世界》最经典的人气宝剑！青蓝色剑身锋利耐用，不仅能赶跑夜里捣乱的小怪物，还能快速砍开蜘蛛网。',
    tipZh: '给钻石剑附魔“击退”效果，苦力怕刚靠近就能把它远远推开，保护你辛苦盖好的房子！',
    funFactZh: '青蓝色的钻石剑是全游戏最有代表性的符号，许多积木玩具和绘本封面上都能看到它！',
    demoTextZh: '唰唰！钻石剑闪耀出清澈的青蓝光芒！',
    soundKind: 'place_glass',
  },
  {
    id: 'netherite_sword',
    nameZh: '下界合金剑',
    nameEn: 'Netherite Sword',
    category: 'weapons',
    rarity: 'legendary',
    primaryColor: '#4c4654',
    secondaryColor: '#2d2833',
    accentColor: '#d48cff',
    recipeZh: '锻造台升级：钻石剑 + 下界合金锭 + 锻造模板',
    usageZh: '比钻石剑还坚固的终极紫黑神剑，攻击力最强、耐久度超高，是勇闯下界与末地的顶级武器。',
    tipZh: '下界合金装备掉进火里或岩浆里竟然完全烧不坏，还会漂浮在岩浆表面等你捡回来！',
    funFactZh: '下界合金是从下界深处的“远古残骸”里提炼出来的，需要用 4 个残骸碎片加 4 个金锭合成一块锭。',
    demoTextZh: '锵——！下界合金剑迸发酷炫的紫色附魔微光！',
    soundKind: 'place_stone',
  },
  {
    id: 'bow',
    nameZh: '弓与箭',
    nameEn: 'Bow & Arrow',
    category: 'weapons',
    rarity: 'uncommon',
    primaryColor: '#9e6b3b',
    secondaryColor: '#e2e8f0',
    accentColor: '#f59e0b',
    recipeZh: '工作台合成：3 根木棍 + 3 根蜘蛛丝线',
    usageZh: '超实用的远程好帮手！拉满弓弦后射出的箭飞得又直又远，站在城堡瞭望塔上就能守护院子。',
    tipZh: '在你的二层瞭望小屋留个阳台，用弓箭可以远远把恶魂吐来的火花弹回去！',
    funFactZh: '在原版游戏里用弓箭精准射中红石靶方块中心，还能直接点亮红石机关哦！',
    demoTextZh: '嗖——！精准命中红心靶！',
    soundKind: 'place_wood',
  },
  {
    id: 'shield',
    nameZh: '盾牌',
    nameEn: 'Shield',
    category: 'weapons',
    rarity: 'uncommon',
    primaryColor: '#b5844c',
    secondaryColor: '#cbd5e1',
    accentColor: '#7a5228',
    recipeZh: '工作台合成：6 块木板 + 1 块铁锭',
    usageZh: '小小冒险家最安心的贴身护盾！举起盾牌可以稳稳挡住小白骷髅的箭、蜘蛛扑击，甚至大大减弱苦力怕的冲击波。',
    tipZh: '用完木头和铁做出第一面盾牌，晚上出门探险就再也不怕被吓一跳啦！',
    funFactZh: '你可以把亲手画好图案的彩色旗帜合成到盾牌上，做出独一无二的“公主城堡专属盾牌”！',
    demoTextZh: '咚！稳稳挡住所有恶作剧！',
    soundKind: 'place_stone',
  },
  {
    id: 'trident',
    nameZh: '三叉戟',
    nameEn: 'Trident',
    category: 'weapons',
    rarity: 'legendary',
    primaryColor: '#38d9c8',
    secondaryColor: '#1f8f8c',
    accentColor: '#a6fff8',
    recipeZh: '海底奇遇获得：击败手拿三叉戟的溺尸有几率掉落',
    usageZh: '海洋世界的传奇三叉神兵！既可以近距离使用，也可以像回旋镖一样扔出去，在水里用起来格外帅气。',
    tipZh: '给三叉戟加上“忠诚”附魔，扔出去后它会自己嗖地飞回你手里；加上“激流”还能在下雨天带你飞天！',
    funFactZh: '三叉戟无法在工作台合成，只能在蓝色海洋里碰运气遇到手持三叉戟的溺尸才能收获。',
    demoTextZh: '哗啦——三叉戟带着海洋水花回旋飞回手中！',
    soundKind: 'place_water',
  },
  {
    id: 'diamond_armor',
    nameZh: '钻石盔甲',
    nameEn: 'Diamond Armor',
    category: 'weapons',
    rarity: 'rare',
    primaryColor: '#40f0e4',
    secondaryColor: '#1ea6ad',
    accentColor: '#b8fff9',
    recipeZh: '工作台合成：头盔 5 钻、胸甲 8 钻、护腿 7 钻、靴子 4 钻（全套 24 钻）',
    usageZh: '亮闪闪的天蓝色全套铠甲，穿上后像童话骑士一样帅气，能把受到的伤害大幅降低！',
    tipZh: '给钻石靴子附魔“摔落保护”，盖高高城堡不小心踩空也不会摔痛；附魔“冰霜行者”还能在水面走一步结一步冰！',
    funFactZh: '现在的《我的世界》还可以用绿宝石、紫水晶给盔甲镶上漂亮的彩色花纹纹饰！',
    demoTextZh: '叮铃！穿上闪亮钻石盔甲，防御力拉满！',
    soundKind: 'xp_ding',
  },

  // ======================== 采集工具 (6) ========================
  {
    id: 'diamond_pickaxe',
    nameZh: '钻石镐',
    nameEn: 'Diamond Pickaxe',
    category: 'tools',
    rarity: 'rare',
    primaryColor: '#3be8dc',
    secondaryColor: '#1ca8a8',
    accentColor: '#7a5228',
    recipeZh: '工作台合成：3 颗钻石（顶行）+ 2 根木棍（中间竖列）',
    usageZh: '建筑师和矿工的终极王牌工具！挖掘圆石、铁矿、金矿速度飞快，而且只有钻石镐或更高级的镐才能挖下坚硬的黑曜石！',
    tipZh: '想要搭出第 11 关的 4×5 黑曜石下界传送门，在原版游戏里一定要先准备好钻石镐哦！',
    funFactZh: '如果给钻石镐附魔“精准采集”，连透明玻璃和草方块都能完完整整挖下来带回家装饰！',
    demoTextZh: '铿锵！钻石镐轻松敲下一块闪亮黑曜石！',
    soundKind: 'place_stone',
  },
  {
    id: 'iron_axe',
    nameZh: '铁斧',
    nameEn: 'Iron Axe',
    category: 'tools',
    rarity: 'common',
    primaryColor: '#e2e8f0',
    secondaryColor: '#94a3b8',
    accentColor: '#8c5e32',
    recipeZh: '工作台合成：3 块铁锭 + 2 根木棍',
    usageZh: '砍伐橡木、桦木、樱花原木和木板的神速帮手，还能右键给原木剥皮，变成光滑温润的去皮原木柱！',
    tipZh: '盖木头小屋时，用原木做四角立柱、再用斧头做出去皮木纹搭配樱花粉木板，层次感超级好看！',
    funFactZh: '用斧头右键点击涂了蜡或生锈的铜块，还能一层层把铜块擦得重新金光闪闪！',
    demoTextZh: '咔嚓咔嚓！很快攒满一整背包木头！',
    soundKind: 'place_wood',
  },
  {
    id: 'iron_shovel',
    nameZh: '铁锹',
    nameEn: 'Iron Shovel',
    category: 'tools',
    rarity: 'common',
    primaryColor: '#e2e8f0',
    secondaryColor: '#94a3b8',
    accentColor: '#8c5e32',
    recipeZh: '工作台合成：1 块铁锭 + 2 根木棍',
    usageZh: '平整草地、挖泥土、采沙子做玻璃、铲雪块堆雪人的必备园艺好工具！',
    tipZh: '用铁锹轻点草方块还能把草坪压成温馨的“土径小路”，从大门口一路铺到院子外超有童话味！',
    funFactZh: '铁锹也是熄灭营火的好工具——拍一下就能把冒火的营火变成安全的木头屋顶棚架！',
    demoTextZh: '沙沙沙！挖出一大堆干净白雪和细腻细沙！',
    soundKind: 'place_grass',
  },
  {
    id: 'shears',
    nameZh: '剪刀',
    nameEn: 'Shears',
    category: 'tools',
    rarity: 'common',
    primaryColor: '#cbd5e1',
    secondaryColor: '#64748b',
    accentColor: '#f43f5e',
    recipeZh: '工作台合成：2 块铁锭（对角斜放）',
    usageZh: '温柔的小工具！给绵羊剪羊毛完全不会弄痛它，还能完整剪下樱花树叶、橡树叶和藤蔓来装扮花园！',
    tipZh: '建漂亮树屋或花墙时，剪刀可以帮你收集一整排茂密树叶做绿篱围墙！',
    funFactZh: '对着南瓜用一下剪刀，还能刻出笑脸南瓜灯；对着雪傀儡用剪刀还能摘掉它的南瓜头！',
    demoTextZh: '咔嚓！给绵羊理了个清爽新发型，收获 3 团软羊毛！',
    soundKind: 'mob_sheep',
  },
  {
    id: 'fishing_rod',
    nameZh: '钓鱼竿',
    nameEn: 'Fishing Rod',
    category: 'tools',
    rarity: 'common',
    primaryColor: '#9e6b3b',
    secondaryColor: '#f8fafc',
    accentColor: '#ef4444',
    recipeZh: '工作台合成：3 根木棍（斜放）+ 2 根蜘蛛丝线',
    usageZh: '在清澈河边或海岛栈桥悠闲垂钓的快乐工具，不仅能钓起小鱼喂小猫，运气好还能钓到附魔书和命名牌！',
    tipZh: '先用钓鱼竿钓几条鲜鱼，再去村口找流浪小猫，小猫很快就会变成你的忠实宠物！',
    funFactZh: '在雨天或露天水面钓鱼时，鱼儿上钩的速度会比在室内快上一倍哦！',
    demoTextZh: '噗通～浮标一沉！钓起一条闪亮热带小鱼！',
    soundKind: 'place_water',
  },
  {
    id: 'flint_and_steel',
    nameZh: '打火石',
    nameEn: 'Flint and Steel',
    category: 'tools',
    rarity: 'common',
    primaryColor: '#475569',
    secondaryColor: '#e2e8f0',
    accentColor: '#ff981a',
    recipeZh: '工作台合成：1 块铁锭 + 1 块燧石（挖沙砾获得）',
    usageZh: '擦出清脆小火星的神奇火种！最重要的大用途就是“咔哒”一下点燃 4×5 黑曜石下界传送门，开启紫色漩涡！',
    tipZh: '小心不要对着自己的木头小屋乱点打火石，但用它点亮壁炉和下界传送门超级酷！',
    funFactZh: '打火石敲击时发出的“咔哒”声，是老玩家心里最经典的探险出发信号！',
    demoTextZh: '咔哒！火花四溅，下界传送门瞬间亮起紫光！',
    soundKind: 'firework',
  },

  // ======================== 神奇道具 (6) ========================
  {
    id: 'enchanted_apple',
    nameZh: '附魔金苹果',
    nameEn: 'Enchanted Golden Apple',
    category: 'magic',
    rarity: 'legendary',
    primaryColor: '#facc15',
    secondaryColor: '#eab308',
    accentColor: '#d946ef',
    recipeZh: '探险寻宝限定：沙漠神殿、地牢或古城宝箱中稀有发现',
    usageZh: '泛着梦幻紫光晕的传说金苹果！咬一口瞬间获得金色额外护盾心、超快恢复和防火魔法，关键时刻稳稳救场！',
    tipZh: '普通金苹果可以用 8 块金锭围住 1 个红苹果合成，而带紫光的附魔金苹果是超珍贵的探险纪念宝物！',
    funFactZh: '老玩家都亲切地叫它“Notch 苹果”，是宝箱里最让人尖叫的超级大奖！',
    demoTextZh: '咔嚓一口！全身泛起温暖金色星光护盾！',
    soundKind: 'victory',
  },
  {
    id: 'ender_pearl',
    nameZh: '末影珍珠',
    nameEn: 'Ender Pearl',
    category: 'magic',
    rarity: 'rare',
    primaryColor: '#0f766e',
    secondaryColor: '#2dd4bf',
    accentColor: '#c084fc',
    recipeZh: '奇遇获得：来自末影人掉落，或与村民/猪灵交换获得',
    usageZh: '绿中带紫的神秘玻璃球！往远处高塔或对岸一扔，落地的瞬间你就会伴随紫光“咻”地瞬移过去！',
    tipZh: '用末影珍珠加烈焰粉还能合出“末影之眼”，丢向天空它会帮你指路找到神秘末地传送门！',
    funFactZh: '从很远的地方用末影珍珠瞬移过宽宽的峡谷，感觉就像学会了末影人的同款超能力！',
    demoTextZh: '咻——！紫色星尘一闪，瞬间飞跃到城堡屋顶！',
    soundKind: 'mob_enderman',
  },
  {
    id: 'elytra',
    nameZh: '鞘翅',
    nameEn: 'Elytra',
    category: 'magic',
    rarity: 'legendary',
    primaryColor: '#94a3b8',
    secondaryColor: '#64748b',
    accentColor: '#c084fc',
    recipeZh: '末地传奇宝藏：在末地城高空末地船的展示框中发现',
    usageZh: '让小冒险家真正实现“像小鸟一样飞翔”的梦想滑翔翼！穿在背上从高塔跳下展开双翼，就能在云端自由俯瞰自己建的小镇！',
    tipZh: '配合烟花火箭一起使用，就能在天空不断加速翱翔，看遍每一座亲手搭建的房子！',
    funFactZh: '鞘翅的名字来源于甲虫坚硬的前翅，而且在原版里可以用幻翼膜把它修补得焕然一新！',
    demoTextZh: '呼——！展开酷炫双翼，在蓝天白云间自由滑翔！',
    soundKind: 'mob_allay',
  },
  {
    id: 'lantern',
    nameZh: '火把与灯笼',
    nameEn: 'Lantern & Torch',
    category: 'magic',
    rarity: 'common',
    primaryColor: '#f59e0b',
    secondaryColor: '#475569',
    accentColor: '#fef08a',
    recipeZh: '工作台合成：火把用煤炭+木棍；灯笼用 8 粒铁粒围住 1 根火把',
    usageZh: '赶走黑暗、防止刷怪的温暖小太阳！灯笼既能摆在桌面上，也能挂在屋檐和拱桥栏杆下，氛围感超级温馨。',
    tipZh: '在夜晚模式下多摆几盏灯笼、火把或红石灯，透过粉色和蓝色玻璃照出来像童话梦境一样美！',
    funFactZh: '如果在下界用灵魂土合成灯笼，还会得到神秘梦幻的“青蓝色灵魂灯笼”，连猪灵都怕它！',
    demoTextZh: '啪嗒！暖黄色灯光瞬间点亮整座小院！',
    soundKind: 'xp_ding',
  },
  {
    id: 'potion',
    nameZh: '魔法药水',
    nameEn: 'Magic Potion',
    category: 'magic',
    rarity: 'rare',
    primaryColor: '#ec4899',
    secondaryColor: '#a855f7',
    accentColor: '#fbcfe8',
    recipeZh: '酿造台调配：玻璃水瓶 + 下界疣 + 各种神奇材料（如金胡萝卜变夜视）',
    usageZh: '五颜六色的神奇魔法饮料！有让你在黑夜看得清清楚楚的“夜视药水”、跳得像兔子一样高的“跳跃药水”、水下自由呼吸的“水肺药水”！',
    tipZh: '在海底探险建水下玻璃房前，喝一瓶夜视 + 水肺药水，海底瞬间亮如水晶宫！',
    funFactZh: '往药水里加一点火药，还能把它做成“喷溅药水”，丢出去会爆出满天彩色魔法泡泡！',
    demoTextZh: '咕嘟咕嘟～冒出一串粉色星星泡泡，浑身充满魔力！',
    soundKind: 'place_water',
  },
  {
    id: 'totem',
    nameZh: '不死图腾',
    nameEn: 'Totem of Undying',
    category: 'magic',
    rarity: 'legendary',
    primaryColor: '#facc15',
    secondaryColor: '#ca8a04',
    accentColor: '#22c55e',
    recipeZh: '神秘大冒险获得：林地府邸或村庄保卫战中的唤魔者掉落',
    usageZh: '镶着绿宝石大眼睛的黄金小护身符！只要握在手里，遇到危险的瞬间它会化作满屏金绿星光守护你毫发无损！',
    tipZh: '这件闪闪发光的小金人放在宝箱展示柜里当镇宅之宝也超级霸气！',
    funFactZh: '触发不死图腾时，屏幕正中央会旋转飞出金绿色的粒子烟花，特效酷极了！',
    demoTextZh: '叮——！金绿色守护星光漫天绽放！',
    soundKind: 'victory',
  },
  {
    id: 'warp_star',
    nameZh: '卡比传送之星',
    nameEn: 'Kirby Warp Star',
    category: 'magic',
    rarity: 'legendary',
    primaryColor: '#fde047',
    secondaryColor: '#f59e0b',
    accentColor: '#ff85b3',
    recipeZh: '星之卡比模组专属：工作台用发光萤石/金锭合成召唤！',
    usageZh: '星之卡比最神奇的金色星星神器！拿在手里就像握着一颗温暖发光的小太阳，还能召唤飞行星光拖尾！',
    tipZh: '在自由家园点「⚔️ 给武器」把传送之星送给星之卡比或史蒂夫，点他们还能触发梦幻烟花庆祝！',
    funFactZh: '来自你导入的 Kirby-v1.1.mcaddon 模组原版贴图与设定，是波普之星的传奇飞星！',
    demoTextZh: '⭐ 咻——金色传送之星划出梦幻彩虹尾巴！',
    soundKind: 'firework',
  },
  {
    id: 'copy_ability',
    nameZh: '复制能力星',
    nameEn: 'Copy Ability Star',
    category: 'magic',
    rarity: 'rare',
    primaryColor: '#ff8fab',
    secondaryColor: '#fde047',
    accentColor: '#38bdf8',
    recipeZh: '星之卡比模组专属：卡比吸入神奇生物后凝聚的星光徽章！',
    usageZh: '粉金交织的魔法星星道具，能够储存苦力怕、末影人、美西螈、蜜蜂、铁傀儡等 16 种奇妙变身能力！',
    tipZh: '搭配星之卡比家族 6 位成员一起玩角色扮演，想变身哪种神奇生物就用哪只卡比！',
    funFactZh: '这是 Kirby-v1.1 模组里的核心能力切换道具，每次切换都会冒出闪亮星尘特效！',
    demoTextZh: '🌟 叮咚！复制能力启动，变身星光闪耀！',
    soundKind: 'mob_allay',
  },

  // ======================== 建筑与生活物品 (6) ========================
  {
    id: 'crafting_table',
    nameZh: '工作台',
    nameEn: 'Crafting Table',
    category: 'daily',
    rarity: 'common',
    primaryColor: '#c29b61',
    secondaryColor: '#7a5228',
    accentColor: '#e2e8f0',
    recipeZh: '随身合成：4 块任意木板（摆成 2×2）',
    usageZh: '《我的世界》一切创造的起点！打开它会出现经典的 3×3 九宫格合成盘，几乎所有工具、门、床、书架和宝剑都要在这里诞生。',
    tipZh: '每盖好一栋新房子，第一件事就是往屋里摆上一张工作台，立马就有“安家落户”的仪式感！',
    funFactZh: '仔细看工作台侧面，你会发现上面画着迷你像素小锤子、小锯子和小钳子呢！',
    demoTextZh: '叮叮当当！在 3×3 合成台敲出一件崭新宝贝！',
    soundKind: 'place_wood',
  },
  {
    id: 'furnace',
    nameZh: '熔炉',
    nameEn: 'Furnace',
    category: 'daily',
    rarity: 'common',
    primaryColor: '#8c8c8c',
    secondaryColor: '#475569',
    accentColor: '#ff7b1a',
    recipeZh: '工作台合成：8 块圆石围成一圈（中间留空）',
    usageZh: '万能方块小厨房兼炼金炉！放进煤炭或木头，能把沙子烧成透明玻璃窗、把黏土烧成红砖、把铁矿烧成铁锭，还能烤香喷喷的面包和鱼！',
    tipZh: '把工作台和熔炉并排摆在小屋厨房角落，夜晚生火时炉口还会发出暖洋洋的橙红火光！',
    funFactZh: '除了普通熔炉，还有专门烤食物超快的“烟熏炉”和炼矿石超快的“高炉”两个好兄弟！',
    demoTextZh: '呼呼～橘红炉火亮起来，透明玻璃和香烤鱼出炉啦！',
    soundKind: 'place_stone',
  },
  {
    id: 'enchanting_table',
    nameZh: '附魔台',
    nameEn: 'Enchanting Table',
    category: 'daily',
    rarity: 'rare',
    primaryColor: '#241436',
    secondaryColor: '#dc2626',
    accentColor: '#38bdf8',
    recipeZh: '工作台合成：4 块黑曜石 + 2 颗钻石 + 1 本书',
    usageZh: '铺着红丝绒桌布、上方悬浮着会自动翻页魔法书的神奇祭坛！能给你的宝剑、钻石镐和盔甲加上闪闪发光的魔法技能！',
    tipZh: '在附魔台周围隔 1 格摆上一圈「书架」，书架里的神秘发光符文就会飘进魔法书，解锁最高级附魔！',
    funFactZh: '你走到附魔台旁边时，上面悬浮的魔法书会自动转过来面向你、哗啦翻开书页哦！',
    demoTextZh: '哗啦啦～悬浮魔法书缓缓翻页，飘出神秘符文！',
    soundKind: 'mob_allay',
  },
  {
    id: 'chest',
    nameZh: '大宝箱',
    nameEn: 'Chest',
    category: 'daily',
    rarity: 'common',
    primaryColor: '#c28b3c',
    secondaryColor: '#6e471a',
    accentColor: '#e2e8f0',
    recipeZh: '工作台合成：8 块木板围成一圈（中间留空）',
    usageZh: '小小收纳师的最爱！一个木箱能装 27 格宝贝，把两个箱子紧挨着摆在一起还会自动合并成超大号双人宝箱（54 格）！',
    tipZh: '注意宝箱正上方不能用实心方块压死，留空或放玻璃块就能顺利打开箱盖！',
    funFactZh: '每年圣诞节期间（12 月 24–26 日），原版游戏里的宝箱还会自动换上可爱的红绿礼物盒包装皮肤！',
    demoTextZh: '咯吱～打开大宝箱，里面装满绿宝石和钻石！',
    soundKind: 'door',
  },
  {
    id: 'cake',
    nameZh: '生日大蛋糕',
    nameEn: 'Cake',
    category: 'daily',
    rarity: 'uncommon',
    primaryColor: '#fffbeb',
    secondaryColor: '#d97706',
    accentColor: '#ef4444',
    recipeZh: '工作台合成：3 桶牛奶 + 2 份糖 + 1 个鸡蛋 + 3 捆小麦',
    usageZh: '涂着厚厚白奶油、点缀着红樱桃的方块大蛋糕！可以摆在餐桌上，和好朋友一起一口一口分享（总共能切 7 块）！',
    tipZh: '在第 12 关或自由家园里办派对时，往客厅桌子中央放一块蛋糕，还可以插上彩色生日蜡烛哦！',
    funFactZh: '蛋糕是原版里唯一必须先“摆在地上当方块”再一口口吃掉的美味食物！',
    demoTextZh: '啊呜一口～甜甜的草莓奶油香气飘满整间小屋！',
    soundKind: 'xp_ding',
  },
  {
    id: 'water_bucket',
    nameZh: '水桶',
    nameEn: 'Water Bucket',
    category: 'daily',
    rarity: 'common',
    primaryColor: '#cbd5e1',
    secondaryColor: '#38bdf8',
    accentColor: '#64748b',
    recipeZh: '工作台合成：3 块铁锭（摆成 V 字）做成空铁桶，再去河里舀水',
    usageZh: '看似普通却是大神玩家最离不了的“全能神桶”！既能帮房子挖护城河挡末影人、浇灌花田，还能把滚烫岩浆直接变成黑曜石！',
    tipZh: '高空跳下落地前一秒倒出一桶水，可以像跳进泳池一样毫发无伤——这就是大名鼎鼎的“落地水”绝技！',
    funFactZh: '只要挖一个 2×2 的浅水坑，在对角倒进两桶水，就会变成怎么舀都舀不完的“无限水源”！',
    demoTextZh: '哗啦啦！倒出一汪清澈凉爽的方块泉水！',
    soundKind: 'place_water',
  },
] as const;

export const EQUIPPABLE_ITEMS: readonly ItemId[] = [
  'warp_star',
  'copy_ability',
  'diamond_sword',
  'netherite_sword',
  'trident',
  'bow',
  'shield',
  'diamond_pickaxe',
  'iron_axe',
  'iron_shovel',
  'shears',
  'fishing_rod',
  'flint_and_steel',
  'lantern',
  'enchanted_apple',
  'ender_pearl',
  'totem',
] as const;

export const ITEM_GUIDE_MAP: Record<ItemId, ItemGuideEntry> = ITEM_GUIDE_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ItemId, ItemGuideEntry>,
);

export function filterGuideItems(
  items: readonly ItemGuideEntry[],
  opts: { filter: ItemFilterKey; query: string },
): ItemGuideEntry[] {
  const q = opts.query.trim().toLowerCase();
  return items.filter((item) => {
    let pass = true;
    switch (opts.filter) {
      case 'all':
        pass = true;
        break;
      case 'weapons':
      case 'tools':
      case 'magic':
      case 'daily':
        pass = item.category === opts.filter;
        break;
      case 'common':
      case 'uncommon':
      case 'rare':
      case 'legendary':
        pass = item.rarity === opts.filter;
        break;
    }
    if (!pass) return false;
    if (!q) return true;
    return (
      item.nameZh.toLowerCase().includes(q) ||
      item.nameEn.toLowerCase().includes(q) ||
      item.recipeZh.toLowerCase().includes(q) ||
      item.usageZh.toLowerCase().includes(q)
    );
  });
}

export function buildItemNarrationText(itemId: ItemId): string {
  const item = ITEM_GUIDE_MAP[itemId];
  const rarity = RARITY_LABELS[item.rarity].labelZh;
  return `${item.nameZh}，${rarity}。获取方式：${item.recipeZh}。${item.usageZh}小秘籍：${item.tipZh}趣味冷知识：${item.funFactZh}`;
}
