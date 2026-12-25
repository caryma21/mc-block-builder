import { ITEM_GUIDE_MAP, type ItemId } from './itemGuide';

// Crisp 8x8 pixel-art icon patterns scaled 2x to 16x16 PNG data URLs
// Legend: '.' = transparent, 'P' = primaryColor, 'S' = secondaryColor, 'A' = accentColor, 'W' = white, 'K' = dark outline
const ITEM_ICONS: Record<ItemId, string[]> = {
  diamond_sword: [
    '......PP',
    '.....PPP',
    '....PPP.',
    '...PPP..',
    '.SSPP...',
    '..AA....',
    '.A.S....',
    'A.......',
  ],
  netherite_sword: [
    '......PP',
    '.....PAP',
    '....PPP.',
    '...PPP..',
    '.SSPP...',
    '..SS....',
    '.A.S....',
    'K.......',
  ],
  bow: [
    '...PP...',
    '..P..S..',
    '.P....S.',
    '.P..A.S.',
    '.P....S.',
    '..P..S..',
    '...PP...',
    '........',
  ],
  shield: [
    '.SSSSSS.',
    '.SPPPPS.',
    '.SPAPPS.',
    '.SPPPPS.',
    '.SPPPPS.',
    '..SPPS..',
    '...SS...',
    '........',
  ],
  trident: [
    '...P.P.P',
    '....PPP.',
    '....PPP.',
    '...S....',
    '..S.....',
    '.S......',
    'S.......',
    '........',
  ],
  diamond_armor: [
    '.PP..PP.',
    'PPPPPPPP',
    'PPAPPPAP',
    '.PPPPPP.',
    '.PPSSPP.',
    '.PPPPPP.',
    '.PP..PP.',
    '........',
  ],
  diamond_pickaxe: [
    '..PPPP..',
    '.PPSSPP.',
    'PP..A.PP',
    '....A...',
    '...A....',
    '..A.....',
    '.A......',
    '........',
  ],
  iron_axe: [
    '...PPP..',
    '..PPPPP.',
    '..PPAPP.',
    '....A...',
    '...A....',
    '..A.....',
    '.A......',
    '........',
  ],
  iron_shovel: [
    '.....PP.',
    '....PPPP',
    '....PPPS',
    '...A....',
    '..A.....',
    '.A......',
    'A.......',
    '........',
  ],
  shears: [
    '.....PP.',
    '....PP..',
    '...PP...',
    '..SP....',
    '.AA.AA..',
    '.A..A...',
    '..AA....',
    '........',
  ],
  fishing_rod: [
    '.....PP.',
    '....P..S',
    '...P...S',
    '..P....S',
    '.P....AA',
    'P.....AW',
    '........',
    '........',
  ],
  flint_and_steel: [
    '....SS..',
    '...S..S.',
    '..PP..S.',
    '.PPP.AA.',
    '.PPP.A..',
    '..PP....',
    '........',
    '........',
  ],
  enchanted_apple: [
    '....A...',
    '...AA...',
    '..PPPP..',
    '.PPWPPP.',
    '.PPPPPP.',
    '.PPAPPP.',
    '..PPPP..',
    '........',
  ],
  ender_pearl: [
    '..PPPP..',
    '.PSSPPP.',
    '.PSWSPP.',
    '.PSSSSP.',
    '.PPASPP.',
    '..PPPP..',
    '........',
    '........',
  ],
  elytra: [
    '..S..S..',
    '.PP..PP.',
    'PPP..PPP',
    'PPA..APP',
    'PP....PP',
    '.P....P.',
    '........',
    '........',
  ],
  lantern: [
    '...SS...',
    '..SSSS..',
    '..SAPS..',
    '..SAAS..',
    '..SAPS..',
    '..SSSS..',
    '........',
    '........',
  ],
  potion: [
    '...WW...',
    '...WW...',
    '..WPPW..',
    '.WPPPPW.',
    '.WPAPPW.',
    '.WPPPPW.',
    '..WWWW..',
    '........',
  ],
  totem: [
    '..PPPP..',
    '.PAPPAP.',
    'PPPPPPPP',
    '.PSSSSP.',
    '..PPPP..',
    '..P..P..',
    '........',
    '........',
  ],
  warp_star: [
    '...PP...',
    '..PWPP..',
    'PPPPPPPP',
    '.PPWWPP.',
    '..PPSP..',
    '.PA..SP.',
    'A.....S.',
    '........',
  ],
  copy_ability: [
    '...SS...',
    '..SAPS..',
    '.SPWWPS.',
    'SSAWWASS',
    '.SPWWPS.',
    '..SAPS..',
    '...SS...',
    '........',
  ],
  crafting_table: [
    'SSSSSSSS',
    'SPPSPPPS',
    'SSSSSSSS',
    'SPPSPPPS',
    'SPASPPPS',
    'SPPSPPPS',
    'SSSSSSSS',
    '........',
  ],
  furnace: [
    'PPPPPPPP',
    'PSSSSSSP',
    'PSAAAASP',
    'PSSSSSSP',
    'PSAAAASP',
    'PSAAAASP',
    'PPPPPPPP',
    '........',
  ],
  enchanting_table: [
    '...AA...',
    '..AAAA..',
    '.SSSSSS.',
    'PPPPPPPP',
    'PAPPAPPP',
    'PPPPPPPP',
    'PPPPPPPP',
    '........',
  ],
  chest: [
    'SSSSSSSS',
    'SPPPPPPS',
    'SPPAAPPS',
    'SSSSSSSS',
    'SPPPPPPS',
    'SPPPPPPS',
    'SSSSSSSS',
    '........',
  ],
  cake: [
    '........',
    '.PAAPPP.',
    'PPPPPPPP',
    'PPAPPPAP',
    'SSSSSSSS',
    'SSSSSSSS',
    'SSSSSSSS',
    '........',
  ],
  water_bucket: [
    '.PPPPPP.',
    'PSSSSSSP',
    'PSSSSSSP',
    '.PPSSPP.',
    '.PPPPPP.',
    '..PPPP..',
    '........',
    '........',
  ],
};

const iconCache = new Map<ItemId, string>();

export function getItemIconDataUrl(itemId: ItemId): string {
  const cached = iconCache.get(itemId);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const item = ITEM_GUIDE_MAP[itemId];
  const pattern = ITEM_ICONS[itemId];
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, 16, 16);
  for (let row = 0; row < 8; row++) {
    const line = pattern[row];
    for (let col = 0; col < 8; col++) {
      const ch = line[col];
      if (ch === '.') continue;
      let color = item.primaryColor;
      if (ch === 'S') color = item.secondaryColor;
      else if (ch === 'A') color = item.accentColor;
      else if (ch === 'W') color = '#ffffff';
      else if (ch === 'K') color = '#0f172a';
      ctx.fillStyle = color;
      ctx.fillRect(col * 2, row * 2, 2, 2);
    }
  }

  const url = canvas.toDataURL('image/png');
  iconCache.set(itemId, url);
  return url;
}
