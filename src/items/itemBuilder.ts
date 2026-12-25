import * as THREE from 'three';
import { ITEM_GUIDE_MAP, type ItemId } from './itemGuide';

export interface ItemRig {
  root: THREE.Group;
  floatPart?: THREE.Object3D;
  itemId: ItemId;
}

function makeMat(color: string, opts?: { emissive?: string; transparent?: boolean; opacity?: number }): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({
    color,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
    emissive: opts?.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts?.emissive ? 0.38 : 0,
  });
}

function box(w: number, h: number, d: number, color: string, opts?: { emissive?: string; transparent?: boolean; opacity?: number }): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMat(color, opts));
}

export function buildItemRig(itemId: ItemId, _headless = false): ItemRig {
  const item = ITEM_GUIDE_MAP[itemId];
  const root = new THREE.Group();
  root.userData.itemId = itemId;
  let floatPart: THREE.Object3D | undefined;

  const p = item.primaryColor;
  const s = item.secondaryColor;
  const a = item.accentColor;

  switch (itemId) {
    case 'diamond_sword':
    case 'netherite_sword': {
      const sword = new THREE.Group();
      // Handle
      const handle = box(0.18, 0.45, 0.14, a);
      handle.position.set(0, 0.25, 0);
      // Crossguard
      const guard = box(0.75, 0.16, 0.18, s);
      guard.position.set(0, 0.52, 0);
      // Blade
      const blade = box(0.26, 1.15, 0.12, p, {
        emissive: itemId === 'netherite_sword' ? a : p,
      });
      blade.position.set(0, 1.18, 0);
      const tip = box(0.16, 0.18, 0.12, p, { emissive: p });
      tip.position.set(0, 1.82, 0);
      sword.add(handle, guard, blade, tip);
      sword.rotation.z = -0.35;
      sword.position.y = 0.2;
      root.add(sword);
      break;
    }

    case 'bow': {
      const bow = new THREE.Group();
      const mid = box(0.14, 0.72, 0.14, p);
      mid.position.set(-0.28, 1.0, 0);
      const top = box(0.14, 0.52, 0.14, p);
      top.position.set(-0.08, 1.48, 0);
      top.rotation.z = -0.7;
      const bot = box(0.14, 0.52, 0.14, p);
      bot.position.set(-0.08, 0.52, 0);
      bot.rotation.z = 0.7;
      const str = box(0.05, 1.32, 0.05, s);
      str.position.set(0.12, 1.0, 0);
      // Arrow nocked
      const shaft = box(1.1, 0.07, 0.07, '#c29b61');
      shaft.position.set(0.12, 1.0, 0);
      const head = box(0.18, 0.18, 0.09, '#cbd5e1');
      head.position.set(-0.45, 1.0, 0);
      const fletch = box(0.22, 0.18, 0.09, a);
      fletch.position.set(0.65, 1.0, 0);
      bow.add(mid, top, bot, str, shaft, head, fletch);
      root.add(bow);
      break;
    }

    case 'shield': {
      const board = box(0.92, 1.38, 0.16, p);
      board.position.set(0, 0.9, 0);
      const rimTop = box(1.0, 0.12, 0.2, s);
      rimTop.position.set(0, 1.56, 0);
      const rimBot = box(1.0, 0.12, 0.2, s);
      rimBot.position.set(0, 0.24, 0);
      const rimL = box(0.12, 1.42, 0.2, s);
      rimL.position.set(-0.44, 0.9, 0);
      const rimR = box(0.12, 1.42, 0.2, s);
      rimR.position.set(0.44, 0.9, 0);
      const boss = box(0.28, 0.28, 0.22, '#facc15');
      boss.position.set(0, 0.96, 0.04);
      root.add(board, rimTop, rimBot, rimL, rimR, boss);
      break;
    }

    case 'trident': {
      const tr = new THREE.Group();
      const shaft = box(0.14, 1.45, 0.14, s);
      shaft.position.set(0, 0.85, 0);
      const bar = box(0.76, 0.14, 0.14, p, { emissive: p });
      bar.position.set(0, 1.58, 0);
      for (const px of [-0.32, 0, 0.32]) {
        const prong = box(0.12, px === 0 ? 0.56 : 0.44, 0.12, p, { emissive: p });
        prong.position.set(px, px === 0 ? 1.88 : 1.82, 0);
        tr.add(prong);
      }
      tr.add(shaft, bar);
      tr.rotation.z = -0.25;
      root.add(tr);
      break;
    }

    case 'diamond_armor': {
      // Armor stand + helmet + chestplate
      const stand = box(0.14, 1.65, 0.14, '#8c5e32');
      stand.position.set(0, 0.85, 0);
      const chest = box(0.74, 0.72, 0.42, p, { emissive: s });
      chest.position.set(0, 0.92, 0);
      const shoulderL = box(0.26, 0.36, 0.42, s);
      shoulderL.position.set(-0.48, 1.1, 0);
      const shoulderR = box(0.26, 0.36, 0.42, s);
      shoulderR.position.set(0.48, 1.1, 0);
      const helmet = box(0.56, 0.52, 0.56, p, { emissive: s });
      helmet.position.set(0, 1.62, 0);
      const visor = box(0.42, 0.18, 0.08, '#0f172a');
      visor.position.set(0, 1.56, 0.26);
      root.add(stand, chest, shoulderL, shoulderR, helmet, visor);
      break;
    }

    case 'diamond_pickaxe': {
      const pick = new THREE.Group();
      const stick = box(0.14, 1.45, 0.14, a);
      stick.position.set(0, 0.82, 0);
      const center = box(0.45, 0.22, 0.18, p, { emissive: s });
      center.position.set(0, 1.52, 0);
      const wingL = box(0.48, 0.18, 0.16, p, { emissive: s });
      wingL.position.set(-0.4, 1.38, 0);
      wingL.rotation.z = 0.52;
      const wingR = box(0.48, 0.18, 0.16, p, { emissive: s });
      wingR.position.set(0.4, 1.38, 0);
      wingR.rotation.z = -0.52;
      pick.add(stick, center, wingL, wingR);
      pick.rotation.z = -0.32;
      root.add(pick);
      break;
    }

    case 'iron_axe': {
      const axe = new THREE.Group();
      const stick = box(0.14, 1.48, 0.14, a);
      stick.position.set(0, 0.82, 0);
      const blade = box(0.56, 0.56, 0.16, p);
      blade.position.set(0.28, 1.36, 0);
      const edge = box(0.12, 0.62, 0.18, s);
      edge.position.set(0.54, 1.36, 0);
      axe.add(stick, blade, edge);
      axe.rotation.z = -0.28;
      root.add(axe);
      break;
    }

    case 'iron_shovel': {
      const sh = new THREE.Group();
      const stick = box(0.14, 1.25, 0.14, a);
      stick.position.set(0, 0.72, 0);
      const scoop = box(0.46, 0.54, 0.14, p);
      scoop.position.set(0, 1.5, 0);
      sh.add(stick, scoop);
      sh.rotation.z = -0.3;
      root.add(sh);
      break;
    }

    case 'shears': {
      const b1 = box(0.16, 0.95, 0.1, p);
      b1.position.set(-0.14, 1.12, 0.04);
      b1.rotation.z = 0.35;
      const b2 = box(0.16, 0.95, 0.1, s);
      b2.position.set(0.14, 1.12, -0.04);
      b2.rotation.z = -0.35;
      const h1 = box(0.32, 0.32, 0.12, a);
      h1.position.set(-0.34, 0.55, 0);
      const h2 = box(0.32, 0.32, 0.12, a);
      h2.position.set(0.34, 0.55, 0);
      root.add(b1, b2, h1, h2);
      break;
    }

    case 'fishing_rod': {
      const rod = box(0.1, 1.55, 0.1, p);
      rod.position.set(-0.22, 0.95, 0);
      rod.rotation.z = -0.42;
      const line = box(0.03, 0.95, 0.03, s);
      line.position.set(0.24, 1.12, 0);
      const bobber = box(0.22, 0.24, 0.22, a);
      bobber.position.set(0.24, 0.58, 0);
      const bobberBot = box(0.22, 0.12, 0.22, '#ffffff');
      bobberBot.position.set(0.24, 0.44, 0);
      root.add(rod, line, bobber, bobberBot);
      floatPart = bobber;
      break;
    }

    case 'flint_and_steel': {
      const flint = box(0.46, 0.58, 0.26, p);
      flint.position.set(-0.26, 0.72, 0);
      flint.rotation.z = 0.2;
      const steel = box(0.42, 0.62, 0.18, s);
      steel.position.set(0.28, 0.85, 0);
      steel.rotation.z = -0.25;
      const spark = box(0.24, 0.24, 0.24, a, { emissive: a });
      spark.position.set(0.02, 1.22, 0);
      root.add(flint, steel, spark);
      floatPart = spark;
      break;
    }

    case 'enchanted_apple': {
      const apple = box(0.78, 0.78, 0.78, p, { emissive: a });
      apple.position.set(0, 0.88, 0);
      const stem = box(0.12, 0.26, 0.12, '#7a5228');
      stem.position.set(0, 1.38, 0);
      const leaf = box(0.26, 0.12, 0.16, '#22c55e');
      leaf.position.set(0.16, 1.38, 0);
      root.add(apple, stem, leaf);
      floatPart = apple;
      break;
    }

    case 'ender_pearl': {
      const outer = box(0.84, 0.84, 0.84, p, { transparent: true, opacity: 0.78, emissive: s });
      outer.position.set(0, 0.92, 0);
      const core = box(0.48, 0.48, 0.48, s, { emissive: a });
      core.position.set(0, 0.92, 0);
      root.add(outer, core);
      floatPart = outer;
      break;
    }

    case 'elytra': {
      const wingL = box(0.75, 1.25, 0.12, p, { emissive: a });
      wingL.position.set(-0.46, 1.0, 0);
      wingL.rotation.z = 0.28;
      const wingR = box(0.75, 1.25, 0.12, p, { emissive: a });
      wingR.position.set(0.46, 1.0, 0);
      wingR.rotation.z = -0.28;
      const clasp = box(0.32, 0.26, 0.18, s);
      clasp.position.set(0, 1.48, 0);
      root.add(wingL, wingR, clasp);
      break;
    }

    case 'lantern': {
      const base = box(0.68, 0.16, 0.68, s);
      base.position.set(0, 0.22, 0);
      const glow = box(0.54, 0.68, 0.54, p, { emissive: a });
      glow.position.set(0, 0.64, 0);
      const cap = box(0.68, 0.16, 0.68, s);
      cap.position.set(0, 1.06, 0);
      const ring = box(0.26, 0.24, 0.1, s);
      ring.position.set(0, 1.26, 0);
      root.add(base, glow, cap, ring);
      break;
    }

    case 'potion': {
      const body = box(0.72, 0.72, 0.72, '#e2f4ff', { transparent: true, opacity: 0.55 });
      body.position.set(0, 0.68, 0);
      const liquid = box(0.58, 0.52, 0.58, p, { emissive: s });
      liquid.position.set(0, 0.62, 0);
      const neck = box(0.3, 0.28, 0.3, '#e2f4ff', { transparent: true, opacity: 0.65 });
      neck.position.set(0, 1.18, 0);
      const cork = box(0.24, 0.18, 0.24, '#9e6b3b');
      cork.position.set(0, 1.38, 0);
      root.add(body, liquid, neck, cork);
      break;
    }

    case 'totem': {
      const head = box(0.52, 0.44, 0.32, p, { emissive: s });
      head.position.set(0, 1.34, 0);
      const eyeL = box(0.1, 0.1, 0.08, a, { emissive: a });
      eyeL.position.set(-0.12, 1.36, 0.16);
      const eyeR = box(0.1, 0.1, 0.08, a, { emissive: a });
      eyeR.position.set(0.12, 1.36, 0.16);
      const torso = box(0.46, 0.58, 0.28, p, { emissive: s });
      torso.position.set(0, 0.84, 0);
      const wings = box(1.08, 0.28, 0.16, s, { emissive: p });
      wings.position.set(0, 1.02, 0);
      const base = box(0.34, 0.26, 0.24, s);
      base.position.set(0, 0.44, 0);
      root.add(head, eyeL, eyeR, torso, wings, base);
      break;
    }

    case 'warp_star': {
      const star = new THREE.Group();
      const c1 = box(0.92, 0.92, 0.24, p, { emissive: s });
      const c2 = box(0.92, 0.92, 0.24, s, { emissive: p });
      c2.rotation.z = Math.PI / 4;
      const gem = box(0.34, 0.34, 0.32, '#ffffff', { emissive: p });
      star.add(c1, c2, gem);
      star.position.set(0, 0.95, 0);
      root.add(star);
      floatPart = star;
      break;
    }

    case 'copy_ability': {
      const orb = new THREE.Group();
      const s1 = box(0.76, 0.76, 0.28, p, { emissive: p });
      const s2 = box(0.76, 0.76, 0.28, s, { emissive: s });
      s2.rotation.z = Math.PI / 4;
      const core = box(0.38, 0.38, 0.38, a, { emissive: a });
      orb.add(s1, s2, core);
      orb.position.set(0, 0.95, 0);
      root.add(orb);
      floatPart = orb;
      break;
    }

    case 'crafting_table': {
      const cube = box(1.05, 1.05, 1.05, p);
      cube.position.set(0, 0.55, 0);
      const top = box(1.07, 0.08, 1.07, s);
      top.position.set(0, 1.08, 0);
      // 3x3 crafting grid tiles on top
      for (let gx = -1; gx <= 1; gx++) {
        for (let gz = -1; gz <= 1; gz++) {
          const tile = box(0.24, 0.06, 0.24, '#e5c99b');
          tile.position.set(gx * 0.3, 1.13, gz * 0.3);
          root.add(tile);
        }
      }
      root.add(cube, top);
      break;
    }

    case 'furnace': {
      const cube = box(1.05, 1.05, 1.05, p);
      cube.position.set(0, 0.55, 0);
      const topSlot = box(0.68, 0.24, 0.08, s);
      topSlot.position.set(0, 0.82, 0.52);
      const fireSlot = box(0.68, 0.34, 0.08, a, { emissive: a });
      fireSlot.position.set(0, 0.36, 0.52);
      root.add(cube, topSlot, fireSlot);
      break;
    }

    case 'enchanting_table': {
      const base = box(1.12, 0.72, 1.12, p);
      base.position.set(0, 0.38, 0);
      const cloth = box(1.14, 0.1, 1.14, s);
      cloth.position.set(0, 0.76, 0);
      // 4 diamond corners
      for (const [cx, cz] of [
        [-0.48, -0.48],
        [0.48, -0.48],
        [-0.48, 0.48],
        [0.48, 0.48],
      ]) {
        const gem = box(0.18, 0.14, 0.18, a, { emissive: a });
        gem.position.set(cx, 0.78, cz);
        root.add(gem);
      }
      // Hovering magic book!
      const book = new THREE.Group();
      const pageL = box(0.32, 0.08, 0.46, '#fef9c3');
      pageL.position.set(-0.15, 0, 0);
      pageL.rotation.z = 0.32;
      const pageR = box(0.32, 0.08, 0.46, '#fef9c3');
      pageR.position.set(0.15, 0, 0);
      pageR.rotation.z = -0.32;
      const cover = box(0.66, 0.06, 0.5, '#991b1b');
      cover.position.set(0, -0.06, 0);
      book.add(pageL, pageR, cover);
      book.position.set(0, 1.32, 0);
      root.add(base, cloth, book);
      floatPart = book;
      break;
    }

    case 'chest': {
      const bottom = box(1.0, 0.62, 1.0, p);
      bottom.position.set(0, 0.34, 0);
      const lid = box(1.0, 0.34, 1.0, p);
      lid.position.set(0, 0.84, 0);
      const band = box(1.03, 0.08, 1.03, s);
      band.position.set(0, 0.66, 0);
      const latch = box(0.2, 0.24, 0.12, a);
      latch.position.set(0, 0.66, 0.52);
      root.add(bottom, lid, band, latch);
      break;
    }

    case 'cake': {
      const sponge = box(1.08, 0.42, 1.08, s);
      sponge.position.set(0, 0.24, 0);
      const frosting = box(1.12, 0.18, 1.12, p);
      frosting.position.set(0, 0.52, 0);
      for (const [cx, cz] of [
        [-0.32, -0.32],
        [0.32, -0.22],
        [-0.18, 0.3],
        [0.28, 0.28],
        [0, 0],
      ]) {
        const cherry = box(0.16, 0.1, 0.16, a);
        cherry.position.set(cx, 0.64, cz);
        root.add(cherry);
      }
      root.add(sponge, frosting);
      break;
    }

    case 'water_bucket': {
      const body = box(0.84, 0.9, 0.84, p);
      body.position.set(0, 0.48, 0);
      const water = box(0.72, 0.12, 0.72, s, { emissive: s });
      water.position.set(0, 0.92, 0);
      const handleL = box(0.08, 0.42, 0.08, a);
      handleL.position.set(-0.46, 0.96, 0);
      const handleR = box(0.08, 0.42, 0.08, a);
      handleR.position.set(0.46, 0.96, 0);
      const handleTop = box(0.98, 0.08, 0.08, a);
      handleTop.position.set(0, 1.18, 0);
      root.add(body, water, handleL, handleR, handleTop);
      break;
    }
  }

  return { root, floatPart, itemId };
}
