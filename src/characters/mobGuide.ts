import type { MobDef, MobFaction, MobId } from '../core/types';
import { MOB_MAP } from './roster';

export type MobWorld = 'overworld' | 'nether' | 'end';
export type MobTemperament = 'friendly' | 'neutral' | 'mischief' | 'boss';

export type GuideFilterKey =
  | 'all'
  | MobFaction
  | MobWorld
  | 'flying'
  | 'fearsWater';

export interface MobGuideEntry {
  world: MobWorld;
  temperament: MobTemperament;
  favoriteZh: string;
  weaknessZh: string;
  abilitiesZh: string;
  buildingTipZh: string;
  funFactZh: string;
}

export const WORLD_LABELS: Record<MobWorld, { labelZh: string; icon: string }> = {
  overworld: { labelZh: '主世界', icon: '🌍' },
  nether: { labelZh: '下界', icon: '🔥' },
  end: { labelZh: '末地', icon: '🌌' },
};

export const TEMPERAMENT_LABELS: Record<MobTemperament, { labelZh: string; color: string }> = {
  friendly: { labelZh: '友好伙伴', color: '#22c55e' },
  neutral: { labelZh: '温和中立', color: '#3b82f6' },
  mischief: { labelZh: '调皮怪物', color: '#f97316' },
  boss: { labelZh: '传奇 Boss', color: '#a855f7' },
};

export const GUIDE_FILTERS: readonly { key: GuideFilterKey; labelZh: string; icon: string }[] = [
  { key: 'all', labelZh: '全部角色', icon: '📚' },
  { key: 'kirby', labelZh: '星之卡比', icon: '⭐' },
  { key: 'heroes', labelZh: '冒险家与守卫', icon: '🛡️' },
  { key: 'animals', labelZh: '可爱动物', icon: '🐾' },
  { key: 'overworld_mobs', labelZh: '经典怪物', icon: '💚' },
  { key: 'nether_end', labelZh: '下界末地', icon: '🐉' },
  { key: 'overworld', labelZh: '主世界', icon: '🌍' },
  { key: 'nether', labelZh: '下界', icon: '🔥' },
  { key: 'end', labelZh: '末地', icon: '🌌' },
  { key: 'flying', labelZh: '会飞', icon: '🪽' },
  { key: 'fearsWater', labelZh: '怕水', icon: '💧' },
] as const;

export const MOB_GUIDE_MAP: Record<MobId, MobGuideEntry> = {
  // ======================== 冒险家与守卫 (6) ========================
  steve: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '钻石镐与温暖木屋',
    weaknessZh: '天黑没插火把',
    abilitiesZh: '《我的世界》元老级冒险家，身高 2 格，既能徒手撸树、挖矿合成，也能设计精巧的红石机关和梦幻城堡。',
    buildingTipZh: '给史蒂夫盖房子时，门洞只要留 2 格高就刚刚好，既方便进出又能挡住 3 格高的末影人！',
    funFactZh: '史蒂夫的蓝衬衫配深蓝牛仔裤形象从 2009 年一直火到现在，是方块世界最有名的建筑师。',
  },
  alex: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '樱花小屋与绿宝石',
    weaknessZh: '忘记带火把下矿',
    abilitiesZh: '扎着亮橘色马尾辫的机灵探险家，身穿绿色外衣，擅长种花园、养小动物和布置漂亮的彩色玻璃屋。',
    buildingTipZh: '在院子里多摆樱花木、小花和彩色玻璃，艾莉克丝会觉得这里是全世界最美的家！',
    funFactZh: '艾莉克丝的手臂模型比史蒂夫更纤细一点，是 2014 年加入《我的世界》的官方主角搭档。',
  },
  villager: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '绿宝石、面包与小红床',
    weaknessZh: '天黑后的僵尸敲门',
    abilitiesZh: '生活在各个村庄的友善居民，最喜欢发出“嗯哼”的声音，不同职业还会用绿宝石和你交换各种珍奇方块。',
    buildingTipZh: '村民最喜欢有屋顶、有橡木门、屋内放小红床和书架的明亮小屋，门口记得点上火把保护他！',
    funFactZh: '村民双手总是交叠揣在长袖里，看起来像随时在认真思考下一笔绿宝石交易。',
  },
  wandering_trader: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '稀奇树苗与牵着羊驼旅行',
    weaknessZh: '夜晚独自在野外',
    abilitiesZh: '穿着蓝金长袍的神秘旅行商人，总会在你建好新家附近突然拜访，带来远方的花朵、冰块和珊瑚。',
    buildingTipZh: '在你的城堡前留出一块宽敞的小广场，流浪商人就能带着宝贝过来开集市啦！',
    funFactZh: '原版游戏里，天黑时流浪商人会喝下一瓶隐身药水躲起来，天亮了再喝牛奶现身！',
  },
  iron_golem: {
    world: 'overworld',
    temperament: 'neutral',
    favoriteZh: '小红花（虞美人）',
    weaknessZh: '太高进不了小门',
    abilitiesZh: '村庄里最可靠的超级保镖，身高接近 3 格，力大无穷，能把捣乱的怪物远远甩飞出去。',
    buildingTipZh: '把铁傀儡请到你家园大门口站岗，只要院子围栏留宽一点，它就能霸气守护整座小镇！',
    funFactZh: '虽然铁傀儡长得像威严的机器人，但它经常会温柔地手捧一朵小红花送给路过的小村民。',
  },
  snow_golem: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '雪块、冰晶城堡与打雪仗',
    weaknessZh: '怕水、怕淋雨、怕炎热',
    abilitiesZh: '用两块雪加一个雕刻南瓜拼出来的快乐雪人，会不断丢出小雪球赶跑靠近的调皮怪物。',
    buildingTipZh: '快切换到「冰雪王国」底板，给雪傀儡盖一座带屋顶的冰晶城堡，帮它遮风挡雨！',
    funFactZh: '在原版游戏里用剪刀剪掉雪傀儡的南瓜头，你会看到它里面藏着一张超可爱的微笑雪人小脸！',
  },

  // ======================== 可爱动物与伙伴 (12) ========================
  cat: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '小鱼干、软软的小红床',
    weaknessZh: '讨厌下水洗澡',
    abilitiesZh: '身手敏捷的小猫从高处跳下完全不会摔痛，最厉害的绝招是自带“光环”——苦力怕和幻翼看到它都会吓得掉头狂奔！',
    buildingTipZh: '建房防苦力怕的第一秘籍：在院子大门和屋角各安排一只小猫当“猫猫保安”！',
    funFactZh: '如果你在原版《我的世界》里和小猫一起睡一觉，早上醒来它还可能叼来小礼物送给你哦。',
  },
  wolf: {
    world: 'overworld',
    temperament: 'neutral',
    favoriteZh: '骨头与主人一起散步',
    weaknessZh: '独自离家太远',
    abilitiesZh: '喂给骨头就会变成戴红项圈的忠实小狗，走累了会歪着脑袋看你，还会勇敢吓退小白骷髅！',
    buildingTipZh: '可以在主屋旁边用橡木木板给小狼狗狗搭一间温馨小狗屋，再放根火把暖烘烘的。',
    funFactZh: '小狼游完泳上岸后，会像现实中的小狗一样拼命抖动身体甩干水珠！',
  },
  sheep: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '青青草方块与凉亭',
    weaknessZh: '下雨淋湿厚羊毛',
    abilitiesZh: '毛茸茸的温和小伙伴，吃草就能长出软绵绵的新羊毛，是制作彩色地毯和舒适小红床的重要帮手。',
    buildingTipZh: '用 4 根原木柱子加一片宽敞木屋顶，就能给绵羊搭出遮阳又挡雨的田园小凉亭！',
    funFactZh: '在原版游戏里给绵羊取名“jeb_”，它的羊毛就会变成七彩霓虹色不断循环变色！',
  },
  pig: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '脆脆的胡萝卜和土豆',
    weaknessZh: '遇到雷雨天容易吓一跳',
    abilitiesZh: '粉嘟嘟的憨厚小猪，最喜欢摇着小尾巴在草地上到处嗅来嗅去，装上鞍还能变成趣味坐骑。',
    buildingTipZh: '用木栅栏围出一片种满小花的草地牧场，小猪就能在里面安心散步啦。',
    funFactZh: '正是因为早期作者制作小猪模型时不小心把身体高度和长度写反了，才意外诞生了大明星苦力怕！',
  },
  cow: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '金黄小麦与宽阔草坪',
    weaknessZh: '走太陡的窄桥',
    abilitiesZh: '性格超级沉稳的黑白花纹奶牛，每天慢悠悠逛草坪，还能提供香甜牛奶（能解除女巫的魔法效果）。',
    buildingTipZh: '给农场搭一座带木栅栏的宽大牧棚，奶牛和小羊住在里面超级有田园画卷的感觉。',
    funFactZh: '在稀有的蘑菇岛上，还生活着全身长满红蘑菇的神奇远房亲戚——哞菇！',
  },
  chicken: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '各种植物种子',
    weaknessZh: '调皮小狐狸',
    abilitiesZh: '圆滚滚的白小鸡走起路来一摇一摆，从很高的屋顶跳下来时会扑腾小翅膀像降落伞一样慢慢飘落！',
    buildingTipZh: '别忘了用木栅栏围紧院子，不然小鸡爱到处乱溜达，顺便记得把小狐狸分开养哦。',
    funFactZh: '小鸡是方块世界里最早学会“安全滑翔”的小动物，从云端跳下来也一点事都没有！',
  },
  fox: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '甜浆果与整齐对称的小木屋',
    weaknessZh: '白天爱打瞌睡',
    abilitiesZh: '机灵可爱的橘色小狐狸，拥有雪白蓬松的大尾巴，跳跃力惊人，还喜欢用嘴叼起地上的各种小物件！',
    buildingTipZh: '狐狸最爱漂亮对称的小木屋，在树荫下铺一块草地，它就会卷成毛球晒太阳。',
    funFactZh: '雪原里的小狐狸皮毛是纯白色的雪狐，冬天藏在雪地里几乎看不见！',
  },
  panda: {
    world: 'overworld',
    temperament: 'neutral',
    favoriteZh: '脆嫩竹子与蛋糕',
    weaknessZh: '懒洋洋不想动',
    abilitiesZh: '圆滚滚的国宝大熊猫，每种熊猫还有不同性格——有的爱打喷嚏、有的爱翻跟头、有的最爱躺平晒太阳！',
    buildingTipZh: '在樱花山谷或绿草地种几棵树、摆上小花，请大熊猫住进院子，一戳它就会卖萌！',
    funFactZh: '熊猫宝宝打喷嚏的时候声音特别响，经常会把身旁正在吃竹子的熊猫妈妈吓得跳起来！',
  },
  bee: {
    world: 'overworld',
    temperament: 'neutral',
    favoriteZh: '盛开的小花与阳光温室',
    weaknessZh: '讨厌雨水和淋湿',
    abilitiesZh: '胖乎乎的方块小蜜蜂，采完花粉后屁股上会沾满金黄花粉，飞过农田还能让花草长得更快！',
    buildingTipZh: '给小蜜蜂建一座通透的玻璃花房温室，屋里种满小花，下雨天它也能安心采蜜！',
    funFactZh: '《我的世界》里的小蜜蜂其实是巨型萌宠——它的体积足足有半个方块那么大！',
  },
  axolotl: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '清澈的小河与拱桥水景',
    weaknessZh: '离开水太久会干巴巴',
    abilitiesZh: '水下世界的人气萌主！粉红色身体配六只毛茸茸外鳃，永远挂着治愈笑脸，还是水下探险小帮手。',
    buildingTipZh: '在你的房子前面挖一条小河或水池，上面架一座阶梯拱桥，美西螈在桥下游来游去超治愈！',
    funFactZh: '美西螈共有粉、棕、金、青、蓝 5 种颜色，其中稀有蓝色美西螈的概率只有 1/1200！',
  },
  rabbit: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '胡萝卜与蒲公英小花',
    weaknessZh: '胆子小容易受惊',
    abilitiesZh: '竖着一对长耳朵的小白兔，不走路而是全程蹦蹦跳跳，弹跳高度能轻松跃上小台阶！',
    buildingTipZh: '在花园角落用桦木和粉色玻璃做一个童话兔兔花园，种满小花它最开心。',
    funFactZh: '兔子有雪白、黑斑、棕毛、奶油色等多种毛色，不同生态区会遇到不同花色的兔子哦。',
  },
  allay: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '动听的音乐与闪亮星星',
    weaknessZh: '容易被音符盒吸引走神',
    abilitiesZh: '自带天蓝色微光的飞行小精灵，听见音乐就会开心地转圈跳舞，还能帮你把散落的同类方块捡回来！',
    buildingTipZh: '夜晚把悦灵请进你的星空派对城堡，它会像会飞的小蓝灯笼一样在屋顶盘旋！',
    funFactZh: '悦灵是由全世界《我的世界》玩家一起投票选出来的冠军新伙伴！',
  },

  // ======================== 主世界经典怪物 (10) ========================
  creeper: {
    world: 'overworld',
    temperament: 'mischief',
    favoriteZh: '悄悄跟在背后搞惊喜',
    weaknessZh: '超级害怕小猫和豹猫！',
    abilitiesZh: '《我的世界》最家喻户晓的头号明星！绿底迷彩方块身、四只小短脚，靠近时会闪白光发出“嘶嘶嘶”的声音。',
    buildingTipZh: '保护房子防苦力怕最稳的两招：门口安排小猫站岗 + 院子围好栅栏并插满火把！',
    funFactZh: '苦力怕其实是 2009 年作者制作小猪时把高和长写反的“美丽意外”，结果成了全游戏最经典的吉祥物！',
  },
  enderman: {
    world: 'end',
    temperament: 'neutral',
    favoriteZh: '偷偷抱走草方块和小花',
    weaknessZh: '最怕碰水、下雨，而且身高 3 格钻不进 2 格门！',
    abilitiesZh: '身高足足 3 格的细长黑影高个子，双眼闪着神秘紫光，会伴随着紫色星尘瞬间移动，偶尔还会抱着方块散步。',
    buildingTipZh: '防末影人两大黄金规则：① 门洞留恰好 2 格高封顶；② 院子外围挖一圈水方块护城河！',
    funFactZh: '其实末影人很害羞——只要你不直盯着它的眼睛看，它平时只是静静搬砖的“方块搬运工”！',
  },
  zombie: {
    world: 'overworld',
    temperament: 'mischief',
    favoriteZh: '黑暗角落与敲木门',
    weaknessZh: '怕火把亮光、怕太阳、跨不过 2 格高墙',
    abilitiesZh: '穿着和史蒂夫同款蓝衣服、总是伸直双臂慢吞吞前进的绿脸调皮鬼，一到天黑就会在没灯光的地方冒出来。',
    buildingTipZh: '用火把或红石灯把院子每一格都照亮，再砌上 2 格高的围墙，小僵尸就完全没办法靠近啦！',
    funFactZh: '白天太阳一升起来，小僵尸就得赶紧躲进阴凉树荫或水里避晒！',
  },
  skeleton: {
    world: 'overworld',
    temperament: 'mischief',
    favoriteZh: '拉弓射箭与树荫乘凉',
    weaknessZh: '怕阳光、怕小狼狗狗、怕圆石掩体',
    abilitiesZh: '全身骨头走起来咔哒咔哒响的远程弓箭手，喜欢在夜里远远瞄准，但只要有墙挡住视线就没辙。',
    buildingTipZh: '给小屋留几块透明玻璃窗——既能安全看清外面的小白骷髅，又能挡住它的箭！',
    funFactZh: '小白骷髅只要看到你的宠物小狼狗狗，就会吓得像苦力怕见猫一样转身逃跑！',
  },
  spider: {
    world: 'overworld',
    temperament: 'neutral',
    favoriteZh: '爬高墙与夜晚捉迷藏',
    weaknessZh: '白天阳光下超温顺、穿不过 1 格窄缝',
    abilitiesZh: '红眼睛八条腿的攀爬高手，能顺着笔直的墙壁往上爬，身体宽达 2 格但非常扁平。',
    buildingTipZh: '在城墙最顶上一圈向外多伸出一格屋檐，大蜘蛛就爬不进院子顶部啦！',
    funFactZh: '在白天明亮的阳光下，大蜘蛛其实完全不会主动惹你，像一只安静晒太阳的大宠物！',
  },
  slime: {
    world: 'overworld',
    temperament: 'mischief',
    favoriteZh: '在沼泽地 duang duang 乱蹦',
    weaknessZh: '小号史莱姆完全没有破坏力',
    abilitiesZh: '半透明亮绿色的果冻大方块，走路全靠上下弹跳，落地时还会发出 QQ 弹弹的声音！',
    buildingTipZh: '把史莱姆放进自由家园院子里，看着它像一块会跳的抹茶果冻一样逛街超级解压！',
    funFactZh: '在原版游戏里，最小的迷你史莱姆虽然一直蹦来蹦去追你，但它其实一点也不会弄痛你！',
  },
  witch: {
    world: 'overworld',
    temperament: 'mischief',
    favoriteZh: '在沼泽木屋熬制彩虹药水',
    weaknessZh: '喝药水时走得很慢',
    abilitiesZh: '戴着高高尖顶魔法帽的药水大师，擅长丢出各种颜色的泡泡药水，受伤了还会自己掏出治疗药水喝一口。',
    buildingTipZh: '用深色橡木原木加紫色/蓝色玻璃，在池塘边搭一座高脚小屋，就是超酷的女巫魔法屋！',
    funFactZh: '女巫的鼻子上长着一颗小痣，喝药水的时候她的鼻子还会微微翘起来呢！',
  },
  drowned: {
    world: 'overworld',
    temperament: 'mischief',
    favoriteZh: '海底遗迹与发光三叉戟',
    weaknessZh: '白天大多老实待在水底',
    abilitiesZh: '全身青绿色、眼眸和条纹散发荧光的海底居民，游泳速度很快，偶尔还会手握酷炫的海神三叉戟！',
    buildingTipZh: '如果在「阳光海岛」盖海景房，记得给海边围上木栅栏和发光萤石灯塔。',
    funFactZh: '溺尸非常喜欢发光的东西，在海底世界看到亮晶晶的方块总会好奇凑过去！',
  },
  phantom: {
    world: 'overworld',
    temperament: 'mischief',
    favoriteZh: '在午夜高空滑翔俯冲',
    weaknessZh: '怕白天阳光、怕小猫、怕按时睡觉的小朋友！',
    abilitiesZh: '像蓝色发光风筝一样在夜空盘旋的飞行怪物，只有好几天熬夜不睡觉时才会飞来提醒你。',
    buildingTipZh: '在小屋里摆上一张舒适的小红床并封好屋顶，幻翼就永远打扰不到你！',
    funFactZh: '幻翼堪称《我的世界》里的“催睡小闹钟”——按时上床睡觉，它就乖乖不出现了！',
  },
  warden: {
    world: 'overworld',
    temperament: 'boss',
    favoriteZh: '安静神秘的深暗之域古城',
    weaknessZh: '眼睛看不见，只靠听声音辨位',
    abilitiesZh: '生活在地下深处的酷炫守护巨人，身高近 3 格，头顶一对青色幽匿感应触角，胸口跳动着幽蓝回响心灯。',
    buildingTipZh: '给监守者用黑曜石、青蓝色玻璃和红石灯建一座地下科技古城，气场直接拉满！',
    funFactZh: '监守者是《我的世界》里唯一完全看不见东西的生物，它会靠耳朵听脚步声和嗅气味找方向！',
  },

  // ======================== 下界与末地传奇 (8) ========================
  piglin: {
    world: 'nether',
    temperament: 'neutral',
    favoriteZh: '闪闪发光的金块和金锭',
    weaknessZh: '超级讨厌蓝色灵魂火把，也离不开下界气候',
    abilitiesZh: '耳朵会一扇一扇的下界居民，超级热爱黄金！只要你身上戴着黄金饰品，它就会把你当成好朋友一起做交易。',
    buildingTipZh: '帮猪灵建下界营地时，记得在 4×5 黑曜石传送门旁边多放点萤石和金色灯饰！',
    funFactZh: '猪灵看到地上的金锭会立刻捡起来，捧在手里左右仔细端详几秒，然后再回赠你神秘礼物！',
  },
  zombified_piglin: {
    world: 'nether',
    temperament: 'neutral',
    favoriteZh: '扛着金剑悠闲散步',
    weaknessZh: '非常讲义气，不要随便招惹它',
    abilitiesZh: '下界里脾气最好的老居民，虽然样子酷酷的，但只要你不去打它，它永远友好地从你家门口路过。',
    buildingTipZh: '它不怕岩浆也不怕高温，很适合请来当你的下界黑曜石城堡的友好巡逻员！',
    funFactZh: '有时一只迷路的小僵尸猪灵还会偷偷跨过你的下界传送门，跑到主世界草地上来看风景！',
  },
  blaze: {
    world: 'nether',
    temperament: 'mischief',
    favoriteZh: '炽热的红砖下界要塞',
    weaknessZh: '超级怕水，连雪傀儡的雪球都很克它！',
    abilitiesZh: '悬浮在空中的火焰精灵，身边环绕着三层不停旋转的金色烈焰棒，走过的地方冒出阵阵火花与轻烟。',
    buildingTipZh: '在城堡塔楼顶上放一位烈焰人，再配几盏红石灯，整座塔楼瞬间像点亮的灯塔！',
    funFactZh: '雪傀儡丢出去的小雪球平时对别的怪没用，却偏偏是对付烈焰人的超级克星！',
  },
  ghast: {
    world: 'nether',
    temperament: 'mischief',
    favoriteZh: '像大云朵一样在高空飘浮',
    weaknessZh: '圆石墙能轻松挡住它吐出的小火球！',
    abilitiesZh: '足足 4 格宽的白色巨型飘浮云朵怪，垂着九条摆动小触手，经常发出委屈的呜呜声，偶尔会鼓腮帮吐火花。',
    buildingTipZh: '在下界传送门前方修一面 2 格高的圆石防护墙，就能稳稳挡住恶魂的恶作剧火球！',
    funFactZh: '恶魂在原版里的经典音效，其实是音效师录下自家熟睡小猫发出哼唧声后慢放做出来的！',
  },
  magma_cube: {
    world: 'nether',
    temperament: 'mischief',
    favoriteZh: '高高弹跳伸展成弹簧',
    weaknessZh: '跳起落地时容易被绕开',
    abilitiesZh: '史莱姆生活在下界的火焰表哥！黑红相间的身躯在起跳瞬间会像手风琴一样拉长，露出里面滚烫的橘黄岩浆芯。',
    buildingTipZh: '用黑曜石、红砖和萤石搭一座火山主题游乐场，岩浆怪在里面跳来跳去超级帅！',
    funFactZh: '无论从多高的城堡屋顶跳下来，岩浆怪都完全不会摔伤，天生自带超级减震弹簧！',
  },
  wither_skeleton: {
    world: 'nether',
    temperament: 'mischief',
    favoriteZh: '巡逻黑砖下界要塞',
    weaknessZh: '身高超过 2 格，同样会被 2 格高矮门洞挡住！',
    abilitiesZh: '比普通小白骷髅更高大威风的炭黑色骑士，身高 2.4 格，迈着大长腿在要塞走廊里神气巡逻。',
    buildingTipZh: '和防末影人一样，把城门高度设成 2 格，高个子凋灵骷髅就会被稳稳挡在门外！',
    funFactZh: '凋灵骷髅虽然全身漆黑酷炫，但它和小白骷髅一样，看到小狼狗狗也会乖乖躲开！',
  },
  wither: {
    world: 'nether',
    temperament: 'boss',
    favoriteZh: '守护珍贵的下界之星',
    weaknessZh: '需要用黑曜石才能造出最稳固的城堡',
    abilitiesZh: '传说中的浮空三头 Boss！由三个方块头骨和暗黑骨架组成，在空中缓缓漂浮，周身散发冰蓝星光能量。',
    buildingTipZh: '用黑曜石和石英块打造一座黑白对比的传奇神殿，请凋灵在神殿上空巡游超震撼！',
    funFactZh: '凋灵是《我的世界》里少数由玩家亲手搭方块“召唤”出来的传奇 Boss（灵魂沙 + 三个头颅）！',
  },
  ender_dragon: {
    world: 'end',
    temperament: 'boss',
    favoriteZh: '在星空城堡与黑曜石塔间盘旋',
    weaknessZh: '最爱漂亮的派对烟花，容易被星星吸引',
    abilitiesZh: '《我的世界》终极传奇巨龙！紫黑鳞甲、发光紫眸、霸气双角与一对可大幅扇动的宏伟方块龙翼，翱翔于末地星空。',
    buildingTipZh: '通过第 12 关「末影龙的星空派对城堡」就能请到它！在自由家园把它放上夜空，配红石灯和彩玻璃美翻天！',
    funFactZh: '《我的世界》作者给末影龙取过一个可爱的官方小名，叫“Jean（珍）”哦！',
  },

  // ======================== 星之卡比联动家族 (6) ========================
  kirby: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '草莓奶油蛋糕、番茄与午睡',
    weaknessZh: '看到甜品就会走不动路',
    abilitiesZh: '来自波普之星的圆滚滚粉红小英雄！拥有神奇的“吸入复制能力”，还能鼓起肚子在空中轻轻漂浮！',
    buildingTipZh: '给卡比盖一座粉红樱花圆顶小屋，客厅放两块草莓生日蛋糕和粉红地毯，他会开心到转圈！',
    funFactZh: '卡比最经典的口头禅是软萌的“Poyo！”，而且他也是游戏史上最爱吃美食的英雄之一！',
  },
  kirby_star: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '乘着金色传送之星在蓝天滑翔',
    weaknessZh: '飞太快容易撞进樱花树冠',
    abilitiesZh: '来自 Kirby-v1.1 模组的招牌形态！脚踩闪亮金色传送之星自由飞行，穿梭于星光高塔与梦幻城堡之间！',
    buildingTipZh: '在你的 24×24 大世界里建一座高高的白石英观星塔，让传送之星卡比在塔顶盘旋超梦幻！',
    funFactZh: '传送之星是卡比最忠实的星光座驾，随时一呼唤就会嗖地飞到卡比脚下！',
  },
  kirby_creeper: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '戴着绿色苦力怕帽开派对',
    weaknessZh: '其实有点害羞怕吓到小猫',
    abilitiesZh: '卡比吸入苦力怕后变身的联动限定形态！戴上标志性绿方块帽，既会放可爱的星星烟花又绝不炸毁你的房子！',
    buildingTipZh: '把苦力怕卡比和真苦力怕一起请进花园，看看谁更萌！记得给它配把钻石剑或传送之星。',
    funFactZh: '在你的 Kirby 模组里，卡比一共能复制 16 种不同《我的世界》生物的奇妙能力！',
  },
  kirby_enderman: {
    world: 'end',
    temperament: 'friendly',
    favoriteZh: '紫色星光瞬移与抱小草方块',
    weaknessZh: '复制了末影人怕水的习性',
    abilitiesZh: '吸入末影人变身的紫眸酷卡比！拥有神秘的紫色星光瞬移本领，手里还模仿末影人捧着一块迷你小草方块！',
    buildingTipZh: '把它安置在黑曜石传送门或观星塔旁，夜晚点亮红石灯时紫眼睛超级酷炫！',
    funFactZh: '就算复制了 3 格高末影人的超能力，末影人卡比依然保持着圆嘟嘟的超萌身高！',
  },
  kirby_axolotl: {
    world: 'overworld',
    temperament: 'friendly',
    favoriteZh: '在清澈拱桥水池边嬉水',
    weaknessZh: '太可爱了容易被大家抢着拍照',
    abilitiesZh: '粉红卡比遇上粉红美西螈的“双倍萌力”合体形态！长出六只毛茸茸的粉红小鳃和可爱尾鳍！',
    buildingTipZh: '在星之卡比梦幻王国的彩虹小河与拱桥旁放上美西螈卡比，拍照留念绝美！',
    funFactZh: '美西螈和卡比都是游戏界最有名的“粉红色微笑小团子”，合体简直天作之合！',
  },
  kirby_hypernova: {
    world: 'end',
    temperament: 'boss',
    favoriteZh: '绽放七彩星环与烟花派对',
    weaknessZh: '光芒太耀眼夜晚超级显眼',
    abilitiesZh: '吃下奇迹果实觉醒的终极彩虹卡比！周身环绕六颗旋转彩虹星星，是整个星之卡比梦幻王国的传奇大明星！',
    buildingTipZh: '给彩虹超级卡比装备一颗「传送之星」，再切换到夜晚模式，整座城堡像童话星河一样璀璨！',
    funFactZh: '在 Kirby-v1.1 模组里，Hypernova 彩虹卡比能召唤巨大的七彩旋风特效！',
  },
};

export function filterGuideMobs(
  mobs: readonly MobDef[],
  opts: { filter: GuideFilterKey; query: string },
): MobDef[] {
  const q = opts.query.trim().toLowerCase();
  return mobs.filter((m) => {
    const guide = MOB_GUIDE_MAP[m.id];
    let passFilter = true;
    switch (opts.filter) {
      case 'all':
        passFilter = true;
        break;
      case 'heroes':
      case 'animals':
      case 'overworld_mobs':
      case 'nether_end':
      case 'kirby':
        passFilter = m.faction === opts.filter;
        break;
      case 'overworld':
      case 'nether':
      case 'end':
        passFilter = guide.world === opts.filter;
        break;
      case 'flying':
        passFilter = m.flying;
        break;
      case 'fearsWater':
        passFilter = m.fearsWater;
        break;
    }
    if (!passFilter) return false;
    if (!q) return true;
    return (
      m.nameZh.toLowerCase().includes(q) ||
      m.nameEn.toLowerCase().includes(q) ||
      guide.abilitiesZh.toLowerCase().includes(q) ||
      guide.weaknessZh.toLowerCase().includes(q) ||
      guide.favoriteZh.toLowerCase().includes(q)
    );
  });
}

export function getAdjacentMobId(list: readonly MobId[], current: MobId, delta: 1 | -1): MobId {
  if (list.length === 0) return current;
  const idx = list.indexOf(current);
  if (idx === -1) return list[0];
  return list[(idx + delta + list.length) % list.length];
}

export function buildNarrationText(mobId: MobId): string {
  const mob = MOB_MAP[mobId];
  const guide = MOB_GUIDE_MAP[mobId];
  const world = WORLD_LABELS[guide.world].labelZh;
  const temp = TEMPERAMENT_LABELS[guide.temperament].labelZh;
  return `${mob.nameZh}，来自${world}的${temp}，身高${mob.heightBlocks}格。${guide.abilitiesZh}建房小秘籍：${guide.buildingTipZh}趣味冷知识：${guide.funFactZh}`;
}
