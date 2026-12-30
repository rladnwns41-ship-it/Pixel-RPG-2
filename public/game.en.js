// 이름 없는 Survival RPG — 픽셀아트 탑다운 무한 오픈월드 실시간 멀티 RPG
// 그래픽·사운드·음악: Ninja Adventure Asset Pack (Pixel-boy & AAA, CC0) · 폰트: 갈무리 (OFL)
(() => {
'use strict';
const $ = id => document.getElementById(id);
// 코어(손으로 꾸민 시작 지역) 192x160 타일. 서쪽·남쪽은 끝없는 바다, 북쪽·동쪽은 끝없는 땅
const TS = 16, CH = 32, OX = 30, OY = 22, W = 192, H = 160, VX = 60 + OX, VY = 45 + OY;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const pickH = (a, h) => a[Math.min(a.length - 1, Math.floor(h * a.length))];
const K2 = (x, y) => (x + 32768) * 65536 + (y + 32768);
let NOW = 0;

// ───── 시드 난수 / 노이즈 ─────
function hash2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash2(xi, yi, s), hash2(xi + 1, yi, s), u), lerp(hash2(xi, yi + 1, s), hash2(xi + 1, yi + 1, s), u), v) * 2 - 1; }
function fbm(x, y, s) { let t = 0, a = .5, f = 1; for (let i = 0; i < 4; i++) { t += a * vnoise(x * f, y * f, s + i * 17); a *= .5; f *= 2; } return t; }

// ───── 에셋 ─────
const IMG = {}, IMGS = {
  DG: 't/TilesetDungeon', N: 't/TilesetNature', F: 't/TilesetFloor', HO: 't/TilesetHouse', WA: 't/TilesetWater', FD: 't/TilesetFloorDetail', AB: 't/TilesetVillageAbandoned', CA: 't/tileset_camp', TW: 't/TilesetTowers', EL: 't/TilesetElement', WM: 'anim/Watermill', FLR: 't/TilesetInteriorFloor', WS: 't/TilesetWallSimple', BD: 't/tileset_bed', FI: 't/TilesetField',
  RL: 't/TilesetRelief', RD: 't/TilesetReliefDetail', ch0: 'it/LittleTreasureChest', ch1: 'it/BigTreasureChest', p_Leaf: 'p/Leaf', p_LeafPink: 'p/LeafPink', p_Wood: 'p/Wood', p_Rock: 'p/Rock', p_RockGray: 'p/RockGray', p_Grass: 'p/Grass', p_Bamboo: 'p/Bamboo', p_Spark: 'p/Spark',
  shadow: 'c/Shadow', chest: 'i/BigTreasureChest', coin: 'i/GoldCoin', lifepot: 'i/LifePot', waterpot: 'i/WaterPot', heart: 'i/Heart',
  boss_idle: 'm/Boss_Idle', boss_walk: 'm/Boss_Walk', boss_hit: 'm/Boss_Hit', boss_f: 'm/Boss_Faceset', emo: 'ui/emote1', emo2: 'ui/emote4', bub: 'ui/bubble', ch72: 'it/chest',
};
const VCHARS = ['Villager', 'Villager2', 'Villager3', 'Villager4', 'Villager5', 'Villager6', 'Woman', 'OldMan3'];
const CHARS = [...VCHARS, 'OldMan2', 'Boy', 'Knight', 'RedGladiator', 'SorcererBlack', 'NinjaDark', 'Skeleton', 'SkeletonDemon', 'NinjaRed', 'NinjaGray', 'OldMan', 'Monk', 'Master', 'Inspector', 'Noble', 'Caveman', 'Princess', 'Samurai', 'Eskimo'];
const MONS = ['Slime', 'Slime2', 'Mushroom', 'Bamboo', 'Snake', 'Racoon', 'Spirit', 'Eye', 'Skull', 'Cyclope', 'Beast', 'Lizard', 'Owl', 'Mole', 'Butterfly', 'Bear', 'Panda', 'Spider', 'Mouse', 'Larva', 'Snail', 'Reptile', 'Flam', 'TRex', 'Dragon', 'Bat', 'Bat2', 'Octopus', 'FishMan', 'Axolot', 'Kappa'];
for (const c of CHARS) { IMGS['c_' + c] = 'c/' + c; IMGS['f_' + c] = 'c/' + c + '_f'; }
for (const m of MONS) { IMGS['m_' + m] = 'm/' + m; IMGS['mf_' + m] = 'm/' + m + '_f'; }
const FLAGC = ['Red', 'Yellow', 'Gray', 'Green', 'Brown', 'Blue', 'Black']; for (const c of FLAGC) IMGS['FL' + c] = 'anim/Flag' + c;
const EMO = [1, 4, 7, 10, 13, 19, 21, 28], EMON = ["Gasp", "Angry", "Huh?", "Meh", "Sulky", "Sob", "Alert!", "Dizzy"];
for (const n of EMO) IMGS['emo' + n] = 'ui/emote' + n;
const FXD = { thunder: [20, 28, 8], ice: [32, 32, 10], flam: [25, 30, 8], explosion: [40, 40, 9], rockspike: [54, 48, 10], bigspin: [63, 55, 6], spin: [32, 32, 4], slash: [32, 32, 4], cut: [32, 32, 4], cutx: [32, 32, 4], claw: [32, 32, 4], smoke: [32, 32, 6], circle: [32, 32, 6], spirit: [32, 32, 5], pillar: [30, 41, 9], aura: [25, 24, 5], fireball: [16, 16, 4], energy: [16, 16, 4], shuriken: [16, 16, 2], arrow: [13, 5, 1], kunai: [14, 5, 1], rock: [16, 16, 4], bullet: [7, 8, 1], sparkp: [10, 8, 7], water: [44, 33, 10] };
for (const k in FXD) IMGS['fx_' + k] = 'fx/' + k;
// 직업별 무기 4단계 (대장간에서 업그레이드)
const WPN = {
  none: [['Fork', "Pitchfork"], ['Bone', "Soup Bone"], ['Club', "Legendary Club"], ['Pickaxe', "Miner King's Pickaxe"]],
  knight: [['Sword', "Knight's Sword"], ['Sword2', "Steel Greatsword"], ['Lance', "Knight Order Spear"], ['Lance2', "Paladin's Spear"]],
  barb: [['AxeTool', "Hatchet"], ['Axe', "Battle Axe"], ['Hammer', "Wrecking Hammer"], ['BigSword', "Berserker Greatsword"]],
  mage: [['Stick', "Apprentice Staff"], ['MagicWand', "Mana Staff"], ['Book', "Forbidden Spellbook"], ['Whip', "Lightning Whip"]],
  rogue: [['Ninjaku', "Ninjato"], ['Sai', "Twin Sai"], ['Katana', "Katana"], ['Rapier', "Shadow Rapier"]],
};
const WT = [{ m: 1, c: 0 }, { m: 1.15, c: 0 }, { m: 1.4, c: .03 }, { m: 1.85, c: .06 }, { m: 2.5, c: .1 }]; // 0 = 맨손
const UPC = [null, { g: 150, cu: 3 }, { g: 1500, cu: 4, fe: 6 }, { g: 8000, ag: 6, au: 3 }, { g: 30000, mi: 6, au: 4, gem: 2 }];
const ORES = [['cu', "Copper", 'BarCopper'], ['fe', "Iron", 'BarIron'], ['ag', "Silver", 'BarSilver'], ['au', "Gold", 'BarGold'], ['mi', "Mithril", 'BarMithril'], ['gem', "Gem", 'GemRed']];
const ORN = Object.fromEntries(ORES.map(o => [o[0], o[1]]));
IMGS.rodimg = 'i/w_Stick'; IMGS.w_Stick = 'i/w_Stick'; const WNAMES = new Set(); for (const j in WPN) for (const [w] of WPN[j]) { WNAMES.add(w); IMGS['w_' + w] = 'i/w_' + w; }
function loadImages(onp) { const ks = Object.keys(IMGS); let n = 0; return Promise.all(ks.map(k => new Promise(ok => { const im = new Image(); im.onload = () => { IMG[k] = im; onp(++n / ks.length); ok(); }; im.onerror = () => { onp(++n / ks.length); ok(); }; im.src = 'assets/' + IMGS[k] + '.png'; }))); }

// 사운드 / 음악
let AC = null; const SB = {};
const SFX = ['slash', 'slash2', 'whoosh', 'launch', 'hit', 'hit2', 'impact', 'boom', 'fireball', 'fire', 'magic', 'heal', 'spirit', 'fx', 'coin', 'levelup', 'bonus', 'accept', 'cancel', 'move', 'jump', 'voice', 'voice2', 'alert'];
async function initAudio() { try { AC = new (window.AudioContext || window.webkitAudioContext)(); await Promise.all(SFX.map(async n => { const b = await (await fetch('assets/sfx/' + n + '.mp3')).arrayBuffer(); SB[n] = await AC.decodeAudioData(b); })); } catch (e) { AC = null; } }
function sfx(n, v = .5, r = 1) { if (!AC || !SB[n]) return; const s = AC.createBufferSource(); s.buffer = SB[n]; s.playbackRate.value = r * rnd(.95, 1.05); const g = AC.createGain(); g.gain.value = v * SET.sfx / 80; s.connect(g).connect(AC.destination); s.start(); }
/* 설정: 소리·그림자·밤 조명·화면 크기·화질·데미지 숫자 (이 컴퓨터에 저장) */
const SETK = 'nsrpg_set', SET = { bgm: 35, sfx: 80, shadow: 1, night: 1, zoom: 1, hq: 1, nums: 1 };
try { Object.assign(SET, JSON.parse(localStorage.getItem(SETK) || '{}')); } catch (e) {}
const bgm = new Audio(); bgm.loop = true; bgm.volume = SET.bgm / 100; let bgmName = '';
function music(n) { if (bgmName === n) return; bgmName = n; bgm.src = 'assets/bgm/' + n + '.mp3'; bgm.play().catch(() => {}); }

// ───── 오브젝트 카탈로그: [시트, sx, sy, w, h, 충돌 행 수, 충돌 열 시작, 충돌 열 끝] (타일 단위) ─────
const OB = {
  tree_round: ['N', 0, 0, 2, 2, 1, 0, 1], tree_pine: ['N', 2, 0, 2, 2, 1, 0, 1], tree_dead: ['N', 4, 0, 2, 2, 1, 0, 1], tree_oak: ['N', 6, 0, 2, 2, 1, 0, 1], tree_light: ['N', 16, 0, 2, 2, 1, 0, 1], tree_light2: ['N', 18, 0, 2, 2, 1, 0, 1], tree_pink: ['N', 14, 0, 2, 2, 1, 0, 1],
  big_pine: ['N', 0, 2, 4, 3, 1, 0, 3], big_round: ['N', 4, 2, 4, 3, 1, 0, 3], big_pink: ['N', 12, 2, 4, 3, 1, 0, 3], big_light: ['N', 16, 2, 4, 3, 1, 0, 3], big_light2: ['N', 20, 2, 4, 3, 1, 0, 3], big_dead: ['N', 0, 5, 4, 3, 1, 0, 3],
  oak_green: ['N', 3, 18, 3, 3, 1, 0, 2], oak_pink: ['N', 0, 18, 3, 3, 1, 0, 2], oak_orange: ['N', 9, 18, 3, 3, 1, 0, 2], small_tree: ['N', 6, 8, 2, 2, 1, 0, 1],
  rocks_brown: ['N', 12, 5, 4, 3, 2, 0, 3], rocks_grey: ['N', 16, 5, 4, 3, 2, 0, 3], rock_brown: ['N', 13, 8, 2, 2, 1, 0, 1], rock_grey: ['N', 16, 8, 2, 2, 1, 0, 1], stump: ['N', 0, 8, 2, 2, 1, 0, 1], stump2: ['N', 2, 8, 2, 2, 1, 0, 1],
  boulder: ['N', 0, 12, 2, 2, 1, 0, 1], bamboo: ['N', 11, 8, 1, 3, 1, 0, 0], bamboo_s: ['N', 12, 9, 1, 2, 1, 0, 0], cliff_b: ['N', 15, 10, 4, 3, 2, 0, 3], cliff_g: ['N', 15, 14, 4, 3, 2, 0, 3],
  house_orange: ['HO', 0, 0, 4, 3, 2, 0, 3], house_beige: ['HO', 4, 0, 4, 3, 2, 0, 3], house_orange2: ['HO', 8, 0, 4, 3, 2, 0, 3], house_red: ['HO', 12, 0, 4, 3, 2, 0, 3], shop: ['HO', 16, 0, 3, 3, 2, 0, 2], house_dark: ['HO', 19, 0, 4, 3, 2, 0, 3], house_stone: ['HO', 23, 0, 3, 3, 2, 0, 2], house_wood: ['HO', 26, 0, 3, 3, 2, 0, 2],
  torii: ['HO', 0, 5, 3, 2, 1, 0, 0], tent_brown: ['HO', 0, 7, 3, 3, 2, 0, 2], hut: ['HO', 3, 8, 3, 2, 1, 0, 2], statue_eye: ['HO', 1, 15, 2, 3, 2, 0, 1], buddha: ['HO', 3, 15, 2, 2, 1, 0, 1], buddha2: ['HO', 5, 15, 2, 2, 1, 0, 1],
  banner_r: ['HO', 23, 20, 1, 2, 1, 0, 0], banner_g: ['HO', 25, 20, 1, 2, 1, 0, 0], banner_p: ['HO', 27, 20, 1, 2, 1, 0, 0], arch: ['HO', 29, 20, 3, 2, 1, 0, 0],
  tent1: ['CA', 4, 0, 3, 3, 2, 0, 2], tent2: ['CA', 7, 0, 3, 3, 2, 0, 2], tent3: ['CA', 10, 0, 3, 3, 2, 0, 2], fire1: ['CA', 10, 3, 2, 2, 1, 0, 1], fire2: ['CA', 12, 3, 2, 2, 1, 0, 1], barrel: ['CA', 4, 6, 2, 2, 1, 0, 1], logs: ['CA', 0, 3, 2, 2, 1, 0, 1], table: ['CA', 1, 5, 2, 2, 1, 0, 1],
  ruin: ['AB', 0, 0, 4, 3, 2, 0, 3], ruin2: ['AB', 4, 0, 4, 3, 2, 0, 3], graves: ['AB', 8, 0, 3, 3, 1, 0, 2], moss_house: ['AB', 11, 0, 3, 3, 2, 0, 2], moss_tree: ['AB', 0, 6, 4, 3, 1, 0, 3], moss_tree2: ['AB', 4, 6, 2, 2, 1, 0, 1], moss_statue: ['AB', 9, 5, 2, 2, 1, 0, 1], moss_pillar: ['AB', 2, 3, 1, 3, 1, 0, 0],
  // 기지·부족용 추가 에셋
  igloo: ['HO', 0, 11, 3, 3, 2, 0, 2], igloo2: ['HO', 3, 11, 3, 3, 2, 0, 2], igloo3: ['HO', 6, 11, 3, 3, 2, 0, 2], tower: ['HO', 16, 6, 3, 5, 3, 0, 2], rack: ['HO', 14, 10, 2, 2, 1, 0, 1], rack2: ['HO', 14, 12, 2, 2, 1, 0, 1],
  sack: ['HO', 16, 11, 2, 2, 1, 0, 1], fishb: ['HO', 16, 13, 1, 1, 1, 0, 0], cabbage: ['HO', 17, 13, 1, 1, 1, 0, 0], apples: ['HO', 18, 13, 1, 1, 1, 0, 0], crate2: ['HO', 19, 14, 1, 1, 1, 0, 0],
  spit: ['CA', 8, 3, 2, 2, 1, 0, 1], bedroll: ['EL', 13, 4, 3, 3, 0, 0, 2], lantern: ['CA', 6, 5, 1, 2, 1, 0, 0], signpost: ['CA', 7, 5, 1, 2, 1, 0, 0], bigtent: ['CA', 14, 0, 9, 9, 6, 1, 7], cbarrel: ['CA', 4, 5, 1, 1, 1, 0, 0], crate: ['CA', 3, 7, 1, 1, 1, 0, 0],
};
const NBAN = 7; for (let i = 0; i < NBAN; i++) { OB['tb' + i] = ['HO', 22 + i, 20, 1, 2, 1, 0, 0]; OB['fl' + i] = ['FL' + FLAGC[i], 0, 0, 1, 1, 1, 0, 0]; } // 부족 깃발 7색 + 펄럭이는 깃발
Object.assign(OB, { house_big: ['HO', 25, 7, 4, 5, 3, 0, 3], house_gable: ['HO', 25, 14, 4, 5, 3, 0, 3], watertower: ['HO', 19, 3, 3, 6, 4, 0, 2], oven: ['HO', 29, 4, 3, 4, 3, 0, 2], kiln: ['HO', 29, 11, 2, 2, 1, 0, 1], stall1: ['HO', 16, 16, 3, 2, 1, 0, 2], stall2: ['HO', 19, 16, 3, 2, 1, 0, 2],
  // 실내 가구
  i_shelf: ['EL', 8, 7, 2, 2, 1, 0, 1], i_shelf2: ['EL', 10, 7, 2, 2, 1, 0, 1], i_cab: ['EL', 6, 7, 2, 2, 1, 0, 1], i_drawer: ['EL', 1, 7, 1, 2, 1, 0, 0], i_bshelf: ['EL', 3, 7, 1, 2, 1, 0, 0],
  i_stove: ['EL', 0, 10, 1, 1, 1, 0, 0], i_plant: ['EL', 0, 7, 1, 2, 1, 0, 0], i_curtain: ['EL', 8, 9, 3, 1, 0, 0, 2], i_chest: ['EL', 3, 1, 1, 1, 1, 0, 0], i_pot: ['HO', 21, 13, 1, 1, 1, 0, 0],
  i_barrel: ['HO', 18, 11, 1, 1, 1, 0, 0], i_jar: ['HO', 18, 12, 1, 1, 1, 0, 0], i_bed: ['BD', 0, 0, 2, 3, 2, 0, 1], i_sack: ['EL', 10, 1, 1, 1, 1, 0, 0], i_crate: ['EL', 0, 0, 1, 1, 1, 0, 0] });
OB.post = ['EL', 2, 0, 1, 1, 1, 0, 0]; // 나무 기둥 성벽 (예제 맵과 같은 모양)
const PROPS = [[0, 0], [6, 0], [8, 0], [0, 2], [1, 0], [4, 0], [4, 1], [0, 1], [1, 1], [10, 1], [2, 1], [6, 1], [8, 1], [9, 1]]; PROPS.forEach(([x, y], i) => { OB['pr' + i] = ['EL', x, y, 1, 1, 0, 0, 0]; });
Object.assign(OB, { herbg: ['FI', 0, 3, 3, 3, 1, 0, 2] });
Object.assign(OB, { well: ['DS', 0, 3, 2, 2, 1, 0, 1], smelter: ['HO', 29, 13, 2, 2, 1, 0, 1] });
Object.assign(OB, { road: ['F', 1, 8, 1, 1, 0, 0, 0], plot: ['EL', 14, 5, 1, 1, 0, 0, 0], mine: ['RD', 3, 7, 3, 3, 2, 0, 2], lumber: ['N', 0, 8, 2, 2, 1, 0, 1], quarry: ['N', 16, 5, 4, 3, 2, 0, 3] });
Object.assign(OB, { bwall: ['HO', 11, 9, 1, 1, 1, 0, 0], moss_cabin: ['AB', 11, 0, 3, 3, 2, 0, 2], moss_house2: ['AB', 11, 3, 3, 3, 2, 0, 2], moss_watch: ['AB', 14, 0, 3, 5, 3, 0, 2], moss_big: ['AB', 12, 6, 4, 5, 3, 0, 3], moss_dome: ['AB', 16, 5, 4, 5, 3, 0, 3] });
Object.assign(OB, { cabin: ['HO', 19, 19, 3, 3, 2, 0, 2], stilt: ['HO', 16, 3, 3, 3, 1, 0, 2], silo: ['HO', 19, 9, 2, 5, 3, 0, 1], igloo2: ['HO', 3, 11, 3, 3, 2, 0, 2], igloo3: ['HO', 6, 11, 3, 3, 2, 0, 2], arch: ['HO', 29, 20, 3, 3, 0, 0, 0] });
Object.assign(OB, { // 마을·성벽·방어탑
  wall_h: ['HO', 11, 9, 2, 1, 1, 0, 1], wall_1: ['HO', 11, 9, 1, 1, 1, 0, 0], wall_post: ['HO', 11, 8, 1, 2, 1, 0, 0], wall_tower: ['HO', 8, 8, 2, 2, 2, 0, 1], 
  tow_wood: ['HO', 16, 6, 3, 5, 3, 0, 2], tow_stone: ['TW', 18, 0, 2, 2, 1, 0, 1], tow_sand: ['TW', 12, 0, 2, 2, 1, 0, 1], tow_plant: ['TW', 12, 2, 2, 2, 1, 0, 1], tow_white: ['TW', 12, 4, 2, 2, 1, 0, 1], tow_fire: ['TW', 18, 2, 2, 2, 1, 0, 1], tow_crystal: ['TW', 18, 4, 2, 2, 1, 0, 1],
  wheat: ['EL', 13, 4, 3, 3, 0, 0, 2], cart: ['EL', 0, 3, 2, 2, 1, 0, 1], cart2: ['EL', 2, 3, 2, 2, 1, 0, 1], board: ['EL', 11, 1, 3, 1, 1, 0, 2], laundry: ['EL', 14, 3, 2, 1, 0, 0, 1], watermill: ['WM', 0, 0, 2, 2, 1, 0, 1], sandbag: ['HO', 16, 11, 2, 2, 1, 0, 1], smithy_b: ['HO', 23, 0, 3, 3, 2, 0, 2], brewery_b: ['HO', 26, 0, 3, 3, 2, 0, 2], kitchen_b: ['HO', 12, 0, 4, 3, 2, 0, 3],
});
// 애니메이션 오브젝트: 프레임 폭·높이·개수·fps
const ANIM = { watermill: [34, 36, 3, 6] }; for (let i = 0; i < 7; i++) ANIM['fl' + i] = [16, 16, 4, 8];
// 방어탑: 투사체, 배율, 사거리, 쿨다운
const TOWERS = { moss_watch: ['arrow', 1.1, 140, .9], watertower: ['arrow', 1.2, 190, .7], tower: ['arrow', .8, 120, 1.1], tow_wood: ['arrow', 1, 130, 1], tow_stone: ['rock', 1.3, 130, 1.3], tow_sand: ['arrow', 1.1, 160, .8], tow_plant: ['energy', 1.4, 140, 1], tow_white: ['shuriken', 1.3, 150, .6], tow_fire: ['fireball', 2, 140, 1.4], tow_crystal: ['energy', 2.6, 170, 1] };
const OBK = Object.keys(OB);
const DECOR = [['N', 0, 10], ['N', 1, 10], ['N', 2, 10], ['N', 3, 10], ['N', 4, 10], ['N', 5, 10], ['N', 7, 10], ['N', 0, 11], ['N', 1, 11], ['N', 2, 11], ['N', 3, 11], ['N', 4, 11], ['N', 6, 11], ['FD', 0, 2], ['FD', 1, 2], ['FD', 2, 2], ['FD', 3, 2], ['FD', 5, 2], ['FD', 6, 2]];
const GRASS = [[0, 12], [0, 12], [0, 12], [0, 12], [0, 12], [1, 12], [2, 12], [3, 12], [4, 12], [2, 11], [3, 11]];
// 마칭 스퀘어 타일 (a=좌상 b=우상 c=좌하 d=우하 → a8 b4 c2 d1)
function msTiles(ox, oy, ix, iy) { return { 1: [ox, oy], 2: [ox + 2, oy], 3: [ox + 1, oy], 4: [ox, oy + 2], 5: [ox, oy + 1], 6: [ox + 1, oy + 1], 7: [ix + 1, iy + 1], 8: [ox + 2, oy + 2], 9: [ox + 1, oy + 1], 10: [ox + 2, oy + 1], 11: [ix, iy + 1], 12: [ox + 1, oy + 2], 13: [ix + 1, iy], 14: [ix, iy], 15: [ox + 1, oy + 1] }; }
const HERBD = new Set([7, 8, 10, 12, 13, 14, 15, 16, 17, 18]); // 꽃 장식 = 뽑으면 약초
const DIRT = msTiles(0, 7, 5, 8), WATER = msTiles(0, 6, 5, 7);
// 벌목·채석 가능한 오브젝트: [자원, 체력]
const CHOP = {};
for (const k of ['tree_round', 'tree_pine', 'tree_dead', 'tree_oak', 'tree_light', 'tree_light2', 'tree_pink', 'small_tree', 'oak_green', 'oak_pink', 'oak_orange', 'moss_tree2', 'bamboo', 'bamboo_s']) CHOP[k] = ['w', 4];
for (const k of ['big_pine', 'big_round', 'big_pink', 'big_light', 'big_light2', 'big_dead', 'moss_tree']) CHOP[k] = ['w', 7];
for (const k of ['stump', 'stump2']) CHOP[k] = ['w', 2];
for (const k of ['rock_brown', 'rock_grey', 'boulder', 'moss_pillar']) CHOP[k] = ['s', 4];
for (const k of ['rocks_brown', 'rocks_grey']) CHOP[k] = ['s', 7];

// ───── 월드: 지형 함수 ─────
const ZONES = {
  village: { x: 60 + OX, y: 45 + OY, name: "Hwanjang Village", music: 'village' },
  bamboo: { x: 100 + OX, y: 42 + OY, name: "Bamboo Forest", music: 'field' },
  bandit: { x: 60 + OX, y: 12 + OY, name: "Red Flavor Bandits", music: 'field' },
  grave: { x: 18 + OX, y: 48 + OY, name: "Kim Bones Graveyard", music: 'ruins' },
  lake: { x: 78 + OX, y: 74 + OY, name: "Seasick Lake", music: 'field' },
};
const inCore = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const coastW = y => 6 + fbm(.3, y * .045, 71) * 7;   // 서쪽 해안선
const coastS = x => H - 8 + fbm(x * .045, .7, 73) * 7; // 남쪽 해안선
const hwX = y => 90 + fbm(3.3, y * .012, 5) * 50;    // 북쪽으로 끝없이 이어지는 큰길
const hwY = x => 64 + fbm(x * .012, 7.7, 6) * 50;    // 동쪽으로 끝없이 이어지는 큰길
const HWN = Math.round(hwX(0)), HWE = Math.round(hwY(W));
function baseV(x, y) { // 0 풀 1 흙 2 물 (꼭짓점 단위)
  if (x < coastW(y) || y > coastS(x)) return isleAt(x, y) ? 0 : 2;
  if (!inCore(x, y)) { const st = siteAt(x, y); if (st) { const v = siteV(st, x, y); if (v >= 0) return v; } }
  const vd = Math.hypot(x - VX, y - VY);
  if (vd > 18 && fbm((x - OX) * .09 + 40, (y - OY) * .09, 21) > .42) return 2;
  if (vd > 60 && fbm(x * .03, y * .03, 88) > .37) return 2;
  if (y < 0) { const r = Math.round(hwX(y)); if (x >= r && x <= r + 2) return 1; }
  if (x > W) { const r = Math.round(hwY(x)); if (y >= r && y <= r + 2) return 1; }
  if (fbm(x * .11, y * .11, 45) > .48 || trailV(x, y)) return 1;
  return 0;
}
// 코어 지역 덮어쓰기 (광장·호수·길)
const CW = W + 1, CO = new Int8Array(CW * (H + 1)).fill(-1), RC = new Int8Array(CW * (H + 1));
function rawV(x, y) {
  if (x >= 0 && y >= 0 && x <= W && y <= H) { const o = CO[y * CW + x]; return o >= 0 ? o : RC[y * CW + x]; }
  const c = campNear(x, y, 16);
  if (c) { const d = Math.hypot(x - c.cx, (y - c.cy) * 1.25); if (d < 7.5) return 1; if (d < 16) { const b = baseV(x, y); return b === 2 ? 0 : b; } }
  return baseV(x, y);
}
// 꼭짓점 청크: 여백을 두고 계산 → 청크 경계에서도 끊김 없음
const VCH = new Map(), VM = 10, VK = 4, VS = CH + VM * 2;
function vchunk(cx, cy) {
  const key = K2(cx, cy); let v = VCH.get(key); if (v) return v;
  const a = new Uint8Array(VS * VS), x0 = cx * CH - VM, y0 = cy * CH - VM;
  for (let j = 0; j < VS; j++) for (let i = 0; i < VS; i++) a[j * VS + i] = rawV(x0 + i, y0 + j);
  const b = a.slice();
  for (let j = 1; j < VS - 1; j++) for (let i = 1; i < VS - 1; i++) if (a[j * VS + i] === 1) { let w = false; for (let dy = -1; dy <= 1 && !w; dy++) for (let dx = -1; dx <= 1; dx++) if (a[(j + dy) * VS + i + dx] === 2) { w = true; break; } if (w) b[j * VS + i] = 0; }
  for (let it = 0; it < VK; it++) for (const val of [2, 1]) { const s = b.slice();
    for (let j = 0; j < VS - 1; j++) for (let i = 0; i < VS - 1; i++) { const p = j * VS + i, m = (s[p] === val) * 8 + (s[p + 1] === val) * 4 + (s[p + VS] === val) * 2 + (s[p + VS + 1] === val);
      if (m === 6 || m === 9) for (const q of [p, p + 1, p + VS, p + VS + 1]) if (val === 2 || b[q] === 0) b[q] = val; } }
  v = new Uint8Array(CH * CH); for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) v[j * CH + i] = b[(j + VM) * VS + i + VM];
  VCH.set(key, v); return v; }
const vAt0 = (x, y) => vchunk(x >> 5, y >> 5)[((y & 31) << 5) | (x & 31)];
const VD = new Set(); // 마을 흙길·광장 (건물에 따라 자동 생성)
const vAt = (x, y) => { const v = vAt0(x, y); return v === 0 && VD.has(K2(x, y)) ? 1 : v; };

// ───── 코어 지역 생성 (마을·길) ─────
const TOWN = [];
function mkObj(key, tx, ty, extra) { const d = OB[key]; return Object.assign({ key, d, tx, ty, w: d[3], h: d[4], y: (ty + d[4]) * TS, forced: true }, extra || {}); }
function genCore() {
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x <= W && y <= H) CO[y * CW + x] = v; };
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) RC[y * CW + x] = baseV(x, y);
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const L = ZONES.lake, ld = Math.hypot(x - L.x, (y - L.y) * 1.3) + fbm((x - OX) * .2, (y - OY) * .2, 9) * 3;
    if (ld < 8) { set(x, y, 2); continue; }
    for (const k in ZONES) { if (k === 'lake') continue; const z = ZONES[k]; if (Math.hypot(x - z.x, y - z.y) < 15 && RC[y * CW + x] === 2) { set(x, y, 0); break; } }
  }
  for (let y = PUBMINE[1] - 4; y <= PUBMINE[1] + 9; y++) for (let x = PUBMINE[0] - 6; x <= PUBMINE[0] + 9; x++) if (Math.hypot((x - PUBMINE[0] - 1.5) / 7.5, (y - PUBMINE[1] - 2.5) / 6.5) < 1) set(x + OX, y + OY, 0);
  const rect = (x0, y0, x1, y1) => { x0 += OX; x1 += OX; y0 += OY; y1 += OY; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (rawV(x, y) !== 2) set(x, y, 1); };
  rect(52, 40, 68, 50); rect(53, 8, 67, 16); rect(11, 42, 26, 55); rect(94, 38, 104, 46); rect(FARM.x0 - OX - 1, FARM.y0 - OY - 1, FARM.x0 - OX + FARM.w + 1, FARM.y0 - OY + FARM.h + 2); rect(PUBMINE[0] - 2, PUBMINE[1] - 1, PUBMINE[0] + 5, PUBMINE[1] + 5);
  placeTown();
  for (const o of TOWN) for (let y = o.ty - 1; y <= o.ty + o.h + 1; y++) for (let x = o.tx - 1; x <= o.tx + o.w + 1; x++) if (rawV(x, y) === 2) set(x, y, 0);
  const occ = new Uint8Array(W * H); for (const o of TOWN) for (let y = o.ty; y < o.ty + o.h; y++) for (let x = o.tx; x < o.tx + o.w; x++) if (inCore(x, y)) occ[y * W + x] = 1;
  const wat = (x, y) => rawV(x, y) === 2 || rawV(x + 1, y) === 2 || rawV(x, y + 1) === 2 || rawV(x + 1, y + 1) === 2;
  const roads = [[60 + OX, 40 + OY, 60 + OX, 16 + OY], [68 + OX, 45 + OY, 94 + OX, 42 + OY], [52 + OX, 46 + OY, 26 + OX, 48 + OY], [60 + OX, 50 + OY, 74 + OX, 64 + OY], [104 + OX, 42 + OY, W - 3, HWE], [60 + OX, 8 + OY, HWN, 2]];
  for (const r of roads) carveRoad(r[0], r[1], r[2], r[3], occ, wat, set);
  for (let y = 0; y <= 2; y++) for (let x = HWN; x <= HWN + 2; x++) if (rawV(x, y) === 0) set(x, y, 1);
  for (let x = W - 3; x <= W; x++) for (let y = HWE; y <= HWE + 2; y++) if (rawV(x, y) === 0) set(x, y, 1);
}
function carveRoad(x0, y0, x1, y1, occ, wat, set) {
  const N = W * H, dist = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), s = y0 * W + x0, g = y1 * W + x1; dist[s] = 0;
  const hp = [[0, s]]; // 최소 힙
  const push = it => { hp.push(it); let i = hp.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hp[p][0] <= hp[i][0]) break; [hp[p], hp[i]] = [hp[i], hp[p]]; i = p; } };
  const pop = () => { const t = hp[0], e = hp.pop(); if (hp.length) { hp[0] = e; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < hp.length && hp[l][0] < hp[m][0]) m = l; if (r < hp.length && hp[r][0] < hp[m][0]) m = r; if (m === i) break; [hp[m], hp[i]] = [hp[i], hp[m]]; i = m; } } return t; };
  while (hp.length) { const [dc, c] = pop(); if (dc > dist[c]) continue; if (c === g) break; const cx = c % W, cy = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 2 || ny < 2 || nx >= W - 2 || ny >= H - 2) continue; const n = ny * W + nx;
      if (occ[n] || wat(nx, ny)) continue; const cost = 1 + hash2(nx >> 2, ny >> 2, 13) * 1.5 + (rawV(nx, ny) === 1 ? -.6 : 0);
      if (dist[c] + cost < dist[n]) { dist[n] = dist[c] + cost; prev[n] = c; push([dist[n], n]); } } }
  if (prev[g] < 0) return;
  let c = g; while (c >= 0) { const cx = c % W, cy = (c / W) | 0; for (let dy = 0; dy <= 2; dy++) for (let dx = 0; dx <= 2; dx++) { const x = cx + dx, y = cy + dy; if (x <= W && y <= H && rawV(x, y) === 0) set(x, y, 1); } c = prev[c]; }
}
function placeTown() {
  const ao = (k, x, y) => TOWN.push(mkObj(k, x + OX, y + OY));
  // 환장리
  ao('house_orange', 49, 37); ao('shop', 54, 37); ao('house_red', 63, 37); ao('house_beige', 67, 37);
  ao('house_wood', 47, 41); ao('house_stone', 70, 40); ao('house_dark', 51, 51); ao('house_orange2', 65, 51);
  ao('buddha', 59, 44); ao('banner_r', 57, 40); ao('banner_g', 62, 40); ao('barrel', 50, 48); 
  ao('brewery_b', PUBBREW[0], PUBBREW[1]); // 공용 양조간: 누구나 들어가서 물약을 만들어요
  // 산적단
  ao('tent1', 53, 5); ao('tent2', 58, 4); ao('tent3', 64, 5); ao('fire1', 59, 11); ao('barrel', 54, 13); ao('logs', 65, 13); ao('banner_r', 62, 9); ao('banner_r', 56, 9);
  // 공동묘지
  ao('graves', 12, 42); ao('graves', 22, 42); ao('graves', 12, 52); ao('graves', 22, 52); ao('ruin', 7, 37); ao('ruin2', 23, 37); ao('moss_house', 6, 50); ao('moss_statue', 17, 41); ao('moss_pillar', 15, 44); ao('moss_pillar', 21, 44); ao('dgate', 17, 46); ao('lantern', 16, 47); ao('lantern', 20, 47);
  // 대나무 숲 사당
  ao('torii', 98, 36); ao('statue_eye', 99, 39);
  // 시범 농장 자리 (길이 비켜가게) · 환장 폐광
  for (let j = 0; j < FARM.h; j++) for (let i = 0; i < FARM.w; i++) ao('plot', FARM.x0 - OX + i, FARM.y0 - OY + j);
  ao('mine', PUBMINE[0], PUBMINE[1]); TOWN[TOWN.length - 1].pub = true; ao('lantern', PUBMINE[0] - 1, PUBMINE[1] + 1); ao('crate', PUBMINE[0] + 3, PUBMINE[1] + 2);
}
const PUBMINE = [42, 31];
const PUBBREW = [56, 49];

// ───── 부족 캠프 (64x64 지역마다 0~1개) ─────
const RG = 64, campCache = new Map();
const TT = [
  { k: 'cave', n: "Caveman", war: ['Caveman'], chief: 'Caveman', side: ['hut', 'tent_brown', 'hut', 'logs'], gift: "Mammoth Meat" },
  { k: 'ice', n: "Ice", war: ['Eskimo'], chief: 'Eskimo', side: ['igloo', 'igloo2', 'igloo3', 'igloo'], gift: "Frozen Fish" },
  { k: 'sam', n: "Samurai", war: ['Samurai'], chief: 'Master', side: ['torii', 'house_wood', 'tent3', 'house_wood'], gift: "Green Tea" },
  { k: 'ninja', n: "Ninja", war: ['NinjaGray', 'NinjaRed'], chief: 'NinjaDark', side: ['tent2', 'tent3', 'house_dark', 'rack2'], gift: "Shuriken Set" },
  { k: 'bone', n: "Skeleton", war: ['Skeleton', 'SkeletonDemon'], chief: 'SkeletonDemon', side: ['graves', 'ruin', 'moss_house', 'graves'], gift: "Calcium Milk" },
  { k: 'knight', n: "Knight Order", war: ['Knight'], chief: 'Noble', side: ['tent1', 'tent2', 'house_stone', 'tent1'], gift: "Silverware" },
  { k: 'glad', n: "Gladiator", war: ['RedGladiator'], chief: 'RedGladiator', side: ['tent1', 'rack', 'tent3', 'rack2'], gift: "Protein Shake" },
  { k: 'monk', n: "Monk", war: ['Monk'], chief: 'Master', side: ['buddha', 'hut', 'buddha2', 'statue_eye'], gift: "Incense" },
];
const TNAMES = ["Beef Bone Soup", "Mint Choco", "Dip-it", "Pour-it", "Monday Blues", "3 AM", "Pickled Radish", "Sock Thief", "Ooga Booga", "Boomer", "Sesame Leaf Debate", "Ramen Broth", "Couch Potato", "Overtime", "Tanghulu", "Kimchi Fridge", "Mackerel", "Clay Pot", "Bald Eagle", "Pork Belly", "Barefoot", "Snorer", "Penny Pincher", "Karaoke", "Pebble", "Pork Bone Stew", "Soft-boiled Egg", "Count-off Game", "Group Chat", "Snooze Button"];
const STN = { neutral: "Neutral", ally: "Allied", war: "At War", conquered: "Conquered" }, STC = { neutral: '#f0e6a0', ally: '#7dff8a', war: '#ff7a5a', conquered: '#9ff' };
let SAVED_T = {}; // 저장된 부족 관계
function campOf(rx, ry) { return null; /* 봇 부족 없음 (사람 부족만) */
  const key = K2(rx, ry); if (campCache.has(key)) return campCache.get(key);
  let c = null; const x0 = rx * RG, y0 = ry * RG;
  const core = x0 < W + 6 && x0 + RG > -6 && y0 < H + 6 && y0 + RG > -6;
  if (!core && hash2(rx, ry, 301) < .62) {
    const cx = x0 + 16 + Math.floor(hash2(rx, ry, 302) * 32), cy = y0 + 16 + Math.floor(hash2(rx, ry, 303) * 32);
    let ok = cx > coastW(cy) + 18 && cy < coastS(cx) - 18;
    for (let a = 0; a < 8 && ok; a++) if (baseV(Math.round(cx + Math.cos(a * .785) * 8), Math.round(cy + Math.sin(a * .785) * 6)) === 2) ok = false;
    if (ok && baseV(cx, cy) === 2) ok = false;
    if (ok) c = makeCamp(rx, ry, cx, cy);
  }
  campCache.set(key, c); return c; }
function campNear(x, y, r) { for (let ry = Math.floor((y - r) / RG); ry <= Math.floor((y + r) / RG); ry++) for (let rx = Math.floor((x - r) / RG); rx <= Math.floor((x + r) / RG); rx++) { const c = campOf(rx, ry); if (c && Math.hypot(x - c.cx, y - c.cy) < r) return c; } return null; }
function makeCamp(rx, ry, cx, cy) {
  const ty = TT[Math.floor(hash2(rx, ry, 304) * TT.length)], name = TNAMES[Math.floor(hash2(rx, ry, 305) * TNAMES.length)] + " Tribe";
  const dist = Math.hypot(cx - VX, cy - VY), lv = clamp(Math.round(6 + dist / 6), 6, 190), bn = Math.floor(hash2(rx, ry, 306) * NBAN);
  const T = { id: rx + ',' + ry, name, ty, cx, cy, x: cx * TS + 8, y: cy * TS + 8, lv, bn, st: 'neutral', rel: 20, tt: 0, mt: 0, warn: -99, objs: [], mem: [] };
  const sv = SAVED_T[T.id]; if (sv) { if (STN[sv.st]) T.st = sv.st; T.rel = +sv.rel || 0; }
  const o = (k, x, y) => T.objs.push(mkObj(k, cx + x, cy + y, { camp: T }));
  o('bigtent', -4, -11); o('fire1', -1, 2); o('tb' + bn, -3, -2); o('tb' + bn, 3, -2);
  const sides = [[-12, -6], [9, -6], [-11, 4], [8, 4]]; sides.forEach(([x, y], i) => o(ty.side[i], x, y));
  o('cbarrel', -5, 1); o('crate', 5, 1);
  T.mem.push({ type: ty.chief, x: cx * TS + 8, y: (cy - 1) * TS + 10, lv: lv + 3, chief: true, tribe: T, mob: null, respawn: 0 });
  const ring = [[-6, 1], [6, 2], [-3, 5], [3, 5], [-7, 6], [7, 6]], n = Math.min(6, 4 + Math.floor(lv / 40));
  for (let i = 0; i < n; i++) T.mem.push({ type: ty.war[i % ty.war.length], x: (cx + ring[i][0]) * TS + 8, y: (cy + ring[i][1]) * TS + 8, lv, tribe: T, mob: null, respawn: 0 });
  return T; }
function nearbyTribes(rr) { const out = [], prx = Math.floor(P.x / TS / RG), pry = Math.floor(P.y / TS / RG);
  for (let ry = pry - rr; ry <= pry + rr; ry++) for (let rx = prx - rr; rx <= prx + rr; rx++) { const c = campOf(rx, ry); if (c) out.push(c); }
  return out.sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)); }

// ───── 타일 청크 (지형·오브젝트·스폰·상자) ─────
const TCH = new Map();
function forcedFor(cx, cy) { const out = [], x0 = cx * CH, y0 = cy * CH, x1 = x0 + CH, y1 = y0 + CH;
  const ov = o => o.tx < x1 && o.tx + o.w > x0 && o.ty < y1 && o.ty + o.h > y0;
  if (x0 < W && y0 < H && x1 > 0 && y1 > 0) for (const o of TOWN) if (ov(o)) out.push(o);
  for (let ry = Math.floor((y0 - 20) / RG); ry <= Math.floor((y1 + 20) / RG); ry++) for (let rx = Math.floor((x0 - 20) / RG); rx <= Math.floor((x1 + 20) / RG); rx++) { const c = campOf(rx, ry); if (c) for (const o of c.objs) if (ov(o)) out.push(o); }
  return out; }
function tchunk(cx, cy) {
  const key = K2(cx, cy); let c = TCH.get(key); if (c) return c;
  const N = CH * CH; c = { cx, cy, wm: new Uint8Array(N), dm: new Uint8Array(N), solid: new Uint8Array(N), occ: new Uint8Array(N), dec: new Int16Array(N).fill(-1), gr: new Uint8Array(N), objs: [], spawns: [], chests: [], cv: null };
  TCH.set(key, c); const x0 = cx * CH, y0 = cy * CH;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) { const tx = x0 + x, ty = y0 + y, i = y * CH + x;
    const a = vAt(tx, ty), b = vAt(tx + 1, ty), d = vAt(tx, ty + 1), e = vAt(tx + 1, ty + 1);
    const wm = (a === 2) * 8 + (b === 2) * 4 + (d === 2) * 2 + (e === 2); c.wm[i] = wm; c.dm[i] = (a === 1) * 8 + (b === 1) * 4 + (d === 1) * 2 + (e === 1);
    if ((a === 2) + (b === 2) + (d === 2) + (e === 2) >= 2) c.solid[i] = 1; c.gr[i] = Math.floor(hash2(tx, ty, 7) * GRASS.length); }
  for (const o of forcedFor(cx, cy)) { const [, , , w, h, fr, c0, c1] = o.d;
    for (let y = o.ty; y < o.ty + h; y++) for (let x = o.tx; x < o.tx + w; x++) { if (x < x0 || y < y0 || x >= x0 + CH || y >= y0 + CH) continue; const i = (y - y0) * CH + (x - x0); c.occ[i] = 1; if (y >= o.ty + h - fr && x >= o.tx + c0 && x <= o.tx + c1) c.solid[i] = 1; }
    if (o.tx >= x0 && o.tx < x0 + CH && o.ty >= y0 && o.ty < y0 + CH) c.objs.push(o); }
  natureChunk(c); siteChunk(c);
  for (let i = 0; i < N; i++) { if (c.occ[i] || c.solid[i] || c.wm[i] || c.dm[i]) continue; const tx = x0 + (i & 31), ty = y0 + (i >> 5); { const d = decorFix(c, i, tx, ty, hash2(tx, ty, 55) < .07 ? Math.floor(hash2(tx, ty, 56) * 19) : -1); if (d >= 0 && (d !== SHERB || hash2(tx, ty, 616) < .12)) c.dec[i] = d; } }
  spawnChunk(c); clearNat(c);
  return c; }
const tAt = (tx, ty) => tchunk(tx >> 5, ty >> 5), li = (tx, ty) => ((ty & 31) << 5) | (tx & 31);
function natureKey0(x, y, h, h2) {
  if (Math.hypot(x - VX, y - VY) < 13 || campNear(x, y, 18)) return null;
  if (inCore(x, y)) {
    const bz = Math.hypot(x - ZONES.bamboo.x, y - ZONES.bamboo.y); if (bz < 17 && bz > 6) return h < .85 ? 'BAMBOO' : null;
    let z = null; for (const k in ZONES) { const zz = ZONES[k]; if (k !== 'lake' && Math.hypot(x - zz.x, y - zz.y) < 11) z = k; }
    if (z) return z !== 'village' && h < .15 ? pickH(['tree_round', 'stump', 'rock_brown'], h2) : null;
    if (Math.hypot(x - ZONES.grave.x, y - ZONES.grave.y) < 22) return h < .5 ? pickH(['moss_tree', 'moss_tree2', 'tree_dead', 'big_dead', 'moss_pillar'], h2) : null;
  } else if (fbm(x * .015, y * .015, 61) < -.28) return h < .45 ? pickH(['moss_tree', 'moss_tree2', 'tree_dead', 'big_dead', 'moss_pillar', 'graves', 'ruin2', 'rock_grey', 'moss_statue'], h2) : null;
  const m = fbm((x - OX) * .09, (y - OY) * .09, 31), north = y < 22 + OY, east = x > W + 30;
  if (m > .22) return h < .88 ? pickH(north ? ['big_pine', 'tree_pine', 'tree_pine', 'big_pine', 'tree_dead'] : east ? ['big_pink', 'tree_pink', 'oak_pink', 'big_light', 'oak_orange', 'tree_light2'] : ['big_round', 'big_light', 'big_light2', 'tree_round', 'tree_light', 'oak_green', 'big_pink', 'tree_pink'], h2) : null;
  if (m > .05) return h < .5 ? pickH(['tree_round', 'tree_light', 'tree_light2', 'small_tree', 'tree_oak', 'oak_green', 'oak_orange', 'tree_pink'], h2) : null;
  if (h < .13) return pickH(['rock_grey', 'rock_brown', 'stump', 'stump2', 'boulder'], h2);
  if (h < .18) return pickH(['rocks_brown', 'rocks_grey'], h2);
  return null; }
function placeNat(c, key, tx, ty) { const d = OB[key], w = d[3], h = d[4], x0 = c.cx * CH, y0 = c.cy * CH;
  if (tx < x0 || ty < y0 || tx + w > x0 + CH || ty + h > y0 + CH) return null;
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) { const i = (y - y0) * CH + (x - x0); if (c.occ[i] || c.wm[i] || c.dm[i] || c.solid[i]) return null; }
  const o = { key, d, tx, ty, w, h, y: (ty + h) * TS, nat: true }; c.objs.push(o); markNat(c, o, 1); return o; }
function markNat(c, o, v) { const [, , , w, h, fr, c0, c1] = o.d, x0 = c.cx * CH, y0 = c.cy * CH;
  for (let y = o.ty; y < o.ty + h; y++) for (let x = o.tx; x < o.tx + w; x++) { const i = (y - y0) * CH + (x - x0); c.occ[i] = v; if (y >= o.ty + h - fr && x >= o.tx + c0 && x <= o.tx + c1) c.solid[i] = v; } }
function natureChunk(c) { const x0 = c.cx * CH, y0 = c.cy * CH; // 4x4 칸마다 하나 → 청크 경계 이음새 없음
  for (let gy = 0; gy < CH; gy += 4) for (let gx = 0; gx < CH; gx += 4) { const tx = x0 + gx, ty = y0 + gy, h = hash2(tx, ty, 99), h2 = hash2(tx, ty, 98);
    const key = natureKey(tx + 2, ty + 2, h, h2); if (!key) continue;
    if (key === 'BAMBOO') { for (let k = 0; k < 3; k++) { const bx = tx + Math.floor(hash2(tx + k, ty, 95) * 4), by = ty + Math.floor(hash2(tx, ty + k, 94) * 2); placeNat(c, hash2(bx, by, 93) < .65 ? 'bamboo' : 'bamboo_s', bx, by); } continue; }
    const d = OB[key]; placeNat(c, key, tx + Math.floor(hash2(tx, ty, 97) * (5 - d[3])), ty + Math.floor(hash2(tx, ty, 96) * (5 - d[4]))); } }
function spawnChunk(c) { const x0 = c.cx * CH, y0 = c.cy * CH;
  for (let i = 0; i < 10; i++) { const lx = 2 + Math.floor(hash2(c.cx * 13 + i, c.cy, 211) * 28), ly = 2 + Math.floor(hash2(c.cx, c.cy * 17 + i, 212) * 28), k = ly * CH + lx, tx = x0 + lx, ty = y0 + ly;
    if (c.solid[k] || c.occ[k] || c.wm[k]) continue; const dv = Math.hypot(tx - VX, ty - VY); if (dv < 16 || campNear(tx, ty, 24)) continue;
    const px = tx * TS + 8, py = ty * TS + 8; if (c.spawns.some(s => Math.abs(s.x - px) < 90 && Math.abs(s.y - py) < 90)) continue;
    const r1 = hash2(tx, ty, 213), r2 = hash2(tx, ty, 214); let type, lv;
    if (inCore(tx, ty)) { const zb = Math.hypot(tx - ZONES.bamboo.x, ty - ZONES.bamboo.y), zn = Math.hypot(tx - ZONES.bandit.x, ty - ZONES.bandit.y), zg = Math.hypot(tx - ZONES.grave.x, ty - ZONES.grave.y), zl = Math.hypot(tx - ZONES.lake.x, ty - ZONES.lake.y);
      if (zg < 20) { type = pickH(['Skeleton', 'Skeleton', 'Spirit', 'Skull', 'Eye', 'SkeletonDemon'], r1); lv = 17 + Math.floor(r2 * 6); }
      else if (zn < 18) { type = pickH(['NinjaRed', 'NinjaGray', 'Caveman'], r1); lv = 10 + Math.floor(r2 * 5); }
      else if (zb < 20) { type = pickH(['Bamboo', 'Bamboo', 'Snake', 'Racoon'], r1); lv = 5 + Math.floor(r2 * 5); }
      else if (zl < 18) { type = pickH(['Lizard', 'Mole', 'Owl'], r1); lv = 8 + Math.floor(r2 * 4); }
      else if (dv < 26) { type = pickH(['Slime', 'Slime', 'Slime2', 'Mushroom'], r1); lv = 1 + Math.floor((dv - 12) / 4); }
      else { type = pickH(['Cyclope', 'Racoon', 'Mole', 'Slime2', 'Owl'], r1); lv = 8 + Math.floor(dv / 6); } }
    else { const B = fbm(tx * .015, ty * .015, 61), m = fbm((tx - OX) * .09, (ty - OY) * .09, 31);
      type = B < -.28 ? pickH(['Skeleton', 'Spirit', 'Skull', 'Eye', 'SkeletonDemon', 'Bat', 'Flam', 'Spider', dv > 90 ? 'Dragon' : 'Bat'], r1) : m > .05 ? pickH(['Snake', 'Racoon', 'Owl', 'Mushroom', 'Beast', 'Bamboo', 'Bear', 'Panda', 'Spider', 'Bat2'], r1) : pickH(['Slime2', 'Mole', 'Cyclope', 'Lizard', 'Butterfly', 'Slime', 'Mouse', 'Larva', 'Snail', dv > 120 ? 'TRex' : 'Reptile'], r1);
      lv = clamp(Math.round(6 + dv / 6) + Math.floor(r2 * 5) - 2, 1, 199); } type = bioMon(tx, ty, type, r2);
    const n = hash2(tx, ty, 215) < .12 ? 2 : 1, elite = hash2(tx, ty, 41) < .04;
    for (let j = 0; j < n; j++) c.spawns.push({ type, x: px + j * 10, y: py + j * 6, lv, mob: null, respawn: 0, elite }); }
  slimeRing(c, x0, y0);
  for (let i = 0; i < 5; i++) { if (hash2(c.cx * 3 + i, c.cy, 220) > .55) continue; const lx = 2 + Math.floor(hash2(c.cx * 19 + i, c.cy, 221) * 28), ly = 2 + Math.floor(hash2(c.cx, c.cy * 23 + i, 222) * 28), k = ly * CH + lx, tx = x0 + lx, ty = y0 + ly;
    if (c.solid[k] || c.occ[k] || c.wm[k]) continue; const dv = Math.hypot(tx - VX, ty - VY); if (dv < 15 || campNear(tx, ty, 22)) continue; const px = tx * TS + 8, py = ty * TS + 8; if (c.spawns.some(s => Math.abs(s.x - px) < 60 && Math.abs(s.y - py) < 60)) continue;
    const type = animalSpawn(tx, ty, hash2(tx, ty, 223), inCore(tx, ty), dv, fbm((tx - OX) * .09, (ty - OY) * .09, 31), fbm(tx * .015, ty * .015, 61)), lv = clamp(Math.round(3 + dv / 7) + Math.floor(hash2(tx, ty, 224) * 4), 1, 199);
    const n = /chicken|cow|pig|horse$|hyena/.test(type) && hash2(tx, ty, 225) < .6 ? 2 + Math.floor(hash2(tx, ty, 226) * 2) : 1; for (let j = 0; j < n; j++) c.spawns.push({ type, x: px + j * 12, y: py + (j % 2) * 9, lv, mob: null, respawn: 0 }); }
  for (let i = 0; i < 5; i++) { if (hash2(c.cx * 7 + i, c.cy, 230) > .65) continue; const lx = 2 + Math.floor(hash2(c.cx * 13 + i, c.cy, 231) * 28), ly = 2 + Math.floor(hash2(c.cx, c.cy * 17 + i, 232) * 28), k = ly * CH + lx, tx = x0 + lx, ty = y0 + ly;
    if (c.wm[k] !== 15 || tx < IOX + 400) continue; const dv = Math.hypot(tx - VX, ty - VY); if (dv < 10) continue; const px = tx * TS + 8, py = ty * TS + 8, r = hash2(tx, ty, 233);
    const nearLake = Math.hypot(tx - ZONES.lake.x, ty - ZONES.lake.y) < 30, type = r < (nearLake ? .25 : .4) ? 'A_fish' : r < (nearLake ? .32 : .5) ? 'A_frog' : r < (nearLake ? .78 : .62) ? 'A_croc' : pickH(['Octopus', 'FishMan', 'Axolot', 'Kappa'], hash2(tx, ty, 234)), lv = clamp(Math.round(4 + dv / 6) + Math.floor(hash2(tx, ty, 235) * 4), 1, 199);
    const n = type === 'A_fish' ? 2 + Math.floor(hash2(tx, ty, 236) * 2) : 1; for (let j = 0; j < n; j++) c.spawns.push({ type, x: px + j * 10, y: py + (j % 2) * 8, lv, mob: null, respawn: 0 }); }
  { const L = ZONES.lake; let n = 0; for (let k = 0; k < CH * CH && n < 3; k += 23) { const tx = x0 + (k & 31), ty = y0 + (k >> 5); if (c.wm[k] !== 15 || Math.hypot(tx - L.x, ty - L.y) > 30 || hash2(tx, ty, 240) > .7) continue; c.spawns.push({ type: 'A_croc', x: tx * TS + 8, y: ty * TS + 8, lv: 8 + Math.floor(hash2(tx, ty, 241) * 6), mob: null, respawn: 0 }); n++; } } // 멀미 호수엔 악어가 꼭 살아요
  if (Math.floor(ZONES.grave.x / CH) === c.cx && Math.floor(ZONES.grave.y / CH) === c.cy) c.spawns.push({ type: 'Boss', x: ZONES.grave.x * TS + 8, y: ZONES.grave.y * TS + 8, lv: 30, mob: null, respawn: 0, boss: true });
  seaSpawns(c, x0, y0); const T = campOf(Math.floor(x0 / RG), Math.floor(y0 / RG)); if (T && T.cx >= x0 && T.cx < x0 + CH && T.cy >= y0 && T.cy < y0 + CH) for (const s of T.mem) c.spawns.push(s); }

// 충돌: 지형·오브젝트 + 내 건물(동적)
const DS = new Set(), BO = new Set();
function solidAt(tx, ty) { if (tx < IOX + 400) { const r = INTR; if (!r) return true; const x = tx - IOX; return x < 0 || ty < 0 || x >= r.W || ty >= r.H || r.grid[ty * r.W + x] === 1; } return tAt(tx, ty).solid[li(tx, ty)] === 1 || DS.has(K2(tx, ty)); }
const blocked = (px, py) => solidAt(Math.floor(px / TS), Math.floor(py / TS));

// 바닥 청크 그림
function chunkCanvas(c) { if (c.cv) return c.cv; const cv = document.createElement('canvas'); cv.width = cv.height = CH * TS; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) { const i = y * CH + x, px = x * TS, py = y * TS, wm = c.wm[i], dm = c.dm[i];
    paintGround(g, c, x, y, px, py); if (wm) continue;
    const d = dm ? -1 : c.dec[i]; if (d >= 0) { const [sh, sx, sy] = DECOR[d]; g.drawImage(IMG[sh], sx * TS, sy * TS, TS, TS, px, py, TS, TS); } }
  c.cv = cv; return cv; }

// ───── 캔버스 / 카메라 ─────
const cv = $('cv'), ctx = cv.getContext('2d'); let BZ = 1, Z = 3, DPR = 1, VWp = 0, VHp = 0;
function resize() { DPR = SET.hq ? Math.min(devicePixelRatio || 1, 2) : 1; cv.width = Math.floor(innerWidth * DPR); cv.height = Math.floor(innerHeight * DPR); Z = clamp(Math.round((isTouch() ? Math.min(cv.height, cv.width * .8) : cv.height) / (230 * [1.3, 1, .78][SET.zoom] * BZ)), 2, 9); VWp = cv.width / Z; VHp = cv.height / Z; ctx.imageSmoothingEnabled = false; }
addEventListener('resize', resize); resize();
const cam = { x: VX * TS, y: VY * TS };

// ───── 스프라이트 그리기 ─────
function drawChar(name, x, y, dir, row, flash, alpha = 1) { const im = IMG['c_' + name]; if (!im) return; if (!(row >= 0)) row = 0; if (!(dir >= 0)) dir = 0; ctx.globalAlpha = alpha * .55; ctx.drawImage(IMG.shadow, Math.round(x - 6 - cam.x), Math.round(y - 4 - cam.y)); ctx.globalAlpha = alpha;
  ctx.drawImage(im, dir * 16, row * 16, 16, 16, Math.round(x - 8 - cam.x), Math.round(y - 15 - cam.y), 16, 16);
  if (flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .7; ctx.drawImage(im, dir * 16, row * 16, 16, 16, Math.round(x - 8 - cam.x), Math.round(y - 15 - cam.y), 16, 16); ctx.globalCompositeOperation = 'source-over'; } ctx.globalAlpha = 1; }
function drawMon(name, x, y, dir, frame, flash, scale = 1, alpha = 1, lift = 0) { const im = IMG['m_' + name]; if (!im) return; const s = 16 * scale; ctx.globalAlpha = alpha * (lift ? .35 : .55); ctx.drawImage(IMG.shadow, Math.round(x - 6 * scale - cam.x), Math.round(y - 4 * scale - cam.y), 12 * scale, 7 * scale); ctx.globalAlpha = alpha; y -= lift;
  ctx.drawImage(im, dir * 16, frame * 16, 16, 16, Math.round(x - s / 2 - cam.x), Math.round(y - s + 1 - cam.y), s, s);
  if (flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .7; ctx.drawImage(im, dir * 16, frame * 16, 16, 16, Math.round(x - s / 2 - cam.x), Math.round(y - s + 1 - cam.y), s, s); ctx.globalCompositeOperation = 'source-over'; } ctx.globalAlpha = 1; }
const DV = [[0, 1], [0, -1], [-1, 0], [1, 0]]; // 아래 위 왼 오
// 하루 20분: 모두 같은 시계(Date.now)라 다 같이 밤이 와요
const DAYLEN = 20 * 60, dayT = () => (Date.now() / 1000 % DAYLEN) / DAYLEN;
function nightK() { if (!RU('night', 1)) return 0; const t = dayT(); return t < .6 ? 0 : t < .7 ? (t - .6) / .1 : t < .9 ? 1 : 1 - (t - .9) / .1; }
const clockTxt = () => { const m = Math.floor(dayT() * 24 * 60 + 6 * 60) % (24 * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const GROUNDK = new Set(['bedroll', 'road', 'plot', 'wheat', 'herbg', 'trench']); // 바닥에 까는 것: 사람·동물이 항상 위에 그려져요
const dirOf = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : (dy < 0 ? 1 : 0);
function drawWeapon(name, x, y, dir, t) { const im = IMG['w_' + name]; if (!im) return; const base = [Math.PI, 0, -Math.PI / 2, Math.PI / 2][dir]; const sw = (t - .5) * 2.2 * (dir === 2 ? -1 : 1);
  const [dx, dy] = DV[dir]; ctx.save(); ctx.translate(Math.round(x + dx * 6 - cam.x), Math.round(y - 7 + dy * 5 - cam.y)); ctx.rotate(base + sw); ctx.drawImage(im, -im.width / 2, -im.height - 2); ctx.restore(); }
const WALLS = new Map(); // 모든 부족의 성벽 위치 → 종류
const WOWN = new Map(); // 성벽 위치 → 주인(부족 또는 사람) · 주인이 다르면 서로 안 이어져요
const myWallOwner = () => P.tribe || 'u:' + MYID;
const WALLK = { post: "Plank Wall", bwall: "Brick Wall" }, isWallB = k => Object.prototype.hasOwnProperty.call(WALLK, k);
const WCOST = { post: { w: 2, s: 0 }, bwall: { w: 0, s: 3 }, rail: { w: 1, s: 0 } };
function wallTile(x, y) { const n = WALLS.has(K2(x, y - 1)), sN = WALLS.has(K2(x, y + 1)), e = WALLS.has(K2(x + 1, y)), w = WALLS.has(K2(x - 1, y));
  if (sN && e && !n && !w) return [8, 4]; if (sN && w && !n && !e) return [9, 4]; if (n && e && !sN && !w) return [8, 5]; if (n && w && !sN && !e) return [9, 5];
  if (e && w) return [11, 5]; if ((n || sN) && !e && !w) return [11, 4]; if (e && !w) return [10, 5]; if (w && !e) return [13, 5]; return [14, 4]; }
const CROPS = [['N', 2, 11], ['N', 3, 10], ['N', 7, 11], ['EL', 14, 5]], GROW = 120000;
const pkey = b => b.tx + ',' + b.ty;
const ROTC = new Map();
function sheetImg(name, st) { if (!st) return IMG[name]; const key = name + st; let c = ROTC.get(key); if (c) return c; const im = IMG[name]; if (!im) return im;
  c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = ROTF[st]; g.drawImage(im, 0, 0); ROTC.set(key, c); return c; }
function drawWall(o, alpha) { const RS = rotStage(o); const K = o.key, OW = WOWN.get(K2(o.tx, o.ty)), same = (x, y) => WALLS.get(K2(x, y)) === K && WOWN.get(K2(x, y)) === OW, n = same(o.tx, o.ty - 1), sN = same(o.tx, o.ty + 1), e = same(o.tx + 1, o.ty), w = same(o.tx - 1, o.ty);
  const X = o.tx * TS - cam.x; if (alpha !== 1) ctx.globalAlpha = alpha;
  const R = K === 'bwall' ? 4 : 0, Y = (o.ty - 1) * TS - cam.y; // 판자(4~5행) / 벽돌(8~9행): 2칸 높이
  const tall = (sx, sy, x) => { const go = (a, b, c, d) => ctx.drawImage(sheetImg('HO', RS), sx, sy + a, TS, b, x, Y + c, TS, d); go(0, 15, 0, 15); go(6, 9, 15, 9); go(8, 8, 24, 8); };
  // 세로·대각선으로 이어져도 판자를 빈틈없이 (기둥 두 개만 그리던 것 대신)
  tall(11 * TS, (5 + R) * TS, X); ctx.fillStyle = '#1b1416'; if (!w) ctx.fillRect(X, Y + 3, 1, 29); if (!e) ctx.fillRect(X + TS - 1, Y + 3, 1, 29);
  ctx.globalAlpha = 1; }
function drawObj(o, alpha = 1) { if (RUIN.size && o.k && !o.ruinDraw) { const ru = RUIN.get(K2(o.tx, o.ty)); if (ru && ru > Date.now()) { const age = 600000 - (ru - Date.now()); if (age < 4000) drawRuin(o, alpha * (1 - age / 4000)); else if (age < 5000 && Math.random() < .2) fx('smoke', (o.tx + Math.random() * o.w) * TS, (o.ty + o.h) * TS - 10, { add: false, alpha: .5 }); return; } }
  const [sh, sx, sy, w, h] = o.d; let ox = 0; if (o.shake > NOW) ox = Math.round(Math.sin(NOW * 60) * (o.hp != null ? 3 : 1.5));
  if (isWallB(o.key)) { drawWall(o, alpha); return; }
  const rs = o.k ? rotStage(o) : 0;
  if (rs === 3 && Math.random() < .015) fx('smoke', (o.tx + Math.random() * o.w) * TS, (o.ty + o.h) * TS - 8, { add: false, alpha: .4, scale: .6 });
  if (o.key === 'road') { if (alpha !== 1) { ctx.globalAlpha = alpha; ctx.drawImage(IMG.F, TS, 8 * TS, TS, TS, o.tx * TS - cam.x, o.ty * TS - cam.y, TS, TS); ctx.globalAlpha = 1; } return; }
  if (o.key === 'herbg' && alpha === 1) { ctx.drawImage(IMG.FI, 0, 3 * TS, 3 * TS, 3 * TS, o.tx * TS - cam.x, o.ty * TS - cam.y, 3 * TS, 3 * TS); const n = prodReady(o), FL = [[0, 2], [1, 2], [3, 2], [5, 2], [6, 2]];
    for (let i = 0; i < Math.min(6, Math.ceil(n / 4)); i++) { const f = FL[(o.tx + i) % FL.length]; ctx.drawImage(IMG.FD, f[0] * TS, f[1] * TS, TS, TS, (o.tx + .2 + (i % 3) * .85) * TS - cam.x, (o.ty + .3 + Math.floor(i / 3) * 1.1) * TS - cam.y, TS, TS); } return; }
  if (o.key === 'plot') { if (alpha !== 1) { drawCropAt(o.tx, o.ty, 3, false, alpha); return; } const st = cropStage(o); if (st < 0) return; drawCropAt(o.tx, o.ty, st, isWet(o)); if (st === 3 && Math.random() < .02) burst('spark', (o.tx + .5) * TS, o.ty * TS, 1, { up0: 5, up1: 20, z0: 0 }); return; }
  const an = ANIM[o.key]; if (an) { const im = sheetImg(sh, rs); if (!im) return; const fr = Math.floor(NOW * an[3] + o.tx * .7) % an[2]; if (alpha !== 1) ctx.globalAlpha = alpha;
    ctx.drawImage(im, fr * an[0], 0, an[0], an[1], Math.round((o.tx + w / 2) * TS - an[0] / 2 - cam.x), Math.round((o.ty + h) * TS - an[1] - cam.y), an[0], an[1]); ctx.globalAlpha = 1; return; }
  if (alpha !== 1) ctx.globalAlpha = alpha; if (OBX[o.key]) { const im = obxImg(o.key, rs); ctx.drawImage(im, Math.round((o.tx + w / 2) * TS - im.width / 2 - cam.x + ox), (o.ty + h) * TS - im.height - cam.y); } else ctx.drawImage(sheetImg(sh, rs), sx * TS, sy * TS, w * TS, h * TS, o.tx * TS - cam.x + ox, o.ty * TS - cam.y, w * TS, h * TS); ctx.globalAlpha = 1;
  if (o.key === 'fire1' && fireLit(o)) { const im = IMG.fx_flam; if (im) { const fr = Math.floor(NOW * 12 + o.tx) % 8; ctx.drawImage(im, fr * 25, 0, 25, 30, Math.round((o.tx + 1) * TS - 12 - cam.x), Math.round((o.ty + 1) * TS - 21 - cam.y), 25, 30); } } }

// ───── 이펙트 ─────
const fxs = [];
function fx(name, x, y, o = {}) { const d = FXD[name]; if (!d) return; fxs.push({ name, x, y, t: 0, fps: o.fps || 16, d, rot: o.rot || 0, scale: o.scale || 1, follow: o.follow || null, ox: o.follow ? x - o.follow.x : 0, oy: o.follow ? y - o.follow.y : 0, loop: o.loop || 0, add: !!o.add, alpha: o.alpha ?? 1, under: o.under ? 1 : 0 }); if (fxs.length > 320) fxs.shift(); }
function updFX(dt) { for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.t += dt; if (f.follow) { f.x = f.follow.x + f.ox; f.y = f.follow.y + f.oy; } const fr = Math.floor(f.t * f.fps); if (f.loop ? f.t > f.loop : fr >= f.d[2]) fxs.splice(i, 1); } }
function drawFX(under = 0) { for (const f of fxs) { if (f.under !== under) continue; const [fw, fh, n] = f.d; const fr = Math.floor(f.t * f.fps) % n; const im = IMG['fx_' + f.name]; if (!im) continue; ctx.save(); ctx.translate(Math.round(f.x - cam.x), Math.round(f.y - cam.y)); if (f.rot) ctx.rotate(f.rot); ctx.scale(f.scale, f.scale); ctx.globalAlpha = f.alpha;
  if (f.add) ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(im, fr * fw, 0, fw, fh, -fw / 2, -fh / 2, fw, fh); ctx.restore(); } }
const nums = [];
function num(x, y, t, c = '#fff', big = false) { if (!SET.nums && typeof t === 'number') return; nums.push({ x: x + rnd(-4, 4), y, t: 0, s: String(t), c, big }); }
let shakeA = 0; const shake = a => { shakeA = Math.max(shakeA, a); };

// ───── 직업 / 스킬 ─────
const JOBS = {
  none: { n: "Slacker", ch: 'Boy', w: null, hpM: .9, mpM: 1, dmgM: .8, desc: "Gets through life with nothing but a beer mug" },
  knight: { n: "Knight", ch: 'Knight', w: 'Sword', hpM: 1.3, mpM: 1, dmgM: 1, def: .2, desc: "Takes 20% less damage. Heavy justice." },
  barb: { n: "Berserker", ch: 'RedGladiator', w: 'Axe', hpM: 1.15, mpM: .9, dmgM: 1.2, desc: "The axe moves before the brain does." },
  mage: { n: "Mage", ch: 'SorcererBlack', w: 'MagicWand', hpM: .85, mpM: 1.6, dmgM: 1.1, desc: "Boom boom from afar. Insane area attacks." },
  rogue: { n: "Rogue", ch: 'NinjaDark', w: 'Ninjaku', hpM: 1, mpM: 1.1, dmgM: .95, crit: .18, desc: "Fast and deadly. Crit +18%." },
};
// 스킬 run(c): c = { e: 엔티티(x,y,dir), remote }
const SK = {
  none: {
    atk: { n: "Punch", ic: 'Punch', cd: .45, mp: 0, run: c => { swing(c, .25); melee(c, 13, .75, 'claw', 'hit'); } },
    q: { n: "Kick", ic: 'Counter', cd: 3, mp: 4, run: c => { swing(c, .3); melee(c, 16, 1.5, 'cutx', 'impact', 26); } },
    e: { n: "Mug Toss", ic: 'Potion', cd: 4, mp: 6, run: c => { swing(c, .3); proj(c, 'rock', 170, 1.8, { aoe: 22, end: 'smoke' }); sfx('launch', .4); } },
    r: { n: "Cheers~", ic: 'Heal', cd: 20, mp: 12, run: c => { c.e.cheer = NOW + 1; fx('circle', c.e.x, c.e.y - 6, { scale: 1.5 }); fx('aura', c.e.x, c.e.y - 8, { follow: c.e, loop: 1, fps: 10 }); if (!c.remote) heal(.4); sfx('heal', .5); } },
  },
  knight: {
    atk: { n: "Justice Slash", ic: 'Cut', cd: .5, mp: 0, run: c => { swing(c, .25); melee(c, 15, 1, 'slash', 'slash'); } },
    q: { n: "Shield Charge", ic: 'AttackUpgrade', cd: 5, mp: 10, run: c => { swing(c, .3); dash(c, 70, .25, 1.6, 'cut'); sfx('whoosh', .5); } },
    e: { n: "Spin Slash", ic: 'Counter', cd: 7, mp: 18, run: c => { swing(c, .6); for (let k = 0; k < 3; k++) later(.1 + k * .2, () => { aoe(c, c.e.x, c.e.y - 6, 30, .95, 18); fx('spin', c.e.x, c.e.y - 6, { scale: 2, fps: 20 }); sfx('slash2', .35); }); } },
    r: { n: "Lightning of Justice", ic: 'BookThunder', cd: 25, mp: 40, run: c => { swing(c, .5); const [x, y] = ahead(c, 26); fx('circle', x, y, { scale: 3, fps: 10 });
      for (let k = 0; k < 6; k++) later(.25 + k * .08, () => { const a = k / 6 * 6.28; fx('thunder', x + Math.cos(a) * 22, y + Math.sin(a) * 14 - 10, { scale: 2.2, fps: 18 }); }); later(.5, () => { aoe(c, x, y, 46, 5, 20); fx('explosion', x, y - 8, { scale: 2 }); shake(4); sfx('boom', .5); }); sfx('magic', .5); } },
  },
  barb: {
    atk: { n: "Axe Chop", ic: 'Cut', cd: .7, mp: 0, run: c => { swing(c, .32); melee(c, 17, 1.25, 'cutx', 'slash2', 22); } },
    q: { n: "Overhead Smash", ic: 'RockSpike', cd: 6, mp: 12, run: c => { leap(c, 46, .45, () => { aoe(c, c.e.x, c.e.y - 4, 34, 2.2, 26); const [x, y] = ahead(c, 16); fx('rockspike', x, y - 14, { scale: 1.3, fps: 22, add: false }); shake(3); sfx('impact', .6); }); sfx('jump', .4); } },
    e: { n: "Axe Tornado", ic: 'Counter', cd: 8, mp: 20, run: c => { swing(c, .9); for (let k = 0; k < 4; k++) later(.05 + k * .22, () => { aoe(c, c.e.x, c.e.y - 6, 36, 1, 14); fx('bigspin', c.e.x, c.e.y - 6, { scale: 1.2, fps: 26 }); sfx('whoosh', .35); }); } },
    r: { n: "Berserk", ic: 'MagicWeapon', cd: 30, mp: 30, run: c => { c.e.cheer = NOW + .8; fx('flam', c.e.x, c.e.y - 10, { follow: c.e, loop: 10, fps: 14, scale: 1.4 }); if (!c.remote) { P.buff.rage = NOW + 10; toast("Berserk! Attack +80%, speed +25% for 10s"); } shake(2); sfx('fire', .5); } },
  },
  mage: {
    atk: { n: "Mana Bolt", ic: 'OrbFire', cd: .55, mp: 0, run: c => { swing(c, .25); proj(c, 'energy', 200, 1.05, { end: 'spirit' }); sfx('magic', .25, 1.4); } },
    q: { n: "Fireball", ic: 'Fireball', cd: 4, mp: 14, run: c => { swing(c, .3); proj(c, 'fireball', 170, 2.3, { aoe: 30, end: 'explosion', boom: true }); sfx('fireball', .45); } },
    e: { n: "Frost Storm", ic: 'BookIce', cd: 6, mp: 20, run: c => { swing(c, .4); const ts = targets(c, 90, 5); if (!ts.length) { const [x, y] = ahead(c, 34); fx('ice', x, y - 8, { scale: 1.5 }); if (!c.remote) pvpHit(x, y, 30, 1.9); }
      ts.forEach((m, i) => later(i * .09, () => { fx('ice', m.x, m.y - 8, { scale: 1.5 }); if (!c.remote) hitMob(m, 1.9, 0); m.slow = NOW + 2.5; })); sfx('magic', .4, .8); } },
    r: { n: "Meteor Shower", ic: 'Explosion', cd: 28, mp: 50, run: c => { swing(c, .6); const [x, y] = ahead(c, 40); fx('circle', x, y, { scale: 3.5, fps: 8 });
      for (let i = 0; i < 9; i++) later(.35 + i * .16, () => { const mx = x + rnd(-36, 36), my = y + rnd(-26, 26); fx('explosion', mx, my - 10, { scale: 1.4 }); aoe(c, mx, my, 24, 2.4, 10); shake(1.5); sfx('boom', .3); }); } },
  },
  rogue: {
    atk: { n: "Slice & Dice", ic: 'Cut', cd: .35, mp: 0, run: c => { swing(c, .2); melee(c, 13, .8, 'cut', 'slash'); } },
    q: { n: "Smoke Blink", ic: 'Mist', cd: 6, mp: 10, run: c => { fx('smoke', c.e.x, c.e.y - 6, { scale: 1.5 }); blink(c, 70); if (!c.remote) P.ifr = NOW + .9; later(.02, () => fx('smoke', c.e.x, c.e.y - 6, { scale: 1.2 })); sfx('whoosh', .45); } },
    e: { n: "Shuriken Barrage", ic: 'Shuriken', cd: 5, mp: 14, run: c => { swing(c, .3); for (let k = -1; k <= 1; k++) proj(c, 'shuriken', 230, 1.6, { pierce: true, spread: k * .22, spin: 18 }); sfx('launch', .45); } },
    r: { n: "Shadow Dance", ic: 'Camouflage', cd: 24, mp: 35, run: c => shadowDance(c) },
  },
};
const KEYS = ['atk', 'q', 'e', 'r'];
const timers = []; const later = (t, fn) => timers.push({ at: NOW + t, fn });
function ahead(c, d) { const [dx, dy] = DV[c.e.dir]; return [c.e.x + dx * d, c.e.y + dy * d]; }
function swing(c, t) { c.e.atk = NOW + t; c.e.atkLen = t; }
const survDmg = () => (P.hun >= 70 && P.thr >= 70 ? 1.15 : 1) * (P.hun < 25 ? .8 : 1) * (P.thr < 25 ? .85 : 1) * (P.tmp < 15 ? .75 : 1) * (NOW < (P.warmT || 0) ? 1.08 : 1);
const survCd = () => (P.tmp < 35 ? 1.25 : 1) * (P.thr < 25 ? 1.15 : 1) * (P.slp < 25 ? 1.15 : 1);
function playerDmg(mult) { const j = JOBS[P.job]; let d = survDmg() * (8 + P.lv * 3.2) * enhMul(P.enh) * dmg3() * WT[P.wt[P.job] || 0].m * eqMelee() * j.dmgM * mult * (P.buff.rage > NOW ? 1.8 : 1) * (P.buff.meat > NOW ? 1.2 : 1) * (allyPlayerNear() ? 1.1 : 1) * rnd(.9, 1.1);
  const crit = Math.random() < .1 + (j.crit || 0) + WT[P.wt[P.job] || 0].c + (P.buff.rack > NOW ? .15 : 0) + ((eqD() || {}).crit || 0) + (hasEv('lucky') ? .2 : 0) + ((P.buff.p_hawk || 0) > NOW ? .15 : 0); if (crit) d *= 1.9; return [Math.round(d), crit]; }
const hostile = m => !m.dead && !m.t.passive && !(m.t.neutral && !m.aggro) && (!m.tribe || m.tribe.st === 'war');
function damageMob(m, d, crit, sx, sy, kb) { if (m.wb) { const dd = Math.round(d); if (window.__NET && window.__NET.wbhit) window.__NET.wbhit(dd); m.flash = NOW + .08; hitFx3(m, dd, crit); sfx(crit ? 'hit2' : 'hit', .3); num(m.x + rnd(-20, 20), m.y - m.h + rnd(-10, 30), Math.round(dd * (wbStun() ? 3 : .6)), crit ? '#ffd66b' : '#fff', crit); burst('spark', m.x, m.y - 12, crit ? 6 : 3); return; } m.hp -= d; m.aggro = true; if (m.t.passive) m.flee = NOW + 4; m.lastHit = NOW; m.flash = NOW + .12;
  num(m.x, m.y - m.h - 2, d, crit ? '#ffd66b' : '#fff', crit); if (kb && !m.boss && !m.chief && sx != null) { const dx = m.x - sx, dy = m.y - sy, l = Math.hypot(dx, dy) || 1; m.kx = dx / l * kb * 6; m.ky = dy / l * kb * 6; }
  hitFx3(m, d, crit); if (m.hp <= 0) killMob(m); else m.stun = NOW + (m.boss || m.chief ? 0 : .25); sfx(crit ? 'hit2' : 'hit', .3); }
function hitMob(m, mult, kb, fx_, fy_) { if (m.dead) return; if (m.tribe && m.tribe.st !== 'war') { provoke(m.tribe, m); return; } const [d, crit] = playerDmg(mult); damageMob(m, d, crit, fx_, fy_, kb); }
function melee(c, range, mult, fxn, snd, kb = 14) { const [x, y] = ahead(c, range * .8); fx(fxn, x, y - 7, { rot: [Math.PI / 2, -Math.PI / 2, Math.PI, 0][c.e.dir], fps: 22 }); sfx(snd, .35);
  if (c.remote) { remoteHitFx(x, y, range, c.e); return; } const am = c.aim && !c.aim.dead && mobs.includes(c.aim) && Math.hypot(c.aim.x - c.e.x, c.aim.y - c.e.y) < range * 1.9 + c.aim.r ? c.aim : null;
  for (const m of mobs) if (!m.dead && (m === am || Math.hypot(m.x - x, (m.y - y)) < range + m.r)) hitMob(m, mult, kb / 6, c.e.x, c.e.y); chop(x, y, range); pvpHit(x, y, range, mult); if (INV) warHit(x, y, range, mult); }
// 다른 사람이 때린 곳: 내 화면의 몬스터·사람도 번쩍 + 불꽃 (데미지는 그 사람 화면에서 계산)
function remoteHitFx(x, y, r, src) { for (const m of mobs) if (!m.dead && Math.hypot(m.x - x, m.y - y) < r + m.r) { m.flash = NOW + .12; burst('spark', m.x, m.y - m.h / 2, 3); }
  for (const [, o] of others) if (o !== src && !o.dead && Math.hypot(o.x - x, o.y - y) < r + 6) { o.flash = NOW + .15; burst('spark', o.x, o.y - 8, 3); } }
function aoe(c, x, y, r, mult, kb) { if (c.remote) { remoteHitFx(x, y, r, c.e); return; } for (const m of mobs) if (!m.dead && Math.hypot(m.x - x, m.y - y) < r + m.r) hitMob(m, mult, kb / 6, x, y); chop(x, y, r); pvpHit(x, y, r, mult); if (INV) warHit(x, y, r, mult); }
const projs = [];
function proj(c, name, speed, mult, o = {}) { const [dx, dy] = DV[c.e.dir]; const am = !c.remote && c.aim && !c.aim.dead ? c.aim : null; const a = (am ? Math.atan2(am.y - am.h / 2 - (c.e.y - 7), am.x - c.e.x) : Math.atan2(dy, dx)) + (o.spread || 0); projs.push({ name, x: c.e.x + dx * 8, y: c.e.y - 7 + dy * 6, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, t: 0, life: o.life || .9, mult, o, remote: c.remote, hit: new Set(), rot: a, enemy: false, c }); }
function updProj(dt) { for (let i = projs.length - 1; i >= 0; i--) { const p = projs[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; let end = p.t > p.life || solidP(p.x, p.y + 6);
  if (!end && INV && !p.remote && !p.enemy && warHit(p.x, p.y + 6, 3, p.mult)) end = true;
  if (!end && p.enemy) { if (!P.dead && Math.hypot(P.x - p.x, P.y - 7 - p.y) < 8) { hurtPlayer(p.dmg); end = true; } }
  else if (!end) { for (const m of mobs) { if (m.dead || p.hit.has(m) || (p.o.safe && !hostile(m))) continue; if (Math.hypot(m.x - p.x, m.y - m.h / 2 - p.y) < m.r + 5) { p.hit.add(m); if (!p.remote && !p.o.aoe) hitMob(m, p.mult, 1, p.x - p.vx, p.y - p.vy); else if (p.remote && !p.enemy) { m.flash = NOW + .12; burst('spark', m.x, m.y - m.h / 2, 2); } if (!p.o.pierce) { end = true; break; } } }
    if (!end && !p.remote && !p.o.safe) for (const [, o] of others) { if (o.dead || p.hit.has(o) || pvpWhy(o) || Math.min(Math.hypot(o.x - p.x, o.y - 7 - p.y), Math.hypot(o.tx - p.x, o.ty - 7 - p.y)) > (o.bt ? 22 : 10)) continue; p.hit.add(o); if (!p.o.aoe) pvpHit(o.x, o.y, 4, p.mult); if (!p.o.pierce) { end = true; break; } } }
  if (end) { if (!p.remote && !p.enemy && !p.o.safe) chop(p.x, p.y + 6, 12); if (p.o.aoe) aoe(p.c, p.x, p.y + 6, p.o.aoe, p.mult, 12); if (p.o.end) fx(p.o.end, p.x, p.y, { scale: p.o.boom ? 1.3 : 1 }); if (p.o.boom) { shake(2); sfx('boom', .4); } projs.splice(i, 1); } } }
function drawProj() { for (const p of projs) { const d = FXD[p.name], im = IMG['fx_' + p.name]; if (!im) continue; const fr = Math.floor(p.t * 14) % d[2]; ctx.save(); ctx.translate(Math.round(p.x - cam.x), Math.round(p.y - cam.y)); ctx.rotate(p.o.spin ? p.t * p.o.spin : (p.name === 'rock' ? 0 : p.rot)); ctx.drawImage(im, fr * d[0], 0, d[0], d[1], -d[0] / 2, -d[1] / 2, d[0], d[1]); ctx.restore(); } }
function dash(c, dist, dur, mult, fxn) { if (c.remote) { for (let k = 0; k < 5; k++) later(k * dur / 5, () => fx(fxn, c.e.x, c.e.y - 7, { fps: 20 })); return; }
  P.moveLock = NOW + dur; P.ifr = NOW + dur; const hits = new Set(); const [dx, dy] = DV[c.e.dir];
  for (let k = 1; k <= 8; k++) later(k * dur / 8, () => { moveEnt(P, dx * dist / 8, dy * dist / 8); if (k % 2) fx(fxn, P.x, P.y - 7, { fps: 22, rot: [Math.PI / 2, -Math.PI / 2, Math.PI, 0][c.e.dir] });
    for (const m of mobs) if (!m.dead && !hits.has(m) && Math.hypot(m.x - P.x, m.y - P.y) < 14 + m.r) { hits.add(m); hitMob(m, mult, 3, P.x, P.y); } if (k === 4) pvpHit(P.x, P.y, 14, mult); }); }
function leap(c, dist, dur, land) { c.e.jump = NOW + dur; c.e.jumpLen = dur; if (c.remote) { later(dur, land); return; } P.moveLock = NOW + dur; const [dx, dy] = DV[c.e.dir];
  for (let k = 1; k <= 10; k++) later(k * dur / 10, () => moveEnt(P, dx * dist / 10, dy * dist / 10)); later(dur + .01, land); }
function blink(c, dist) { if (c.remote) return; const [dx, dy] = DV[c.e.dir]; for (let k = 10; k > 0; k--) { const nx = P.x + dx * dist * k / 10, ny = P.y + dy * dist * k / 10; if (!blocked(nx, ny)) { P.x = nx; P.y = ny; return; } } }
function targets(c, r, n) { if (c.remote) return []; return mobs.filter(m => hostile(m) && Math.hypot(m.x - c.e.x, m.y - c.e.y) < r).sort((a, b) => Math.hypot(a.x - c.e.x, a.y - c.e.y) - Math.hypot(b.x - c.e.x, b.y - c.e.y)).slice(0, n); }
function shadowDance(c) { fx('smoke', c.e.x, c.e.y - 6, { scale: 1.6 }); sfx('spirit', .45); if (c.remote) return; const ts = targets(c, 110, 7); P.ifr = NOW + ts.length * .2 + .4; P.moveLock = P.ifr;
  ts.forEach((m, i) => later(.1 + i * .2, () => { if (m.dead) return; fx('smoke', P.x, P.y - 6, { scale: .8, alpha: .8 }); const a = Math.random() * 6.28; const nx = m.x + Math.cos(a) * 14, ny = m.y + Math.sin(a) * 10; if (!blocked(nx, ny)) { P.x = nx; P.y = ny; } P.dir = dirOf(m.x - P.x, m.y - P.y); swing(c, .18); fx('cutx', m.x, m.y - 8, { fps: 24 }); hitMob(m, 2.3, 0); sfx('slash', .35); })); }
function heal(f) { const v = Math.round(P.mhp * f); P.hp = Math.min(P.mhp, P.hp + v); num(P.x, P.y - 22, '+' + v, '#7dff8a'); }

// ───── 벌목 / 채석 / 광석 ─────
function oreDrop(x, y, n, gemCh = 0, sx, sy) { if (myVT() === 'mine') n *= 2; const top = oreTop(x / TS, y / TS);
  const got = {}; for (let k = 0; k < n; k++) { const i = Math.random() < .55 ? top : Math.floor(Math.random() * (top + 1)), id = 'o_' + ORES[i][0]; P.res[id] = (P.res[id] || 0) + 1; got[id] = (got[id] || 0) + 1; }
  if (Math.random() < gemCh + (oreTop(x / TS, y / TS) >= 3 ? .04 : 0)) { P.res.gem++; got.gem = (got.gem || 0) + 1; }
  const t = Object.entries(got).map(([k, v]) => `${IT[k].n} ${v}`); if (t.length) { num(sx ?? x, (sy ?? y) - 34, '+' + t.join(' '), '#ffe08a'); P.st.ore += Object.values(got).reduce((a, b) => a + b, 0); } return t; }
function clearNat(c) { let ch = false; if (CUT.size) { const x0 = c.cx * CH, y0 = c.cy * CH; for (let i = 0; i < c.dec.length; i++) if (c.dec[i] >= 0 && CUT.has('d' + (x0 + (i & 31)) + ',' + (y0 + (i >> 5)))) { c.dec[i] = -1; ch = true; } }
  c.objs = c.objs.filter(o => { if (!o.nat) return true; if (CUT.has(o.tx + ',' + o.ty)) { markNat(c, o, 0); ch = true; return false; }
    for (let y = o.ty; y < o.ty + o.h; y++) for (let x = o.tx; x < o.tx + o.w; x++) if (BO.has(K2(x, y))) { markNat(c, o, 0); ch = true; return false; } return true; }); if (ch) c.cv = null; }
const DYING = [], CUT = new Map(); // 위치 → 베어 낸 시각
const leafOf = k => /pink/.test(k) ? 'leafp' : /dead|stump/.test(k) ? null : /bamboo/.test(k) ? 'bamboo' : 'leaf';
const rockOf = k => /brown/.test(k) ? 'rock' : 'rockg';
// 나무: 밑동을 축으로 넘어감 → 쿵 (흙먼지·잎) → 잠깐 누워 있다가 통나무로 쪼개짐. 90도로 누운 그림은 픽셀이 깨지지 않아요
function drawDying(d) { const o = d.o, [sh, sx, sy, w, h] = o.d, k = NOW - d.t, bx = (o.tx + w / 2) * TS - cam.x, by = (o.ty + h) * TS - 3 - cam.y;
  let a; if (k < .42) { const e = k / .42; a = e * e * Math.PI / 2; } else if (k < .62) a = Math.PI / 2 - Math.sin((k - .42) / .2 * Math.PI) * .1; else a = Math.PI / 2;
  if (Math.PI / 2 - a < .03) a = Math.PI / 2; ctx.save(); ctx.translate(Math.round(bx), Math.round(by)); ctx.rotate(d.dir * a); ctx.globalAlpha = k > .9 ? Math.max(0, 1 - (k - .9) / .14) : 1;
  ctx.drawImage(IMG[sh], sx * TS, sy * TS, w * TS, h * TS, -w * TS / 2, -h * TS + 3, w * TS, h * TS); ctx.restore(); ctx.globalAlpha = 1; }
function chop(x, y, r) { if (INTR) { chopCave(x, y, r); return; } const ax = Math.floor(x / TS), ay = Math.floor(y / TS);
  for (let cy = (ay - 6) >> 5; cy <= (ay + 6) >> 5; cy++) for (let cx = (ax - 6) >> 5; cx <= (ax + 6) >> 5; cx++) { const c = TCH.get(K2(cx, cy)); if (!c) continue;
    for (const o of c.objs.slice()) { if (!o.nat || !CHOP[o.key]) continue; const ox = (o.tx + o.w / 2) * TS, oy = (o.ty + o.h) * TS - 6; if (Math.hypot(ox - x, oy - y) < r + o.w * 4) hitObj(c, o, ox, oy); } }
  // 풀숲 베기 → 꼴(말·소 먹이)
  const rr = Math.ceil(r / TS); for (let ty = ay - rr; ty <= ay + rr; ty++) for (let tx = ax - rr; tx <= ax + rr; tx++) { const c = TCH.get(K2(tx >> 5, ty >> 5)); if (!c) continue; const i = li(tx, ty), dd = c.dec[i];
    if (dd < 0 || HERBD.has(dd) || DECOR[dd][0] !== 'N' || Math.hypot((tx + .5) * TS - x, (ty + .5) * TS - y) > r + 6) continue;
    c.dec[i] = -1; c.cv = null; CUT.set('d' + tx + ',' + ty, Date.now()); burst('grass', (tx + .5) * TS, (ty + .7) * TS, 4, { up0: 30, up1: 80 }); if (Math.random() < .55) dropLocal('grass', 1, (tx + .5) * TS, (ty + .7) * TS); } }
function hitObj(c, o, ox, oy) { if (NOW < (o.hcd || 0)) return; o.hcd = NOW + .25; const [res, hp] = CHOP[o.key], d = eqD(); o.hp = (o.hp ?? hp) - (res === 'w' && d && d.chop ? 2 : 1); o.shake = NOW + .2;
  const vb = (res === 'w' && myVT() === 'wood') || (res === 's' && myVT() === 'mine'); P.res[res] += vb ? 1 + (Math.random() < .5 ? 1 : 0) : Math.random() < .5 ? 1 : 0; sfx('impact', .22, res === 'w' ? 1.3 : .8); const lk = leafOf(o.key), top = oy - o.h * TS * .65;
  if (res === 'w') { burst(/bamboo/.test(o.key) ? 'bamboo' : 'wood', ox + rnd(-3, 3), oy - 4, 2, { up0: 40, up1: 90 }); if (lk && o.h >= 2) burst(lk, ox, top, 2, { z0: 0, up0: 0, up1: 20, rx: o.w * 5, ry: 4 }); }
  else { burst(rockOf(o.key), ox, oy - 4, 2, { up0: 40, up1: 90 }); if (Math.random() < .12) oreDrop(ox, oy - 8, 1); }
  if (o.hp > 0) return;
  CUT.set(o.tx + ',' + o.ty, Date.now()); if (CUT.size > 6000) CUT.delete(CUT.keys().next().value); const i = c.objs.indexOf(o); if (i >= 0) c.objs.splice(i, 1); markNat(c, o, 0); natDrop(o, ox, oy);
  if (res === 's') { P.st.rock++; burst(rockOf(o.key), ox, oy - o.h * 4, 6 + o.w * 3, { sp1: 80, up1: 150, rx: o.w * 5 }); fx('smoke', ox, oy - o.h * 5, { scale: .6 + o.w * .25, add: false }); shake(1.5); sfx('impact', .45, .6);
    for (let k = 0; k < 2 + o.w; k++) dropLocal('s', vb ? 2 : 1, ox + rnd(-o.w * 4, o.w * 4), oy); oreDrop(ox, oy - 14, Math.random() < .4 ? 2 : 1, .03); return; }
  P.st.tree++; const big = o.w >= 2 && !/^(stump|bamboo)/.test(o.key), dir = P.x < ox ? 1 : -1, logs = o.w >= 3 ? 4 : big ? 3 : 1;
  const split = (fx0, n) => { for (let k = 0; k < n; k++) { const lx = fx0(k); burst('wood', lx, oy - 4, 1, { up0: 40, up1: 90 }); if (!k) fx('smoke', lx, oy - 6, { scale: .55, add: false, alpha: .8 }); dropLocal('w', vb ? 2 : 1, lx, oy); } if (lk) burst(lk, fx0(n - 1), oy - 6, 3, { z0: 4, up0: 10, up1: 60, rx: 8 }); sfx('impact', .4, 1.5); };
  if (!big) { split(() => ox, logs); return; }
  DYING.push({ o, t: NOW, res, dir, y: o.y }); sfx('impact', .3, .7);
  later(.42, () => { shake(2.2); sfx('boom', .32, 1.5); const L = o.h * TS * .9; for (let k = 1; k <= 2; k++) fx('smoke', ox + dir * k * L / 3, oy - 2, { scale: .65, add: false, alpha: .8 });
    if (lk) burst(lk, ox + dir * L * .75, oy - 8, 7, { z0: 2, up0: 20, up1: 80, rx: 14, ry: 6, sp1: 50, l0: 1, l1: 1.6 }); burst('grass', ox + dir * L * .5, oy, 4, { up0: 40, up1: 90 }); });
  later(.92, () => split(k => ox + dir * (8 + k * (o.h * TS * .8) / logs), logs));
  if (o.key.indexOf('stump') < 0) placeNat(c, hash2(o.tx, o.ty, 7) < .5 ? 'stump' : 'stump2', o.tx + Math.floor((o.w - 2) / 2), o.ty + o.h - 2); }

// ───── 플레이어 ─────
const P = { name: '', job: 'none', lv: 1, exp: 0, gold: 80, enh: 0, pots: { hp: 3, mp: 2 }, q: 0, qs: 0, qc: 0, qb: 0, qdone: [], kills: 0, hp: 100, mp: 50, mhp: 100, mmp: 50, x: (57 + OX) * TS + 8, y: (48 + OY) * TS + 8, dir: 0, cds: {}, buff: {}, inv: 0, moveLock: 0, dead: false, combat: 0, walk: 0, moving: false, atk: 0, atkLen: .3, jump: 0, cheer: 0, roll: 0,
  res: { w: 0, s: 0, cu: 0, fe: 0, ag: 0, au: 0, mi: 0, gem: 0, pl: 0, o_cu: 0, o_fe: 0, o_ag: 0, o_au: 0, o_mi: 0 }, inv: [], pets: [], eq: 0, ride: null, farmGift: 0, kit: {}, clr: 0, prod: {}, crop: {}, hun: 100, thr: 100, tmp: 80, slp: 100, sick: 0, bleed: 0, hints: {}, stash: {}, wt: { none: 0, knight: 1, barb: 1, mage: 1, rogue: 1 }, builds: [], home: null, tribe: null, tribeInfo: null, ach: {}, st: { deep: 0, boil: 0, band: 0, stash: 0, goods: 0, sold: 0, built: 0, boss: 0, chest: 0, gchest: 0, mimic: 0, tree: 0, rock: 0, ore: 0, farm: 0, inv: 0, loot: 0, nap: 0, meat: 0, fire: 0, merc: 0, tax: 0, raid: 0, die: 0, emo: 0, north: 0, east: 0, far: 0, tame: 0, ride: 0, gun: 0, smelt: 0, craft: 0, herb: 0, cook: 0, hunt: 0 }, col: 0, conq: 0, wins: 0, emo: null, duel: null, rq: null, ak: null, lost: null, hs: [] };
const PC = { e: P, remote: false };
const need = lv => Math.floor(80 * Math.pow(lv, 1.58));
function recalc() { const j = JOBS[P.job]; P.mhp = Math.round((120 + P.lv * 28) * j.hpM); P.mmp = Math.round((60 + P.lv * 9) * j.mpM); P.hp = Math.min(P.hp, P.mhp); P.mp = Math.min(P.mp, P.mmp); }
function setJob(job, show = true) { P.job = job; if (show && window.__logA) window.__logA('job', JOBS[job].n); recalc(); buildBar(); drawFace(); if (show) { fx('circle', P.x, P.y - 8, { scale: 2.5, fps: 10 }); fx('pillar', P.x, P.y - 18, { add: false }); P.cheer = NOW + 1; sfx('levelup', .5); } sendFx('job'); }
function gainExp(v) { if (P.lv >= 200) return; v = Math.max(1, Math.round(v * .85 * expM())); P.exp += v; let up = false; while (P.exp >= need(P.lv) && P.lv < 200) { P.exp -= need(P.lv); P.lv++; up = true; window.__logA && window.__logA('lvup', 'Lv.' + P.lv); }
  if (up) { recalc(); P.hp = P.mhp; P.mp = P.mmp; banner('LEVEL UP!', `Lv.${P.lv} ${P.lv >= 200 ? "Max level… this is insane" : "HP & MP fully restored"}`); sfx('levelup', .55); log(`Level up! Lv.${P.lv}`, 'sys'); fx('pillar', P.x, P.y - 18, { add: false }); fx('circle', P.x, P.y - 6, { scale: 2 }); save(); } }
const homeLost = () => !!(myT() && myT().lost);
const spawnPoint = () => P.home && !homeLost() ? [P.home.x, P.home.y] : [VX * TS + 8, (48 + OY) * TS];
let lastHurt = 0; function hurtPlayer(d, pvp = false) { lastHurt = 0; hurtPlayer0(d, pvp); return lastHurt; }
function hurtPlayer0(d, pvp = false) { if (P.dead) return; if (NOW < P.ifr) { num(P.x, P.y - 22, "Dodge", '#aef'); return; }
  if (P.sail && boatHurt(d)) { lastHurt = Math.round(d); return; }
  d = Math.round(d * (1 - (JOBS[P.job].def || 0)) * (P.buff.bread > NOW ? .85 : 1) * (pvp ? 1 : rnd(.9, 1.1) * RU('mobdmg', 1))); P.hp -= d; lastHurt = d; P.combat = NOW; P.fightT = Date.now(); P.flash = NOW + .15; num(P.x, P.y - 22, '-' + d, '#ff6060'); if (!pvp && d > P.mhp * .08 && Math.random() < .25 && !P.duel) startBleed(); shake(1.5); sfx('hit2', .4, .8);
  if (P.hp <= 0 && P.duel) { const o = otherById(P.duel.id); P.lost = P.duel.key; P.lostT = NOW; P.duel = null; P.hp = Math.round(P.mhp * .3); P.ifr = NOW + 2; banner("Duel lost…", `You lost to ${o ? o.tb : "Enemy tribe"}. Next time you'll win!`); sfx('cancel', .5); log("You lost the duel", 'k'); return; }
  if (P.hp <= 0) { if (P.ride) toggleRide(); P.hp = 0; P.dead = true; P.fightT = 0; if (window.__logA) window.__logA('die', `${pvp ? "to a player" : "monsters/environment"} (${Math.round(P.x / TS)},${Math.round(P.y / TS)}) · ${P.inv.length} bag slots into a backpack`); P.st.die++; if (TRADE) cancelTrade(); dropPack(); if (pvp && P.lastPvpBy && NOW - (P.lastPvpT || -99) < 1 && window.__NET && window.__NET.wardie) { window.__NET.wardie(P.lastPvpBy); net3({ t: 'pdie', id: P.lastPvpBy }); } $('dead').classList.remove('hidden'); sfx('cancel', .5);
    setTimeout(() => { P.dead = false; P.hp = P.mhp; P.mp = P.mmp; const lost = Math.floor(P.gold * RU('deathgold', 10) / 100); P.gold -= lost; [P.x, P.y] = spawnPoint(); $('dead').classList.add('hidden'); log(`Revived at ${P.home && !homeLost() ? "base" : "Hwanjang Village"}! You were charged ${lost}G for treatment.`, 'sys'); }, RU('respawn', 3) * 1000); } }
/* 죽으면 가방·재료를 모두 배낭에 담아 그 자리에 떨어뜨림. 화살표가 배낭을 먼저 가리키고, 다른 사람도 털 수 있어요 */
const PACK_TTL = 60 * 60000;
function dropPack() { const c = {}; let cnt = 0; const keepI = e => !RU('dropinv', 1) || (!RU('dropeq', 1) && e.u === P.eq);
  for (const e of P.inv) { if (!IT[e.k] || e.k === 'pack' || keepI(e)) continue; c[e.k] = (c[e.k] || 0) + e.n; cnt += e.n; }
  if (RU('dropres', 1)) for (const k of RESK) { const n = Math.floor(P.res[k] || 0); if (n > 0) { c[k] = (c[k] || 0) + n; cnt += n; } }
  if (!cnt) return; { const kp = P.inv.filter(e => IT[e.k] && e.k !== 'pack' && keepI(e)); P.inv.length = 0; P.inv.push(...kp); } for (const k of RESK) if (c[k]) P.res[k] = Math.max(0, (P.res[k] || 0) - c[k]); if (P.eq && !P.inv.some(e => e.u === P.eq)) { P.eq = 0; buildBar(); }
  const at = Date.now(), id = MYID + '_p' + at.toString(36), g = { id, k: 'pack', n: 1, t: at, x: P.x, y: P.y + 4, by: MYID, at, c };
  GD.set(id, g); P.pack = { id, x: g.x, y: g.y, in: INTR ? 1 : 0, at }; P.packNear = 0; save();
  if (DB) DB.doc('drops/' + id).set({ k: 'pack', n: 1, t: at, x: g.x, y: g.y, by: MYID, at, c }).catch(() => {});
  log(`All ${Object.keys(c).length} kinds of items in your bag dropped in a backpack! Follow the arrow to get it back (someone else might loot it first)`, 'sys'); }
function packTick() { const k = P.pack; if (!k) return; if (Date.now() - k.at > PACK_TTL) { P.pack = null; log("Your backpack was too old and vanished", 'sys'); save(); return; }
  const same = !!INTR === !!k.in, near = same && Math.hypot(k.x - P.x, k.y - P.y) < 140;
  if (near && !P.dead && !GD.has(k.id)) { P.packNear = (P.packNear || 0) + .4; if (P.packNear > 3) { P.pack = null; log("Someone looted your backpack first…", 'sys'); sfx('cancel', .4); save(); } } else P.packNear = 0; }
function freeNear(x, y, ok) { for (let r = 4; r <= 80; r += 4) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r; if (ok(nx, ny)) return [nx, ny]; } return null; }
const isWaterT = (tx, ty) => { const c = tAt(tx, ty), i = li(tx, ty); return c.wm[i] === 15 || (c.wm[i] > 0 && c.solid[i] === 1); };
function mvBlk(md, x, y) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (tx < IOX + 400) return solidAt(tx, ty); if (md === 1) return BO.has(K2(tx, ty)) || WALLS.has(K2(tx, ty)); /* 나는 동물: 땅·나무·물은 넘고 건물·성벽은 못 넘어요 */ if (md === 3) return !isWaterT(tx, ty); return solidAt(tx, ty) && !isWaterT(tx, ty); }
function moveEnt(e, dx, dy) { const r = 4, t = e === P ? (P.ride ? AN[P.ride.sp] : null) : e.t || (typeof e.sp === 'string' && AN[e.sp]) || null, md = e === P && !P.ride ? (P.sail ? 3 : 2) : t ? (t.fly ? 1 : t.aqua ? 3 : t.swim ? 2 : 0) : 0, bl = md ? (x, y) => mvBlk(md, x, y) : blocked;
  const hull = e === P && P.sail && md === 3; // 배: 몸통 전체가 물 위에 있어야 해요
  const ok = hull ? (x, y) => !bl(x, y) && hullOk(x, y, P._ba || 0) : (x, y) => !bl(x - r, y) && !bl(x + r, y) && !bl(x - r, y - 4) && !bl(x + r, y - 4);
  if (!ok(e.x, e.y)) { const f = freeNear(e.x, e.y, ok); if (f) { e.x = f[0]; e.y = f[1]; return true; } return false; } // 끼었으면(물·벽 속) 가장 가까운 빈 땅으로 — 물을 그냥 건너가지 않게
  if (ok(e.x + dx, e.y + dy)) { e.x += dx; e.y += dy; return true; } if (dx && ok(e.x + dx, e.y)) { e.x += dx; return true; } if (dy && ok(e.x, e.y + dy)) { e.y += dy; return true; } return false; }
function useSkill(k) { if (P.sleep) return; if (k === 'atk' && started && !placing && !P.dead) { wbBeat(); if (P.sail && !(eqD() && eqD().gun)) { fireCannon(); return; } } if (k === 'atk' && eqD() && eqD().gun) { if (started && !placing) fireGun(); return; } if (P.dead || !started || placing || NOW < (P.cds[k] || 0) || NOW < P.moveLock || NOW < P.roll) return; const s = SK[P.job][k];
  if (P.mp < s.mp) { if (k !== 'atk') { toast("Not enough mana"); sfx('cancel', .3); } return; }
  // 자동 조준: 가까운 적 쪽으로
  let best = null, bd = k === 'atk' && P.job !== 'mage' && P.job !== 'shaman' ? 30 : 110; for (const m of mobs) { if (!hostile(m)) continue; const d = Math.hypot(m.x - P.x, m.y - P.y) - (m.wb ? m.r + 8 : 0); if (d < bd) { bd = d; best = m; } }
  if (!best && P.duel) { const o = otherById(P.duel.id); if (o && Math.hypot(o.x - P.x, o.y - P.y) < bd) best = o; }
  if (best && (bd < 30 || !moveVec())) P.dir = dirOf(best.x - P.x, best.y - P.y);
  PC.aim = best && (bd < 30 || !moveVec()) ? best : null;
  P.mp -= s.mp; P.cds[k] = NOW + s.cd * survCd(); P.combat = NOW; s.run(PC); PC.aim = null; sendFx(k); $('skname').textContent = s.n; skT = NOW + 1; }
let skT = 0;
// 낚시: 물가에서 C → 찌가 흔들리면(!) 다시 C
let FISH = null, CATCH = null;
function nearWaterT() { const ptx = Math.floor(P.x / TS), pty = Math.floor(P.y / TS); let best = null, bd = 9; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { if (!isWaterT(ptx + dx, pty + dy)) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [ptx + dx, pty + dy]; } } return best; }
function fishKey() { if (!started || P.dead || INTR) return;
  if (!FISH && !bag('rod')) { showDlg({ x: P.x, y: P.y, free: true }, "Fishing Rod", IMG.f_OldMan2, `You need a fishing rod to fish.
You can make one right now with 3 wood. (wood ${P.res.w || 0})`, [["🎣 Craft (3 wood)", () => { if ((P.res.w || 0) < 3) { toast("Not enough wood · Chop trees with J"); return; } P.res.w -= 3; bagAdd('rod', 1); closeDlg(); toast("You made a fishing rod! Press C by the water"); sfx('bonus', .4); save(); }], ["Stop", closeDlg]]); return; }
  if (FISH) { if (FISH.bite && NOW < FISH.bite + 1.1) { const r = Math.random(), big = r > .78; if (r < .06) { const g = 30 + Math.floor(Math.random() * 60); P.gold += g; num(P.x, P.y - 28, `Treasure chest! +${g}G`, '#ffd66b', true); sfx('coin', .6); CATCH = { k: 'coin', t: NOW, x: FISH.x, y: FISH.y }; } else { bagAdd('fish', (big ? 2 : 1) * (hasEv('fishing') ? 2 : 1)); if (hasEv('fishing')) { P.gold += 40; num(P.x, P.y - 40, "🎣 Fishing contest +40G", '#ffd66b', true); } window.__logA && window.__logA('fish', big ? "Big catch (2 fish)" : "1 fish"); banner0(big ? "🎣 A huge one!!" : "🎣 Got one!", big ? "2 fish · Grill them at a campfire" : "1 fish · Grill it at a campfire"); sfx('bonus', .6); later(.15, () => sfx('jump', .4, 1.6)); CATCH = { k: 'fish', t: NOW, x: FISH.x, y: FISH.y, big }; shake(big ? 3 : 1.5); }
      burst('drop', FISH.x, FISH.y - 4, 10, { up0: 40, up1: 110 }); P.st.fish = (P.st.fish || 0) + 1; FISH = null; save(); return; }
    toast(FISH.bite ? "It got away… too late" : "Not yet! Press C when the bobber shakes with「!」"); FISH = null; sfx('cancel', .3); return; }
  const w = nearWaterT(); if (!w) { toast("Stand right next to water and press C to fish"); return; }
  FISH = { x: (w[0] + .5) * TS, y: (w[1] + .7) * TS, t0: NOW, bite: 0, at: NOW + 2 + Math.random() * 4 }; P.dir = dirOf(FISH.x - P.x, FISH.y - P.y); burst('drop', FISH.x, FISH.y - 4, 4, { up0: 20, up1: 50 }); sfx('jump', .25, 1.4); toast("Bobber cast · Press C the moment「!」appears!"); hint('fish'); }
function updFish() { if (!FISH) return; if (P.moving || P.dead || INTR) { FISH = null; return; }
  if (!FISH.bite && NOW > FISH.at) { FISH.bite = NOW; sfx('alert', .4, 1.5); burst('drop', FISH.x, FISH.y - 4, 6, { up0: 30, up1: 70 }); }
  if (FISH.bite && NOW > FISH.bite + 1.1) { toast("The fish got away…"); FISH = null; return; }
  if (Math.random() < .03) burst('drop', FISH.x + rnd(-2, 2), FISH.y - 2, 1, { up0: 8, up1: 18 }); }
function potion(t) { if (P.dead || !started) return; if (P.pots[t] <= 0) { toast(t === 'hp' ? "No HP potions · Make them at the brewery" : "No MP potions · Make them at the brewery"); return; } if (NOW < (P.cds['p' + t] || 0)) return;
  P.pots[t]--; P.cds['p' + t] = NOW + 1; if (t === 'hp') heal(.35); else { const v = Math.round(P.mmp * .45); P.mp = Math.min(P.mmp, P.mp + v); num(P.x, P.y - 22, '+' + v, '#7ac8ff'); } fx('aura', P.x, P.y - 8, { follow: P, loop: .6 }); sfx('heal', .4); }
function dodge() { if (P.ride) return; if (P.dead || !started || NOW < (P.cds.dodge || 0) || NOW < P.moveLock) return; P.cds.dodge = NOW + 1; P.ifr = NOW + .4; P.roll = NOW + .3; const v = moveVec(); if (v) P.dir = dirOf(v[0], v[1]); const [dx, dy] = v || DV[P.dir];
  const l = Math.hypot(dx, dy) || 1; for (let k = 1; k <= 8; k++) later(k * .035, () => moveEnt(P, dx / l * 5, dy / l * 5)); fx('smoke', P.x, P.y - 3, { scale: .6, add: false, alpha: .7 }); sfx('jump', .3); }
function emote(i) { if (!started || P.dead) return; P.st.emo++; P.emo = { i, t: NOW + 2.6, s: (P.emo ? P.emo.s : 0) + 1 }; sfx('voice2', .3); }

// ───── 몬스터 ─────
const MT = {
  Slime: { n: "Squishy Slime", s: 'm', spd: 26, r: 6, h: 12 }, Slime2: { n: "Red Slime", s: 'm', spd: 30, r: 6, h: 12 }, Mushroom: { n: "Poison Mushroom", s: 'm', spd: 28, r: 6, h: 14 },
  Bamboo: { n: "Bamboo Sprout Goblin", s: 'm', spd: 34, r: 6, h: 15 }, Snake: { n: "Bamboo Snake", s: 'm', spd: 40, r: 6, h: 12 }, Racoon: { n: "Raccoon Thief", s: 'm', spd: 44, r: 6, h: 14 },
  NinjaRed: { n: "Bandit Ninja", s: 'c', spd: 40, r: 6, h: 15, ranged: 'shuriken', range: 80 }, NinjaGray: { n: "Bandit Captain", s: 'c', spd: 44, r: 6, h: 15 }, Caveman: { n: "Bandit Brute", s: 'c', spd: 36, r: 6, h: 15, hpM: 1.4 },
  Skeleton: { n: "Skeleton Soldier", s: 'c', spd: 36, r: 6, h: 15 }, SkeletonDemon: { n: "Skeleton Demon", s: 'c', spd: 40, r: 6, h: 15, hpM: 1.6 }, Spirit: { n: "Vengeful Ghost", s: 'm', spd: 32, r: 6, h: 14, ranged: 'energy', range: 90 }, Skull: { n: "Burning Skull", s: 'm', spd: 46, r: 6, h: 13 }, Eye: { n: "Eyeball Goblin", s: 'm', spd: 30, r: 6, h: 14, ranged: 'energy', range: 90 },
  Lizard: { n: "Lake Lizard", s: 'm', spd: 38, r: 6, h: 13 }, Mole: { n: "Mole", s: 'm', spd: 30, r: 6, h: 13, hpM: 1.3 }, Owl: { n: "Owl", s: 'm', spd: 42, r: 6, h: 14 }, Cyclope: { n: "Cyclops", s: 'm', spd: 30, r: 8, h: 16, hpM: 2, scale: 1.4 },
  Beast: { n: "Boar Beast", s: 'm', spd: 46, r: 7, h: 14, hpM: 1.5 }, Butterfly: { n: "Poison Butterfly", s: 'm', spd: 40, r: 6, h: 14, ranged: 'energy', range: 70 },
  Eskimo: { n: "Ice Warrior", s: 'c', spd: 36, r: 6, h: 15, hpM: 1.3 }, Samurai: { n: "Samurai", s: 'c', spd: 42, r: 6, h: 15 }, Knight: { n: "Knight", s: 'c', spd: 36, r: 6, h: 15, hpM: 1.5 }, RedGladiator: { n: "Gladiator", s: 'c', spd: 40, r: 6, h: 15, hpM: 1.3 },
  Monk: { n: "Monk", s: 'c', spd: 40, r: 6, h: 15, ranged: 'energy', range: 85 }, Master: { n: "Master", s: 'c', spd: 40, r: 6, h: 15, hpM: 1.4 }, Noble: { n: "Noble", s: 'c', spd: 36, r: 6, h: 15 }, NinjaDark: { n: "Shadow Ninja", s: 'c', spd: 46, r: 6, h: 15, ranged: 'shuriken', range: 80 },
  Boss: { n: "Demon King Kim Bones", s: 'b', spd: 34, r: 16, h: 44, boss: true },
  Bear: { n: "Grizzly Bear", s: 'm', spd: 40, r: 7, h: 15, hpM: 1.8 }, Panda: { n: "Angry Panda", s: 'm', spd: 34, r: 7, h: 15, hpM: 1.6 }, Spider: { n: "Poison Spider", s: 'm', spd: 50, r: 6, h: 12 },
  Mouse: { n: "Field Mouse", s: 'm', spd: 52, r: 5, h: 11, hpM: .7 }, Larva: { n: "Caterpillar", s: 'm', spd: 22, r: 6, h: 11 }, Snail: { n: "Snail", s: 'm', spd: 16, r: 6, h: 12, hpM: 1.4 },
  Reptile: { n: "Lizard Warrior", s: 'm', spd: 40, r: 6, h: 14, hpM: 1.2 }, Flam: { n: "Flame Spirit", s: 'm', spd: 38, r: 6, h: 14, ranged: 'fireball', range: 80 },
  TRex: { n: "T-Rex", s: 'm', spd: 46, r: 9, h: 20, hpM: 2.6, scale: 1.5 }, Dragon: { n: "Baby Dragon", s: 'm', spd: 42, r: 8, h: 18, hpM: 2.2, ranged: 'fireball', range: 90, fly: 1, scale: 1.3 },
  Bat: { n: "Blue Bat", s: 'm', spd: 54, r: 5, h: 12, fly: 1, hpM: .8 }, Bat2: { n: "Yellow Bat", s: 'm', spd: 58, r: 5, h: 12, fly: 1, hpM: .8 },
  Octopus: { n: "Octopus", s: 'm', spd: 30, r: 6, h: 13, swim: 1, ranged: 'energy', range: 70 }, FishMan: { n: "Walking Fish", s: 'm', spd: 36, r: 6, h: 13, swim: 1 },
  Axolot: { n: "Axolotl", s: 'm', spd: 30, r: 6, h: 12, swim: 1 }, Kappa: { n: "Kappa", s: 'm', spd: 40, r: 6, h: 14, swim: 1, hpM: 1.3 },
};
const mobs = [];
function spawnMob(sp) { if (hasEv('hunt') && sp.respawn < 9e8 && !sp.boss && MT[sp.type].s !== 'a') sp.elite = Math.random() < .4; const t = MT[sp.type]; const sc = (t.scale || 1) * (sp.elite ? 1.25 : 1); const lv = sp.lv;
  const mhp = Math.round((30 + lv * 22 + lv * lv * .9) * (t.hpM || 1) * (sp.elite ? 3 : 1) * (sp.boss ? 7 : 1) * (sp.chief ? 4 : 1));
  const m = { sp, type: sp.type, t, x: sp.x, y: sp.y, dir: 0, lv, hp: mhp, mhp, r: t.r * sc, h: t.h * sc, sc, dead: false, aggro: false, wt: 0, wx: sp.x, wy: sp.y, atkT: NOW + 1, stun: 0, kx: 0, ky: 0, flash: 0, elite: sp.elite, boss: sp.boss, walk: 0, moving: false, atk: 0, lastHit: 0, special: NOW + 5, id: Math.random().toString(36).slice(2, 8),
    tribe: sp.tribe || null, chief: !!sp.chief, raider: !!sp.raider };
  m.name = sp.boss ? t.n : sp.tribe ? `${sp.tribe.name} ${sp.chief ? "Chieftain" : "Warrior"}` : (sp.raider ? "Raider " : '') + (sp.elite ? "Elite " : '') + t.n; sp.mob = m; mobs.push(m); fx('smoke', m.x, m.y - 6, { add: false, alpha: .8 }); return m; }
function frontierKill(m) { if (!P.tribe || INTR || m.raider || INV) return; const tx = Math.floor(m.x / TS), ty = Math.floor(m.y / TS); if (terrAt(tx, ty) === P.tribe) return;
  const gx = Math.floor(tx / 4), gy = Math.floor(ty / 4); let near = false; for (let dy = -4; dy <= 4 && !near; dy++) for (let dx = -4; dx <= 4; dx++) if (TERR.get(K2(gx + dx, gy + dy)) === P.tribe) { near = true; break; } if (!near) return;
  const r0 = TER(P.tribe); P.clr++; savePB(); const left = CLR_STEP - tribeClr(P.tribe) % CLR_STEP;
  if (TER(P.tribe) > r0) { rebuildSets(); banner("Territory expanded!", `You pushed back the monsters and gained land · radius ${TER(P.tribe)}m`); sfx('bonus', .5); } else num(m.x, m.y - m.h - 24, `Settled ${CLR_STEP - left}/${CLR_STEP}`, '#9fe0ff'); }
function killMob(m) { m.dead = true; m.deadAt = NOW; m.sp.respawn = NOW + (m.boss ? 180 : m.chief ? 90 : m.tribe ? 40 : m.sp.starter ? 15 : 45);
  const exp = Math.round((8 + m.lv * 6) * (m.elite ? 3 : 1) * (m.boss ? 40 : 1) * (m.chief ? 6 : 1)), gold = Math.round((2.5 + m.lv * 1.9) * rnd(.7, 1.3) * (m.elite ? 3 : 1) * (m.boss ? 30 : 1) * (m.chief ? 5 : 1) * goldM());
  const isA = m.t.s === 'a'; if (isA) { P.st.hunt++; const a = AN[m.t.sp]; for (let k = 0; k < (a.meat || 1); k++) dropLocal(a.drop || 'rawmeat', 1, m.x, m.y); if (m.t.sp === 'chicken' || Math.random() < .3) dropLocal('grass', 1, m.x, m.y); }
  P.gold += isA ? 0 : gold; P.kills++; if (nightK() > .5 && !INTR) P.st.nkill = (P.st.nkill || 0) + 1; dexAdd('m', m.type); onKill3(m); frontierKill(m); if (m.boss) P.st.boss++; gainExp(exp); num(m.x, m.y - m.h - 10, `+${exp} EXP`, '#b6f05a'); log(isA ? `Hunted ${m.name}! +${exp} EXP · raw meat` : `Defeated ${m.name}! +${exp} EXP, +${gold}G`, 'k');
  fx('smoke', m.x, m.y - 6, { scale: m.boss ? 3 : 1, add: false }); if (!isA) coins.push(...Array.from({ length: Math.min(6, 2 + (gold / 20 | 0)) }, () => ({ x: m.x, y: m.y - 4, vx: rnd(-40, 40), vy: rnd(-80, -40), z: 0, t: 0 }))); sfx('coin', .3);
  const q = questDef(); if (P.qs === 1 && q.goal.k === 'kill' && (q.goal.m === '*' || (q.goal.m.includes(m.type) && !m.tribe && (!q.goal.boss || m.boss)))) { P.qc++; if (P.qc >= q.goal.n) { P.qs = 2; toast("Quest complete!"); sfx('bonus', .5); } }
  if (m.chief && m.tribe && m.tribe.st === 'war') conquer(m.tribe);
  if (m.boss) { banner("Demon King defeated!", "Rumor says he'll be back in 3 minutes…"); shake(6); sfx('boom', .6); } }
const coins = [];
function updMobs(dt) {
  const pcx = Math.floor(P.x / TS / CH), pcy = Math.floor(P.y / TS / CH);
  if (!INTR) for (let cy = pcy - 1; cy <= pcy + 1; cy++) for (let cx = pcx - 1; cx <= pcx + 1; cx++) for (const sp of tchunk(cx, cy).spawns) { /* 건물·광산 안에서는 바깥 몬스터가 안 나와요 */
    if (sp.mob || NOW < sp.respawn) continue; const d = Math.hypot(sp.x - P.x, sp.y - P.y);
    if (d < (sp.boss ? 300 : 220) && (d > 140 || sp.boss || sp.tribe) && !(P.home && !sp.tribe && baseLit() && Math.hypot(sp.x - P.home.x, sp.y - P.home.y) < 220) && !(!sp.tribe && litNear(sp.x, sp.y, 150)) && (sp.tribe || !terrAt(Math.floor(sp.x / TS), Math.floor(sp.y / TS)))) spawnMob(sp); }
  for (let i = mobs.length - 1; i >= 0; i--) { const m = mobs[i]; if (m.wb) continue;
    if (m.dead) { if (NOW - m.deadAt > .6) { mobs.splice(i, 1); m.sp.mob = null; } continue; }
    const dx = P.x - m.x, dy = P.y - m.y, d = Math.hypot(dx, dy);
    if (!m.aggro && !m.wb && d > (m.sp.respawn >= 9e9 ? 520 : 380)) { mobs.splice(i, 1); m.sp.mob = null; continue; }
    if (Math.abs(m.kx) + Math.abs(m.ky) > 1) { moveEnt(m, m.kx * dt, m.ky * dt); m.kx *= Math.pow(.001, dt); m.ky *= Math.pow(.001, dt); }
    const hp = hostile(m);
    if (!hp) m.aggro = false; else if (!P.dead && d < (m.boss ? 120 : m.chief ? 100 : m.raider ? 400 : m.type === 'Pirate' ? 190 : 70)) m.aggro = true;
    if (m.aggro && (P.dead || d > (m.raider ? 420 : 220) || Math.hypot(m.x - m.sp.x, m.y - m.sp.y) > (m.raider ? 520 : 260))) { m.aggro = false; m.hp = Math.min(m.mhp, m.hp + m.mhp * .5); }
    m.moving = false; if (NOW < m.stun || NOW < m.atk) continue;
    if (m.t.passive && NOW < (m.flee || 0)) { const l = d || 1; if (moveEnt(m, -dx / l * m.t.spd * 1.35 * dt, -dy / l * m.t.spd * 1.35 * dt)) { m.moving = true; m.walk += dt; m.dir = dirOf(-dx, -dy); } else m.flee = 0; continue; }
    const spd = m.t.spd * (m.slow > NOW ? .45 : 1);
    if (m.aggro) { m.dir = dirOf(dx, dy);
      if (m.boss && NOW > m.special) { bossSpecial(m); continue; }
      const range = m.t.ranged ? m.t.range : m.r + 10;
      if (d > range) mobChase(m, dx, dy, d, spd, dt);
      else if (NOW > m.atkT) { m.atkT = NOW + (m.boss ? 1.4 : rnd(1.2, 2)); m.atk = NOW + .35; const dmg = (6 + m.lv * 4.2) * (m.elite ? 1.6 : 1) * (m.boss ? 1.3 : 1) * (m.chief ? 1.5 : 1) * (!INTR ? 1 + .25 * nightK() : 1); /* 밤엔 몬스터가 25% 세요 */
        later(.25, () => { if (m.dead || P.dead) return; if (m.t.ranged) { const a = Math.atan2(P.y - m.y, P.x - m.x); projs.push({ name: m.t.ranged, x: m.x, y: m.y - 7, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, t: 0, life: 1.4, mult: 0, o: { spin: m.t.ranged === 'shuriken' ? 16 : 0 }, remote: true, hit: new Set(), rot: a, enemy: true, dmg, c: { remote: true } }); sfx('launch', .2); }
          else if (Math.hypot(P.x - m.x, P.y - m.y) < m.r + 16) { hurtPlayer(dmg); fx('claw', P.x, P.y - 8, { fps: 20 }); } }); } }
    else { m.wt -= dt; if (m.wt <= 0) { m.wt = rnd(2, 5); const wr = m.tribe ? 24 : 40; m.wx = m.sp.x + rnd(-wr, wr); m.wy = m.sp.y + rnd(-wr, wr); } const wx = m.wx - m.x, wy = m.wy - m.y, wd = Math.hypot(wx, wy);
      if (m.chief && !hp && d < 60) m.dir = dirOf(dx, dy);
      else if (wd > 3) { if (moveEnt(m, wx / wd * spd * .45 * dt, wy / wd * spd * .45 * dt)) { m.moving = true; m.dir = dirOf(wx, wy); } else m.wt = 0; }
      if (NOW - m.lastHit > 6) m.hp = Math.min(m.mhp, m.hp + m.mhp * .1 * dt); }
    if (m.moving) m.walk += dt; }
  for (let i = 0; i < mobs.length; i++) for (let j = i + 1; j < mobs.length; j++) { const a = mobs[i], b = mobs[j]; if (a.wb || b.wb) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), mn = a.r + b.r; if (d > 0 && d < mn) { const k = (mn - d) / 2 / d; moveEnt(a, -dx * k, -dy * k); moveEnt(b, dx * k, dy * k); } }
  for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i]; c.t += dt; c.vy += 300 * dt; c.z = Math.min(0, c.z + c.vy * dt); if (c.z === 0) c.vy *= -.4; c.x += c.vx * dt; c.vx *= .96; if (c.t > .5) { c.x = lerp(c.x, P.x, dt * 8); c.y = lerp(c.y, P.y - 6, dt * 8); } if (c.t > 1) coins.splice(i, 1); }
}
function bossSpecial(m) { m.special = NOW + rnd(5, 8);
  if (Math.random() < .6) { const x = P.x, y = P.y; fx('circle', x, y, { scale: 4, fps: 5, add: true }); log("Kim Bones: \"Taste the sole of my foot!\"", 'k'); m.atk = NOW + 1.2; sfx('alert', .4);
    later(1.1, () => { if (m.dead) return; if (!blocked(x, y)) { m.x = x; m.y = y; } fx('rockspike', x, y - 16, { scale: 1.8, fps: 20, add: false }); fx('explosion', x, y - 10, { scale: 2 }); shake(6); sfx('boom', .6); if (!P.dead && Math.hypot(P.x - x, P.y - y) < 48) hurtPlayer((6 + m.lv * 4.2) * 2.4); }); }
  else { log("Kim Bones: \"Rise, my minions~\"", 'k'); m.atk = NOW + .8; sfx('spirit', .5);
    for (let i = 0; i < 3; i++) { const a = i * 2.1, x = m.x + Math.cos(a) * 40, y = m.y + Math.sin(a) * 30; if (blocked(x, y)) continue; later(.6, () => { const mm = spawnMob({ type: 'Skeleton', x, y, lv: 20, mob: null, respawn: 9e9 }); mm.aggro = true; }); } } }

// ───── 부족 관계 ─────
function provoke(T, m) {
  if (T.st === 'neutral') { const g = NOW - T.warn; if (g < 1.5) return; if (g < 25) { declareWar(T); return; }
    T.warn = NOW; num(m.x, m.y - 26, "Warning!", '#ff7a5a', true); log(`${T.name}: "How dare you?! Touch me again and it's a duel!"`, 'k'); toast(`${T.name} is angry. Hit them once more and it's war!`); sfx('alert', .4); m.dir = dirOf(P.x - m.x, P.y - m.y); return; }
  if (NOW - (T.hint || -99) > 3) { T.hint = NOW; toast(T.st === 'ally' ? "You can't attack an allied tribe" : "This tribe is already conquered"); } }
function declareWar(T) { if (T.st === 'war') return; const was = T.st; T.st = 'war'; T.rel = 0; saveTribe(T);
  banner(`Duel with ${T.name}!`, was === 'ally' ? "You tore up the pact. Defeat the chieftain to conquer!" : "Defeat the chieftain to conquer the tribe"); sfx('alert', .6); shake(3); log(`War with ${T.name} has begun!`, 'k');
  for (const m of mobs) if (m.tribe === T && !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 260) m.aggro = true; save(); }
function conquer(T) { T.st = 'conquered'; T.rel = 100; T.tt = NOW - 180; saveTribe(T); P.conq++;
  const g = T.lv * 80; P.gold += g; gainExp(Math.round(need(P.lv) * .3)); P.res.w += 20; P.res.s += 10;
  banner(`${T.name} conquered!`, `+${g}G · 20 wood · 10 stone · They now pay tribute`); sfx('bonus', .6); shake(5); fx('pillar', P.x, P.y - 18, { add: false }); log(`You conquered ${T.name}!`, 'sys');
  for (const m of mobs) if (m.tribe === T) { m.aggro = false; m.hp = m.mhp; }
  for (const s of T.mem) if (s.chief) s.respawn = NOW + 6;
  questEvent('conquer'); save(); }
function makeAlly(T) { T.st = 'ally'; T.rel = Math.max(T.rel, 60); saveTribe(T); banner("Pact signed!", `You are now allied with ${T.name}`); sfx('bonus', .55); log(`You signed a pact with ${T.name}`, 'sys'); fx('circle', P.x, P.y - 8, { scale: 2 }); questEvent('ally'); save(); }
/* 협약 끊기: 맞짱 없이 조용히 중립으로 돌아가요 (호감도는 20으로 깎여서 다시 맺으려면 선물·뇌물이 필요) */
function breakAlly(T) { if (T.st !== 'ally') return; T.st = 'neutral'; T.rel = Math.min(T.rel, 20); T.mt = Math.max(T.mt || 0, NOW + 60); saveTribe(T);
  banner("Pact broken", `Your alliance with ${T.name} has ended · Now neutral`); sfx('cancel', .5); log(`You broke the pact with ${T.name}`, 'k'); save(); }
function askBreakAlly(T, who, face) { showDlg(who, `${T.name} Chieftain`, face, `Break the pact with ${T.name}?
It's not war, you'll go back to neutral. No more mercenaries, and you'll need gifts or bribes to sign again.`,
  [["Break pact", () => { closeDlg(); breakAlly(T); }], ["Cancel", closeDlg]]); }
function saveTribe(T) { SAVED_T[T.id] = { st: T.st, rel: Math.round(T.rel) }; }
// 동맹 용병
const allies = [];
function summonMercs(T, n) { P.st.merc++; for (let i = 0; i < n; i++) { const a = i / n * 6.28, x = P.x + Math.cos(a) * 18, y = P.y + Math.sin(a) * 12;
    allies.push({ ch: T.ty.war[i % T.ty.war.length], name: `${T.name} Mercenary`, x: blocked(x, y) ? P.x : x, y: blocked(x, y) ? P.y : y, dir: 0, walk: 0, moving: false, atk: 0, atkLen: .3, lv: Math.max(T.lv, P.lv), until: NOW + 120, cd: 0, slot: i }); fx('smoke', x, y - 6, { add: false }); }
  sfx('accept', .5); toast(`${n} ${T.name} mercenaries will fight with you for 2 minutes`); }
function updAllies(dt) { for (let i = allies.length - 1; i >= 0; i--) { const a = allies[i];
    if (NOW > a.until) { fx('smoke', a.x, a.y - 6, { add: false }); allies.splice(i, 1); log(`${a.name} went home`, 'sys'); continue; }
    let tg = null, bd = 130; for (const m of mobs) { if (!hostile(m)) continue; const d = Math.hypot(m.x - a.x, m.y - a.y); if (d < bd && Math.hypot(m.x - P.x, m.y - P.y) < 200) { bd = d; tg = m; } }
    a.moving = false; if (NOW < a.atk) continue;
    if (tg) { a.dir = dirOf(tg.x - a.x, tg.y - a.y); if (bd > 14 + tg.r) { const d = bd; a.moving = moveEnt(a, (tg.x - a.x) / d * 66 * dt, (tg.y - a.y) / d * 66 * dt); }
      else if (NOW > a.cd) { a.cd = NOW + .9; a.atk = NOW + .3; a.atkLen = .3; later(.15, () => { if (tg.dead) return; fx('slash', tg.x, tg.y - 8, { fps: 22 }); damageMob(tg, Math.round((6 + a.lv * 3.4) * rnd(.9, 1.1)), false, a.x, a.y, 1); }); } }
    else { const ang = a.slot * 2.1 + 1, tx = P.x + Math.cos(ang) * 20, ty = P.y + Math.sin(ang) * 12, d = Math.hypot(tx - a.x, ty - a.y);
      if (d > 220) { a.x = P.x; a.y = P.y; } else if (d > 10) { a.dir = dirOf(tx - a.x, ty - a.y); a.moving = moveEnt(a, (tx - a.x) / d * (d > 60 ? 95 : 70) * dt, (ty - a.y) / d * (d > 60 ? 95 : 70) * dt); } }
    if (a.moving) a.walk += dt; } }

// ───── 기지 건설 ─────
// 부족 성장 단계 (부족원 전체 건물 수 기준)
const TLV = [[0, "Site"], [5, "Camp"], [12, "Village"], [25, "Large Village"], [45, "Town"], [75, "City"], [120, "Kingdom"], [200, "Empire"]];
const CLR_STEP = 5; // 경계 밖 몬스터 5마리 = 영토 반경 +1
function tribeClr(id) { let n = P.tribe === id ? P.clr : 0; for (const [, w] of WB) if (w.tb === id) n += w.c || 0; return n; }
const TER = tb => 12 + Math.min(60, Math.floor(tribeClr(tb) / CLR_STEP)); // 영토 반경 (타일): 주변 몬스터를 밀어낸 만큼 넓어짐
const BUILD = [
  { k: 'tent1', n: "Brown Tent", w: 10, s: 0, f: 'home', d: "Your first building sets your tribe's site there. Respawn point" },
  { k: 'tent2', n: "Striped Tent", w: 12, s: 0, f: 'home', d: "Base tent (respawn point)" },
  { k: 'tent3', n: "Ragged Tent", w: 6, s: 0, f: 'home', d: "A cheap base tent. Drafty" },
  { k: 'fire1', n: "Campfire", w: 6, s: 4, f: 'fire', d: "Needs firewood to burn (1 wood = 3 min) · While burning: 5x healing, light, nearby crops grow faster, fewer monsters · When it goes out, raids get more frequent" },
  { k: 'bedroll', n: "Sleeping Bag", w: 4, s: 0, f: 'bed', d: "F: Nap and fully recover (every 30s)" },
  { hide: 1, k: 'TB', n: "Tribe Flag", w: 4, s: 0, d: "A flag in our tribe's color" },
  { k: 'lantern', n: "Lamp Post", w: 3, s: 1, d: "For the vibes" },
  { hide: 1, k: 'signpost', n: "Tribe Sign", w: 3, s: 0, d: "This is our land" },
  { hide: 1, k: 'cbarrel', n: "Barrel", w: 3, s: 0, d: "Just a barrel" },
  { hide: 1, k: 'logs', n: "Hay Bale", w: 3, s: 0, d: "Looks soft, but it's itchy" },
  { hide: 1, k: 'sack', n: "Grain Sack", w: 5, s: 0, d: "Food for winter" },
  { hide: 1, k: 'fishb', n: "Fish Barrel", w: 3, s: 0, d: "Smelly" }, { hide: 1, k: 'apples', n: "Apple Barrel", w: 3, s: 0, d: "An apple a day makes the doctor cry" }, { hide: 1, k: 'cabbage', n: "Cabbage Barrel", w: 3, s: 0, d: "Ready for kimchi season" },
  { k: 'spit', n: "Meat Skewers", w: 8, s: 2, f: 'meat', lv: 1, d: "F: Eat meat, attack +20% for 2 min" },
  { k: 'rack', n: "Weapon Rack", w: 10, s: 6, f: 'rack', lv: 1, d: "F: Sharpen weapon, crit +15% for 2 min" },
  { k: 'tower', n: "Watchtower", w: 24, s: 12, f: 'tower', lv: 2, d: "Automatically shoots arrows at nearby enemies" },
  { k: 'hut', o: { cu: 2 }, n: "Thatched House", w: 30, s: 10, f: 'home', lv: 2, d: "Sturdy house (respawn point)" },
  { k: 'igloo', n: "Igloo", w: 0, s: 25, f: 'home', lv: 2, d: "An igloo… made of stone? (respawn point)" },
  { k: 'torii', n: "Tribe Gate", w: 14, s: 4, lv: 2, d: "A village entrance needs style" },
  { k: 'house_wood', o: { cu: 4, fe: 2 }, n: "Log House", w: 45, s: 15, g: 200, f: 'home', lv: 3, d: "A proper house (respawn point)" },
  { k: 'house_orange', o: { cu: 4, fe: 2 }, n: "Orange Tile House", w: 50, s: 20, g: 300, f: 'home', lv: 3, d: "Pride of the village" },
  { k: 'house_red', o: { cu: 4, fe: 2 }, n: "Red Tile House", w: 55, s: 20, g: 300, f: 'home', lv: 3, d: "Red roofs mean rich folks" },
  { k: 'house_stone', o: { cu: 3, fe: 3 }, n: "Stone House", w: 10, s: 45, g: 300, f: 'home', lv: 3, d: "Unshaken by typhoons" },
  { k: 'shop', o: { fe: 4, ag: 1 }, n: "Tribe Shop", w: 60, s: 20, g: 400, f: 'shop', lv: 4, d: "F: Use Mr. Park's shop from anywhere" },
  { k: 'buddha', n: "Guardian Buddha", w: 0, s: 35, g: 300, lv: 4, d: "A statue that (pretends to) guard the village" },
  { k: 'statue_eye', n: "Cyclops Statue", w: 0, s: 45, g: 400, lv: 4, d: "Rumor says its eye moves at night" },
  { k: 'bigtent', o: { ag: 3, au: 1 }, n: "Chieftain's Pavilion", w: 80, s: 30, g: 800, f: 'chief', lv: 4, d: "The chieftain's dignity. Gifts work 2x + 5x healing nearby" },
  { k: 'house_beige', n: "Tribe Storehouse", w: 25, s: 15, f: 'store', lv: 1, d: "F to enter, F on the chests: shared tribe storage (materials) + 80-slot personal item storage. It can be raided, so protect it with walls" },
  { k: 'post', n: "Plank Wall", w: 2, s: 0, lv: 1, d: "2-tile-high pointed plank wall. Corners and ends line up automatically when connected" },
  { k: 'bwall', n: "Brick Wall", w: 0, s: 3, lv: 2, d: "2-tile-high brick wall with arrow slits. Hold and drag to build a long line" },
  { k: 'sandbag', n: "Sandbag Barrier", w: 0, s: 4, lv: 0, d: "A low barrier that blocks bullets and arrows" },
  { k: 'road', n: "Dirt Path", w: 0, s: 0, lv: 0, d: "A path that snaps to the grid. Hold and drag to lay it (free)" },
  { k: 'plot', n: "Farm Plot", w: 1, s: 0, lv: 0, f: 'plot', d: "Drag to till, F: plant seeds → water (4x faster) → harvest when ripe and pick up grain" },
  { k: 'mine', o: { cu: 2 }, n: "Mine", w: 40, s: 30, f: 'mine', lv: 1, d: "F: Enter the underground tunnels and mine ore veins · Ore piles up in the cart inside (farther from Hwanjang Village = better ore)" },
  { k: 'lumber', n: "Lumber Mill", w: 10, s: 5, f: 'lumber', lv: 0, d: "F: Saw 2 logs into 1 plank · Needed for big buildings and boats" },
  { k: 'stable', n: "Stable", o: { fe: 2 }, w: 20, s: 10, f: 'stable', lv: 1, d: "F: Customize your mount's speed, drift and trail" },
  { k: 'quarry', n: "Quarry", w: 25, s: 5, f: 'quarry', lv: 1, d: "F: Collect stone that piles up over time" },
  { k: 'herbg', n: "Herb Garden", w: 20, s: 10, f: 'herb', lv: 0, d: "F: Pick grown herbs, then brew them into potions at the brewery" },
  { k: 'well', n: "Well", w: 10, s: 20, f: 'well', lv: 0, d: "F: Draw water (fill your canteen)" },
  { k: 'kiln', n: "Mini Furnace", w: 4, s: 12, f: 'mini', lv: 0, d: "F: 2 ore + 1 wood → 1 ingot (smelting only)" },
  { k: 'smithy_b', o: { cu: 2 }, n: "Smithy", w: 40, s: 50, f: 'smithy', lv: 1, d: "Inside: furnace & anvil: smelt ore + craft swords, bows, guns (F)" },
  { k: 'brewery_b', n: "Brewery", w: 45, s: 20, f: 'brew', lv: 0, d: "Inside: big cauldron: brew potions from island herbs (F)" },
  { k: 'kitchen_b', n: "Kitchen", w: 35, s: 25, f: 'kitchen', lv: 0, d: "Inside: oven: rice, grilled meat, grilled fish (F)" },
  { k: 'smelter', o: { cu: 1 }, n: "Outdoor Forge (furnace & anvil)", w: 30, s: 30, f: 'smelt', lv: 1, d: "F: Smelt ore + craft swords, bows, guns from ingots" },
  { k: 'wheat', n: "Wheat Field", w: 12, s: 0, f: 'farm', lv: 1, d: "F: Harvest grain, seeds, wood (every 2 min)" },
  { k: 'cart', n: "Wagon", w: 10, s: 0, lv: 1, d: "For the village vibes" }, { hide: 1, k: 'cart2', n: "Fruit Cart", w: 12, s: 0, lv: 1, d: "Snatch an apple…" },
  { k: 'board', n: "Tribe Board", w: 10, s: 0, f: 'board', lv: 1, d: "F: View tribe status and raid log" }, { hide: 1, k: 'laundry', n: "Clothesline", w: 4, s: 0, lv: 1, d: "Homeliness +100" },
  { k: 'AF', n: "Waving Flag", w: 6, s: 0, lv: 1, d: "Our tribe's flag waving in the wind" },
  { hide: 1, k: 'wall_h', n: "Stone Wall", w: 0, s: 6, lv: 2, d: "A wall that stops invaders (2 tiles)" }, { hide: 1, k: 'wall_1', n: "Stone Wall (1 tile)", w: 0, s: 3, lv: 2, d: "For filling corners" },
  { hide: 1, k: 'wall_post', n: "Wall Pillar", w: 0, s: 4, lv: 2, d: "Vertical wall" }, { hide: 1, k: 'wall_tower', n: "Wall Turret", w: 4, s: 16, lv: 2, d: "Corner fortress of the wall" },
  { k: 'tow_wood', o: { cu: 2 }, n: "Wooden Watchtower", w: 30, s: 10, f: 'tower', lv: 2, d: "Fires arrows quickly from up high" },
  { k: 'tow_stone', o: { fe: 3 }, n: "Stone Defense Tower", w: 10, s: 40, f: 'tower', lv: 3, d: "Heavy and made of stone" }, { k: 'tow_sand', o: { fe: 3 }, n: "Sandcastle Tower", w: 20, s: 30, f: 'tower', lv: 3, d: "Long range" },
  { k: 'watermill', o: { fe: 4 }, n: "Water Wheel", w: 40, s: 10, lv: 3, d: "A water wheel that goes round and round" },
  { k: 'tow_plant', o: { ag: 2 }, n: "Vine Tower", w: 40, s: 30, g: 500, f: 'tower', lv: 4, d: "Fires mana orbs" }, { k: 'tow_white', o: { ag: 2 }, n: "White Tower", w: 20, s: 50, g: 600, f: 'tower', lv: 4, d: "Rapid-fire shuriken" },
  { k: 'tow_fire', o: { au: 2 }, n: "Fire Tower", w: 30, s: 60, g: 1500, f: 'tower', lv: 5, d: "Exploding fireballs" }, { k: 'tow_crystal', o: { mi: 2, gem: 1 }, n: "Crystal Tower", w: 0, s: 80, g: 3000, f: 'tower', lv: 6, d: "The strongest magic tower (Kingdom stage)" },
  { k: 'oven', o: { cu: 3 }, n: "Bakery Oven", w: 30, s: 25, f: 'bake', lv: 2, d: "F: Fresh bread — full recovery + defense +15% for 2 min" }, { hide: 1, k: 'kilnx', n: "Pottery Kiln", w: 10, s: 20, lv: 2, d: "Village workshop" },
  { k: 'stall1', o: { cu: 2 }, n: "Market Stall", w: 25, s: 5, f: 'stall', lv: 2, d: "F: Shop income every 3 min (more for bigger villages)" }, { k: 'stall2', o: { cu: 2 }, n: "Fruit Stall", w: 25, s: 5, f: 'stall', lv: 2, d: "F: Shop income every 3 min" },
  { k: 'house_gable', o: { cu: 6, fe: 4 }, n: "Big Gabled House", w: 70, s: 25, g: 400, f: 'home', lv: 3, d: "A big house with a high roof. You can go inside" }, { k: 'house_big', o: { fe: 6, ag: 2 }, n: "2-Story Wooden House", w: 90, s: 30, g: 600, f: 'home', lv: 3, d: "A landmark-sized house" },
  { k: 'watertower', o: { fe: 4 }, n: "Water Tank Tower", w: 60, s: 20, f: 'tower', lv: 4, d: "Shoots arrows far from up high" },
  { k: 'house_dark', o: { ag: 4, au: 2 }, n: "Big Shopping Hall", w: 90, s: 45, g: 800, f: 'home', lv: 5, d: "Symbol of the city" },
  { k: 'cabin', o: { cu: 3 }, n: "Log Cabin", w: 40, s: 10, f: 'home', lv: 2, d: "A cozy cabin with windows (respawn point, you can go inside and decorate)" },
  { k: 'stilt', o: { cu: 2 }, n: "Stilt Barn", w: 35, s: 5, lv: 2, d: "A grain store raised on posts" }, { k: 'silo', o: { fe: 3 }, n: "Grain Silo", w: 50, s: 15, lv: 3, d: "Makes the village look rich" },
  { k: 'igloo2', n: "Snow Igloo", w: 0, s: 25, f: 'home', lv: 2, d: "A white snow house (respawn point)" }, { k: 'igloo3', n: "Ice Brick Igloo", w: 0, s: 35, f: 'home', lv: 3, d: "An ice house stacked like bricks (respawn point)" },
  { k: 'arch', o: { fe: 2 }, n: "Stone Arch Gate", w: 0, s: 40, lv: 3, d: "A stone arch for the village entrance (you can walk through)" },
  { k: 'moss_cabin', o: { cu: 2 }, n: "Vine Cabin", w: 35, s: 10, f: 'home', lv: 2, d: "A forest cabin covered in ivy (respawn point)" }, { k: 'moss_house2', o: { cu: 3 }, n: "Mossy Tile House", w: 40, s: 15, f: 'home', lv: 2, d: "A weathered tile house (respawn point)" },
  { k: 'moss_watch', o: { cu: 3 }, n: "Forest Watchtower", w: 40, s: 10, f: 'tower', lv: 3, d: "Shoots arrows from a vine-covered tower" },
  { k: 'moss_big', o: { fe: 5, ag: 1 }, n: "Forest 2-Story House", w: 80, s: 25, g: 500, f: 'home', lv: 4, d: "A big mossy wooden house" }, { k: 'moss_dome', o: { fe: 5, ag: 1 }, n: "Great Forest Hut", w: 80, s: 25, g: 500, f: 'home', lv: 4, d: "A huge thatched house covered in grass" },
  { k: 'house_orange2', o: { ag: 4, au: 2 }, n: "Mansion", w: 100, s: 50, g: 1200, f: 'home', lv: 5, d: "Where the tribe's nobles live" },
];
const MAXB = 1500;
/* 마을 종류: 시작할 때 하나 고름. 전용 건물은 그 마을만 지을 수 있고, 나머지는 무역소·장터에서 사 와야 함 */
const VT = {
  mine: { n: "Mining Village", ic: 'it/Pickaxe', d: "Stone and ore drop 2x · Only mining villages can build mines and quarries", sp: 'jewel', sell: "Stone · Ore · Gems", p: "Stone/Ore ×2", bk: 'mine' },
  wood: { n: "Logging Village", ic: 'icon/ToolAxe', d: "Wood drops 2x · Planks saw 2x too", sp: 'wood', sell: "Wood", p: "Wood ×2", bk: 'lumber' },
  smith: { n: "Smithing Village", ic: 'icon/Anvil', d: "Smelts 2x ingots · Only smithing villages can build smithies and outdoor forges", sp: 'smith', sell: "Ingots", p: "Ingots ×2", bk: 'smithy_b' },
  brew: { n: "Brewing Village", ic: 'icon/GoldCup', d: "Brews 2x drinks", sp: '', sell: "Barley Tea · Herbal Tea · Sikhye", p: "Drinks ×2", bk: 'brewery_b' },
  cook: { n: "Cooking Village", ic: 'ach/Cook', d: "Makes 2x rations · Only cooking villages can build kitchens and bakery ovens", sp: 'cook', sell: "Rice · Grilled Meat · Rations", p: "Rations ×2", bk: 'kitchen_b' },
  farm: { n: "Farming Village", ic: 'it/Hoe', d: "Crop harvests 2x · Only farming villages can build wheat fields and herb gardens", sp: '', sell: "Grain · Herbs", p: "Harvest ×2", bk: 'wheat' } };
const VONLY = { mine: 'mine', quarry: 'mine', smithy_b: 'smith', smelter: 'smith',  kitchen_b: 'cook', oven: 'cook', wheat: 'farm', herbg: 'farm' };
const SPEC2VT = { smith: 'smith', wood: 'wood', cook: 'cook', jewel: 'mine' };
{ const easy = new Set(['tent1', 'tent2', 'tent3', 'fire1', 'bedroll', 'lumber', 'TB', 'AF', 'lantern', 'herbg', 'well', 'kiln', 'wheat', 'igloo', 'igloo2', 'igloo3']);
  const lite = new Set(['post', 'bwall', 'rail', 'palisade', 'trench', 'sandbag', 'road', 'plot', 'wall_h', 'wall_1', 'wall_post', 'wall_tower']);
  for (const b of BUILD) { if (VONLY[b.k]) b.vt = VONLY[b.k]; b.hard = !easy.has(b.k) && !lite.has(b.k); const m = lite.has(b.k) ? 1.5 : 2; b.w = Math.ceil((b.w || 0) * m); b.s = Math.ceil((b.s || 0) * m); if (b.o) for (const k in b.o) b.o[k] = Math.ceil(b.o[k] * m * (b.hard ? 1.3 : 1));
    if (b.hard) { const w = b.w; b.s = Math.ceil(b.s * 1.4); if (b.g) b.g = Math.round(b.g * 1.4); if (w >= 8) { b.o = { pl: Math.ceil(w * .55), ...(b.o || {}) }; b.w = Math.ceil(w * .3); } } }
  WCOST.post.w = 3; WCOST.bwall.s = 5; WCOST.rail.w = 2; }
let vtFix = 0;
function myVT() { const t = myT(); if (t) { if (VT[t.vt]) return t.vt; if (t.leader === MYID && VT[P.vt]) { if (!vtFix) { vtFix = 1; t.vt = P.vt; t.spec = VT[P.vt].sp; saveTribeDoc(t); } return P.vt; } if (SPEC2VT[t.spec]) return SPEC2VT[t.spec]; } return VT[P.vt] ? P.vt : ''; }
const vtLock = b => !!(b && b.vt && b.vt !== myVT());
const isPaint = k => isWallB(k) || k === 'road' || k === 'plot' || !!(window.__PAINTK && window.__PAINTK.has(k)), isFlat = k => k === 'road' || k === 'plot' || !!(window.__FLATK && window.__FLATK.has(k));
let placing = null; const mouse = { x: 0, y: 0, t: -99 };
const bkey = b => b.k === 'TB' ? 'tb' + (myT() ? myT().col : P.col) : b.k === 'AF' ? 'fl' + (myT() ? myT().col : P.col) : b.k;
const bdef = k => BUILD.find(b => b.k === k || (b.k === 'TB' && /^tb\d$/.test(k)) || (b.k === 'AF' && /^fl\d$/.test(k)));
/* ───── 유통기한: 설치한 건 썩다가 없어지고, 나무·돌은 며칠 뒤 다시 자라요 (현실 시간) ───── */
const DAY_MS = 86400000;
const ROT_MS = 7 * DAY_MS;      // 건물·성벽·바닥 수명 (hub.go 의 RotFor 와 같게!)
const REGROW_MS = 3 * DAY_MS;   // 나무·돌·풀이 다시 나오기까지
const LEGACY_BORN = Date.UTC(2026, 11, 18); // 업데이트 전에 지은 건물은 이날 지은 걸로 쳐요 (hub.go 와 같게!)
const LEGACY_SPREAD = 10080;    // 예전 건물은 지은 날짜를 7일(분) 안에서 랜덤으로 흩어요 · 한꺼번에 안 없어지게
const legacyOf = (x, y) => LEGACY_BORN + ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0) % LEGACY_SPREAD * 60000; // 위치로 정해서 누가 봐도 같아요
const bornOf = (v, x, y) => !(+v > 0) || +v * 60000 === LEGACY_BORN ? legacyOf(x, y) : Math.min(+v * 60000, Math.max(Date.now(), LEGACY_BORN + LEGACY_SPREAD * 60000)); // 저장은 「분」 단위
const bornMin = b => Math.floor(b.born / 60000);
// 금·토·일(한국 시간)에 지은 건물은 다음 월요일 0시부터 썩기 시작해요 (hub.go 의 rotStart 와 같게!)
const KST_MS = 9 * 3600000;
const rotStart = born => { const d = Math.floor((born + KST_MS) / DAY_MS), wd = (d + 4) % 7; return wd === 5 || wd === 6 || wd === 0 ? (d + (8 - wd) % 7) * DAY_MS - KST_MS : born; };
const rotK = b => RU('rot', 1) && b.born && !/^tb\d$/.test(b.k) ? (Date.now() - rotStart(b.born)) / ROT_MS : 0; // 부족 깃발은 안 썩어요
const expired = b => rotK(b) >= 1;
const rotStage = b => { const k = rotK(b); return k < .4 ? 0 : k < .65 ? 1 : k < .85 ? 2 : 3; };
const ROTF = ['', 'sepia(.45) brightness(.9)', 'sepia(.8) brightness(.7) saturate(.8)', 'grayscale(.6) sepia(.5) brightness(.52)'];
const rotTxt = b => { const ms = Math.max(0, rotStart(b.born) + ROT_MS - Date.now()), d = Math.floor(ms / DAY_MS), h = Math.ceil(ms % DAY_MS / 3600000); return d ? `${d}d ${h}h` : `${h}h`; };
function rotTick() {
  if (INTR && INTR.b && INTR.b.k && expired(INTR.b)) { toast("A building rotted and collapsed!"); exitBuilding(); }
  let n = 0, other = false;
  for (let i = P.builds.length - 1; i >= 0; i--) if (expired(P.builds[i])) { P.builds.splice(i, 1); n++; }
  for (const [, w] of WB) { const len = w.list.length; w.list = w.list.filter(b => !expired(b)); if (w.list.length !== len) other = true; }
  if (!n && !other) return;
  rebuildSets(); if (!n) return;
  setHome(); savePB(); if (started) save();
  log(`🍂 ${n} old structures rotted away`, 'k');
}
function regrowTick() {
  const now = Date.now(), dirty = new Set();
  for (const [key, t] of CUT) {
    if (now - t < REGROW_MS) continue;
    const [x, y] = (key[0] === 'd' ? key.slice(1) : key).split(',').map(Number);
    if (!INTR && Math.hypot(x * TS - P.x, y * TS - P.y) < 14 * TS) continue; // 눈앞에서 갑자기 솟아 끼이지 않게
    CUT.delete(key); dirty.add(K2(x >> 5, y >> 5));
  }
  for (const k of dirty) { const old = TCH.get(k); if (!old) continue; TCH.delete(k); const c = tchunk(old.cx, old.cy); c.spawns = old.spawns; c.chests = old.chests; }
}
setInterval(() => { if (started) { rotTick(); regrowTick(); } }, 5000);
function mkBuild(k, tx, ty) { const d = OB[k]; return { k, key: k, d, tx, ty, w: d[3], h: d[4], y: (ty + d[4]) * TS, mine: true, born: Date.now() }; }
function markBuild(b, add) { const [, , , w, h, fr, c0, c1] = b.d; for (let y = b.ty; y < b.ty + h; y++) for (let x = b.tx; x < b.tx + w; x++) { const k = K2(x, y); if (add) BO.add(k); else BO.delete(k); if (y >= b.ty + h - fr && x >= b.tx + c0 && x <= b.tx + c1) { if (add) DS.add(k); else DS.delete(k); } } }
// ───── 플레이어 부족 (실시간 공유: 모든 사람의 터·마을이 함께 보임) ─────
const TRB = new Map(), WB = new Map(), TERR = new Map(); let DB = null;
const myT = () => P.tribe ? TRB.get(P.tribe) || null : null;
function tribeBuilds(id) { const c = l => l.reduce((a, b) => a + !(isFlat(b.k) || (TRAPK && TRAPK[b.k])), 0); let n = P.tribe === id ? c(P.builds) : 0; for (const [, w] of WB) if (w.tb === id) n += c(w.list); return n; }
function tribeMembers(id) { const a = []; if (P.tribe === id) a.push(P.name); for (const [, w] of WB) if (w.tb === id && w.list.length) a.push(w.n); return a; }
function tribeLv(id) { const n = tribeBuilds(id); let l = 0; for (let i = 0; i < TLV.length; i++) if (n >= TLV[i][0]) l = i; return l; }
const myLv = () => P.tribe ? tribeLv(P.tribe) : 0;
function rebuildSets() { rebuildSets0(); WALLS.clear(); WOWN.clear(); for (const [id, w] of WB) for (const b of w.list) if (isWallB(b.k)) { WALLS.set(K2(b.tx, b.ty), b.k); WOWN.set(K2(b.tx, b.ty), w.tb || 'u:' + id); } for (const b of P.builds) if (isWallB(b.k)) { WALLS.set(K2(b.tx, b.ty), b.k); WOWN.set(K2(b.tx, b.ty), myWallOwner()); } rebuildVillages(); for (const [, c] of TCH) clearNat(c); }
function rebuildSets0() { DS.clear(); BO.clear(); TERR.clear(); const lvc = {};
  const all = [[P.tribe, P.builds]]; for (const [, w] of WB) all.push([w.tb, w.list]);
  const paint = (tb, cx, cy, r) => { for (let gy = Math.floor((cy - r) / 4); gy <= Math.floor((cy + r) / 4); gy++) for (let gx = Math.floor((cx - r) / 4); gx <= Math.floor((cx + r) / 4); gx++) if (Math.hypot(gx * 4 + 2 - cx, gy * 4 + 2 - cy) <= r) { const k = K2(gx, gy); if (!TERR.has(k)) TERR.set(k, tb); } };
  // 영토 = 부족 중심에서 원형 (반경은 경계 밖 몬스터를 밀어낸 만큼 커짐) + 건물 바로 주변
  for (const [tb, list] of all) { if (tb && list.length && !lvc[tb]) { lvc[tb] = 1; const t = TRB.get(tb); if (t) paint(terrOwner(tb), t.cx, t.cy, TER(tb)); } }
  for (const [tb, list] of all) for (const b of list) { if (!RUIN.has(K2(b.tx, b.ty)) && !(b.k && rotStage(b) >= 3)) markBuild(b, true); /* 다 썩어 무너진 건 지나갈 수 있어요 */ if (tb) paint(terrOwner(tb), b.tx + b.w / 2, b.ty + b.h - 1, 3); } }
// ───── 마을 생성기: 흙길·광장·성문 길·마당 소품·주민 ─────
let VDchunks = new Set(), VPROPS = [], VILLS = [];
const isWallK = k => /^(post|wall|palisade|fence|bwall|rail)/.test(k);
const tileSolid = (x, y) => { const c = TCH.get(K2(x >> 5, y >> 5)); return !c || c.wm[li(x, y)] > 0 && c.solid[li(x, y)] || c.solid[li(x, y)] === 1 || DS.has(K2(x, y)); };
function pathTiles(x0, y0, x1, y1) { // 사람이 걷듯 곧게: ㄱ자 먼저, 막히면 BFS
  const line = (ax, ay, bx, by, hFirst) => { const out = []; let x = ax, y = ay; const sx = Math.sign(bx - ax), sy = Math.sign(by - ay);
    if (hFirst) { while (x !== bx) { out.push([x, y]); x += sx; } while (y !== by) { out.push([x, y]); y += sy; } } else { while (y !== by) { out.push([x, y]); y += sy; } while (x !== bx) { out.push([x, y]); x += sx; } }
    out.push([bx, by]); return out.some(([px, py]) => tileSolid(px, py)) ? null : out; };
  const a = line(x0, y0, x1, y1, Math.abs(x1 - x0) > Math.abs(y1 - y0)) || line(x0, y0, x1, y1, Math.abs(x1 - x0) <= Math.abs(y1 - y0)); if (a) return a;
  const mx = Math.min(x0, x1) - 12, my = Math.min(y0, y1) - 12, W2 = Math.abs(x1 - x0) + 25, H2 = Math.abs(y1 - y0) + 25; if (W2 * H2 > 9000) return [];
  const prev = new Int32Array(W2 * H2).fill(-2), q = [(y0 - my) * W2 + (x0 - mx)]; prev[q[0]] = -1; let found = -1;
  for (let qi = 0; qi < q.length; qi++) { const c = q[qi], cx = c % W2, cy = (c / W2) | 0; if (cx + mx === x1 && cy + my === y1) { found = c; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W2 || ny >= H2) continue; const n = ny * W2 + nx; if (prev[n] !== -2 || tileSolid(nx + mx, ny + my)) continue; prev[n] = c; q.push(n); } }
  const out = []; for (let c = found; c >= 0; c = prev[c]) out.push([c % W2 + mx, ((c / W2) | 0) + my]); return out; }
function villageOf(tb, list) { const t = TRB.get(tb), core = list.filter(b => !isWallK(b.k)); if (!core.length) return null;
  const pcx = t ? Math.round(t.cx) : core[0].tx, pcy = t ? Math.round(t.cy) + 1 : core[0].ty + core[0].h;
  const posts = list.filter(b => isWallB(b.k)); let gates = [];
  if (posts.length >= 12) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const b of posts) { x0 = Math.min(x0, b.tx); y0 = Math.min(y0, b.ty); x1 = Math.max(x1, b.tx); y1 = Math.max(y1, b.ty); }
    gates = [[Math.round((x0 + x1) / 2), y0, 0, -1], [Math.round((x0 + x1) / 2), y1, 0, 1], [x0, Math.round((y0 + y1) / 2), -1, 0], [x1, Math.round((y0 + y1) / 2), 1, 0]]; }
  const doors = core.filter(b => ['home', 'store', 'shop', 'chief', 'board', 'farm'].includes((bdef(b.k) || {}).f)).map(b => [b.tx + Math.floor(b.w / 2), b.ty + b.h]);
  return { tb, pcx, pcy, core, posts, gates, doors, lv: tribeLv(tb) }; }
function rebuildVillages() { const old = VDchunks; VD.clear(); VPROPS = []; const byT = new Map();
  const all = [[P.tribe, P.builds]]; for (const [, w] of WB) all.push([w.tb, w.list]);
  for (const [tb, list] of all) if (tb && list.length) { if (!byT.has(tb)) byT.set(tb, []); byT.get(tb).push(...list); }
  const dv = (x, y) => { VD.add(K2(x, y)); }, mark = path => { for (const [x, y] of path) dv(x + 1, y + 1); }; // 한 칸 폭 오솔길
  const VS2 = [];
  for (const [, list] of all) for (const b of list) if (isFlat(b.k)) { dv(b.tx, b.ty); dv(b.tx + 1, b.ty); dv(b.tx, b.ty + 1); dv(b.tx + 1, b.ty + 1); }
  for (const [tb, list] of byT) { const v = villageOf(tb, list); if (!v) continue; VS2.push(v);
    for (let y = -3; y <= 3; y++) for (let x = -5; x <= 5; x++) if (x * x / 25 + y * y / 9 <= 1 + hash2(v.pcx + x, v.pcy + y, 77) * .2) dv(v.pcx + x, v.pcy + y); // 광장
    // 길 네트워크: 광장에서 시작해 가까운 집부터, 가장 가까운 기존 길에 이어 붙임 (평행한 길 방지)
    const net = [[v.pcx, v.pcy], [v.pcx - 3, v.pcy], [v.pcx + 3, v.pcy], [v.pcx, v.pcy - 2], [v.pcx, v.pcy + 2]];
    const join = (x, y) => { let best = net[0], bd = 1e9; for (const n of net) { const d = Math.abs(n[0] - x) + Math.abs(n[1] - y); if (d < bd) { bd = d; best = n; } } const p = pathTiles(x, y, best[0], best[1]); mark(p); for (const t of p) net.push(t); };
    for (const [gx, gy, ox, oy] of v.gates) { join(gx - ox, gy - oy); const ext = []; for (let k = -1; k <= 5; k++) ext.push([gx + ox * k, gy + oy * k]); mark(ext); }
    const homes = v.core.filter(b => !isFlat(b.k) && ((bdef(b.k) || {}).f || b.w * b.h >= 4)).sort((a, b) => Math.hypot(a.tx - v.pcx, a.ty - v.pcy) - Math.hypot(b.tx - v.pcx, b.ty - v.pcy));
    for (const b of homes) { const dx = b.tx + Math.floor(b.w / 2), dy = b.ty + b.h; dv(dx + 1, dy + 1); join(dx, dy); }
    for (const b of (0 ? v.core : [])) { if (!['home', 'store', 'shop'].includes((bdef(b.k) || {}).f)) continue; // (자동 소품 끔)
      for (const [sx, k] of [[-1, 0], [b.w, 1]]) { if (hash2(b.tx * 3 + k, b.ty, 502) < .3) continue; for (let st = 0; st < 2; st++) { const x = b.tx + sx, y = b.ty + b.h - 1 - st; if (st && hash2(b.tx, b.ty + k, 503) < .5) break; if (tileSolid(x, y) || BO.has(K2(x, y))) break;
        const o = mkObj('pr' + Math.floor(hash2(x, y, 504) * PROPS.length), x, y); o.forced = false; VPROPS.push(o); } } } }
  const now = new Set(); for (const k of VD) { const x = Math.floor(k / 65536) - 32768, y = k % 65536 - 32768; for (const [ax, ay] of [[x, y], [x - 1, y], [x, y - 1], [x - 1, y - 1]]) now.add(K2(ax >> 5, ay >> 5)); }
  for (const ck of new Set([...old, ...now])) { const c = TCH.get(ck); if (!c) continue; const x0 = c.cx * CH, y0 = c.cy * CH;
    for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) { const tx = x0 + x, ty = y0 + y; c.dm[y * CH + x] = (vAt(tx, ty) === 1) * 8 + (vAt(tx + 1, ty) === 1) * 4 + (vAt(tx, ty + 1) === 1) * 2 + (vAt(tx + 1, ty + 1) === 1); } c.cv = null; }
  VDchunks = now; buildVillagers(VS2); }
// 주민
const VLINES = ["The chieftain wants more walls again… my back hurts.", "I put apples in the storehouse. Don't sneak any!", "Rumor says the next village is planning a raid…", "Our village is the best! If only we had one more water wheel.", "Wheat fields can be harvested every 2 minutes. You knew that, right?", "Nap under the watchtower and the arrows will wake you up.", "I'm just a passing villager.", "The bigger the village, the more people move in!", "Someone keeps snooping around the storehouse at night…"];
function buildVillagers(VS2) { VILLS = []; return; /* 봇 주민 없음 */ const keep = new Map(VILLS.map(v => [v.id, v])); VILLS = [];
  for (const vg of VS2) { const n = Math.min(14, 1 + vg.lv * 2); for (let i = 0; i < n; i++) { const id = vg.tb + ':' + i; let v = keep.get(id);
      if (!v) v = { id, ch: VCHARS[Math.floor(hash2(i, vg.pcx, 611) * VCHARS.length)], x: vg.pcx * TS + 8 + rnd(-30, 30), y: vg.pcy * TS + 8 + rnd(-20, 20), dir: 0, walk: 0, moving: false, gx: null, gy: 0, wait: 0, emo: null };
      v.vg = vg; v.name = `${(TRB.get(vg.tb) || {}).name || "Village"} Villager`; VILLS.push(v); } } }
function updVillagers(dt) { for (const v of VILLS) { if (Math.abs(v.x - P.x) > 520 || Math.abs(v.y - P.y) > 420) continue; v.moving = false; if (NOW < v.wait) continue;
    if (v.gx == null) { const vg = v.vg, r = Math.random(), d = vg.doors.length && r < .55 ? vg.doors[Math.floor(Math.random() * vg.doors.length)] : [vg.pcx + Math.round(rnd(-4, 4)), vg.pcy + Math.round(rnd(-2, 2))];
      v.gx = d[0] * TS + 8; v.gy = d[1] * TS + 10; continue; }
    const dx = v.gx - v.x, dy = v.gy - v.y, d = Math.hypot(dx, dy); if (d < 5) { v.gx = null; v.wait = NOW + rnd(1.5, 6); if (Math.random() < .2) v.emo = { i: Math.floor(Math.random() * EMO.length), t: NOW + 2.2 }; continue; }
    if (moveEnt(v, dx / d * 26 * dt, dy / d * 26 * dt)) { v.moving = true; v.walk += dt; v.dir = dirOf(dx, dy); } else { v.gx = null; v.wait = NOW + rnd(.5, 2); } } }
// ───── 건물 실내 (먼 서쪽 바다 좌표에 방을 만들어 들어감) ─────
const IOX = -60000; let INTR = null;
const ENTERF = new Set(['home', 'store', 'shop', 'chief', 'mine', 'smithy', 'brew', 'kitchen']);
const bk = b => b.k || b.key, bName = b => (bdef(bk(b)) || {}).n || ({ dgate: "Ancient Ruins", tent1: "Tent", tent2: "Tent", tent3: "Tent", bigtent: "Chieftain's Pavilion" })[bk(b)] || "Building";
const ENTERX = new Set(['tower', 'tow_wood', 'watertower', 'moss_watch', 'tent1', 'tent2', 'tent3', 'bigtent']);
const canEnter = b => !isWallB(bk(b)) && b.w >= 3 && (ENTERF.has((bdef(bk(b)) || {}).f) || ENTERX.has(bk(b)));
const roomKind = b => { const k = bk(b); if (TOWERS[k]) return 'tower'; if (k === 'watermill') return 'mill'; if (/^tent\d$/.test(k)) return 'tent'; return (bdef(k) || {}).f || 'home'; };
const doorOf = b => [(b.tx + b.w / 2) * TS, (b.ty + b.h) * TS + 6];
function ownerOf(b) { if (P.builds.includes(b)) return P.tribe; for (const [, w] of WB) if (w.list.includes(b)) return w.tb; return null; }
const FURN = [['i_bed', "Bed", 8, 0], ['i_shelf', "Shelf", 6, 0], ['i_shelf2', "Dish Rack", 6, 0], ['i_cab', "Cupboard", 8, 0], ['i_drawer', "Dresser", 5, 0], ['i_bshelf', "Bookshelf", 6, 0], ['i_plant', "Plant Pot", 3, 0], ['i_stove', "Stove", 2, 4], ['i_curtain', "Curtain", 4, 0], ['i_chest', "Treasure Chest", 4, 1], ['i_crate', "Wooden Crate", 3, 0], ['i_barrel', "Wine Barrel", 3, 0], ['i_pot', "Jar", 0, 3], ['i_jar', "Pot", 0, 2], ['i_sack', "Grain Sack", 2, 0]].map(([k, n, w, s]) => ({ k, n, w, s, d: "Furniture", furn: 1 }));
function makeRoom(b) { const f = roomKind(b), big = b.w >= 4 || f === 'store' || f === 'mill', W = f === 'store' ? 14 : f === 'tower' ? 9 : big ? 15 : 11, H = big ? 10 : 8, R = (i) => hash2(b.tx * 7 + i, b.ty * 13, 900 + i);
  const grid = new Uint8Array(W * H), objs = [], dx = Math.floor(W / 2) - 1, setS = (x, y) => { if (x >= 0 && y >= 0 && x < W && y < H) grid[y * W + x] = 1; };
  for (let x = 0; x < W; x++) { setS(x, 0); if (x !== dx && x !== dx + 1) setS(x, H - 1); } for (let y = 0; y < H; y++) { setS(0, y); setS(W - 1, y); }
  const occ = new Uint8Array(W * H); const put = (k, x, y, loot) => { const d = OB[k]; if (!d) return false; for (let yy = y; yy < y + d[4]; yy++) for (let xx = x; xx < x + d[3]; xx++) if (xx < 1 || yy < 1 || xx > W - 2 || yy > H - 2 || occ[yy * W + xx] || (yy >= H - 3 && Math.abs(xx - dx - .5) < 2)) return false;
    for (let yy = y; yy < y + d[4]; yy++) for (let xx = x; xx < x + d[3]; xx++) occ[yy * W + xx] = 1; const o = mkObj(k, IOX + x, y); o.forced = false; o.loot = loot || 0; objs.push(o);
    for (let yy = y + d[4] - d[5]; yy < y + d[4]; yy++) for (let xx = x + d[6]; xx <= x + d[7]; xx++) setS(xx, yy); return true; };
  const putS = (k, x, y, st) => { for (let t = 0; t < 6; t++) { if (put(k, x + (t % 2 ? t : -t), y + (t > 3 ? 1 : 0), 0)) { objs[objs.length - 1].station = st; return true; } } return false; };
  // 윗벽을 따라 가구, 한가운데 생활 공간, 구석에 항아리
  const wallSet = f === 'smithy' ? ['rack', 'rack2', 'i_crate', 'i_barrel', 'rack'] : f === 'brew' ? ['i_barrel', 'i_jar', 'i_shelf', 'i_jar', 'i_barrel', 'i_pot'] : f === 'kitchen' ? ['i_shelf', 'i_cab', 'i_pot', 'i_jar', 'i_shelf2'] : f === 'tower' ? ['i_crate', 'i_barrel', 'i_chest', 'i_sack', 'i_crate'] : f === 'mill' ? ['i_sack', 'i_sack', 'i_crate', 'i_barrel', 'i_sack', 'i_jar'] : f === 'tent' ? ['i_sack', 'i_pot', 'i_crate', 'i_jar', 'i_barrel'] : f === 'store' ? ['i_chest', 'i_chest', 'i_crate', 'i_sack', 'i_barrel', 'i_chest', 'i_crate', 'i_chest', 'i_sack'] : f === 'shop' ? ['i_shelf', 'i_shelf2', 'i_bshelf', 'i_cab', 'i_shelf'] : ['i_shelf', 'i_cab', 'i_drawer', 'i_bshelf', 'i_plant', 'i_shelf2', 'i_drawer'];
  const LOOTK = new Set(['i_chest', 'i_cab', 'i_drawer', 'i_shelf', 'i_shelf2', 'i_bshelf', 'i_pot', 'i_jar', 'i_barrel', 'i_sack', 'i_crate']);
  if (b.dec) { for (const [k, x2, y2] of [...b.dec].sort((p, q) => (q[0] === 'i_bed') - (p[0] === 'i_bed'))) put(k, x2, y2, LOOTK.has(k) ? 1 : 0); b.dec = objs.map(o => [o.key, o.tx - IOX, o.ty]); const c = Math.floor(W / 2); if (f === 'smithy') { putS('smelter', c - 3, 4, 'forge'); putS('kiln', c + 1, 4, 'forge'); } else if (f === 'brew') putS('i_stove', c - 1, 4, 'brew'); else if (f === 'kitchen') putS('i_stove', c - 1, 3, 'cook'); } else {
  let x = 1; if (f === 'home' || f === 'tent' || f === 'chief') { put('i_bed', 1, 1, 1); x = 3; } let i = 0;
  while (x < W - 2 && i < 30) { const k = wallSet[Math.floor(R(i) * wallSet.length)]; if (put(k, x, 1, LOOTK.has(k) ? 1 : 0)) x += OB[k][3]; else x++; i++; }
  if (f === 'smithy') { const c = Math.floor(W / 2); putS('smelter', c - 3, 4, 'forge'); putS('kiln', c + 1, 4, 'forge'); put('i_table', 2, 5); put('i_barrel', W - 3, 5, 1); put('cbarrel', W - 3, 3); }
  else if (f === 'brew') { const c = Math.floor(W / 2) - 1; putS('i_stove', c, 4, 'brew'); put('cbarrel', c + 2, 4); put('cbarrel', c - 2, 4); put('i_jar', c + 3, 5, 1); put('i_table', 2, 5); put('i_stool', 3, 6); }
  else if (f === 'kitchen') { const c = Math.floor(W / 2) - 1; putS('i_stove', c, 3, 'cook'); put('i_counter', c - 1, 5); put('i_table', 2, 4); put('i_stool', 2, 5); put('i_pot', W - 3, 4, 1); }
  else if (f === 'store') { for (let yy = 4; yy <= H - 4; yy += 2) for (let xx = 2; xx < W - 2; xx += 3) if (R(xx * 9 + yy) < .7) put(R(xx + yy * 3) < .6 ? 'i_chest' : 'i_barrel', xx, yy, 1); }
  else if (f === 'shop') { put('i_counter', Math.floor(W / 2) - 1, 4); put('i_stool', Math.floor(W / 2), 5); }
  else if (f === 'tower') { put('i_table', 3, 3); put('i_stool', 3, 4); put('i_stool', 5, 4); put('i_chest', W - 2, 3, 1); }
  else if (f === 'mill') { for (let yy = 4; yy <= H - 4; yy += 2) for (let xx = 2; xx < W - 2; xx += 2) if (R(xx * 7 + yy) < .55) put(R(xx + yy) < .6 ? 'i_sack' : 'i_crate', xx, yy, 1); }
  else if (f === 'tent') { put('i_stool', 4, 4); put('i_pot', W - 3, 4, 1); }
  else { const tx2 = Math.floor(W / 2) - 1 + Math.round((R(50) - .5) * 4); put('i_table', tx2, 4); put('i_stool', tx2, 5); put('i_stool', tx2 + 2, 5); put('i_stove', W - 2, 3, 0); put('i_curtain', 2, 0); }
  for (const [cx, cy] of [[1, H - 2], [W - 2, H - 2], [1, H - 3], [W - 2, H - 3]]) if (R(cx * 31 + cy) < .65) put(['i_pot', 'i_jar', 'i_barrel', 'i_sack'][Math.floor(R(cx + cy) * 4)], cx, cy - (cx === 1 && cy === H - 2 ? 0 : 0), 1); }
  // 바닥·벽 그림
  const cv2 = document.createElement('canvas'); cv2.width = W * TS; cv2.height = H * TS; const g = cv2.getContext('2d'); g.imageSmoothingEnabled = false;
  const fl = f === 'smithy' ? [1, 13] : f === 'brew' || f === 'kitchen' ? [5, 2] : f === 'store' || f === 'tower' ? [1, 13] : f === 'shop' || f === 'tent' ? [5, 2] : f === 'mill' ? [16, 1] : big ? [16, 1] : [13, 1];
  for (let y = 0; y < H; y++) for (let x2 = 0; x2 < W; x2++) g.drawImage(IMG.FLR, fl[0] * TS, fl[1] * TS, TS, TS, x2 * TS, y * TS, TS, TS);
  const wt = (sx, sy, x2, y) => g.drawImage(IMG.WS, sx * TS, sy * TS, TS, TS, x2 * TS, y * TS, TS, TS);
  for (let x2 = 1; x2 < W - 1; x2++) { wt(3, 0, x2, 0); if (x2 === dx - 1) wt(1, 4, x2, H - 1); else if (x2 === dx + 2) wt(2, 4, x2, H - 1); else if (x2 !== dx && x2 !== dx + 1) wt(3, 4, x2, H - 1); }
  for (let y = 1; y < H - 1; y++) { wt(0, 1, 0, y); wt(4, 1, W - 1, y); } wt(0, 0, 0, 0); wt(4, 0, W - 1, 0); wt(0, 4, 0, H - 1); wt(4, 4, W - 1, H - 1);
  return { b, f, W, H, grid, objs, cv: cv2, dx }; }
const f0brew = b => (bdef(bk(b)) || {}).f === 'brew';
function enterBuilding(b) { if (isBty(MYID)) { toast("Bounty targets can't hide in buildings!"); sfx('cancel', .4); return; } if (pbDirty) { clearTimeout(pbTimer); flushPB(); } // 방금 지은 건물은 들어가기 전에 먼저 저장
  { const tb0 = ownerOf(b), others0 = !P.builds.includes(b) && [...WB.values()].some(w => w.list.includes(b));
    if (others0 && !(tb0 && tb0 === P.tribe) && !(INV && INV.T.id === tb0) && (bdef(bk(b)) || {}).f !== 'mine') { const t = tb0 && TRB.get(tb0);
      if (!t) { toast("That's someone else's house. You can't go in"); sfx('cancel', .3); return; }
      showDlg({ x: P.x, y: P.y, free: true }, `${t.name}'s House`, IMG['f_' + (JOBS[P.job] || JOBS.none).ch], `That's another tribe's house. You can only enter during a raid.
Start a raid on ${t.name} now? (War is declared and guards come out)`,
        [["⚔ Start Raid", () => { closeDlg(); startInvasion(t).then(() => { if (INV && INV.T.id === t.id) enterBuilding(b); }); }], ["Stop", closeDlg]]); return; } }
  if ((bdef(bk(b)) || {}).f === 'mine') { b.own = P.builds.includes(b); enterCave(b); return; } if (P.ride) toggleRide(); const tb = ownerOf(b), room = makeRoom(b); room.tb = tb; room.back = doorOf(b); room.enemy = !!(tb && INV && INV.T.id === tb); room.mine = P.builds.includes(b) || (tb === P.tribe && !!tb); room.camp = b.camp || null;
  const key = b.tx + ',' + b.ty; room.key = key; if (INV && room.enemy) { INV.rooms = INV.rooms || {}; const prev = INV.rooms[key]; if (prev) room.objs.forEach((o, i) => { if (prev[i]) o.looted = 1; }); }
  INTR = room; P.x = (IOX + room.dx + 1) * TS; P.y = (room.H - 2) * TS + 4; P.dir = 1; cam.x = P.x - VWp / 2; cam.y = P.y - VHp / 2; sfx('move', .4); fx('smoke', P.x, P.y - 6, { scale: .8, add: false });
  if (room.camp) { const cl = CAMPLOOT.get(key); if (cl && cl.t > NOW) room.objs.forEach((o, i) => { if (cl.l[i]) o.looted = 1; }); }
  const t = TRB.get(tb); if (!tb && !room.mine) { toast(f0brew(b) ? "Hwanjang Village public brewery · Press F at the cauldron to make potions" : room.camp ? (room.camp.st === 'war' ? `Snuck into ${room.camp.name}'s tent! You're at war, so loot freely` : `${room.camp.name}'s tent (can only be looted during war)`) : "A Hwanjang villager's house. Just looking around~"); return; }
  if (room.mine && P.builds.includes(b)) later(.6, () => hint('stash')); toast(room.mine ? "Inside our tribe's building" : room.enemy ? `Snuck into ${t ? t.name : "Enemy"}'s house! Search drawers, chests and jars with F` : `Inside ${t ? t.name : "Other's"}'s building (can't search unless raiding)`);
  if (room.enemy && !INV.guarded?.[key]) { INV.guarded = INV.guarded || {}; INV.guarded[key] = 1; const n = room.f === 'store' ? 3 : 1 + Math.floor(Math.random() * 2);
    for (let k = 0; k < n; k++) { const m = spawnMob({ type: pick(['NinjaGray', 'Samurai', 'Knight']), x: (IOX + 2 + Math.random() * (room.W - 4)) * TS, y: (2.5 + Math.random() * (room.H - 5)) * TS, lv: INV.lv, mob: null, respawn: 9e9, raider: true }); m.name = "House Guard"; m.aggro = true; INV.mobs.push(m); } } }
const decoMode = () => !!(INTR && INTR.mine && P.builds.includes(INTR.b));
function remakeRoom() { const r = INTR, nr = makeRoom(r.b); Object.assign(r, { grid: nr.grid, objs: nr.objs, cv: nr.cv }); }
function canPlaceF(k, tx, ty) { const r = INTR; if (!decoMode()) return "You can only decorate inside your own house"; const d = OB[k], x = tx - IOX;
  if (x < 1 || ty < 1 || x + d[3] > r.W - 1 || ty + d[4] > r.H - 1) return "That's outside the walls";
  for (let yy = ty; yy < ty + d[4]; yy++) for (let xx = x; xx < x + d[3]; xx++) { if (yy >= r.H - 3 && Math.abs(xx - r.dx - .5) < 2) return "Keep the doorway clear";
    for (const o of r.objs) if (xx >= o.tx - IOX && xx < o.tx - IOX + o.w && yy >= o.ty && yy < o.ty + o.h) return "It overlaps other furniture"; }
  const px = Math.floor(P.x / TS) - IOX, py = Math.floor(P.y / TS); if (px >= x && px < x + d[3] && py >= ty + d[4] - d[5] && py < ty + d[4]) return "That's under your feet";
  if (Math.hypot((tx + d[3] / 2) * TS - P.x, (ty + d[4]) * TS - P.y) > 140) return "Too far"; return ''; }
function placeFurn(fb, tx, ty) { const r = INTR; if (!r.b.dec) r.b.dec = r.objs.map(o => [o.key, o.tx - IOX, o.ty]); if (r.b.dec.length >= 60) { toast("Up to 60 furniture"); return false; }
  r.b.dec.push([fb.k, tx - IOX, ty]); remakeRoom(); savePB(); save(); sfx('impact', .3, 1.5); return true; }
function removeFurn() { const r = INTR; let best = -1, bd = 30; r.objs.forEach((o, i) => { const d = Math.hypot((o.tx + o.w / 2) * TS - P.x, (o.ty + o.h) * TS - P.y); if (d < bd) { bd = d; best = i; } });
  if (best < 0) { toast("No furniture nearby"); sfx('cancel', .3); return; } if (!r.b.dec) r.b.dec = r.objs.map(o => [o.key, o.tx - IOX, o.ty]);
  const [k] = r.b.dec.splice(best, 1)[0], fb = FURN.find(f => f.k === k); if (fb) { P.res.w += fb.w; P.res.s += fb.s; } remakeRoom(); savePB(); save(); sfx('impact', .3, .8); toast(`Removed ${fb ? fb.n : "Furniture"} (materials returned)`); openBuild(); }
function exitBuilding() { if (placing && placing.b.furn) placing = null; if (!INTR) return; const [x, y] = INTR.back;
  if (INTR.cave) { clearCave(); toast("You came back up to the surface"); if (window.__NET) window.__NET.cave('', 0); }
  INTR = null; P.x = x; P.y = y + 4; P.dir = 0; cam.x = P.x - VWp / 2; cam.y = P.y - VHp / 2; sfx('move', .4); }
const CAMPLOOT = new Map();
// ───── 전쟁: 적 부족 건물 때려 부수기 ─────
const RUIN = new Map(); // "x,y" → 다시 세워지는 시각(ms)
const isFlagB = k => /^tb\d$/.test(k), bMaxHp = b => isFlagB(b.k) ? 900 : isWallB(b.k) ? 90 : isFlat(b.k) ? 40 : Math.round(80 + b.w * b.h * 22);
function drawRuin(o, alpha) { o.ruinDraw = 1; ctx.save(); ctx.filter = 'grayscale(1) brightness(.38)'; ctx.globalAlpha = alpha * .85; drawObj(o, 1); ctx.restore(); o.ruinDraw = 0;
  if (Math.random() < .12 && Math.abs(o.tx * TS - P.x) < VWp && Math.abs(o.ty * TS - P.y) < VHp) { const x = (o.tx + Math.random() * o.w) * TS, y = (o.ty + o.h - Math.random() * Math.min(o.h, 3)) * TS;
    if (Math.random() < .6) fx('flam', x, y - 8, { scale: rnd(.6, 1.1), fps: 14 }); else fx('smoke', x, y - 14, { add: false, alpha: .55, scale: rnd(.8, 1.4) }); } }
function warTargets() { if (!INV || INTR) return []; const id = INV.T.id, out = []; for (const [, w] of WB) if (w.tb === id) for (const b of w.list) { b.tb = id; if (!RUIN.has(K2(b.tx, b.ty))) out.push(b); } return out; }
function warHit(x, y, r, mult) { let hit = false; for (const b of warTargets()) { const x0 = b.tx * TS, y0 = (b.ty + b.h - Math.min(b.h, 3)) * TS, x1 = (b.tx + b.w) * TS, y1 = (b.ty + b.h) * TS;
    const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1); if (Math.hypot(dx, dy) > r + 4) continue; hit = true;
    if (b.hp == null) b.hp = bMaxHp(b); const [d, crit] = playerDmg(mult); b.hp -= d; b.shake = NOW + .25; const cx = Math.max(x0, Math.min(x1, x)), cy = Math.max(y0, Math.min(y1, y));
    num(cx, cy - 10, d, crit ? '#ffd66b' : '#ffb27a', crit); burst('spark', cx, cy - 6, crit ? 6 : 3); sfx('impact', .35, rnd(.7, 1)); shake(crit ? 2 : 1);
    if (b.hp < bMaxHp(b) * .5 && Math.random() < .5) fx('flam', cx + rnd(-6, 6), cy - 6, { scale: .8 });
    if (b.hp <= 0) razeB(b, INV.T.id, true); }
  return hit; }
function boomAt(b, big) { const cx = (b.tx + b.w / 2) * TS, cy = (b.ty + b.h - 1) * TS, n = big ? Math.min(9, 2 + b.w) : 2;
  for (let i = 0; i < n; i++) later(i * .09, () => { const x = cx + rnd(-b.w * 7, b.w * 7), y = cy + rnd(-b.h * 5, 4); fx('explosion', x, y - 10, { scale: rnd(1.1, 1.8) }); fx('smoke', x, y - 16, { add: false, alpha: .7, scale: 1.6 }); burst('spark', x, y - 8, 8, { up0: 60, up1: 160 }); });
  sfx('boom', .6); later(.15, () => sfx('boom', .45, .8)); shake(big ? 7 : 3); }
function razeB(b, tb, mine) { const k = K2(b.tx, b.ty); if (RUIN.has(k)) return; RUIN.set(k, Date.now() + 10 * 60000); b.hp = null; rebuildSets(); boomAt(b, !isWallB(b.k));
  if (!mine || !INV) return; INV.razed = (INV.razed || 0) + 1; const big = !isWallB(b.k);
  if (window.__NET && window.__NET.raze) window.__NET.raze(tb, b.k, b.tx, b.ty);
  if (!INV.won && (isFlagB(b.k) || !warTargets().some(x => !isFlat(x.k)))) { INV.won = 1; const T = INV.T; later(.6, () => { banner(isFlagB(b.k) ? "🏆 Flag captured! Victory!" : "🏆 Victory!", isFlagB(b.k) ? `We smashed ${T.name}'s tribe flag — we won!` : `Destroyed all of ${T.name}'s buildings!`); sfx('levelup', .6); shake(5); }); }
  if (big) { const pool = INV.st.r, take = INV.taken, got = []; for (const [rk, n] of SRES) { const left = Math.floor(pool[rk] * .5) - (take[rk] || 0); if (left <= 0) continue; const v = Math.min(left, Math.floor(pool[rk] * .05 * rnd(.6, 1.4))); if (v <= 0) continue; take[rk] = (take[rk] || 0) + v; got.push(`${n} ${v.toLocaleString()}`); }
    const g = Math.round((40 + INV.lv * 5) * rnd(.7, 1.3)); INV.bonus += g; got.push(`${g}G`); banner0(`${bName(b)} smashed!`, `Loot ${got.join(' · ')} · ${INV.razed} buildings destroyed`); log(`Smashed ${bName(b)}! ${got.join(', ')}`, 'k'); }
  else num((b.tx + .5) * TS, b.ty * TS, "Wall collapsed!", '#ff7a5a', true); }
function warFxTick() { { const bv = $('bleedvig'); if (bv) bv.classList.toggle('on', P.bleed > 0 && !P.dead); } const now = Date.now(); let ch = false; for (const [k, t] of RUIN) if (t <= now) { RUIN.delete(k); ch = true; } if (ch) rebuildSets();
  const v = $('warvig'); if (v) v.classList.toggle('on', !!INV || NOW < (window.__underAttack || 0)); }
setInterval(() => { try { warFxTick(); } catch (e) {} }, 500);
let WARUNTIL = 0; const warOn = () => Date.now() < WARUNTIL;
function warAnnounce(a, b, mine, victim) { if (mine || victim) WARUNTIL = Date.now() + 2 * 3600 * 1000; const el = $('warban'); if (el) { el.querySelector('b').textContent = "⚔ War Breaks Out ⚔"; el.querySelector('span').textContent = `${a} → ${b} invasion!`; el.querySelector('small').textContent = victim ? "Our village is under attack! Go back and defend it now!" : mine ? "Smash buildings with J, loot chests inside houses, and escape off their land!" : "A big war broke out somewhere";
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 5200); }
  sfx('alert', .8, .7); later(.25, () => sfx('boom', .55, .6)); later(.6, () => sfx('alert', .6, .6)); shake(victim || mine ? 8 : 3); log(`⚔ War: ${a} invaded ${b}!`, 'k'); if (victim) window.__underAttack = NOW + 240; }
function lootObj(o) { const r = INTR; if (!r) return; if (o.looted) { toast("Already looted"); return; }
  if (r.mine) { if (r.f === 'store' && o.key === 'i_chest') { showDlg({ x: P.x, y: P.y, free: true }, "Storage Chest", IMG.f_OldMan2, "What do you want to store?", [["Tribe shared storage (wood, stone, ingots, gold)", () => { closeDlg(); openStore(); }], ...(r.b && P.builds.some(b => b.tx === r.b.tx && b.ty === r.b.ty) ? [["My item storage (food, weapons, items)", () => { closeDlg(); openStash(); }]] : []), ["Stop", closeDlg]]); return; } if (canStash(o)) { openStash(); return; } toast("These are your house's things (chests, jars and sacks in a house you built work as storage)"); return; }
  if (r.camp && r.camp.st === 'war') { o.looted = 1; o.shake = NOW + .3; sfx('coin', .4); const g = Math.round((15 + r.camp.lv * 2) * rnd(.6, 1.4)); P.gold += g; const ox = (o.tx + o.w / 2) * TS, oy = o.ty * TS; num(ox, oy - 6, `+${g}G`, '#ffd66b', true);
    CAMPLOOT.set(r.key, { t: NOW + 300, l: r.objs.map(x => x.looted ? 1 : 0) }); return; }
  if (!INV && !r.camp && r.tb && r.tb !== P.tribe && TRB.get(r.tb)) { const t = TRB.get(r.tb), why = canInvade(t); if (why) { toast(why); sfx('cancel', .3); return; }
    startInvasion(t).then(() => { if (INV && INV.T.id === t.id && INTR === r) { r.enemy = true; lootObj(o); } }); return; }
  if (!r.enemy || !INV) { toast(r.camp ? "You can only loot tents of tribes you're at war with" : "That's someone else's. You can only search during a raid"); return; }
  o.looted = 1; INV.rooms[r.key] = r.objs.map(x => x.looted ? 1 : 0); o.shake = NOW + .3; sfx('impact', .4, 1.3);
  const share = r.f === 'store' ? .06 : .025, got = []; const pool = INV.st.r, take = INV.taken;
  for (const [k, n] of SRES) { const left = Math.floor(pool[k] * .35) - (take[k] || 0); if (left <= 0) continue; const v = Math.floor(pool[k] * share * rnd(.6, 1.4)); const vv = Math.min(left, v); if (vv <= 0) continue; take[k] = (take[k] || 0) + vv; got.push(`${n} ${vv.toLocaleString()}`); }
  const bonus = Math.round((20 + INV.lv * 3) * rnd(.5, 1.5)); INV.bonus += bonus; got.push(`Emergency cash ${bonus}G`);
  const ox = (o.tx + o.w / 2) * TS, oy = o.ty * TS; num(ox, oy - 6, got[0] || "Empty drawer", '#ffd66b', true); fx('circle', ox, oy + 8, { scale: 1 }); log("Looted: " + got.join(', '), 'k');
  coins.push(...Array.from({ length: 5 }, () => ({ x: ox, y: oy + 6, vx: rnd(-50, 50), vy: rnd(-90, -50), z: 0, t: 0 }))); }

const terrAt = (tx, ty) => TERR.get(K2(Math.floor(tx / 4), Math.floor(ty / 4))) || null;
function parsePB(v) { v = v || {}; v.n = "Adventurer"; const list = [];
  for (const e of Array.isArray(v.l) ? v.l.slice(0, MAXB) : []) { if (!Array.isArray(e) || typeof e[0] !== 'string' || !Object.prototype.hasOwnProperty.call(OB, e[0]) || !bdef(e[0])) continue; const b = mkBuild(e[0], clamp(e[1] | 0, -30000, 30000), clamp(e[2] | 0, -30000, 30000)); b.mine = false; const dc = parseDec(e[3]); if (dc) b.dec = dc; if (e[0] === 'fire1' && +e[4] > 0) b.fu = Math.min(+e[4] * 60000, Date.now() + FUEL_MAX); b.born = bornOf(e[5], b.tx, b.ty); if (!expired(b)) list.push(b); }
  return { n: String(v.n || "Adventurer").slice(0, 12), tb: String(v.tb || '').slice(0, 24), c: Math.max(0, Math.min(1e6, v.c | 0)), list }; }
function parseDec(a) { if (!Array.isArray(a)) return null; const out = []; for (const e of a.slice(0, 60)) if (Array.isArray(e) && typeof e[0] === 'string' && /^i_/.test(e[0]) && OB[e[0]]) out.push([e[0], clamp(e[1] | 0, 1, 20), clamp(e[2] | 0, 1, 14)]); return out; }
function parseTribe(id, v) { v = v || {}; return { id, name: String(v.name || "Nameless Tribe").slice(0, 16), col: clamp(v.col | 0, 0, NBAN - 1), leader: String(v.leader || '').slice(0, 16), lname: '', cx: +v.cx || 0, cy: +v.cy || 0, t: +v.t || 0, spec: SPECS[v.spec] ? v.spec : '', vt: VT[v.vt] ? v.vt : '', lost: typeof v.lost === 'string' ? v.lost.slice(0, 24) : '', lostAt: +v.lostAt || 0 }; }
// 전쟁에서 진 부족의 땅은 이긴 부족 것
const terrOwner = tb => { const t = tb && TRB.get(tb); return t && t.lost && TRB.has(t.lost) && Date.now() - (t.lostAt || 0) < 2 * DAY_MS ? t.lost : tb; }; // 빼앗은 땅 표시는 이틀까지만
async function saveTribeDoc(t) { if (!DB) return; try { await DB.doc('ptribes/' + t.id).set({ name: t.name, col: t.col, leader: t.leader, lname: t.lname, cx: t.cx, cy: t.cy, t: t.t, spec: t.spec || '', vt: t.vt || '' }); } catch (e) {} }
let pbTimer = 0, pbBusy = false, pbDirty = false;
function savePB() { pbDirty = true; if (!DB) return; clearTimeout(pbTimer); pbTimer = setTimeout(flushPB, 1200); }
async function flushPB() { if (!DB || pbBusy || !pbDirty || !started) return; pbBusy = true; pbDirty = false;
  try { await DB.doc('pb/' + MYID).set({ n: '', tb: P.tribe || '', l: P.builds.map(b => [b.k, b.tx, b.ty, b.dec || 0, b.fu ? Math.ceil(b.fu / 60000) : 0, bornMin(b)]), c: P.clr, t: Date.now() }); } catch (e) {} pbBusy = false; if (pbDirty) savePB(); }
async function initDB() { for (let i = 0; i < 40 && !(window.claude && typeof window.claude.use === 'function'); i++) await new Promise(r => setTimeout(r, 250));
  if (!(window.claude && typeof window.claude.use === 'function')) return; try { DB = await window.claude.use('db'); } catch (e) { DB = null; } if (!DB) return;
  DB.collection('ptribes').onSnapshot(sn => { for (const ch of sn.docChanges()) { if (ch.type === 'removed') TRB.delete(ch.doc.id); else TRB.set(ch.doc.id, parseTribe(ch.doc.id, ch.doc.data())); }
    const mine = P.tribeInfo; if (started && P.tribe && !TRB.has(P.tribe) && mine && mine.id === P.tribe && !sn.metadata.fromCache) { TRB.set(mine.id, mine); saveTribeDoc(mine); } rebuildSets(); }, () => {});
  DB.collection('pb').onSnapshot(sn => { for (const ch of sn.docChanges()) { const d = ch.doc;
      if (d.id === MYID) { if (ch.type !== 'removed' && started && !P.builds.length) adoptMine(d.data()); continue; }
      if (ch.type === 'removed') WB.delete(d.id); else WB.set(d.id, parsePB(d.data())); }
    rebuildSets(); }, () => {});
  if (started) { savePB(); if (myT()) saveTribeDoc(myT()); } }
// ───── 부족 창고 (공유) / 침략 ─────
const SRES = [['g', "Gold", 'i/GoldCoin'], ['w', "Wood", 'icon/Branch'], ['s', "Stone", 'icon/Rock'], ...ORES.map(o => [o[0], o[1], 'icon/' + o[2]])];
let STORE = null, storeUnsub = null, storeFor = undefined, storeBusy = Promise.resolve();
function parseStore(v) { v = v || {}; const r = {}; for (const [k] of SRES) r[k] = Math.max(0, Math.floor(+v[k] || 0)); return { r, shield: +v.shield || 0, log: Array.isArray(v.log) ? v.log.slice(-12).filter(e => e && typeof e.m === 'string').map(e => ({ t: +e.t || 0, m: String(e.m).slice(0, 80), raid: !!e.raid })) : [] }; }
const storeBody = st => ({ ...st.r, shield: st.shield, log: st.log.slice(-12) });
function subStore() { if (storeFor === P.tribe) return; storeFor = P.tribe; if (storeUnsub) { storeUnsub(); storeUnsub = null; } STORE = null; if (!P.tribe) return;
  if (!DB) { STORE = parseStore(P.lstore && P.lstore[P.tribe]); return; }
  storeUnsub = DB.doc('pstore/' + P.tribe).onSnapshot(sn => { STORE = parseStore(sn.exists ? sn.data() : {});
    for (const e of STORE.log) if (e.raid && e.t > (P.seenRaid || 0)) { P.seenRaid = e.t; banner("Our village was raided!", e.m); sfx('alert', .6); log(e.m, 'k'); save(); }
    if (!$('storew').classList.contains('hidden')) openStore(); }, () => {}); }
function writeStore(id, st) { if (!DB) { P.lstore = P.lstore || {}; P.lstore[id] = storeBody(st); save(); return Promise.resolve(); } storeBusy = storeBusy.then(() => DB.doc('pstore/' + id).set(storeBody(st))).catch(() => {}); return storeBusy; }
function moveRes(k, n, into) { if (!STORE || !P.tribe) return; const have = k === 'g' ? P.gold : P.res[k] || 0; n = Math.min(n, into ? have : STORE.r[k]); if (n <= 0) { toast(into ? "Nothing to store" : "Not in storage"); return; }
  if (into) { if (k === 'g') P.gold -= n; else P.res[k] -= n; STORE.r[k] += n; } else { if (k === 'g') P.gold += n; else P.res[k] += n; STORE.r[k] -= n; }
  STORE.log.push({ t: Date.now(), m: `Members: ${SRES.find(r => r[0] === k)[1]} ${n} ${into ? "stored" : "took"}` }); sfx('coin', .35); writeStore(P.tribe, STORE); save(); openStore(); }
function openStore() { subStore(); const box = $('storel'); box.textContent = '';
  if (!P.tribe || !STORE) { $('storeg').textContent = "Loading tribe storage… (you need a tribe to use it)"; $('storew').classList.remove('hidden'); return; }
  $('storeg').textContent = `${tribeName()} shared storage · Any member can store and take · ${STORE.shield > Date.now() ? `Raid shield: ${Math.ceil((STORE.shield - Date.now()) / 60000)} min left` : "Can be raided right now!"}`;
  for (const [k, n, ic] of SRES) { const row = document.createElement('div'); row.className = 'row'; row.append(icoImg(`assets/${ic}.png`, 'rico')); const t = document.createElement('div'); t.textContent = `${n} · storage ${STORE.r[k].toLocaleString()}`; const sm = document.createElement('small'); sm.textContent = `My bag ${(k === 'g' ? P.gold : P.res[k] || 0).toLocaleString()}`; t.appendChild(sm); row.appendChild(t);
    const step = k === 'g' ? 1000 : 10; for (const [lb, nn, into] of [[`Store ${step}`, step, true], ["Store all", 1e12, true], [`Take ${step}`, step, false]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = lb; b.addEventListener('click', () => moveRes(k, nn, into)); row.appendChild(b); } box.appendChild(row); }
  const h = document.createElement('b'); h.className = 'sub'; h.textContent = "Storage log"; box.appendChild(h);
  for (const e of [...STORE.log].reverse().slice(0, 10)) { const d = document.createElement('div'); d.className = 'logline' + (e.raid ? ' raid' : ''); d.textContent = `${new Date(e.t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} ${e.m}`; box.appendChild(d); }
  $('storew').classList.remove('hidden'); }
let INV = null;
function canInvade(t) { if (!DB) return "You need to be connected to shared storage to raid"; if (t.id === P.tribe) return "That's our tribe"; if (INV) return "Already raiding";
  if (!INTR && !nearTribe(t, 40)) return `Get close to ${t.name}'s buildings or flag (within 40 tiles) to start`; return ''; }
/* 상대 부족 가까이 있나: 땅 칸이 아니라 그 부족 중심·건물과의 거리로 봐요 (영토가 작거나 건물이 영토 밖에 있어도 OK) */
function nearTribe(t, r) { const px = P.x / TS, py = P.y / TS; if (Math.hypot(px - t.cx, py - t.cy) < TER(t.id) + r) return true;
  for (const [, w] of WB) if (w.tb === t.id) for (const b of w.list) if (Math.hypot(px - (b.tx + b.w / 2), py - (b.ty + b.h)) < r) return true; return false; }
async function startInvasion(t) { const why = canInvade(t); if (why) { toast(why); sfx('cancel', .3); return; }
  if (window.__NET && window.__NET.warq && !(await window.__NET.warq(t.id))) { toast(`None of ${t.name}'s members are online · You can only declare war when someone is on`); sfx('cancel', .3); return; }
  { const why2 = canInvade(t); if (why2) { toast(why2); return; } }
  let st; try { const sn = await DB.doc('pstore/' + t.id).get(); st = parseStore(sn.exists ? sn.data() : {}); } catch (e) { toast("Couldn't read the enemy storage"); return; }
  if (st.shield > Date.now()) { toast(`${t.name} has a raid shield (${Math.ceil((st.shield - Date.now()) / 60000)} min)`); return; }
  const lv = tribeLv(t.id), n = Math.min(24, 6 + lv * 3), dl = Math.max(5, Math.round(P.lv * (.75 + lv * .07))), list = [];
  const core = [...(WB.values())].flatMap(w => w.tb === t.id ? w.list : []).find(b => (bdef(b.k) || {}).f === 'store') || { tx: t.cx, ty: t.cy, w: 1, h: 1 };
  const cx = (core.tx + core.w / 2) * TS, cy = (core.ty + core.h) * TS + 10, types = ['Knight', 'Samurai', 'NinjaGray', 'RedGladiator', 'Monk', 'Eskimo'];
  for (let i = 0; i < n; i++) { let x = cx, y = cy; for (let k = 0; k < 14; k++) { const a = rnd(0, 6.28), r = rnd(10, 60); x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r * .7; if (!blocked(x, y) && !blocked(x, y - 6)) break; }
    const m = spawnMob({ type: types[i % types.length], x, y, lv: dl, mob: null, respawn: 9e9, raider: true }); m.name = `${t.name} Guards`; m.aggro = true; list.push(m); }
  INV = { T: t, st, lv: dl, mobs: list, until: NOW + 240, start: NOW, cx, cy, taken: {}, bonus: 0, rooms: {} }; P.st.inv++;
  if (INTR) INTR.enemy = true; INV.razed = 0; warAnnounce(tribeName(), t.name, true, false); if (window.__NET && window.__NET.war) window.__NET.war(t.id); sfx('alert', .7); shake(4); log(`Raid on ${t.name} started!`, 'k'); }
async function updInvasion() { if (!INV) return; const alive = INV.mobs.filter(m => !m.dead && mobs.includes(m));
  if (!INV.cleared && !alive.length) { INV.cleared = 1; const g = 150 + INV.lv * 20; INV.bonus += g; banner("Guards wiped out!", `+${g}G loot · Now go into their houses, loot freely and get out`); sfx('bonus', .5); }
  const outside = !INTR && !nearTribe(INV.T, 45); /* 상대 부족에서 충분히 멀어지면 끝 */
  if (P.dead) { for (const m of alive) { mobs.splice(mobs.indexOf(m), 1); } banner("Raid failed…", "You got caught and lost everything you stole"); sfx('cancel', .5); INV = null; return; }
  const any = Object.values(INV.taken).some(v => v > 0) || INV.bonus > 0;
  if (!(outside && any && NOW > INV.start + 3) && NOW <= INV.until) return;
  if (INTR) exitBuilding(); for (const m of alive) { fx('smoke', m.x, m.y - 6, { add: false }); mobs.splice(mobs.indexOf(m), 1); }
  const inv = INV; INV = null; const t = inv.T;
  let st = inv.st; try { const sn = await DB.doc('pstore/' + t.id).get(); st = parseStore(sn.exists ? sn.data() : {}); } catch (e) {}
  const got = []; for (const [k, n] of SRES) { const v = Math.min(st.r[k], inv.taken[k] || 0); if (v <= 0) continue; st.r[k] -= v; if (k === 'g') P.gold += v; else P.res[k] = (P.res[k] || 0) + v; got.push(`${n} ${v.toLocaleString()}`); }
  P.gold += inv.bonus; if (inv.bonus) got.push(`Cash & loot ${inv.bonus}G`); if (inv.razed) got.push(`${inv.razed} buildings smashed`);
  if (!got.length) { banner("Raid over", "Couldn't loot anything…"); return; }
  P.st.loot = (P.st.loot || 0) + 1; st.shield = Date.now() + 4 * 60000; st.log.push({ t: Date.now(), m: `Raided by ${tribeName()}: ${got.join(', ')}`, raid: true });
  writeStore(t.id, st); gainExp(Math.round(need(P.lv) * .15)); banner("Raid success! Escaped safely", got.join(' · ')); sfx('bonus', .7); shake(4); fx('pillar', P.x, P.y - 18, { add: false }); log(`Raided ${t.name}: ${got.join(', ')}`, 'sys'); save(); }
function adoptMine(v) { const pb = parsePB(v); if (!pb.list.length) return; P.clr = Math.max(P.clr, pb.c); P.builds = pb.list.map(b => { b.mine = true; if (b.k === 'fire1' && b.fu == null) b.fu = Date.now() + 3 * FUEL_PER; return b; }); if (!P.tribe && pb.tb) P.tribe = pb.tb; rebuildSets(); setHome(); save(); }
function foundTribe(cx, cy, quiet) { window.__logA && window.__logA('tribe', `Founded tribe (${cx},${cy})`); const t = { id: 't' + MYID, name: TNAMES[Math.floor(Math.random() * TNAMES.length)] + " Tribe", col: P.col, leader: MYID, lname: '', cx, cy, t: Date.now(), vt: VT[P.vt] ? P.vt : '', spec: VT[P.vt] ? VT[P.vt].sp : '' };
  TRB.set(t.id, t); P.tribe = t.id; P.tribeInfo = t; saveTribeDoc(t); savePB();
  if (!quiet) { banner("Tribe Founded!", `${t.name} has settled this land`); sfx('bonus', .55); log(`${t.name} founded! Defeat monsters outside your border to expand your land`, 'sys'); } }
function joinTribe(t) { if (P.tribe === t.id) return; if (tribeMembers(t.id).length >= 6) { toast("This tribe is full (6). To keep things balanced, try another tribe or go solo"); sfx('cancel', .3); return; } P.tribe = t.id; P.clr = 0; P.tribeInfo = null; rebuildSets(); savePB(); save(); banner("Joined Tribe!", `You're now a member of ${t.name}`); sfx('accept', .5); openTribes(); }
function goIndependent() { P.clr = 0; if (!P.builds.length) { P.tribe = null; P.tribeInfo = null; rebuildSets(); savePB(); save(); toast("You left the tribe. Build on empty land to start a new tribe"); openTribes(); return; }
  const b = P.builds[0]; foundTribe(b.tx, b.ty + b.h - 1); rebuildSets(); save(); openTribes(); }
function afford(b) { if (b.o) for (const k in b.o) if ((P.res[k] || 0) < b.o[k]) return false; return P.res.w >= b.w && P.res.s >= b.s && P.gold >= (b.g || 0); }
function payCost(b) { P.res.w -= b.w; P.res.s -= b.s; P.gold -= b.g || 0; if (b.o) for (const k in b.o) P.res[k] -= b.o[k]; }
function missTxt(b) { const a = []; if (P.res.w < b.w) a.push(`Wood ${b.w - P.res.w}`); if (P.res.s < b.s) a.push(`Stone ${b.s - P.res.s}`); if (P.gold < (b.g || 0)) a.push(`${b.g - P.gold}G`); if (b.o) for (const k in b.o) if ((P.res[k] || 0) < b.o[k]) a.push(`${ORN[k]} ${b.o[k] - (P.res[k] || 0)}`); return a.join(' · '); }
const kitN = k => P.kit[k] | 0;
function craftB(b) { if (vtLock(b)) { toast(`Only ${VT[b.vt].n} can build this`); sfx('cancel', .3); return; } if (!afford(b)) { toast(`Not enough materials: ${missTxt(b)}`); sfx('cancel', .3); return; } payCost(b); P.kit[b.k] = kitN(b.k) + 1; sfx('impact', .35, 1.4); toast(`${b.n} built! ${P.kit[b.k]} in storage — use 「Place」 to put it down`); save(); openBuild(); }
function costTxt(b) { const a = []; if (b.w) a.push(`Wood ${b.w}`); if (b.s) a.push(`Stone ${b.s}`); if (b.o) for (const k in b.o) a.push(`${ORN[k]} ${b.o[k]}`); if (b.g) a.push(`${b.g}G`); return a.join(' · ') || "Free"; }
let forceGhost = null;
function ghostPos() { if (forceGhost) return forceGhost; const d = OB[placing.k], w = d[3], h = d[4]; let fx_, fy_;
  if (mouse.t > NOW - 3 && !matchMedia('(pointer:coarse)').matches) { fx_ = Math.floor(mouse.x / TS); fy_ = Math.floor(mouse.y / TS); }
  else { const ptx = Math.floor(P.x / TS), pty = Math.floor(P.y / TS); // 플레이어 바로 옆(바라보는 쪽)
    if (P.dir === 3) return [Math.floor((P.x + 6) / TS) + 1, pty - h + 1]; if (P.dir === 2) return [Math.floor((P.x - 6) / TS) - w, pty - h + 1];
    if (P.dir === 1) return [ptx - Math.floor(w / 2), pty - h]; return [ptx - Math.floor(w / 2), pty + 1]; }
  return [fx_ - Math.floor(w / 2), fy_ - h + 1]; }
function canPlace(k, tx, ty) { if (/^i_/.test(k)) return canPlaceF(k, tx, ty); const d = OB[k], w = d[3], h = d[4], fr = d[5];
  if (Math.hypot((tx + w / 2) * TS - P.x, (ty + h) * TS - P.y) > (isPaint(k) ? 240 : 140)) return "Too far";
  if (Math.hypot(tx + w / 2 - VX, ty + h - VY) < 12) return "You can't build in the village square";
  if (P.builds.length >= MAXB) return `Up to ${MAXB} buildings`;
  const lvNeed = (bdef(k) || {}).lv || 0; if (lvNeed > myLv()) return `Unlocks when your tribe reaches ${TLV[lvNeed][1]}`;
  const ccx = Math.floor(tx + w / 2), ccy = ty + h - 1, own = terrAt(ccx, ccy);
  if (campNear(ccx, ccy, 20)) return "That's a wandering tribe's land";
  if (own && own !== P.tribe) return `That's ${(TRB.get(own) || {}).name || "another tribe"}'s land`;
  const free3 = (P.flagCarry && !isWallB(k) && !isFlat(k)) || (homeLost() && myT().leader === MYID) || isleAt(ccx, ccy); // 외딴섬은 부족 영토와 상관없이 지을 수 있어요 · 이사 중이거나 땅을 잃었으면 빈 땅 어디든
  if (!isFlagB(k) && !free3) { const mt = myT(); if (mt && tribeBuilds(P.tribe) > 0 && Math.hypot(ccx - mt.cx, ccy - mt.cy) > TER(P.tribe)) return `Outside your territory (radius ${TER(P.tribe)}m) — defeat monsters outside the border to expand`; }
  if (P.tribe && !own && tribeBuilds(P.tribe) > 0 && !isFlagB(k) && !free3) return "Outside our tribe's land (defeat monsters outside the border to expand)";
  if (!own && Math.hypot(ccx - VX, ccy - VY) < 24) return "Too close to Hwanjang Village. Go a bit farther to settle";
  const pty = Math.floor(P.y / TS);
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) { const c = tAt(x, y), i = li(x, y); if (c.wm[i] || c.solid[i] || c.occ[i] || BO.has(K2(x, y))) return "That spot is blocked";
    if (y >= ty + h - fr && x >= Math.floor((P.x - 5) / TS) && x <= Math.floor((P.x + 5) / TS) && y >= Math.floor((P.y - 5) / TS) && y <= pty) return "That's under your feet"; }
  if (!isWallB(k) && !isFlat(k)) { for (let x = tx; x < tx + w; x++) { const wk = WALLS.get(K2(x, ty + h)); if (wk) return "Too close to a wall"; } }
  if (isWallB(k)) { for (const yy of [ty - 1]) if (BO.has(K2(tx, yy)) && !WALLS.has(K2(tx, yy))) return "There's a building above the wall"; const c2 = tAt(tx, ty - 1), i2 = li(tx, ty - 1); if (c2.occ[i2]) return "Blocked by trees or rocks"; }
  for (const n of NPCS) if (n.x >= tx * TS && n.x < (tx + w) * TS && n.y >= ty * TS && n.y < (ty + h) * TS) return "That's an NPC's spot";
  return ''; }
function startPlace(b) { if (vtLock(b) && !kitN(b.k)) { toast(`Only ${VT[b.vt].n} can build this`); sfx('cancel', .3); return; } if (b.furn) { if (!afford(b)) { toast(`Not enough materials: ${missTxt(b)}`); sfx('cancel', .3); return; } placing = { b, k: b.k }; $('buildw').classList.add('hidden'); toast(`Choose where to place ${b.n} (click/F)`); sfx('move', .3); return; } if (!kitN(b.k) && !(isPaint(b.k) && afford(b))) { toast("First use 「Craft」 to build it with materials"); sfx('cancel', .3); return; } placing = { b, k: bkey(b) }; $('buildw').classList.add('hidden'); toast(`Choose where to place ${b.n}`); sfx('move', .3); }
let painting = false, paintLast = '', rebuildT = 0;
function rebuildSoon() { clearTimeout(rebuildT); rebuildT = setTimeout(() => { rebuildSets(); savePB(); save(); }, 180); }
function confirmPlace(quiet) { if (!placing) return; const b = placing.b; const [tx, ty] = ghostPos(), why = canPlace(placing.k, tx, ty); if (quiet && why) return;
  if (b.furn) { if (why) { toast(why); sfx('cancel', .3); return; } if (!afford(b)) { toast(`Not enough materials: ${missTxt(b)}`); placing = null; return; } payCost(b); if (!placeFurn(b, tx, ty)) { P.res.w += b.w; P.res.s += b.s; placing = null; return; } if (!afford(b)) placing = null; return; }
  if (why) { toast(why); sfx('cancel', .3); return; } if (kitN(b.k)) P.kit[b.k]--; else if (isPaint(b.k) && afford(b)) payCost(b); else { toast("Nothing left in storage"); placing = null; return; }
  const nb = mkBuild(placing.k, tx, ty); if (nb.k === 'fire1') nb.fu = Date.now() + FUEL_PER; P.builds.push(nb); P.st.built++; if (window.__logA) window.__logA('build', `${(bdef(nb.k) || {}).n || nb.k} (${nb.tx},${nb.ty})`); P.st['b_' + nb.k] = (P.st['b_' + nb.k] || 0) + 1; if (PRODF[b.f]) P.prod[pkey(nb)] = Date.now();
  const founded = !P.tribe || (homeLost() && myT().leader === MYID && baseB(nb)); if (founded) { if (homeLost()) { P.builds = [nb]; P.homeK = ''; P.home = null; } P.clr = 0; P.flagDone = 0; P.flagCarry = 0; P.builds = P.builds.filter(x => !isFlagB(x.k)); } /* 예전 깃발은 버려요 */ if (founded) foundTribe(Math.floor(tx + nb.w / 2), ty + nb.h - 1);
  if (quiet && !founded) { markBuild(nb, true); if (isWallB(nb.k)) { WALLS.set(K2(tx, ty), nb.k); WOWN.set(K2(tx, ty), myWallOwner()); } P.st.built--; rebuildSoon(); sfx('move', .12, 1.6); if (!kitN(b.k) && !(isPaint(b.k) && afford(b))) { placing = null; painting = false; toast("Out of materials"); } return; }
  rebuildSets(); savePB();
  fx('smoke', (tx + nb.w / 2) * TS, (ty + nb.h) * TS - 8, { scale: 1 + nb.w * .3, add: false }); sfx('impact', .4, 1.2); shake(1);
  if (!P.home && baseB(nb)) { setHome(); if (!founded) banner("Base built!", `${bName(nb)} — you'll respawn here now`); }
  if (b.f === 'home') questEvent('build');
  log(`${b.n} built${isFlagB(nb.k) ? '' : ` · rots away in ${rotTxt({ born: Date.now() })}${rotStart(Date.now()) > Date.now() ? " (built on the weekend, counts from Monday)" : ''}`}`, 'sys'); save(); if (!kitN(b.k) && !(isPaint(b.k) && afford(b))) placing = null; }
function tribeName() { return myT() ? myT().name : "our tribe"; }
/* 기지 기준: 처음 세운 건물(바닥·성벽 빼고). 그게 없어지면 그다음으로 오래된 건물. 다 철거하고 다른 곳에 새로 지으면 거기가 기지(부활 자리·부족 중심) */
const baseB = b => b && !isFlat(b.k) && !isWallB(b.k) && !isFlagB(b.k) && !(bdef(b.k) || {}).furn;
function setHome() { let t = P.homeK && P.builds.find(b => b.tx + ',' + b.ty === P.homeK && baseB(b)); if (!t) { t = P.builds.find(baseB) || null; P.homeK = t ? t.tx + ',' + t.ty : ''; }
  P.home = t ? { x: (t.tx + t.w / 2) * TS, y: (t.ty + t.h) * TS + 10, b: t } : null;
  const tr = myT(); if (t && tr && tr.leader === MYID && !myFlag() && !P.flagCarry) { const cx = t.tx + Math.floor(t.w / 2), cy = t.ty + t.h - 1; if (tr.cx !== cx || tr.cy !== cy) { tr.cx = cx; tr.cy = cy; saveTribeDoc(tr); setTimeout(rebuildSets, 0); } } }
// X: 가까운 내 건물 철거 (확인 한 번)
function askDemolish() { let best = null, bd = 34; for (const b of P.builds) { if (isFlagB(b.k)) continue; const d = Math.hypot((b.tx + b.w / 2) * TS - P.x, (b.ty + b.h) * TS - P.y); if (d < bd) { bd = d; best = b; } }
  { const fl = myFlag(), fd = fl ? Math.hypot((fl.tx + .5) * TS - P.x, (fl.ty + 2) * TS - P.y) : 1e9; if (fl && fd < 40 && (!best || fd < bd)) { const f = fl; showDlg({ x: P.x, y: P.y, free: true }, "Tribe Flag", IMG['f_' + (JOBS[P.job] || JOBS.none).ch], "Pull up the flag and plant it elsewhere to move your tribe there.\nYou must build one building at the new spot first · Can't move during war", [["🚩 Pull Flag", () => { closeDlg(); pickFlag(f); }], ["Stop", closeDlg]]); return; } }
  if (!best) { toast("None of your buildings nearby (within 2 tiles)"); sfx('cancel', .3); return; }
  showDlg({ x: P.x, y: P.y, free: true }, "Demolish", IMG['f_' + (JOBS[P.job] || JOBS.none).ch], `Tear down ${bName(best)}? (collapses in ${rotTxt(best)})
${rotStage(best) ? "It's already decayed, so you only get half the materials back." : "Torn-down buildings go into storage and can be rebuilt."}`, [["🔨 Demolish", () => { closeDlg(); demolish(); $('buildw').classList.add('hidden'); }], ["Stop", closeDlg]]); }
function demolish() { let best = null, bd = 34; for (const b of P.builds) { if (isFlagB(b.k)) continue; const d = Math.hypot((b.tx + b.w / 2) * TS - P.x, (b.ty + b.h) * TS - P.y); if (d < bd) { bd = d; best = b; } }
  if (!best) { toast("None of your buildings nearby"); sfx('cancel', .3); return; } const bd2 = bdef(best.k) || { w: 0, s: 0 };
  P.builds.splice(P.builds.indexOf(best), 1); rebuildSets(); savePB(); const old = rotStage(best) > 0; if (bd2.k && (old || isPaint(bd2.k))) { const r = old ? .5 : 1; P.res.w += Math.floor((bd2.w || 0) * r); P.res.s += Math.floor((bd2.s || 0) * r); if (old) for (const k in bd2.o || {}) P.res[k] = (P.res[k] || 0) + Math.floor(bd2.o[k] * r); } else if (bd2.k) P.kit[bd2.k] = kitN(bd2.k) + 1;
  fx('smoke', (best.tx + best.w / 2) * TS, (best.ty + best.h) * TS - 8, { scale: 1.5, add: false }); sfx('impact', .4, .7); toast(old ? `Tore down ${bd2.n || "Building"} and salvaged some materials` : `Tore down ${bd2.n || "Building"} and put it in storage (can be placed again)`);
  setHome(); if (!P.home && P.builds.length === 0) toast("No buildings · Your next building becomes your new base"); save(); openBuild(); }
const PRODF = { herb: [25, 24, "Herb"], mine: [45, 30, "Ore"], lumber: [15, 60, "Wood"], quarry: [18, 60, "Stone"] }; // 초당 1개, 최대 저장
function prodReady(b) { const f = (bdef(b.k) || {}).f, d = PRODF[f]; if (!d) return 0; const k = pkey(b); if (!P.prod[k]) P.prod[k] = Date.now(); return Math.min(d[1], Math.floor((Date.now() - P.prod[k]) / 1000 / d[0])); }
function collectProd(b) { const f = (bdef(b.k) || {}).f, d = PRODF[f], n = prodReady(b), cx = (b.tx + b.w / 2) * TS, cy = (b.ty + 1) * TS;
  if (n <= 0) { toast(`No ${d[2]} piled up yet (1 every ${d[0]}s)`); return; } P.prod[pkey(b)] = Date.now() - ((Date.now() - P.prod[pkey(b)]) % (d[0] * 1000)) * (n < d[1]);
  if (f === 'herb') { P.bag.herb += n; num(cx, cy, `Herbs +${n}`, '#9fe08a', true); sfx('heal', .35, 1.3); save(); return; }
  if (f === 'mine') { oreDrop(cx, cy + 30, n, .02, P.x, P.y + 10); burst('rock', P.x, P.y - 10, 6); } else { const r = f === 'lumber' ? 'w' : 's'; P.res[r] += n; num(cx, cy, `+${d[2]} ${n}`, '#ffe08a', true); }
  sfx('impact', .4, 1.1); shake(1); save(); }
function eat() { if (P.hun >= 98) { toast("You're full"); return; } const k = ['ration', 'meal', 'meat', 'cfish', 'milk', 'grain', 'herb', 'rawmeat', 'fish'].find(k => bag(k) > 0); if (!k) { toast("Nothing to eat · Check crop harvests, hunting (raw meat → campfire), and your bag (I)"); sfx('cancel', .3); return; } consume(k); }
// 물약은 양조간 솥에서만 만들어요 (몬스터·상자·상점·보상에서는 안 나와요)
const POTS = [['hp', "HP Potion", { herb: 3 }], ['mp', "MP Potion", { herb: 2, water: 1 }]];
const BREW = [['btea', { grain: 2, water: 1 }, 2], ['htea', { herb: 2, water: 1 }, 1], ['sikhye', { grain: 1, milk: 1, water: 1 }, 2]];
function kitchenMenu() { openStn('cook', '', { n: "Kitchen Oven" }); }
function openBrew() { openStn('brew'); }
function drink() { if (P.thr >= 98) { toast("You're not thirsty"); return; } const k = ['btea', 'sikhye', 'water', 'htea', 'milk', 'rwater'].find(k => bag(k) > 0); if (!k) { toast("No water. Press F at water or a well to fill up"); sfx('cancel', .3); return; } consume(k); }
const WCAP = 10;
function pickHerb([c, i, x, y]) { if (c.dec[i] === SHERB) { c.dec[i] = -1; c.cv = null; CUT.set('d' + x + ',' + y, Date.now()); bagAdd('sherb', 1); burst('grass', (x + .5) * TS, (y + .7) * TS, 4, { up0: 30, up1: 80 }); fx('mspark', (x + .5) * TS, (y + .5) * TS, { scale: .7 }); num((x + .5) * TS, y * TS, "Island herb +1", '#7dffb0', true); sfx('bonus', .3, 1.4); save(); return; } c.dec[i] = -1; c.cv = null; CUT.set('d' + x + ',' + y, Date.now()); const n = 1 + (Math.random() < .25 ? 1 : 0) + (bag('g_sickle') ? 1 : 0); bagAdd('herb', n); burst('grass', (x + .5) * TS, (y + .7) * TS, 3, { up0: 30, up1: 70 }); P.st.herb = (P.st.herb || 0) + n; sfx('move', .35, 1.7); fx('circle', (x + .5) * TS, (y + .5) * TS, { scale: .5 }); num((x + .5) * TS, y * TS, `Herbs +${n}`, '#9fe08a'); save(); }
function fetchWater(src) { const n = WCAP - bag('water') - bag('rwater'); if (n <= 0) { toast(`Your canteen is full (${WCAP})`); return; } const wk = 'water'; P.st.boil = (P.st.boil || 0) + 1; bagAdd(wk, n); if (wk === 'rwater') { toast(`Scooped river water from ${src} · Boil it at a campfire for clean water (drinking it raw may upset your stomach)`); hint('rwater'); fx('water', P.x, P.y - 6, { scale: .5 }); sfx('magic', .3, 1.6); num(P.x, P.y - 24, `River water +${n}`, '#7ac8ff'); save(); return; } fx('water', P.x, P.y - 6, { scale: .5 }); sfx('magic', .3, 1.6); num(P.x, P.y - 24, `Water +${n}`, '#7ac8ff'); toast(`Drew water from ${src} · water ${WCAP}`); save(); }
function cook(src) { const f = src === "Campfire" ? P.builds.find(b => b.k === 'fire1' && Math.hypot((b.tx + 1) * TS - P.x, (b.ty + 1.5) * TS - P.y) < 50) : null; openStn('cook', f ? 'f' + pkey(f) : 'fire', { free: src === "Campfire", n: src === "Campfire" ? "Campfire Cooking" : src }); }
function useBuild(b) { { const f0 = (bdef(b.k) || {}).f; if (f0 === 'stable') { openStable(); return; } if (f0 === 'lumber') { openStn('mill', 'm' + pkey(b), { b }); return; } if (PRODF[f0]) { collectProd(b); return; } if (f0 === 'plot') { farmNear(b); return; } if (f0 === 'well') { fetchWater("Well"); return; } if (f0 === 'smelt') { openCraft('forge'); return; } if (f0 === 'mini') { openCraft('mini'); return; } if (f0 === 'fire') { fireMenu(b); return; } } const f = (bdef(b.k) || {}).f; const cd = 'b_' + f; if (f === 'shop') { openShop(); return; } if (f === 'store') { openStore(); return; } if (f === 'board') { openTribes(); return; }
  if (f === 'bake' && (bag('grain') >= 2 || bag('rawmeat'))) { cook("Oven"); return; }
  if (f === 'bake') { if (NOW < (P.cds[cd] || 0)) { toast(`The bread isn't ready yet (${Math.ceil(P.cds[cd] - NOW)}s)`); return; } P.cds[cd] = NOW + 90; P.hp = P.mhp; P.mp = P.mmp; P.buff.bread = NOW + 120; P.cheer = NOW + 1; sfx('heal', .5); toast("Fresh bread! Full recovery + 15% less damage taken for 2 min"); return; }
  if (f === 'stall') { if (NOW < (P.cds[cd] || 0)) { toast(`No customers yet (${Math.ceil(P.cds[cd] - NOW)}s)`); return; } P.cds[cd] = NOW + 180; const g = 40 + myLv() * 40 + VILLS.filter(v => v.vg && v.vg.tb === P.tribe).length * 10; P.gold += g; sfx('coin', .5); toast(`Shop income +${g}G (more villagers = more money)`); num(P.x, P.y - 24, `+${g}G`, '#ffd66b', true); return; }
  if (f === 'farm') { if (NOW < (P.cds[cd] || 0)) { toast(`The wheat hasn't grown yet (${Math.ceil(P.cds[cd] - NOW)}s)`); return; } P.cds[cd] = NOW + 120; P.res.w += 2; for (let k = 0; k < 4 + (bag('g_hoe') ? 2 : 0); k++) dropLocal('grain', 1, (b.tx + 1.5) * TS, (b.ty + 2.6) * TS); dropLocal('seed', 2, (b.tx + 1.5) * TS, (b.ty + 2.6) * TS); P.st.farm++; P.cheer = NOW + 1; sfx('bonus', .4); toast("Harvest! Grain 4 · Seeds 2 · Wood 2"); fx('circle', (b.tx + 1.5) * TS, (b.ty + 1.5) * TS, { scale: 1.5 }); return; }
  if (NOW < (P.cds[cd] || 0)) { toast(`Not ready yet (${Math.ceil(P.cds[cd] - NOW)}s)`); return; }
  if (f === 'bed') { sleepBed(false); P.st.nap++; P.cds[cd] = NOW + 30; layDown(2, (b.tx + 1.5) * TS, (b.ty + 1.5) * TS); later(3.2, () => { P.hp = P.mhp; P.mp = P.mmp; num(P.x, P.y - 22, "Fully recovered!", '#7dff8a'); fx('aura', P.x, P.y - 8, { follow: P, loop: .8 }); sfx('heal', .5); }); toast("Zzz… zZ"); }
  else if (f === 'meat') { P.st.meat++; P.cds[cd] = NOW + 90; P.buff.meat = NOW + 120; heal(.5); P.cheer = NOW + 1; sfx('heal', .5); toast("Chowing down! Attack +20% for 2 min"); fx('flam', (b.tx + 1) * TS, (b.ty + .6) * TS, { scale: .8 }); }
  else if (f === 'rack') { P.cds[cd] = NOW + 90; P.buff.rack = NOW + 120; P.cheer = NOW + 1; sfx('slash2', .5); toast("Weapon sharpened! Crit +15% for 2 min"); fx('circle', P.x, P.y - 8, { scale: 1.6 }); } }
function updTowers() { for (const b of P.builds) { const T = TOWERS[b.k]; if (!T || NOW < (b.cd || 0)) continue; const bx = (b.tx + b.w / 2) * TS, by = (b.ty + (b.k === 'tower' ? 1.6 : .6)) * TS;
  let best = null, bd = T[2]; for (const m of mobs) { if (!hostile(m) || !(m.aggro || m.raider)) continue; const d = Math.hypot(m.x - bx, m.y - by); if (d < bd) { bd = d; best = m; } }
  if (!best) continue; b.cd = NOW + T[3]; const a = Math.atan2(best.y - 7 - by, best.x - bx);
  projs.push({ name: T[0], x: bx, y: by, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, t: 0, life: .9, mult: T[1] * (1 + myLv() * .08), o: { safe: true, spin: T[0] === 'shuriken' ? 18 : 0, aoe: T[0] === 'fireball' ? 26 : 0, end: T[0] === 'fireball' ? 'explosion' : T[0] === 'energy' ? 'spirit' : '' }, remote: false, hit: new Set(), rot: a, enemy: false, c: PC }); sfx('launch', .15, 1.3); }
  if (INV) for (const [, w] of WB) { if (w.tb !== INV.T.id) continue; for (const b of w.list) { const T = TOWERS[b.k]; if (!T || NOW < (b.cd || 0) || P.dead) continue; const bx = (b.tx + b.w / 2) * TS, by = (b.ty + .6) * TS;
    if (Math.hypot(P.x - bx, P.y - by) > T[2]) continue; b.cd = NOW + T[3] * 1.3; const a = Math.atan2(P.y - 7 - by, P.x - bx);
    projs.push({ name: T[0], x: bx, y: by, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, t: 0, life: 1.2, mult: 0, o: { spin: T[0] === 'shuriken' ? 18 : 0 }, remote: true, hit: new Set(), rot: a, enemy: true, dmg: (8 + INV.lv * 3.5) * T[1], c: { remote: true } }); } } }
/* 모닥불: 장작(나무 1개 = 3분, 최대 60분)을 넣어야 타요. 타는 동안 회복·빛·주변 밭 빨리 자람·몬스터 덜 옴. 꺼지면 기지 주변에 몬스터가 더 와요 */
const FUEL_PER = 3 * 60000, FUEL_MAX = 60 * 60000;
const fireLit = o => !o.k || (o.fu || 0) > Date.now(); // 마을·야영지 모닥불(건물 아님)은 늘 타요
const fireLeft = b => Math.max(0, (b.fu || 0) - Date.now());
let FIRES = []; // 타고 있는 모닥불 위치 (2초마다)
const litNear = (x, y, r) => FIRES.some(f => Math.hypot(f[0] - x, f[1] - y) < r);
const myFires = () => P.builds.filter(b => b.k === 'fire1');
const baseLit = () => !!P.home && myFires().some(b => fireLit(b) && Math.hypot((b.tx + 1) * TS - P.home.x, (b.ty + 1) * TS - P.home.y) < 12 * TS);
function fuelFire(b, n) { const room = Math.floor((FUEL_MAX - fireLeft(b)) / FUEL_PER); n = Math.min(n, room, Math.floor(P.res.w || 0)); if (room <= 0) { toast("Firewood is full (max 60 min)"); return; } if (n <= 0) { toast("No wood · Go chop some trees"); sfx('cancel', .3); return; }
  const was = fireLit(b); P.res.w -= n; b.fu = Math.max(Date.now(), b.fu || 0) + n * FUEL_PER; savePB(); save(); lightT = 0; sfx('fire', .45); fx('flam', (b.tx + 1) * TS, (b.ty + 1) * TS - 6, { scale: .8 });
  num((b.tx + 1) * TS, (b.ty + 1) * TS - 24, `Firewood +${n} · ${Math.ceil(fireLeft(b) / 60000)} min`, '#ffb766'); if (!was) log("The campfire is lit!", 'sys'); }
function fireMenu(b) { const left = Math.ceil(fireLeft(b) / 60000), lit = fireLit(b);
  showDlg({ x: P.x, y: P.y, free: true }, "Campfire", IMG['f_' + (JOBS[P.job] || JOBS.none).ch], `${lit ? `🔥 Burns ${left} more min` : "The fire went out"} · ${Math.floor(P.res.w || 0)} wood
1 firewood = 3 min (max 60 min)
While burning: 5x healing · bright at night · nearby crops grow faster · fewer monsters`,
    [["🪵 Add 1 firewood", () => { closeDlg(); fuelFire(b, 1); }], ["🪵 Add 5 firewood", () => { closeDlg(); fuelFire(b, 5); }], ...(lit ? [["🍚 Cook", () => { closeDlg(); cook("Campfire"); }]] : []), ["Stop", closeDlg]]); }
const nearFire = () => { const chk = o => o.key === 'fire1' && fireLit(o) && Math.hypot((o.tx + 1) * TS - P.x, (o.ty + 1.5) * TS - P.y) < 40;
  for (const b of P.builds) { if (chk(b)) return true; if (b.k === 'bigtent' && Math.hypot((b.tx + 4.5) * TS - P.x, (b.ty + 9) * TS - P.y) < 70) return true; }
  const c = tAt(Math.floor(P.x / TS), Math.floor(P.y / TS)); for (const o of c.objs) if (chk(o)) return true; return false; };
// 습격 이벤트
let raidNext = 0, raid = null;
/* 부족 깃발: 족장이면 기지 옆에 하나 자동으로 꽂혀요. 철거는 안 되고, 전쟁 중에 부서지면 그 부족이 져요 (전쟁 뒤 다시 꽂혀요) */
let flagT = 0, warMe = 0;
const myFlag = () => P.builds.find(b => isFlagB(b.k));
function centerToFlag(f) { const t = myT(); if (!f || !t || t.leader !== MYID) return; const cx = f.tx, cy = f.ty + 1; if (t.cx !== cx || t.cy !== cy) { t.cx = cx; t.cy = cy; P.tribeInfo = t; saveTribeDoc(t); setTimeout(rebuildSets, 0); } }
function pickFlag(f) { if (warMe > Date.now() || INV) { toast("You can't pull the flag during war"); sfx('cancel', .3); return; } const t = myT(); if (!t || t.leader !== MYID) { toast("Only the chieftain can move the flag"); return; }
  P.builds.splice(P.builds.indexOf(f), 1); P.flagCarry = 1; rebuildSets(); savePB(); save(); sfx('accept', .5); banner("Flag pulled!", "Build a building wherever you want, then press X next to it to plant the flag"); }
function plantFlag() { const t = myT(); if (!t) { P.flagCarry = 0; return; } if (!P.builds.some(b => baseB(b) && Math.hypot((b.tx + b.w / 2) * TS - P.x, (b.ty + b.h) * TS - P.y) < 12 * TS)) { toast("The flag can only be planted near a building you built (within 12 tiles) · When moving, build one at the new spot first"); sfx('cancel', .4); return; } const k = 'tb' + (t.col | 0), bx = Math.floor(P.x / TS), by = Math.floor(P.y / TS);
  for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const tx = bx + dx, ty = by + dy - 2; if (canPlace(k, tx, ty)) continue;
    const nb = mkBuild(k, tx, ty); P.builds.push(nb); P.flagCarry = 0; P.flagDone = 1; centerToFlag(nb); rebuildSets(); savePB(); save(); fx('smoke', (tx + .5) * TS, (ty + 2) * TS - 6, { add: false }); sfx('bonus', .5); shake(1);
    banner("Tribe moved!", `${t.name}'s new center · territory radius stays ${TER(t.id)}m`); return; }
  toast(`You can't plant the flag here · ${canPlace(k, bx, by - 2) || "Try again on empty land"}`); sfx('cancel', .3); }
function ensureFlag() { if (NOW < flagT) return; flagT = NOW + 6; const t = myT(); if (!t || t.leader !== MYID || INTR || P.dead || INV || P.flagCarry) return; { const f = myFlag(); if (f) { P.flagDone = 1; centerToFlag(f); return; } } if (P.flagDone || !P.home) return;
  const hb = P.home.b, k = 'tb' + (t.col | 0); for (let r = 1; r <= 6; r++) for (const [dx, dy] of [[-r, hb.h - 2], [hb.w + r - 1, hb.h - 2], [-r, hb.h], [hb.w + r - 1, hb.h], [0, hb.h + r - 1], [hb.w - 1, hb.h + r - 1]]) {
    const tx = hb.tx + dx, ty = hb.ty + dy; if (canPlace(k, tx, ty)) continue; const nb = mkBuild(k, tx, ty); P.builds.push(nb); P.flagDone = 1; rebuildSets(); savePB(); save();
    log("🚩 Planted the tribe flag next to your base · If this flag is destroyed in a war, you lose instantly!", 'sys'); return; } }
function updRaid() { ensureFlag(); if (!P.home || P.dead) return; const lit = baseLit(), rk = lit ? 1.15 : .5; if (!raidNext) raidNext = NOW + rnd(100, 170) * rk;
  if (raid) { const alive = raid.mobs.filter(m => !m.dead && mobs.includes(m));
    if (!alive.length) { P.st.raid++; const g = 60 + P.lv * 20; P.gold += g; P.res.w += 8; P.res.s += 5; banner("Raid repelled!", `You defended the base · +${g}G · 8 wood · 5 stone`); sfx('bonus', .55); raid = null; raidNext = NOW + rnd(160, 260) * rk; save(); }
    else if (NOW > raid.until) { for (const m of alive) { fx('smoke', m.x, m.y - 6, { add: false }); mobs.splice(mobs.indexOf(m), 1); } toast("The raiders retreated"); raid = null; raidNext = NOW + rnd(200, 300) * rk; }
    return; }
  if (NOW < raidNext) return; if (Math.hypot(P.x - P.home.x, P.y - P.home.y) > 260 || P.builds.length < 2) { raidNext = NOW + 30; return; }
  const T = nearbyTribes(3).find(t => t.st === 'war'), types = T ? T.ty.war : ['NinjaRed', 'Caveman', 'NinjaGray'], lv = Math.max(3, Math.round(P.lv * .9)), n = Math.min(9, 3 + Math.floor(P.lv / 25) + (lit ? 0 : 2));
  const a = rnd(0, 6.28), list = [];
  for (let i = 0; i < n; i++) { let x = 0, y = 0, ok = false; for (let k = 0; k < 12 && !ok; k++) { x = P.home.x + Math.cos(a + rnd(-.5, .5)) * rnd(110, 160); y = P.home.y + Math.sin(a + rnd(-.5, .5)) * rnd(90, 130); ok = !blocked(x, y) && !blocked(x, y - 6); }
    if (!ok) continue; const m = spawnMob({ type: types[i % types.length], x, y, lv, mob: null, respawn: 9e9, raider: true, tribe: T || null }); m.aggro = true; list.push(m); }
  if (!list.length) { raidNext = NOW + 30; return; }
  raid = { mobs: list, until: NOW + 150 }; banner(T ? `${T.name} attack!` : "Raiders attack!", lit ? "Defend the base!" : "The campfire went out and enemies are swarming in!"); sfx('alert', .6); shake(3); log("Enemies are attacking your base!", 'k'); }

// ───── NPC / 퀘스트 / 상점 ─────
const QUESTS = [
  { t: "Poppy's Jelly Snack", goal: { k: 'kill', m: ['Slime', 'Slime2'], n: 8 }, rew: { exp: 150, gold: 60, hp: 3 }, a: "Hey there, young one with the beer mug! My dog Poppy hasn't had jelly and got depressed.\nGo get some jelly by catching 8 slimes outside the village.", p: "Poppy just stares out the window… 8 slimes!", d: "Ohh! Poppy's wagging his tail! You're more useful than I thought." },
  { t: "The Big Transformation", goal: { k: 'job' }, rew: { exp: 260, gold: 120, mp: 2 }, a: "Wait, you're still fighting with bare fists? It's embarrassing to watch.\nGo see the Transformation Priest in front of the stone house on the right. He accepts you from Lv.3.", p: "The priest is in front of the stone house on the right. You're past level 3, right?", d: "Oho, now you look like an adventurer! I'll hold onto that beer mug. (gulp)" },
  { t: "Our Tribe Base", goal: { k: 'build' }, rew: { exp: 400, gold: 150, hp: 2 }, a: "Now that you've transformed, you need a home! Attack any tree to get wood.\nCollect wood, press B and set up a tent. Your first tent is your tribe's base. You respawn there when you die.", p: "Build with B! If you're short on wood, chop any tree.", d: "Oh… the tent looks better than I expected. Now you're a real chieftain!" },
  { t: "Bamboo Goblin Trouble", goal: { k: 'kill', m: ['Bamboo', 'Snake', 'Racoon'], n: 10 }, rew: { exp: 700, gold: 250, hp: 4 }, a: "The goblins in the eastern bamboo forest stole all the village chopsticks!\nWe've been eating noodles with our hands for 3 days. Teach 10 forest goblins a lesson.", p: "My fingers are burning… 10 bamboo forest goblins!", d: "Chopsticks! This feeling! (click click) Thank you, truly!" },
  { t: "My Stolen Dentures", goal: { k: 'kill', m: ['NinjaRed', 'NinjaGray', 'Caveman'], n: 10 }, rew: { exp: 1800, gold: 500, mp: 4 }, a: "Disaster! The Red Flavor Bandits up north stole my dentures!\nI've been eating nothing but porridge for 3 days. Teach 10 bandits a lesson.", p: "Por… porridge, no more… 10 bandits!", d: "My dentures! (click click) Now I can chew meat again!" },
  { t: "Skeleton Gym", goal: { k: 'kill', m: ['Skeleton', 'SkeletonDemon', 'Spirit', 'Skull', 'Eye'], n: 12 }, rew: { exp: 3500, gold: 900, hp: 5 }, a: "The skeletons in the western graveyard make gym noises every night. I can't sleep with all that clanking!\nWhy do bags of bones worry about losing muscle… Defeat 12 graveyard monsters.", p: "If they ask how much you bench, just smack 'em. 12 graveyard monsters.", d: "It's quiet now! Tonight I'll sleep like a baby." },
  { t: "Demon King Kim Bones", goal: { k: 'kill', m: ['Boss'], n: 1, boss: true }, rew: { exp: 9000, gold: 3000, hp: 8, mp: 8 }, a: "The boss of all monsters, Demon King Kim Bones, has awakened in the middle of the graveyard.\nIf you see a glowing circle on the ground, dodge it no matter what! He summons minions too.", p: "Kim Bones is in the middle of the graveyard. Bring plenty of potions.", d: "You actually did it! From today you're the hero of Hwanjang Village!\n…Though rumor says he comes back to life in 3 minutes." },
  { t: "Build Walls", goal: { k: 'ally' }, rew: { exp: 12000, gold: 2000, hp: 5 }, a: "Other adventurers will come to raid you now. Put walls around your base.\nPick the plank wall in B and build it yourself.", p: "B → Plank Wall → 「Place」.", d: "Sturdy! You won't get looted so easily now." },
  { t: "First Battle", goal: { k: 'conquer' }, rew: { exp: 20000, gold: 5000, hp: 10, mp: 10 }, a: "Time to fight real people. Duel another adventurer or raid another tribe's house.\nWin or lose, just fight once.", p: "F on an adventurer → 「Duel」, or F at another tribe's door → 「Start Raid」.", d: "What a blood-pumping fight! Now you're a real adventurer!" },
  { t: "From Site to Village", goal: { k: 'village' }, rew: { exp: 30000, gold: 8000, hp: 10, mp: 10 }, a: "Your tribe is still just a few tents, right? Keep building to grow it into a village.\nOther adventurers can join your tribe too. Building together is much faster!", p: "12 tribe buildings make a village. (Members' buildings count too)", d: "It's a real village now! Someday it'll be bigger than Hwanjang Village. Heh… heh…" },
];
const REPEAT = { t: "Endless Jelly Hell", goal: { k: 'kill', m: '*', n: 20 }, rew: {}, a: "Poppy wants snacks again. Any 20 monsters!\n(Reward scales with level)", p: "Any 20 monsters.", d: "Poppy: Woof! (Translation: Thank you, big bro)" };
const questDef = () => QUESTS[P.q] || REPEAT;
const questDone = k => k === 'job' ? P.job !== 'none' : k === 'build' ? !!P.home : k === 'ally' ? P.builds.some(b => isWallB(b.k)) : k === 'conquer' ? (P.wins > 0 || (P.st.inv || 0) > 0 || (P.st.pk || 0) > 0 || (P.st.duel || 0) > 0) : k === 'village' ? myLv() >= 2 : false;
function questEvent(k) { const q = questDef(); if (P.qs === 1 && q.goal.k === k) { P.qs = 2; toast("Quest complete!"); sfx('bonus', .5); } }
const NPCS = [
  { id: 'chief', n: "Chief Kim Hwanjang", ch: 'OldMan', x: (60 + OX) * TS + 8, y: (47 + OY) * TS + 6, dir: 0, act: 'quest' },
  { id: 'priest', n: "Transformation Priest", ch: 'Monk', x: (71 + OX) * TS + 8, y: (43 + OY) * TS + 10, dir: 0, act: 'job' },
  { id: 'smith', n: "Blacksmith Old Man Dung", ch: 'OldMan2', x: (67 + OX) * TS + 8, y: (47 + OY) * TS + 8, dir: 2, act: 'forge' },
  { id: 'shop', n: "Rip-off Mr. Park", ch: 'Inspector', x: (55 + OX) * TS + 8, y: (40 + OY) * TS + 12, dir: 0, act: 'shop' },
  { id: 'drunk', n: "Old Drunkard", ch: 'Caveman', x: (52 + OX) * TS + 4, y: (47 + OY) * TS + 8, dir: 3, act: 'talk', lines: ["Hic… back in the day I arm-wrestled Kim Bones… hic… and lost.", "That Transformation Priest? Rumor says he used to be a slacker too. Shh.", "Mr. Park's upgrades get really insane from +10, I'm telling ya.", "The bandit ninjas up north throw shuriken. Dodge sideways!", "The raccoons in the bamboo forest are fast. Use roll (Space).", "West and south are the sea. North and east… they say it never ends. Hic.", "Follow the main road north or east and you'll find weird tribes."] },
  { id: 'princess', n: "Bored Princess", ch: 'Princess', x: (64 + OX) * TS, y: (45 + OY) * TS + 6, dir: 2, act: 'talk', lines: ["Is Dad (the Chief) talking about Poppy again? Poppy's actually a cat.", "South of here is Seasick Lake. Why seasick? No idea.", "There's no castle here. I don't know why I'm a princess either.", "Your health fills up super fast next to a campfire. Put one at your base.", "Watchtowers are pricey but really reliable during raids."] },
  { id: 'guard', n: "Bandit Escapee", ch: 'Samurai', x: (60 + OX) * TS + 8, y: (21 + OY) * TS, dir: 0, act: 'talk', lines: ["Up there is the Red Flavor Bandits. I washed their dishes for 3 years before I ran away.", "Bandit brutes are tanky. Push them with skills.", "Sign a pact with a tribe and they'll lend you mercenaries. Bring them to duels."] },
];
let dlgOpen = null;
function faceOf(n) { return n.ch ? IMG['f_' + n.ch] : null; }
function drawFaceTo(cv2, im) { const g = cv2.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 38, 38); if (im) g.drawImage(im, 0, 0, 38, 38); }
function drawFace() { drawFaceTo($('facec'), IMG['f_' + JOBS[P.job].ch]); }
function showDlg(who, name, face, txt, opts) { dlgOpen = who; drawFaceTo($('dface'), face); $('dn').textContent = name; $('dt').textContent = txt; const box = $('do'); box.textContent = '';
  for (const [l, fn] of opts) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = l; b.addEventListener('click', () => { sfx('move', .3); fn(); }); box.appendChild(b); }
  $('dlg').classList.remove('hidden'); }
function openDlg(npc) { sfx('voice', .4); const opts = []; let txt = '';
  if (npc.act === 'bm') { openBM(); return; } if (npc.act === 'xtree') { openXtree(npc); return; }
  if (npc.act === 'quest') { const q = questDef();
    if (P.qs === 0) { txt = q.a; opts.push(["Accept", () => { P.qs = 1; P.qc = 0; if (q.goal.k === 'st') P.qb = q.goal.abs ? 0 : (P.st[q.goal.s] || 0); if (questDone(q.goal.k)) P.qs = 2; sfx('accept', .4); closeDlg(); toast("Quest accepted: " + q.t); qtT = 0; setTimeout(() => { const t = questTarget(); if (t.how) banner(q.t, (t.n ? "Follow the arrow · " : '') + t.how); }, 300); save(); }], ["Later", closeDlg]); }
    else if (P.qs === 1) { txt = q.p; opts.push(["Got it", closeDlg]); }
    else { txt = q.d; opts.push(["Claim reward", () => { const r = q.rew; const ex = r.exp || Math.round(need(P.lv) * .25), g = r.gold || P.lv * 30; gainExp(ex); P.gold += g;
      log(`Quest reward: ${ex} EXP, ${g}G`, 'sys'); banner("Quest complete!", q.t); sfx('bonus', .55); if (q.id && !P.qdone.includes(q.id)) P.qdone.push(q.id); window.__logA && window.__logA('quest', q.t); if (P.q < QUESTS.length) P.q++; questSkip(); P.qs = 0; P.qc = 0; closeDlg(); save(); }]); } }
  else if (npc.act === 'job') { txt = "Welcome, lost soul. Do you seek transformation?\nFrom level 3, I'll change you into any class you want, anytime. It's free. (Donations welcome)"; opts.push(["Transform", () => { closeDlg(); openJobs(); }], ["Just looking", closeDlg]); }
  else if (npc.act === 'forge') { txt = "Clang! Clang! …Oh? A customer. Raw ore is useless. You need to smelt it into ingots in a furnace before forging swords or guns.\nOre comes from rocks and mine tunnels. Start with the Hwanjang Old Mine northwest of the village."; opts.push(["Smelt ore · Craft swords & guns", () => { closeDlg(); openCraft('forge'); }], ["Upgrade class weapon", () => { closeDlg(); openForge(); }], ["Next time", closeDlg]); }
  else if (npc.act === 'farm') { openFarmerDlg(); return; }
  else if (npc.act === 'shop') { txt = "Welcome~ I do weapon upgrades too. I don't sell potions, you have to brew them at the brewery.\nI sell wood and stone too. Mining it yourself is cheaper though."; opts.push(["Open shop", () => { closeDlg(); openShop(); }], ["No thanks", closeDlg]); }
  else { txt = pick(npc.lines); opts.push(["…I see", closeDlg]); }
  showDlg(npc, npc.n, faceOf(npc), txt, opts); }
function openTribeDlg(T, m) { sfx('voice2', .4); const opts = [], gift = T.lv * 15, bribe = T.lv * 50, hasChief = P.builds.some(b => b.k === 'bigtent');
  let txt = `[${T.ty.n} Tribe · Lv.${T.lv} · ${STN[T.st]} · Friendship ${Math.round(T.rel)}]
`;
  if (T.st === 'neutral') { txt += pick([`Ooga! We ${T.name}. Who you? Got food?`, `A strange chieftain. Will you be friends with us, ${T.name}, or fight?`, `Come in if you brought ${T.ty.gift}, otherwise get lost.`]);
    opts.push([`Gift (${gift}G)`, () => { if (P.gold < gift) { toast("Not enough gold"); return; } P.gold -= gift; T.rel = Math.min(100, T.rel + (hasChief ? 40 : 25)); saveTribe(T); sfx('coin', .4); toast(`Friendship ${Math.round(T.rel)}/100`); m.cheer = NOW + 1; save(); openTribeDlg(T, m); }]);
    opts.push([T.rel >= 60 ? "Sign pact" : `Bribe pact (${bribe}G)`, () => { if (T.rel < 60) { if (P.gold < bribe) { toast(`Need friendship 60+ or ${bribe}G`); return; } P.gold -= bribe; } closeDlg(); makeAlly(T); }]);
    opts.push(["Trade", () => openTrade(T, m)], ["Let's duel!", () => { closeDlg(); declareWar(T); }], ["I'll just go", closeDlg]); }
  else if (T.st === 'ally') { txt += pick([`Oh, our friend from ${tribeName()}! Need anything?`, `Ally, off to smash enemies? We'll lend you our warriors.`]);
    const left = Math.ceil(T.mt - NOW); opts.push([left > 0 ? `Mercenaries (in ${left}s)` : "Hire 2 mercenaries", () => { if (NOW < T.mt) { toast("The mercenaries are still resting"); return; } T.mt = NOW + 150; closeDlg(); summonMercs(T, 2); }]);
    opts.push(["Trade (ally discount)", () => openTrade(T, m)], ["Break pact (peacefully)", () => askBreakAlly(T, m, IMG['f_' + T.ty.chief])], ["Break pact and duel!", () => { closeDlg(); declareWar(T); }], ["Bye", closeDlg]); }
  else { txt += pick([`Great Chieftain, welcome… We've prepared the tribute…`, `(trembling) Here's this month's tribute… please go easy…`]);
    const tl = Math.ceil((T.tt + 180) - NOW); opts.push([tl > 0 ? `Tribute (in ${tl}s)` : "Collect tribute", () => { if (NOW < T.tt + 180) { toast("Tribute can be collected every 3 minutes"); return; } T.tt = NOW; P.st.tax++; const g = T.lv * 25; P.gold += g; P.res.w += 6; P.res.s += 4; const ot = oreDrop(T.x, T.y, 3, .15); toast(`Tribute: ${g}G · 6 wood · 4 stone${ot.length ? ' · ' + ot.join(' · ') : ''}`); sfx('coin', .5); save(); openTribeDlg(T, m); }]);
    const left = Math.ceil(T.mt - NOW); opts.push([left > 0 ? `Mercenaries (in ${left}s)` : "Draft 3 mercenaries", () => { if (NOW < T.mt) { toast("The mercenaries are still resting"); return; } T.mt = NOW + 150; closeDlg(); summonMercs(T, 3); }]);
    opts.push(["Trade", () => openTrade(T, m)], ["Good work", closeDlg]); }
  showDlg(m, `${T.name} Chieftain`, IMG['f_' + T.ty.chief], txt, opts); }
function openTrade(T, m) { const bonus = T.st === 'neutral' ? 1 : 1.5, pw = Math.round(5 * bonus), ps = Math.round(8 * bonus), cnt = 10;
  showDlg(m, `${T.name} Trading Post`, IMG['f_' + T.ty.chief], `${cnt} wood → ${pw * cnt}G · ${cnt} stone → ${ps * cnt}G
You have: ${P.res.w} wood · ${P.res.s} stone · ${P.gold}G`, [
    [`Sell ${cnt} wood`, () => { if (P.res.w < cnt) { toast("Not enough wood"); return; } P.res.w -= cnt; P.gold += pw * cnt; sfx('coin', .4); openTrade(T, m); }],
    [`Sell ${cnt} stone`, () => { if (P.res.s < cnt) { toast("Not enough stone"); return; } P.res.s -= cnt; P.gold += ps * cnt; sfx('coin', .4); openTrade(T, m); }],
    [`Buy ore crate (${T.lv * 12}G)`, () => { const c = T.lv * 12; if (P.gold < c) { toast("Not enough gold"); return; } P.gold -= c; const ot = oreDrop(T.x, T.y, 3, .1); toast("Ore: " + ot.join(' · ')); sfx('coin', .4); openTrade(T, m); }],
    ["Back", () => openTribeDlg(T, m)]]); }
function closeDlg() { dlgOpen = null; $('dlg').classList.add('hidden'); }
function openJobs() { const box = $('jobs'); box.textContent = '';
  for (const [id, j] of Object.entries(JOBS)) { if (id === 'none') continue; const b = document.createElement('button'); b.type = 'button'; b.className = 'job pd' + (P.job === id ? ' cur' : '');
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(IMG['c_' + j.ch], 0, 0, 16, 16, 0, 0, 16, 16);
    const h = document.createElement('b'); h.textContent = j.n; const p = document.createElement('p'); p.textContent = j.desc; const s = document.createElement('p'); s.textContent = Object.values(SK[id]).map(x => x.n).join(' · '); s.style.color = '#9a2a10'; b.append(c, h, p, s);
    b.addEventListener('click', () => { if (P.lv < 3) { toast("You can transform from level 3"); sfx('cancel', .3); return; } if (P.job === id) return; setJob(id); $('jobw').classList.add('hidden'); log(`Transformed into ${j.n}!`, 'sys'); banner("Transformation complete!", j.n);
      questEvent('job'); save(); }); box.appendChild(b); }
  $('jobw').classList.remove('hidden'); }
const ENH = [100, 95, 90, 85, 75, 65, 55, 45, 35, 30, 22, 15, 10, 6, 4, 3, 2, 1]; const enhCost = () => Math.round(40 * Math.pow(P.enh + 1, 1.7));
// 바가지 상인 무기 목록: [아이템, 개수, 가격]
const SHOPW = [['c_sword', 1, 600], ['c_axe', 1, 900], ['c_katana', 1, 2500], ['c_big', 1, 5000], ['c_bow', 1, 800], ['arrow', 20, 150], ['c_pistol', 1, 4000], ['c_rifle', 1, 12000], ['c_smg', 1, 15000], ['bullet', 20, 400]];
function openShop() { const box = $('shop'); box.textContent = ''; $('shopg').textContent = `You have ${P.gold.toLocaleString()}G · ${P.res.w} wood · ${P.res.s} stone · weapon +${P.enh}`;
  const items = [
    ["10 Bundles of Lumber", "Chopping it yourself is free…", 90, () => P.res.w += 10], ["10 Piles of Stone", "Mr. Park picked these up by the river", 130, () => P.res.s += 10],
    [`Weapon upgrade +${P.enh} → +${P.enh + 1}`, enhTxt(), enhCost(), () => enhance()]];
  for (const [n, d, cost, fn] of items) { const row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = n; const s = document.createElement('small'); s.textContent = d; t.appendChild(s);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = cost + 'G'; b.addEventListener('click', () => { if (P.gold < cost) { toast("Not enough gold. Mr. Park laughs at you."); sfx('cancel', .3); return; } P.gold -= cost; fn(); if (!n.startsWith("Weapons")) sfx('coin', .4); save(); openShop(); }); row.append(t, b); box.appendChild(row); }
  const sub = document.createElement('b'); sub.className = 'sub'; sub.textContent = "Weapons · Ammo (equip bought weapons from your bag, I)"; box.appendChild(sub);
  for (const [k, n, cost] of SHOPW) { const it = IT[k], row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = n > 1 ? `${n} ${it.n}` : it.n; const sm = document.createElement('small'); sm.textContent = it.d; t.appendChild(sm);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = cost.toLocaleString() + 'G';
    b.addEventListener('click', () => { if (P.gold < cost) { toast("Not enough gold. Mr. Park laughs at you."); sfx('cancel', .3); return; } if (P.inv.length >= MAXSLOT) { toast("Your bag is full"); sfx('cancel', .3); return; } P.gold -= cost; bagAdd(k, n); sfx('coin', .4); toast(`Bought ${it.n}`); save(); openShop(); });
    row.append(icoImg(`assets/${it.ic}.png`, 'rico'), t, b); box.appendChild(row); }
  const fr = document.createElement('div'); fr.className = 'opts2'; const fb = document.createElement('button'); fb.type = 'button'; fb.className = 'btn'; fb.textContent = "Open smithy (weapon upgrade)"; fb.addEventListener('click', () => { $('shopw').classList.add('hidden'); openForge(); }); fr.appendChild(fb); box.appendChild(fr);
  $('shopw').classList.remove('hidden'); }
function enhance() { const rate = enhRate(), t0 = enhTier(P.enh);
  if (Math.random() * 100 < rate) { P.enh++; if (window.__logA) window.__logA('enh', `Success → +${P.enh}`); sfx('levelup', .5); banner(`Upgrade success! +${P.enh}`, pick(["Your weapon shines", "Mr. Park fell over in shock", "That's all your luck for today"])); fx('circle', P.x, P.y - 8, { scale: 2 }); fx('cspark2', P.x, P.y - 8, { scale: 2 }); const t1 = enhTier(P.enh); if (t1) for (let i = 0; i < 3 + t1 * 2; i++) later(i * .07, () => fx(ENHT[t1].f, P.x + rnd(-16, 16), P.y - rnd(0, 26), { scale: 1 })); if (t1 > t0) { shake(5); banner0(`「${ENHT[t1].t}」 awakened!`, `Weapon +${P.enh} · A new effect appeared`); } }
  else { sfx('cancel', .5); const drop = P.enh >= 5; if (drop) P.enh--; if (window.__logA) window.__logA('enh', `Fail → +${P.enh}`); banner("Upgrade failed…", drop ? `Your weapon cried and dropped to +${P.enh}` : "Luckily the grade stayed"); fx('smoke', P.x, P.y - 8, { add: false }); } }
// 대장간 창
const icoImg = (src, cls) => { const im = document.createElement('img'); im.src = src; im.alt = ''; im.className = cls || 'ico'; return im; };
function costEls(c) { const box = document.createElement('span'); box.className = 'cost'; if (!c) return box;
  if (c.g) { const s = document.createElement('span'); s.append(icoImg('assets/i/GoldCoin.png', 'ci'), document.createTextNode(c.g.toLocaleString())); if (P.gold < c.g) s.className = 'lack'; box.appendChild(s); }
  for (const [id, n, f] of ORES) if (c[id]) { const s = document.createElement('span'); s.title = n; s.append(icoImg(`assets/icon/${f}.png`, 'ci'), document.createTextNode(c[id])); if (P.res[id] < c[id]) s.className = 'lack'; box.appendChild(s); }
  return box; }
const canPay = c => P.gold >= (c.g || 0) && ORES.every(([id]) => P.res[id] >= (c[id] || 0));
function openForge() { const box = $('forgel'); box.textContent = ''; const job = P.job, t = P.wt[job] || 0;
  $('forgeg').textContent = `Current class: ${JOBS[job].n} · Weapon: ${t ? WPN[job][t - 1][1] : "Bare hands"} (attack ×${WT[t].m}${WT[t].c ? `, crit +${WT[t].c * 100}%` : ''}) · Upgrade +${P.enh}`;
  for (const j of [job, ...Object.keys(WPN).filter(k => k !== job)]) { const cur = P.wt[j] || 0;
    const h = document.createElement('b'); h.className = 'sub'; h.textContent = `${JOBS[j].n} weapon${j === job ? " (current class)" : ''}`; box.appendChild(h);
    const line = document.createElement('div'); line.className = 'wline';
    WPN[j].forEach(([w, n], i) => { const tier = i + 1, cell = document.createElement('div'); cell.className = 'wcell' + (tier <= cur ? ' own' : tier === cur + 1 ? ' next' : '');
      cell.append(icoImg(`assets/w/${w}.png`, 'wico')); const nm = document.createElement('div'); nm.textContent = n; const st = document.createElement('small'); st.textContent = `×${WT[tier].m}${WT[tier].c ? ` · crit +${WT[tier].c * 100}%` : ''}`; cell.append(nm, st);
      if (tier === cur + 1) { cell.appendChild(costEls(UPC[tier])); const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = "Upgrade"; if (!canPay(UPC[tier])) b.classList.add('off');
        b.addEventListener('click', () => { const c = UPC[tier]; if (!canPay(c)) { toast("Not enough materials. Break rocks to collect ore"); sfx('cancel', .3); return; } P.gold -= c.g || 0; for (const [id] of ORES) P.res[id] -= c[id] || 0; P.wt[j] = tier;
          banner("Weapon upgraded!", `Got ${n} · attack ×${WT[tier].m}`); sfx('levelup', .55); if (j === P.job) { fx('pillar', P.x, P.y - 18, { add: false }); P.cheer = NOW + 1; } save(); openForge(); }); cell.appendChild(b); }
      else if (tier <= cur) { const o = document.createElement('small'); o.className = 'tag'; o.textContent = tier === cur ? "Equipped" : "Owned"; cell.appendChild(o); }
      else { const o = document.createElement('small'); o.className = 'tag'; o.textContent = "Locked"; cell.appendChild(o); }
      line.appendChild(cell); }); box.appendChild(line); }
  const row = document.createElement('div'); row.className = 'row'; row.append(icoImg('assets/icon/Anvil.png', 'rico')); const t2 = document.createElement('div'); t2.textContent = `Weapon upgrade +${P.enh} → +${P.enh + 1}`; const sm = document.createElement('small'); sm.textContent = enhTxt(); t2.appendChild(sm);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = enhCost().toLocaleString() + 'G'; b.addEventListener('click', () => { const c = enhCost(); if (P.gold < c) { toast("Not enough gold"); sfx('cancel', .3); return; } P.gold -= c; enhance(); save(); openForge(); }); row.append(t2, b); box.appendChild(row);
  $('forgew').classList.remove('hidden'); }
// 건설 창
function previewCanvas(k) { if (k === 'post') { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; // 아이콘은 설치했을 때 모습 그대로 (2칸)
    for (const x of [0, 16]) for (const [a, h, y] of [[0, 15, 0], [6, 9, 15], [8, 8, 24]]) g.drawImage(IMG.HO, 11 * TS, 5 * TS + a, TS, h, x, y, TS, h);
    g.fillStyle = '#1b1416'; g.fillRect(0, 3, 1, 29); g.fillRect(31, 3, 1, 29); return c; } if (OBX[k]) { const im = OBX[k], c = document.createElement('canvas'), s = Math.max(im.width, im.height); c.width = c.height = s; c.getContext('2d').drawImage(im, (s - im.width) / 2, s - im.height); return c; } const d = OB[k], c = document.createElement('canvas'), s = Math.max(d[3], d[4]) * 16; c.width = c.height = s; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(IMG[d[0]], d[1] * 16, d[2] * 16, d[3] * 16, d[4] * 16, (s - d[3] * 16) / 2, s - d[4] * 16, d[3] * 16, d[4] * 16); return c; }
function openBuild() { const box = $('buildl'); box.textContent = ''; const dm = decoMode();
  $('buildh').textContent = dm ? "Decorate House" : "Tribe Building"; $('demoBtn').textContent = dm ? "Remove nearby furniture" : "Tear down my nearby building"; $('colBtn').style.display = dm ? 'none' : '';
  if (dm) { $('buildg').textContent = `Inside ${bName(INTR.b)} · ${P.res.w} wood · ${P.res.s} stone · furniture ${INTR.objs.length}/60 · raiders loot chests and drawers`;
    for (const b of FURN) { const row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = b.n; const sm = document.createElement('small'); sm.textContent = costTxt(b); t.appendChild(sm);
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn'; btn.textContent = afford(b) ? "Place" : "Not enough materials"; if (!afford(b)) btn.style.opacity = .6; btn.addEventListener('click', () => startPlace(b));
      row.append(previewCanvas(b.k), t, btn); box.appendChild(row); }
    $('buildw').classList.remove('hidden'); return; }
  $('buildg').textContent = `${P.tribe ? `${tribeName()} · ${TLV[myLv()][1]} · ` : "First building = new tribe · "}${P.res.w} wood · ${P.res.s} stone · ${P.gold.toLocaleString()}G · my buildings ${P.builds.length}/${MAXB}`;
  for (const b of BUILD) { if (b.hide) continue; const row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = b.n; const s = document.createElement('small'); s.textContent = `${b.d} · ${costTxt(b)}`; t.appendChild(s);
    if (vtLock(b)) { s.textContent = `🔒 ${VT[b.vt].n} only · ${myVT() ? "Buy what you need at the trade post (K) or market" : "Choose your village type in Market (K) 「Our Village」"} · ${s.textContent}`; row.style.opacity = .5; const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'btn'; bt.textContent = "only"; bt.style.opacity = .6; bt.addEventListener('click', () => toast(`Only ${VT[b.vt].n} can build this · Our village is ${(VT[myVT()] || {}).n || "No village"}`)); row.append(previewCanvas(bkey(b)), t, bt); box.appendChild(row); continue; }
    const lock = (b.lv || 0) > myLv(); if (lock) { s.textContent = `🔒 From ${TLV[b.lv][1]} stage · ${s.textContent}`; row.style.opacity = .55; }
    else if (!afford(b)) { s.textContent += ` · missing: ${missTxt(b)}`; const lk = []; if (P.res.w < b.w) lk.push('w'); if (P.res.s < b.s) lk.push('s'); if (P.gold < (b.g || 0)) lk.push('g'); if (b.o) for (const k in b.o) if ((P.res[k] || 0) < b.o[k]) lk.push(k); if (lk.length) { const h = document.createElement('small'); h.className = 'how'; h.textContent = "How to get · " + lk.map(getTxt).join(' / '); t.appendChild(h); } }
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn'; const n = kitN(b.k);
    if (isPaint(b.k)) { btn.textContent = lock ? "Locked" : isWallB(b.k) ? "Build" : "Lay"; if (lock || !afford(b)) btn.style.opacity = .6; btn.addEventListener('click', () => lock ? toast(`Unlocks when your tribe reaches ${TLV[b.lv][1]}`) : startPlace(b)); row.append(previewCanvas(bkey(b)), t, btn); box.appendChild(row); continue; }
    btn.textContent = lock ? "Locked" : "Craft"; if (lock || !afford(b)) btn.style.opacity = .6; btn.addEventListener('click', () => lock ? toast(`Unlocks when your tribe reaches ${TLV[b.lv][1]}`) : craftB(b));
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn'; b2.textContent = `Place ${n}`; if (!n || lock) b2.style.opacity = .5; b2.addEventListener('click', () => lock ? toast(`Unlocks when your tribe reaches ${TLV[b.lv][1]}`) : startPlace(b));
    row.append(previewCanvas(bkey(b)), t, btn, b2); box.appendChild(row); }
  $('buildw').classList.remove('hidden'); }
// 부족 현황 창
const ARR = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'], arrow = (dx, dy) => ARR[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
const far = (x, y) => `${arrow(x - P.x, y - P.y)} ${Math.round(Math.hypot(x - P.x, y - P.y) / TS)}m`;
function openTribes() { const box = $('tribel'); box.textContent = '';
  const nAlly = Object.values(SAVED_T).filter(t => t.st === 'ally').length;
  $('tribeg').textContent = `${tribeName()} · allies ${nAlly} · conquered ${P.conq} · duel wins ${P.wins}${P.home ? " · base " + far(P.home.x, P.home.y) : ''}`;
  const head = t => { const h = document.createElement('b'); h.className = 'sub'; h.textContent = t; box.appendChild(h); };
  const mt = myT();
  head(mt ? `Our tribe: ${mt.name} · ${TLV[myLv()][1]}` : "Our tribe: none yet");
  { const d = document.createElement('div'); d.style.fontSize = '12px'; const nb = mt ? tribeBuilds(mt.id) : 0, nx = TLV[Math.min(TLV.length - 1, myLv() + 1)][0];
    d.textContent = mt ? `${tribeMembers(mt.id).length} members · ${nb} buildings${myLv() < TLV.length - 1 ? ` · ${Math.max(0, nx - nb)} more to next stage` : ''} · territory radius ${TER(mt.id)}m (${CLR_STEP - tribeClr(mt.id) % CLR_STEP} monsters outside the border until next expansion)${mt.leader === MYID ? " · I'm the chieftain" : ''}`
      : "Build your first building with B on empty land (not another tribe's land or near Hwanjang Village) to start a tribe. You can also join a player tribe below."; box.appendChild(d);
    if (mt) { const lv = myLv(), nb = tribeBuilds(mt.id), cur = TLV[lv], nxt = TLV[Math.min(TLV.length - 1, lv + 1)], g = document.createElement('div'); g.className = 'tguide';
      const h = document.createElement('b'); h.textContent = `How to grow your tribe · Now 「${cur[1]}」${lv < TLV.length - 1 ? ` → Next 「${nxt[1]}」` : " (max stage)"}`; g.appendChild(h);
      if (lv < TLV.length - 1) { const bar = document.createElement('div'); bar.className = 'gb tgb'; const i = document.createElement('i'); i.style.width = Math.min(100, (nb - cur[0]) / (nxt[0] - cur[0]) * 100) + '%'; i.style.background = '#7dd34a'; const e = document.createElement('em'); e.textContent = `Buildings ${nb} / ${nxt[0]}`; bar.append(i, e); g.appendChild(bar); }
      const unlock = lv < TLV.length - 1 ? BUILD.filter(b => (b.lv | 0) === lv + 1).map(b => b.n).slice(0, 8) : [];
      for (const t of ["① Build with B (Build). All members' buildings count together (floor decor like farm plots and paths don't count)",
        `② Build ${Math.max(0, nxt[0] - nb)} more to reach 「${nxt[1]}」! Each stage unlocks new buildings and raises stall income and tower damage`,
        `③ Expand territory: every ${CLR_STEP} monsters killed outside our border = territory radius +1m (now ${TER(mt.id)}m)`,
        "④ Recruit members: a friend presses T → our tribe 「Join」 (max 6)",
        unlock.length ? `Buildings unlocked at next stage: ${unlock.join(', ')}` : ''].filter(Boolean)) { const p = document.createElement('div'); p.textContent = t; g.appendChild(p); }
      box.appendChild(g); hint('tribeup');
    }
    if (mt && mt.leader === MYID && !myFlag() && !P.flagCarry) { const nf = document.createElement('button'); nf.type = 'button'; nf.className = 'btn'; nf.textContent = "🚩 Make a new tribe flag (20 wood)"; nf.style.marginTop = '6px';
      nf.addEventListener('click', () => { if ((P.res.w || 0) < 20) { toast("You need 20 wood"); return; } P.res.w -= 20; P.flagCarry = 1; P.flagDone = 1; save(); $('tribew').classList.add('hidden'); banner("New flag!", "Press X near your building to plant it"); }); box.appendChild(nf); }
    if (mt && mt.leader === MYID) { const row = document.createElement('div'); row.className = 'opts2'; const inp = document.createElement('input'); inp.maxLength = 12; inp.value = mt.name; inp.className = 'inp'; inp.style.flex = '1';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = "Rename"; b.addEventListener('click', () => { const v = inp.value.trim().slice(0, 12); if (!v) return; if (hasBad(v) || hasInfo(v)) { toast("Names with swear words or personal info aren't allowed"); sfx('cancel', .3); return; } mt.name = /부족$/.test(v) ? v : v + " Tribe"; P.tribeInfo = mt; saveTribeDoc(mt); save(); toast(`Tribe name: ${mt.name}`); openTribes(); });
      inp.addEventListener('keydown', e => e.stopPropagation()); row.append(inp, b); box.appendChild(row); }
    else if (mt) { const row = document.createElement('div'); row.className = 'opts2'; const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = "Leave and go independent"; b.addEventListener('click', goIndependent); row.appendChild(b); box.appendChild(row); } }
  head(DB ? "Player tribes (live · they stay even when offline)" : "Player Tribes");
  const pts = [...TRB.values()].filter(t => t.id !== P.tribe && tribeBuilds(t.id) > 0).sort((a, b) => Math.hypot(a.cx * TS - P.x, a.cy * TS - P.y) - Math.hypot(b.cx * TS - P.x, b.cy * TS - P.y)).slice(0, 12);
  if (!pts.length) { const d = document.createElement('div'); d.style.fontSize = '12px'; d.textContent = DB ? "No other player tribes yet. Be the first to settle!" : "Not connected to shared storage (it connects when opened from the Claude artifact)"; box.appendChild(d); }
  for (const t of pts) { const row = document.createElement('div'); row.className = 'row'; row.append(previewCanvas('tb' + t.col)); const d = document.createElement('div'); d.textContent = `${t.name} · ${TLV[tribeLv(t.id)][1]}`;
    const sm = document.createElement('small'); sm.textContent = `${tribeMembers(t.id).length} members · ${tribeBuilds(t.id)} buildings · ${far(t.cx * TS, t.cy * TS)}`; d.appendChild(sm); row.appendChild(d);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = "Join"; b.addEventListener('click', () => joinTribe(t)); row.appendChild(b);
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn red'; b2.textContent = "Raid"; const why = canInvade(t); if (why) { b2.classList.add('off'); b2.title = why; } b2.addEventListener('click', () => { $('tribew').classList.add('hidden'); startInvasion(t); }); row.appendChild(b2); box.appendChild(row); }
  if (P.tribe && STORE && STORE.log.some(e => e.raid)) { head("Raid history"); for (const e of STORE.log.filter(e => e.raid).reverse().slice(0, 5)) { const d = document.createElement('div'); d.className = 'logline raid'; d.textContent = `${new Date(e.t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} ${e.m}`; box.appendChild(d); } }
  head("Nearby wandering tribes (go press F on their chieftain)");
  for (const T of nearbyTribes(4).slice(0, 10)) { const row = document.createElement('div'); row.className = 'row'; row.append(previewCanvas('tb' + T.bn));
    const t = document.createElement('div'); t.textContent = `${T.name} (${T.ty.n})`; const s = document.createElement('small'); s.textContent = `Lv.${T.lv} · ${STN[T.st]} · friendship ${Math.round(T.rel)} · ${far(T.x, T.y)}`; t.appendChild(s); row.appendChild(t);
  if (T.st === 'ally') { const bb = document.createElement('button'); bb.type = 'button'; bb.className = 'btn red'; bb.textContent = "Break pact"; bb.addEventListener('click', () => { $('tribew').classList.add('hidden'); askBreakAlly(T, { x: P.x, y: P.y, free: true }, IMG['f_' + T.ty.chief]); }); row.appendChild(bb); }
  box.appendChild(row); }
  head("Other tribes online (real players)");
  if (!others.size) { const d = document.createElement('div'); d.textContent = room ? "Nobody yet. Send the link to a friend!" : "Playing solo (live connection only in the Claude artifact)"; d.style.fontSize = '12px'; box.appendChild(d); }
  for (const [, o] of others) { const row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = `${o.tb} (Lv.${o.lv})`;
    const s = document.createElement('small'); s.textContent = `${PAL.has(o.id) ? "Allied" : "Neutral"}${P.duel && P.duel.id === o.id ? " · dueling" : ''} · ${far(o.x, o.y)}`; t.appendChild(s); row.appendChild(t);
    if (!PAL.has(o.id)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = "Propose pact"; b.addEventListener('click', () => sendReq(o, 'ally')); row.appendChild(b); }
    else { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn red'; b.textContent = "Break pact"; b.addEventListener('click', () => { $('tribew').classList.add('hidden'); askBreakPal(o); }); row.appendChild(b); }
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn'; b2.textContent = "Challenge to duel"; b2.addEventListener('click', () => sendReq(o, 'duel')); row.appendChild(b2);
    const b3 = document.createElement('button'); b3.type = 'button'; b3.className = 'btn'; b3.textContent = "1:1 trade"; b3.addEventListener('click', () => sendTradeReq(o)); row.appendChild(b3); box.appendChild(row); }
  $('tribew').classList.remove('hidden'); }
function openPlayerDlg(o) { showDlg(o, o.tb, IMG['f_' + (JOBS[o.job] || JOBS.none).ch], `Lv.${o.lv} ${(JOBS[o.job] || JOBS.none).n} adventurer (names are hidden from each other)
${PAL.has(o.id) ? "An allied tribe. Attack +10% when together" : "Another player's tribe."}`, [
  ...(PAL.has(o.id) ? [["Break pact", () => { closeDlg(); askBreakPal(o); }]] : [["Propose pact", () => { sendReq(o, 'ally'); closeDlg(); }]]), ["Challenge to duel", () => { sendReq(o, 'duel'); closeDlg(); }], ["1:1 trade", () => { sendTradeReq(o); closeDlg(); }],
  ["Greet emote", () => { emote(6); closeDlg(); }], ["I'll just go", closeDlg]]); }

// ───── 도전 과제 ─────
const nAlly = () => Object.values(SAVED_T).filter(t => t.st === 'ally').length;
const ACH = [
  ['k10', "First Hunter", "Defeat 10 monsters", () => P.kills >= 10, 100], ['k100', "Slayer", "Defeat 100 monsters", () => P.kills >= 100, 800], ['k1000', "Crazy Slayer", "Defeat 1000 monsters", () => P.kills >= 1000, 6000],
  ['lv10', "Real Adventurer", "Level 10", () => P.lv >= 10, 300], ['lv50', "Veteran", "Level 50", () => P.lv >= 50, 3000], ['lv100', "Crazy Veteran", "Level 100", () => P.lv >= 100, 10000], ['lv200', "Max level… this is insane", "Level 200", () => P.lv >= 200, 50000],
  ['job', "Transform!", "Transform for the first time", () => P.job !== 'none', 100], ['boss', "Demon King Slayer", "Defeat Kim Bones", () => P.st.boss >= 1, 1000], ['boss5', "Bone Collector", "Defeat Kim Bones 5 times", () => P.st.boss >= 5, 5000],
  ['ch10', "Chest Hunter", "Open 10 treasure chests", () => P.st.chest >= 10, 300], ['chg', "Golden Luck", "Open a golden chest", () => P.st.gchest >= 1, 500], ['mimic', "Bitten!", "Meet a mimic", () => P.st.mimic >= 1, 300],
  ['tree1', "Lumberjack", "Chop down a tree", () => P.st.tree >= 1, 50], ['tree50', "Logging King", "Chop down 50 trees", () => P.st.tree >= 50, 1500], ['rock20', "Stonemason", "Break 20 rocks", () => P.st.rock >= 20, 800],
  ['found', "Chieftain", "Found (or join) a tribe", () => !!P.tribe, 200], ['b10', "Architect", "Build 10 buildings", () => P.st.built >= 10, 500], ['b50', "City Planner", "Build 50 buildings", () => P.st.built >= 50, 3000],
  ['vill', "It's a Village!", "Grow your tribe into a village", () => myLv() >= 2, 1000], ['city', "City Dreams", "Grow your tribe into a city", () => myLv() >= 5, 8000], ['empire', "Crazy Empire", "Grow your tribe into an empire", () => myLv() >= 7, 30000],
  ['crew', "One Family", "Gather 3 tribe members", () => !!P.tribe && tribeMembers(P.tribe).length >= 3, 1500],
  ['fire', "Fire Gazing", "Rest by a campfire for 1 minute", () => P.st.fire >= 60, 200], ['meat', "Meat is Life", "Eat meat skewers", () => P.st.meat >= 1, 100], ['nap', "Sweet Dreams", "Nap in a sleeping bag", () => P.st.nap >= 1, 100],
  ['ally1', "Diplomat", "Sign a pact with a wandering tribe", () => nAlly() >= 1, 800], ['ally5', "Pacifist", "Sign pacts with 5 wandering tribes", () => nAlly() >= 5, 4000],
  ['conq1', "Conqueror", "Conquer a wandering tribe", () => P.conq >= 1, 1500], ['conq5', "Great Chieftain", "Conquer 5 wandering tribes", () => P.conq >= 5, 8000],
  ['merc', "Mercenary Captain", "Call mercenaries", () => P.st.merc >= 1, 300], ['tax', "Tax Collector", "Collect tribute", () => P.st.tax >= 1, 300],
  ['raid', "Base Defense", "Repel a raid", () => P.st.raid >= 1, 600], ['raid5', "Iron Wall", "Repel 5 raids", () => P.st.raid >= 5, 4000],
  ['duel', "Duel Victory", "Win a duel against a player", () => P.wins >= 1, 800], ['pally', "Friend Tribe", "Sign a pact with another player", () => PAL.size >= 1, 500],
  ['north', "To the Far North", "300m north of Hwanjang Village", () => P.st.north >= 300, 600], ['east', "To the Far East", "300m east of Hwanjang Village", () => P.st.east >= 300, 600], ['far', "Wanderer", "Go 1000m away from Hwanjang Village", () => P.st.far >= 1000, 5000],
  ['enh10', "Upgrade God", "Upgrade a weapon to +10", () => P.enh >= 10, 3000], ['rich', "Rich", "Collect 100,000 gold", () => P.gold >= 100000, 5000],
  ['ore10', "Miner", "Mine 10 ores", () => P.st.ore >= 10, 400], ['deep10', "Abyss Miner", "Reach tunnel floor B10", () => (P.st.deep || 0) >= 10, 1500], ['deep30', "To the Core", "Reach tunnel floor B30", () => (P.st.deep || 0) >= 30, 5000], ['gem', "Sparkly", "Get a gem", () => P.res.gem >= 1 || P.st.gem >= 1, 800],
  ['w2', "New Weapon", "Upgrade your weapon to tier 2", () => Object.values(P.wt).some(t => t >= 2), 500], ['w4', "Legendary Weapon", "Upgrade your weapon to tier 4", () => Object.values(P.wt).some(t => t >= 4), 10000],
  ['store', "Storehouse Key", "Build a tribe storehouse", () => P.builds.some(b => b.k === 'house_beige'), 500], ['wall', "Great Wall", "Build 20 walls", () => P.builds.filter(b => /^wall|palisade/.test(b.k)).length >= 20, 2000],
  ['farm', "Farmer", "Harvest wheat 10 times", () => P.st.farm >= 10, 800], ['inv1', "Raider", "Raid another player's village", () => P.st.loot >= 1, 3000],
  ['tame1', "Tamer", "Tame an animal", () => P.st.tame >= 1, 500], ['ride', "Rider", "Ride an animal", () => P.st.ride >= 1, 300], ['gun1', "Gunslinger", "Craft a bow or gun", () => P.st.gun >= 1, 800], ['smelt10', "Smelter", "Smelt 10 ingots", () => P.st.smelt >= 10, 600],
  ['die', "This is Insane", "Fall for the first time", () => P.st.die >= 1, 50], ['emo', "Expressive", "Use emotes 10 times", () => P.st.emo >= 10, 100],
];
const ACHI = { deep10: 'RockSpike', deep30: 'Explosion', k10: 'Cut', k100: 'Counter', k1000: 'Death', lv10: 'Upgrade', lv50: 'AttackUpgrade', lv100: 'DefenseUpgrade', lv200: 'LuckUpgrade', job: 'Permutation', boss: 'Necromancy', boss5: 'BookDeath', ch10: 'Money', chg: 'Alchemy', mimic: 'Vision',
  tree1: 'Harvest', tree50: 'BookPlant', rock20: 'BookRock', found: 'Ring', b10: 'Repair', b50: 'Interact', vill: 'Amulet', city: 'BookLight', empire: 'Explosion', crew: 'Dish', fire: 'BookFire', meat: 'Cook', nap: 'Moon',
  ally1: 'Talk', ally5: 'Sing', conq1: 'Helmet', conq5: 'Armor', merc: 'Hook', tax: 'Scroll', raid: 'Guard', raid5: 'BookWind', duel: 'Punch', pally: 'Shuriken', north: 'Snow', east: 'Sun', far: 'Rain',
  enh10: 'MagicWeapon', store: 'Money', wall: 'Guard', farm: 'Harvest', inv1: 'AttackUpgrade', rich: 'Money', ore10: 'Mine', gem: 'Kunai', w2: 'Camouflage', w4: 'Mist', die: 'Downgrade', emo: 'Talk', tame1: 'Harvest', ride: 'BookWind', gun1: 'AttackUpgrade', smelt10: 'BookFire' };
let achT = 0, lastTLv = -1;
function checkAch() { questTick(); const tx = P.x / TS, ty = P.y / TS; if (!INTR) P.st.north = Math.max(P.st.north, Math.round(VY - ty)); if (!INTR) P.st.east = Math.max(P.st.east, Math.round(tx - VX)); if (!INTR) P.st.far = Math.max(P.st.far, Math.round(Math.hypot(tx - VX, ty - VY)));
  for (const [id, n, d, ok, g] of ACH) { if (P.ach[id]) continue; let done = false; try { done = !!ok(); } catch (e) {} if (!done) continue;
    P.ach[id] = 1; P.gold += g; gainExp(Math.round(g / 2)); banner("Achievement unlocked!", `${n} · +${g}G`); sfx('bonus', .5); log(`Achievement 「${n}」 unlocked! +${g}G`, 'sys'); save(); break; }
  const tl = myLv(); if (P.tribe && lastTLv >= 0 && tl > lastTLv) { banner(`${tribeName()} has grown!`, `Grew into a ${TLV[tl][1]} · More land and new buildings unlocked`); sfx('levelup', .55); questEvent('village'); rebuildSets(); } lastTLv = P.tribe ? tl : -1; }
function openAch() { const box = $('achl'); box.textContent = ''; const done = ACH.filter(a => P.ach[a[0]]).length; $('achg').textContent = `${done} / ${ACH.length} done · Earn gold and EXP for each`;
  for (const [id, n, d, , g] of [...ACH].sort((a, b) => (P.ach[b[0]] ? 1 : 0) - (P.ach[a[0]] ? 1 : 0))) { const row = document.createElement('div'); row.className = 'row'; const ok = !!P.ach[id];
    const im = icoImg(`assets/ach/${ACHI[id] || 'Upgrade'}${ok ? '' : '_d'}.png`, 'aico');
    const t = document.createElement('div'); t.textContent = n + (ok ? " · done" : ''); const sm = document.createElement('small'); sm.textContent = `${d} · reward ${g}G`; t.appendChild(sm); if (!ok) row.classList.add('locked'); row.append(im, t); box.appendChild(row); }
  $('achw').classList.remove('hidden'); }
// 보물상자
const CT = [
  { n: "Old Chest", col: '#d8b98a', gm: 1, re: 180, tint: (r, g, b, L) => [L * 1.15, L * .8, L * .5] },
  { n: "Treasure Chest", col: '#ff9a7a', gm: 2.2, re: 300, tint: (r, g, b) => [b, g, r] },
  { n: "Golden Chest", col: '#ffd24a', gm: 4.5, re: 480, tint: (r, g, b, L) => [Math.min(255, L * 1.6 + 45), Math.min(255, L * 1.3 + 25), L * .3] },
];
const CIMG = [];
function drawChest(e) { const im = IMG.ch72; if (!im) return; const open = e.open > NOW, k = NOW - (e.ot || -99); let fr = 0;
  if (open) fr = e.mim && k < 1.1 ? 4 + Math.floor(k * 8) % 2 : k < .07 ? 1 : k < 1.5 ? 2 : 3; const hop = open && k < .25 ? Math.round(Math.sin(k / .25 * Math.PI) * 3) : 0;
  ctx.globalAlpha = .5; ctx.drawImage(IMG.shadow, Math.round(e.x - 7 - cam.x), Math.round(e.y - 4 - cam.y), 14, 6); ctx.globalAlpha = 1;
  ctx.drawImage(im, fr * 16, 0, 16, 16, Math.round(e.x - 8 - cam.x), Math.round(e.y - 15 - hop - cam.y), 16, 16);
  if (!open && e.tier && Math.random() < (e.tier === 2 ? .16 : .06)) burst('spark', e.x + rnd(-7, 7), e.y - rnd(3, 13), 1, { up0: 5, up1: 25, sp0: 0, sp1: 8, z0: 0, l0: .4, l1: .7 }); }
function buildChestImgs() { const src = IMG.chest; if (!src) return; for (let t = 0; t < CT.length; t++) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  try { const d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const L = .3 * a[i] + .59 * a[i + 1] + .11 * a[i + 2]; const o = CT[t].tint(a[i], a[i + 1], a[i + 2], L); a[i] = clamp(o[0], 0, 255); a[i + 1] = clamp(o[1], 0, 255); a[i + 2] = clamp(o[2], 0, 255); } g.putImageData(d, 0, 0); } catch (e) {}
  CIMG[t] = c; } }
function openChest(c) { const T = CT[c.tier]; c.open = NOW + T.re; c.ot = NOW; c.mim = 0; burst('spark', c.x, c.y - 10, 6 + c.tier * 6, { up0: 60, up1: 140 });
  const dl = (k, n) => { for (let i = 0; i < n; i++) dropLocal(k, 1, c.x, c.y + 2, Date.now(), { sp: rnd(25, 55) }); };
  if (c.tier === 0) { dl('seed', 2 + Math.floor(Math.random() * 3)); dl(Math.random() < .5 ? 'grain' : 'water', 2); } else if (c.tier === 1) { dl('seed', 3); dl(pick(['meal', 'rawmeat', 'water', 'herb']), 2); if (Math.random() < .35) dl(pick(['arrow', 'bullet']), 6); }
  else { dl('meal', 3); dl(pick(['arrow', 'bullet']), 10); if (Math.random() < .35) dl(pick(['c_sword', 'c_katana', 'c_bow', 'c_pistol']), 1); } const gm = T.gm; P.st.chest++; if (c.tier === 2) P.st.gchest++;
  const g = Math.round((25 + c.d * 6) * gm * rnd(.8, 1.4) * (hasEv('lucky') ? 2 : 1)); P.gold += g; window.__logA && window.__logA('chest', (c.tier === 2 ? "Golden " : '') + "Treasure chest · " + g + 'G'); const exp = Math.round((15 + c.d * 5) * (1 + c.tier * .8)); gainExp(exp);
  const loot = [`${g}G`];
  const wd = 3 + c.tier * 4 + Math.floor(Math.random() * 4), st = c.tier * 3 + Math.floor(Math.random() * 3); P.res.w += wd; P.res.s += st; loot.push(`Wood ${wd}`); if (st) loot.push(`Stone ${st}`); loot.push(...oreDrop(c.x, c.y - 10, c.tier + 1, c.tier === 2 ? .25 : 0));
  if (c.tier >= 1 && Math.random() < (c.tier === 2 ? .35 : .12)) { P.enh++; loot.push(`Weapon upgraded +${P.enh}!`); }
  if (c.tier >= 1 && Math.random() < (c.tier === 2 ? .6 : .25)) { P.buff.rage = NOW + 30; loot.push("Berserk 30s"); }
  if (c.tier >= 1) { P.hp = Math.min(P.mhp, P.hp + P.mhp * .3); }
  let mimic = false; if (c.tier >= 1 && Math.random() < (c.tier === 2 ? .10 : .08)) { mimic = true; P.st.mimic++; const sp = { type: c.tier === 2 ? 'Cyclope' : 'Racoon', x: c.x, y: c.y + 6, lv: Math.max(4, Math.round(c.d / 4) + c.tier * 3), elite: true, mob: null, respawn: 9e9 }; c.mim = 1; later(.8, () => { const m = spawnMob(sp); m.name = "Mimic " + m.t.n; m.aggro = true; }); }
  fx('circle', c.x, c.y - 8, { scale: 1.5 + c.tier * .5 }); if (c.tier === 2) fx('pillar', c.x, c.y - 14); sfx(c.tier ? 'levelup' : 'bonus', .5); if (c.tier === 2) shake(3);
  num(c.x, c.y - 20, `+${g}G`, '#ffd66b', true); num(c.x, c.y - 30, `+${exp} EXP`, '#b6f05a');
  toast(`${T.n}! ${loot.join(' · ')}`); log(`Opened ${T.n}: ${loot.join(', ')}`, 'k'); if (mimic) { banner("It's a mimic!", "The chest bared its teeth"); sfx('alert', .5); }
  const nc = 6 + c.tier * 6; coins.push(...Array.from({ length: nc }, () => ({ x: c.x, y: c.y - 6, vx: rnd(-60, 60), vy: rnd(-100, -50), z: 0, t: 0 }))); }

// ═════ 확장: 입자 · 바닥 아이템 · 가방 · 유통기한 · 제련/제작 · 총 · 동물 · 광산 갱도 · 농사 ═════
// ───── 입자 (Ninja Adventure 파티클 시트) ─────
const PSH = { drop: ['p_Drop', 7, 8, 10], blood: ['p_Blood', 7, 8, 10], leaf: ['p_Leaf', 12, 7, 6], leafp: ['p_LeafPink', 12, 7, 6], wood: ['p_Wood', 16, 16, 6], rock: ['p_Rock', 16, 16, 5], rockg: ['p_RockGray', 16, 16, 5], grass: ['p_Grass', 12, 13, 6], bamboo: ['p_Bamboo', 16, 15, 6], spark: ['p_Spark', 10, 8, 7] };
const parts = [];
function burst(kind, x, y, n, o = {}) { const s = PSH[kind]; if (!s) return; if (kind === 'drop' && !IMG.p_Drop && IMG.p_Spark && IMG.p_Spark.width) { const c = document.createElement('canvas'); c.width = IMG.p_Spark.width; c.height = IMG.p_Spark.height; const g = c.getContext('2d'); g.drawImage(IMG.p_Spark, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#bfeeff'; g.fillRect(0, 0, c.width, c.height); IMG.p_Drop = c; }
  if (kind === 'blood' && !IMG.p_Blood && IMG.p_Spark && IMG.p_Spark.width) { const c = document.createElement('canvas'); c.width = IMG.p_Spark.width; c.height = IMG.p_Spark.height; const g = c.getContext('2d'); g.drawImage(IMG.p_Spark, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#c4161c'; g.fillRect(0, 0, c.width, c.height); IMG.p_Blood = c; } const flut = kind === 'leaf' || kind === 'leafp' || kind === 'grass';
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), sp = rnd(o.sp0 ?? 20, o.sp1 ?? 60);
    parts.push({ s, kind, x: x + rnd(-(o.rx ?? 4), o.rx ?? 4), y: y + rnd(-(o.ry ?? 2), o.ry ?? 2), z: -(o.z0 ?? rnd(4, 14)), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .45, vz: -rnd(o.up0 ?? 40, o.up1 ?? 110), t: 0, life: rnd(o.l0 ?? .6, o.l1 ?? 1.1), fl: Math.random() < .5,
      f0: flut || kind === 'spark' ? Math.floor(rnd(0, s[3])) : Math.floor(rnd(0, 2)), flut, ph: rnd(0, 6.28) }); }
  if (parts.length > 400) parts.splice(0, parts.length - 400); }
function updParts(dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; }
  if (p.flut) { p.vz = Math.min(28, p.vz + 160 * dt); p.vx *= Math.pow(.25, dt); p.x += (p.vx + Math.sin(p.t * 7 + p.ph) * 18) * dt; p.y += p.vy * dt; p.z = Math.min(0, p.z + p.vz * dt); }
  else { p.vz += 340 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z > 0) { p.z = 0; p.vz *= -.35; p.vx *= .5; p.vy *= .5; } } } }
function drawParts() { for (const p of parts) { const [im0, fw, fh, n] = p.s, im = IMG[im0]; if (!im) continue; const k = p.t / p.life;
  const fr = p.flut ? (p.f0 + Math.floor(p.t * 9)) % n : p.kind === 'spark' ? Math.min(n - 1, Math.floor(k * n)) : Math.min(n - 1, p.f0 + Math.floor(k * (n - p.f0)));
  ctx.globalAlpha = k > .75 ? (1 - k) / .25 : 1; const x = Math.round(p.x - fw / 2 - cam.x), y = Math.round(p.y + p.z - fh / 2 - cam.y);
  if (p.fl) { ctx.save(); ctx.translate(x + fw, y); ctx.scale(-1, 1); ctx.drawImage(im, fr * fw, 0, fw, fh, 0, 0, fw, fh); ctx.restore(); } else ctx.drawImage(im, fr * fw, 0, fw, fh, x, y, fw, fh); } ctx.globalAlpha = 1; }

// ───── 아이템 정의 (유통기한: life = 신선 기간, rot = 상해서 사라질/부서질 때까지) ─────
const MIN = 60000;
const IT = {
  pack: { n: "Backpack", ic: 'it/Bag', d: "A backpack dropped where someone died · F to pick it all up", nobag: 1 },
  w: { n: "Wood", ic: 'it/log', res: 1, d: "Building material · furnace fuel" }, s: { n: "Stone", ic: 'it/stone', res: 1, d: "Building material · bullet & arrow material" },
  pl: { n: "Plank", ic: 'it/plank', res: 1, d: "Logs sawn at a lumber mill · for big buildings, boats and stables" },
  o_cu: { n: "Copper Ore", ic: 'it/ore_cu', res: 1, ore: 'cu', d: "Smelt in a furnace for a copper ingot" }, o_fe: { n: "Iron Ore", ic: 'it/ore_fe', res: 1, ore: 'fe', d: "Smelt in a furnace for an iron ingot" },
  o_ag: { n: "Silver Ore", ic: 'it/ore_ag', res: 1, ore: 'ag', d: "Smelt in a furnace for a silver ingot" }, o_au: { n: "Gold Ore", ic: 'it/ore_au', res: 1, ore: 'au', d: "Smelt in a furnace for a gold ingot" }, o_mi: { n: "Mithril Ore", ic: 'it/ore_mi', res: 1, ore: 'mi', d: "Smelt in a furnace for a mithril ingot" },
  cu: { n: "Copper Ingot", ic: 'icon/BarCopper', res: 1, d: "Refined metal · crafting & building material" }, fe: { n: "Iron Ingot", ic: 'icon/BarIron', res: 1, d: "Refined metal · sword & gun material" }, ag: { n: "Silver Ingot", ic: 'icon/BarSilver', res: 1, d: "Refined metal" },
  au: { n: "Gold Ingot", ic: 'icon/BarGold', res: 1, d: "Refined metal" }, mi: { n: "Mithril Ingot", ic: 'icon/BarMithril', res: 1, d: "Legendary metal" }, gem: { n: "Gem", ic: 'icon/GemRed', res: 1, d: "Sparkly" },
  grain: { n: "Grain", ic: 'it/SeedBig1', life: 40 * MIN, rot: 20 * MIN, food: [12, 0], d: "You can chew it, but cooking rice at a campfire fills you up much more · animal feed" },
  seed: { n: "Seeds", ic: 'it/Seed1', life: 60 * MIN, rot: 30 * MIN, d: "Plant them in farm plots (F)" },
  meal: { n: "Rice", ic: 'it/Onigiri', life: 20 * MIN, rot: 10 * MIN, food: [40, 0], d: "A hearty bowl of rice" },
  water: { n: "Water", ic: 'it/Water', life: 30 * MIN, rot: 10 * MIN, food: [0, 35], d: "Drink to restore hydration · water crops to grow fast · for animals" },
  herb: { n: "Herb", ic: 'it/TeaLeaf', life: 15 * MIN, rot: 10 * MIN, food: [4, 0], heal: .08, d: "Heals a little when chewed · put it in the brewing cauldron with island herbs for an HP potion" },
  rawmeat: { n: "Raw Meat", ic: 'it/Beaf', life: 8 * MIN, rot: 7 * MIN, food: [10, 0], raw: 1, d: "Grill it at a campfire. Eating it raw upsets your stomach · carnivore feed" },
  meat: { n: "Grilled Meat", ic: 'it/Meat', life: 25 * MIN, rot: 15 * MIN, food: [35, 0], heal: .15, d: "Juicy · carnivore feed" },
  milk: { n: "Milk", ic: 'it/MilkPot', life: 15 * MIN, rot: 10 * MIN, food: [15, 25], d: "Milk it from a tamed cow" },
  grass: { n: "Fodder (grass)", ic: 'it/Grass', life: 20 * MIN, rot: 10 * MIN, d: "Food for horses, cows and donkeys · covering storage with it keeps food fresh longer · 3 make a bandage · cut bushes to get it" },
  rod: { n: "Fishing Rod", ic: 'i/w_Stick', d: "An old fishing rod (fishing was removed) · you can sell it to merchants" },
  ration: { n: "Ration", ic: 'it/Onigiri', life: 120 * MIN, rot: 60 * MIN, food: [55, 10], heal: .1, d: "Kitchen oven: 1 rice + 1 grilled meat or grilled fish → 2 · a filling, long-lasting lunchbox (a must for war)" },
  fish: { n: "Fish", ic: 'it/Fish', life: 12 * MIN, rot: 8 * MIN, food: [8, 0], raw: 1, d: "Drops from hunting fish · grill at a campfire for grilled fish" },
  cfish: { n: "Grilled Fish", ic: 'it/Fish', life: 25 * MIN, rot: 15 * MIN, food: [32, 4], heal: .12, d: "Golden grilled fish · very filling" },
  btea: { n: "Barley Tea", ic: 'icon/GoldCup', life: 60 * MIN, rot: 30 * MIN, food: [5, 45], warm: 1, d: "Campfire/cauldron: 2 grain + 1 water → 2 cups · quenches thirst · warms you up" },
  htea: { n: "Herbal Tea", ic: 'i/LifePot', life: 60 * MIN, rot: 30 * MIN, food: [0, 20], heal: .25, cure: 1, d: "Campfire/cauldron: 2 herbs + 1 water · 25% HP · cures upset stomach" },
  sikhye: { n: "Sikhye", ic: 'it/MilkPot', life: 45 * MIN, rot: 20 * MIN, food: [20, 35], d: "Campfire/cauldron: 1 grain + 1 milk + 1 water → 2 cups · fills you up and quenches thirst" },
  rwater: { n: "River Water", ic: 'i/WaterPot', life: 30 * MIN, rot: 10 * MIN, food: [0, 30], dirty: 1, d: "Raw water scooped from a river · drinking it may upset your stomach · boil it at a campfire for clean water (well water is safe to drink)" },
  ice: { n: "Ice", ic: 'ach/Snow', life: 6 * MIN, rot: 4 * MIN, melt: 1, d: "Keeps food fresh much longer in house storage · melts into water quickly in your bag · comes from tunnel rocks" },
  g_hoe: { n: "Iron Hoe", ic: 'it/Hoe', good: 'smith', d: "Smithing specialty · in your bag: wheat harvest grain +2" }, g_pick: { n: "Steel Pickaxe", ic: 'it/Pickaxe', good: 'smith', d: "Smithing specialty · in your bag: mining power +1" },
  g_sickle: { n: "Sharp Sickle", ic: 'it/Sickle', good: 'smith', d: "Smithing specialty · in your bag: herbs +1" }, g_hammer: { n: "Master Hammer", ic: 'icon/ToolHammer', good: 'smith', d: "Smithing specialty · sells well at the market" },
  g_crate: { n: "Sturdy Wooden Crate", ic: 'it/CrateEmpty', good: 'wood', d: "Logging specialty · put it in house storage for +5 slots (once)" }, g_can: { n: "Wooden Watering Can", ic: 'it/WateringCan', good: 'wood', d: "Logging specialty · sells well at the market" },
  g_shovel: { n: "Wooden Shovel", ic: 'it/Shovel', good: 'wood', d: "Logging specialty · sells well at the market" }, g_chest: { n: "Carved Chest", ic: 'it/chest', good: 'wood', d: "Logging specialty · an expensive craft" },
  g_yaki: { n: "Skewer Bundle", ic: 'it/Yakitori', good: 'cook', life: 90 * MIN, rot: 30 * MIN, food: [60, 0], heal: .2, d: "Cooking specialty · very filling (expires)" },
  g_bento: { n: "Lunchbox Pack", ic: 'it/Bag', good: 'cook', life: 80 * MIN, rot: 30 * MIN, food: [70, 30], d: "Cooking specialty · rice and water in one (expires)" },
  g_cup: { n: "Gold Goblet", ic: 'icon/GoldCup', good: 'jewel', d: "Jewelry specialty · sells for a lot" }, g_jbox: { n: "Jewelry Box", ic: 'it/LittleTreasureChest', good: 'jewel', d: "Jewelry specialty · the most expensive craft" },
  band: { n: "Bandage", ic: 'ui/sk_Heal', life: 90 * MIN, rot: 30 * MIN, heal: .1, band: 1, d: "Stops bleeding and restores 10% HP · made from 3 fodder" },
  arrow: { n: "Arrow", ic: 'it/Arrow', life: 60 * MIN, rot: 30 * MIN, ammo: 1, d: "For bows · bends and disappears when old" },
  bullet: { n: "Bullet", ic: 'it/bullet', life: 40 * MIN, rot: 20 * MIN, ammo: 1, d: "For guns · disappears when the gunpowder gets damp" },
  c_sword: { n: "Iron Sword", ic: 'w/Sword', wp: 'Sword', pow: 1.35, d: "A solid basic sword" }, c_axe: { n: "Battle Axe", ic: 'w/Axe', wp: 'Axe', pow: 1.45, chop: 2, d: "Chops trees twice as well" },
  c_katana: { n: "Steel Katana", ic: 'w/Katana', wp: 'Katana', pow: 1.6, crit: .08, d: "Crit +8%" }, c_big: { n: "Greatsword", ic: 'w/BigSword', wp: 'BigSword', pow: 1.95, d: "One heavy blow" },
  c_bow: { n: "Hunting Bow", ic: 'it/Bow', gun: 'arrow', wp: 'Bow', pow: 1.3, cd: .5, spd: 230, proj: 'arrow', d: "Shoots arrows (J/click)" },
  c_pistol: { n: "Matchlock Pistol", ic: 'it/Pistol', gun: 'bullet', wp: 'Pistol', pow: 2.4, cd: .6, spd: 330, proj: 'bullet', bang: 1, d: "Bang! 1 bullet" },
  c_rifle: { n: "Hunting Rifle", ic: 'it/Rifle', gun: 'bullet', wp: 'Rifle', pow: 3.8, cd: 1.1, spd: 400, proj: 'bullet', pierce: 1, bang: 1, d: "A heavy piercing shot" },
  c_smg: { n: "Repeater", ic: 'it/Smg', gun: 'bullet', wp: 'Smg', pow: 1.25, cd: .16, spd: 360, proj: 'bullet', bang: 1, d: "Rat-a-tat rapid fire" },
  c_bow2: { n: "Longbow", ic: 'it/Bow2', gun: 'arrow', wp: 'Bow2', pow: 1.9, cd: .7, spd: 290, proj: 'arrow', pierce: 1, range: 1.1, d: "A big bow that flies far and pierces enemies" },
  c_revolver: { n: "Revolver", ic: 'it/Pistol', gun: 'bullet', wp: 'Revolver', pow: 3.2, cd: .8, spd: 360, proj: 'bullet', bang: 1, d: "Hits harder than a pistol" },
  c_shotgun: { n: "Shotgun", ic: 'it/Rifle', gun: 'bullet', wp: 'Shotgun', pow: 1.1, cd: 1.3, spd: 330, proj: 'bullet', bang: 1, pellets: 5, spread: .13, cost: 2, range: .3, d: "2 bullets spray 5 pellets · strongest up close" },
  c_sniper: { n: "Sniper Rifle", ic: 'it/Rifle', gun: 'bullet', wp: 'Sniper', pow: 7, cd: 2, spd: 600, proj: 'bullet', pierce: 1, bang: 1, range: 1.3, d: "Slow, but pierces very far and very hard" },
  c_auto: { n: "Assault Rifle", ic: 'it/Smg', gun: 'bullet', wp: 'Auto', pow: 1.9, cd: .2, spd: 380, proj: 'bullet', bang: 1, d: "Fast, strong rapid fire · uses mithril" },
};
for (const k in IT) { const it = IT[k]; if (/^c_/.test(k)) { it.life = 30 * MIN; it.rot = 60 * MIN; it.deg = 1; } }
// 재료 얻는 법 (길들이기·제작·건설·가방에서 보여줘요)
const GET = { w: "Hit a tree with J (attack) · bigger trees give more", s: "Hit rocks and boulders with J · also from old mine rocks",
  o_cu: "Mine with J in the Hwanjang Old Mine northwest of Hwanjang Village · common on shallow floors", o_fe: "From mine floor 1 · more the deeper you go", o_ag: "Deep mine floors (common from B4)", o_au: "Deeper mine floors (from B7)", o_mi: "Very deep mine floors (from B12)",
  cu: "Smelt 2 copper ore + 1 wood at a furnace (F) or the Hwanjang blacksmith", fe: "Smelt 2 iron ore + 1 wood at a furnace (F) or the Hwanjang blacksmith", ag: "Smelt 2 silver ore + 1 wood at a furnace", au: "Smelt 2 gold ore + 1 wood at a furnace", mi: "Smelt 2 mithril ore + 1 wood at a furnace",
  gem: "Sometimes from breaking mine rocks · more common deeper", grain: "Harvest from farms (plant seeds → water → F after 2 min) · also from chests and Grandma Potato", seed: "Grandma Potato (F) · also drops when harvesting farms · chests",
  water: "Press F next to the sea, a lake or a well", rwater: "River water you scooped before · boil it in a cooking pot for water", herb: "Pick herbs in field bushes with F · tribe herb garden",
  rawmeat: "Drops from hunting animals (chickens, pigs, cows, boars…)", meat: "Grill raw meat at a campfire (F)", meal: "Cook 2 grain into rice at a campfire (F)",
  grass: "Cut bushes with J to get fodder · also from harvests", milk: "F on a tamed cow → milk it", ice: "Break boulders from mine floor B2", ration: "Kitchen oven: 1 rice + 1 grilled meat or fish", btea: "Campfire/cauldron: 2 grain + 1 water", htea: "Campfire/cauldron: 2 herbs + 1 water", sikhye: "Campfire/cauldron: 1 grain + 1 milk + 1 water", fish: "Catch fish in the water (attack with J)", cfish: "Grill fish at a campfire or oven", band: "Made from 3 fodder (bag I → fodder → make bandage)",
  arrow: "Furnace & anvil: 2 wood + 1 stone → 10 arrows", bullet: "Furnace & anvil: 1 copper ingot + 2 stone → 12 bullets", g: "Hunt monsters · sell at the market (K) · quests" };
// 모든 아이템의 쓰는 곳 (가방에서 보여줘요)
const USE = { w: "Buildings & walls · arrows · fuel for smelting", s: "Buildings & walls · sandbags · arrows & bullets", o_cu: "Smelt into copper ingots", o_fe: "Smelt into iron ingots", o_ag: "Smelt into silver ingots", o_au: "Smelt into gold ingots", o_mi: "Smelt into mithril ingots",
  cu: "Bows · bullets · guns · smithy · weapon upgrades", fe: "Swords · axes · guns · weapon upgrades", ag: "Katanas · greatswords · rifles · weapon upgrades", au: "Greatswords · repeaters · gold goblets · weapon upgrades", mi: "Top-tier weapon upgrades", gem: "Crystal tower · jewelry box · top upgrades",
  grain: "Cook rice · barley tea, sikhye · horse/cow/pig feed", seed: "Plant in farms · chicken/parrot/frog feed", meal: "Eat · rations", water: "Drink · water crops · brewing · animal water", rwater: "Boil into water", herb: "Herbal tea · potions · cures upset stomach",
  rawmeat: "Grill into grilled meat · wild dog/lion feed", meat: "Eat · rations · carnivore feed", milk: "Drink · sikhye", grass: "Bandages · horse/cow feed · storage cover", ice: "Put in storage to keep food longer", band: "Stop bleeding",
  arrow: "Shoot bows", bullet: "Shoot guns", fish: "Grill into grilled fish", cfish: "Eat · rations", ration: "Eat (best in war)", btea: "Drink (warms you)", htea: "Drink (HP & stomach)", sikhye: "Drink (food + water)",
  g_hoe: "Wheat harvest +2 · market", g_pick: "Mining power +1 · market", g_sickle: "Herbs +1 · market", g_hammer: "Sells high at the market", g_crate: "Storage +5 slots", g_can: "1 water covers 8 farm tiles (normally 4) · market", g_shovel: "Sells high at the market", g_chest: "Sells high at the market",
  g_yaki: "Eat (very filling)", g_bento: "Eat (rice + water)", g_cup: "Sells very high at the market", g_jbox: "Sells highest at the market" };
const getTxt = k => GET[k] ? `${(IT[k] || {}).n || (k === 'g' ? "Gold" : k)}: ${GET[k]}` : '';
const RESK = Object.keys(IT).filter(k => IT[k].res), isRes = k => !!(IT[k] && IT[k].res);
const GUNS = new Set(['Pistol', 'Rifle', 'Smg', 'Bow', 'Bow2', 'Revolver', 'Shotgun', 'Sniper', 'Auto']);
for (const [g, p] of [['Pistol', 'it/Pistol'], ['Rifle', 'it/Rifle'], ['Smg', 'it/Smg'], ['Bow', 'it/Bow'], ['Bow2', 'it/Bow2'], ['Revolver', 'it/Pistol'], ['Shotgun', 'it/Rifle'], ['Sniper', 'it/Rifle'], ['Auto', 'it/Smg']]) { IMGS['w_' + g] = p; WNAMES.add(g); }
for (const k in IT) IMGS['ic_' + k] = IT[k].ic;
const itQ = e => { const d = IT[e.k]; if (!d || !d.life) return 1; const age = Date.now() - e.t; return age < d.life ? 1 : Math.max(0, 1 - (age - d.life) / d.rot); };
const MAXSLOT = 40;
let uidSeq = Date.now() % 1e6;
function bag(k) { if (isRes(k)) return P.res[k] || 0; let n = 0; for (const e of P.inv) if (e.k === k && itQ(e) > 0) n += e.n; return n; }
function bagAdd(k, n, t = Date.now(), quiet) { if (IT[k]) dexAdd('i', k); if (!IT[k] || n <= 0) return true; if (isRes(k)) { P.res[k] = (P.res[k] || 0) + n; return true; }
  if (IT[k].deg) { let ok = true; for (let i = 0; i < n; i++) { if (P.inv.length >= MAXSLOT) { dropLocal(k, 1, P.x, P.y, t); ok = false; continue; } P.inv.push({ k, n: 1, t, u: ++uidSeq }); } if (!ok && !quiet) toast("Your bag was full, so it dropped on the ground"); return ok; }
  const e = P.inv.find(e => e.k === k && !e.u && canStackT(k, e.t, t)); if (e) { e.t = Math.round((e.t * e.n + t * n) / (e.n + n)); e.n += n; return true; }
  if (P.inv.length >= MAXSLOT) { dropLocal(k, n, P.x, P.y, t); if (!quiet) toast("Your bag was full, so it dropped on the ground"); return false; } P.inv.push({ k, n, t }); return true; }
function bagTake(k, n) { if (isRes(k)) { const v = Math.min(n, P.res[k] || 0); P.res[k] -= v; return { n: v, q: 1, t: Date.now() }; }
  const list = P.inv.filter(e => e.k === k && itQ(e) > 0).sort((a, b) => a.t - b.t); let got = 0, qs = 0, t = Date.now();
  for (const e of list) { if (got >= n) break; const v = Math.min(n - got, e.n); e.n -= v; got += v; qs += itQ(e) * v; t = Math.min(t, e.t); }
  P.inv = P.inv.filter(e => e.n > 0); if (P.eq && !P.inv.some(e => e.u === P.eq)) P.eq = 0; return { n: got, q: got ? qs / got : 0, t }; }
let spoilT = 0;
function invClean() { if (!Array.isArray(P.inv)) P.inv = []; if (NOW < spoilT) return; spoilT = NOW + 1; invMerge(); const gone = {}; P.inv = P.inv.filter(e => { if (itQ(e) > 0) return true; gone[e.k] = (gone[e.k] || 0) + e.n; return false; }); if (gone.ice) { const n = gone.ice; delete gone.ice; bagAdd('water', n, Date.now(), true); toast(`${n} ice melted into water · keep ice in house storage so it lasts`); hint('ice'); }
  const g = Object.entries(gone); if (g.length) { hint('spoiled'); for (const [k, n] of g) { const d = IT[k]; toast(d.deg ? `${d.n} rusted and broke` : `${n} ${d.n} were thrown away: ${d.ammo ? "unusable" : "spoiled"}`); } if (P.eq && !P.inv.some(e => e.u === P.eq)) { P.eq = 0; buildBar(); } sfx('cancel', .25); save(); if (!$('invw').classList.contains('hidden')) openInv(true); } }
const fmtMin = ms => ms >= 60 * MIN ? `${Math.floor(ms / 60 / MIN)}h ${Math.round(ms / MIN % 60)}m` : ms >= MIN ? `${Math.ceil(ms / MIN)}m` : `${Math.ceil(ms / 1000)}s`;
function freshTxt(e) { const d = IT[e.k]; if (!d.life) return d.res ? "Doesn't spoil" : ''; const age = Date.now() - e.t, q = itQ(e);
  if (age < d.life) return `${d.deg ? "New" : "Fresh"} · ${d.deg ? "Starts rusting" : "Starts spoiling"} from ${fmtMin(d.life - age)}`;
  return d.deg ? `Rusting · performance ${Math.round((.4 + .6 * q) * 100)}% · breaks in ${fmtMin(d.rot * q)}` : `Spoiling ${Math.round(q * 100)}% · gone in ${fmtMin(d.rot * q)}`; }
// 장착 무기
const eqE = () => P.eq ? P.inv.find(e => e.u === P.eq) || null : null;
const eqD = () => { const e = eqE(); return e ? IT[e.k] : null; };
const eqQ = () => { const e = eqE(); return e ? .4 + .6 * itQ(e) : 1; };
const eqMelee = () => { const d = eqD(); return d && !d.gun ? d.pow * eqQ() : 1; };
const eqSprite = () => { const d = eqD(); return d ? d.wp : null; };

// ───── 바닥 아이템: local = 벤 나무·캔 광석처럼 내 것(자석으로 빨려옴), shared = 버린 물건(모두에게 보이고 누구나 F로 주움) ─────
const GI = [], GD = new Map(); let gdSeq = 0;
function dropLocal(k, n, x, y, t = Date.now(), o = {}) { const a = rnd(0, 6.28), sp = o.sp ?? rnd(15, 45); GI.push({ k, n, t, x, y, z: -6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .5, vz: -rnd(70, 120), born: NOW, mag: o.mag ?? true }); if (GI.length > 120) GI.shift(); }
function updGI(dt) { giSep(dt); for (let i = GI.length - 1; i >= 0; i--) { const g = GI[i]; g.vz += 360 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; if (g.z > 0) { g.z = 0; g.vz *= -.3; g.vx *= .4; g.vy *= .4; }
  if (!g.mag || NOW - g.born < .55 || P.dead) continue; if (!bagFits(g.k, g.t)) { if (Math.hypot(P.x - g.x, P.y - g.y) < 20 && NOW > (window.__fullT || 0)) { window.__fullT = NOW + 5; toast("Your bag is full · free a slot to pick it up"); } continue; } const dx = P.x - g.x, dy = P.y - 4 - g.y, d = Math.hypot(dx, dy); if (d > 64) continue;
  if (d < 7) { GI.splice(i, 1); pickedUp(g.k, g.n, g.t); continue; } const v = Math.min(d, (70 + (64 - d) * 5) * dt); g.x += dx / d * v; g.y += dy / d * v; } }
let pickAgg = {}, pickT = 0;
function pickedUp(k, n, t) { bagAdd(k, n, t); pickAgg[k] = (pickAgg[k] || 0) + n; if (!pickT) pickT = NOW + .35; sfx('coin', .18, 1.6); }
function flushPick() { if (!pickT || NOW < pickT) return; const s = Object.entries(pickAgg).map(([k, n]) => `+${n} ${IT[k].n}`); num(P.x, P.y - 26, s.join(' '), '#ffe08a'); pickAgg = {}; pickT = 0; }
function drawGIone(k, x, y, z, t) { const im = IMG['ic_' + k]; if (!im) return; const b = 0, w = Math.min(14, im.width), h = Math.min(14, im.height), s = Math.min(w / im.width, h / im.height);
  ctx.globalAlpha = .5; ctx.drawImage(IMG.shadow, Math.round(x - 5 - cam.x), Math.round(y - 3 - cam.y), 10, 5); ctx.globalAlpha = 1; ctx.drawImage(im, Math.round(x - im.width * s / 2 - cam.x), Math.round(y + z - im.height * s - 2 + (z ? 0 : b) - cam.y), Math.round(im.width * s), Math.round(im.height * s)); }
function drawGI() { const v = (x, y) => Math.abs(x - P.x) < VWp && Math.abs(y - P.y) < VHp; for (const g of GI) if (v(g.x, g.y)) drawGIone(g.k, g.x, g.y, g.z, NOW);
  for (const [, g] of GD) if (v(g.x, g.y) && !!INTR === g.x < (IOX + 400) * TS) drawGIone(g.k, g.x, g.y, 0, NOW); }
// 공유 바닥 아이템 (DB: drops/<id>)
const DROP_TTL = 40 * MIN;
function parseDrop(id, v) { v = v || {}; if (v.k === 'pack') { if (typeof v.x !== 'number' || typeof v.y !== 'number' || !v.c || typeof v.c !== 'object') return null; const c = {}; for (const k in v.c) if (IT[k] && k !== 'pack') c[k] = clamp(v.c[k] | 0, 1, 99999); return { id, k: 'pack', n: 1, t: +v.t || Date.now(), x: v.x, y: v.y, by: String(v.by || '').slice(0, 16), at: +v.at || 0, c }; } if (!IT[v.k] || typeof v.x !== 'number' || typeof v.y !== 'number') return null; return { id, k: v.k, n: clamp(v.n | 0, 1, 99999), t: +v.t || Date.now(), x: v.x, y: v.y, by: String(v.by || '').slice(0, 16), at: +v.at || 0 }; }
function initDrops() { if (!DB) return; DB.collection('drops').onSnapshot(sn => { for (const ch of sn.docChanges()) { if (ch.type === 'removed') { GD.delete(ch.doc.id); continue; } const g = parseDrop(ch.doc.id, ch.doc.data()); if (!g) continue;
    if (Date.now() - g.at > (g.k === 'pack' ? PACK_TTL : DROP_TTL) || (!isRes(g.k) && itQ(g) <= 0)) { GD.delete(g.id); if (!sn.metadata.fromCache) DB.doc('drops/' + g.id).delete().catch(() => {}); continue; } GD.set(g.id, g); } }, () => {}); }
function dropShared(k, n, t) { const id = MYID + '_' + Date.now().toString(36) + (gdSeq++); const [gx, gy] = gdSpot(), g = { id, k, n, t, x: gx, y: gy, by: MYID, at: Date.now() };
  GD.set(id, g); if (DB) DB.doc('drops/' + id).set({ k, n, t, x: g.x, y: g.y, by: MYID, at: g.at }).catch(() => {}); sfx('move', .3, .8); }
async function pickShared(g) { if (g.busy) return; g.busy = 1; if (g.k !== 'pack' && P.inv.length >= MAXSLOT && !isRes(g.k)) { toast("Your bag is full"); g.busy = 0; return; }
  if (DB) { try { const sn = await DB.doc('drops/' + g.id).get(); if (!sn.exists) { GD.delete(g.id); toast("Someone picked it up first!"); return; } await DB.doc('drops/' + g.id).delete(); } catch (e) { g.busy = 0; toast((e && e.keep) || "Couldn't pick it up"); return; } }
  GD.delete(g.id); if (g.k === 'pack') { const mine = P.pack && P.pack.id === g.id; let kinds = 0; for (const k in g.c) { kinds++; if (!bagAdd(k, g.c[k])) dropLocal(k, g.c[k], P.x, P.y); } if (mine) P.pack = null;
    num(P.x, P.y - 26, mine ? "Backpack recovered!" : `Looted backpack +${kinds} kinds`, '#ffe08a', true); sfx('bonus', .4); log(mine ? `Recovered your backpack (${kinds} kinds)` : `Looted someone's dropped backpack! (${kinds} kinds)`, 'k'); save(); if (!$('invw').classList.contains('hidden')) openInv(true); return; }
  bagAdd(g.k, g.n, g.t); num(P.x, P.y - 26, `+${g.n} ${IT[g.k].n}`, '#ffe08a'); sfx('coin', .35, 1.3); if (g.by && g.by !== MYID) log(`Picked up ${g.n} ${IT[g.k].n} someone dropped`, 'k'); save(); if (!$('invw').classList.contains('hidden')) openInv(true); }
function dropFromBag(sel, n) { let k, t; if (sel.res) { k = sel.k; n = Math.min(n, P.res[k] || 0); if (n <= 0) return; P.res[k] -= n; t = Date.now(); }
  else { const e = P.inv.find(x => x === sel.e); if (!e) return; k = e.k; t = e.t; n = Math.min(n, e.n); e.n -= n; if (!e.n) P.inv.splice(P.inv.indexOf(e), 1); if (P.eq && e.u === P.eq && !e.n) { P.eq = 0; buildBar(); } }
  dropShared(k, n, t); hint('drop'); toast(`Dropped ${n} ${IT[k].n} on the ground · anyone can pick it up`); save(); openInv(true); }

// ───── 가방 창 ─────
let invSel = null;
function invSlots() { const out = []; for (const k of RESK) if ((P.res[k] || 0) > 0) out.push({ k, res: 1, n: P.res[k] });
  const ord = k => IT[k].deg ? 0 : IT[k].ammo ? 1 : IT[k].food ? 2 : 3; for (const e of [...P.inv].sort((a, b) => ord(a.k) - ord(b.k) || a.k.localeCompare(b.k) || a.t - b.t)) out.push({ k: e.k, e, n: e.n }); return out; }
function openInv(keep) { const box = $('invl'), det = $('invd'); box.textContent = ''; det.textContent = ''; invClean(); hint('fresh');
  const sl = invSlots(); if (keep && invSel) invSel = sl.find(s => (invSel.e ? s.e === invSel.e : s.res && s.k === invSel.k)) || null; else if (!keep) invSel = null;
  $('invg').textContent = `Slots ${P.inv.length}/${MAXSLOT} (+ materials) · food, water and herbs spoil and vanish; swords and guns rust, weaken and break · dropped items can be picked up by others`;
  for (const s of sl) { const d = IT[s.k], b = document.createElement('button'); b.type = 'button'; b.className = 'islot' + (invSel === s ? ' sel' : '') + (s.e && s.e.u && s.e.u === P.eq ? ' eq' : ''); b.title = d.n;
    b.append(icoImg('assets/' + d.ic + '.png', '')); const n = document.createElement('span'); n.className = 'n'; n.textContent = s.n > 1 || s.res ? s.n : ''; b.appendChild(n);
    if (s.e && d.life) { const q = itQ(s.e), fr = document.createElement('span'); fr.className = 'fr'; const i = document.createElement('i'); const age = Date.now() - s.e.t; i.style.width = (age < d.life ? 100 : q * 100) + '%'; i.style.background = age < d.life ? '#7dd34a' : q > .5 ? '#e8c23a' : '#e8483a'; fr.appendChild(i); b.appendChild(fr); }
    b.addEventListener('click', () => { invSel = s; sfx('move', .2); openInv(true); }); box.appendChild(b); }
  if (!sl.length) { const d = document.createElement('div'); d.textContent = "Your bag is empty"; box.appendChild(d); }
  if (invSel) { const s = invSel, d = IT[s.k], row = document.createElement('div'); row.className = 'row'; row.append(icoImg('assets/' + d.ic + '.png', 'rico'));
    const t = document.createElement('div'); t.textContent = `${d.n} ×${s.n}`; const sm = document.createElement('small'); sm.textContent = [d.d, s.e ? freshTxt(s.e) : "Doesn't spoil", d.pow ? `Attack ×${(d.pow * (s.e ? .4 + .6 * itQ(s.e) : 1)).toFixed(2)}` : ''].filter(Boolean).join(' · '); t.appendChild(sm); if (USE[s.k]) { const u2 = document.createElement('small'); u2.className = 'how'; u2.style.color = '#7a3a10'; u2.textContent = "Used for · " + USE[s.k]; t.appendChild(u2); } if (GET[s.k]) { const g2 = document.createElement('small'); g2.className = 'how'; g2.textContent = "How to get · " + GET[s.k]; t.appendChild(g2); } row.appendChild(t);
    const btn = (l, fn, red) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (red ? ' red' : ''); b.textContent = l; b.addEventListener('click', fn); row.appendChild(b); };
    if (d.food || d.heal || d.use) btn(d.use || (d.band ? "Apply bandage" : d.food && d.food[1] && !d.food[0] ? "Drink" : "Eat"), () => { consume(s.k); openInv(true); }); if (s.k === 'grass') btn("Make bandage (3 grass)", () => { craftBand(); openInv(true); });
    if (d.pow) btn(s.e.u === P.eq ? "Unequip" : "Equip", () => { P.eq = s.e.u === P.eq ? 0 : s.e.u; buildBar(); sfx(P.eq ? 'slash2' : 'move', .35); toast(P.eq ? `Equipped ${d.n}!${d.gun ? ` (${bag(d.gun)} ${IT[d.gun].n})` : ''}` : "You put away your weapon"); sendFx('eq'); save(); openInv(true); });
    btn("Drop 1", () => dropFromBag(s, 1), true); if (s.n > 1) btn(s.res ? `Drop ${Math.min(10, s.n)}` : "Drop all", () => dropFromBag(s, s.res ? 10 : s.n), true); det.appendChild(row); }
  $('invw').classList.remove('hidden'); }
function consume(k) { const d = IT[k]; if (!bag(k)) return; if (window.__logA) window.__logA('eat', d.n); if (d.use) { useItem3(k); return; } if (d.food) { const [h, t] = d.food; if (h && !t && P.hun >= 98 && !(k === 'herb' && P.sick > 0)) { toast("You're full"); return; } if (t && !h && P.thr >= 98) { toast("You're not thirsty"); return; } }
  const r = bagTake(k, 1), q = r.q; if (d.food) { P.hun = Math.min(100, P.hun + d.food[0] * q); P.thr = Math.min(100, P.thr + d.food[1] * q); }
  if (d.heal) heal(d.heal * q); let msg = `${d.n} ${d.food && d.food[1] && !d.food[0] ? "Gulp" : "Yum"}${q < 1 ? ` (spoiled, ${Math.round(q * 100)}% effect)` : ''}`;
  { const ch = d.raw ? .4 : d.dirty ? .3 : q < .5 ? .5 : q < .85 && d.food ? .15 : 0; if (Math.random() < ch) { getSick(d.raw ? 50 : d.dirty ? 40 : 60); msg += " · Upset stomach! (eat herbs to cure it)"; } }
  if ((k === 'herb' || IT[k].cure) && P.sick > 0) { P.sick = 0; msg += " · Your stomach feels better"; } if (d.band) { const b = P.bleed > 0; P.bleed = 0; msg = b ? "Bandaged · the bleeding stopped" : "Bandaged"; } if (k === 'meal' || k === 'meat' || IT[k].warm) { P.warmT = NOW + 150; P.tmp = Math.min(100, (P.tmp || 0) + 12); msg += " · You feel warm"; }
  toast(msg); sfx('heal', .35, d.food && d.food[1] ? 1.5 : 1.2); num(P.x, P.y - 24, d.food && d.food[1] && !d.food[0] ? "Hydration ↑" : "Fullness ↑", d.food && d.food[1] && !d.food[0] ? '#7ac8ff' : '#ffb766'); save(); }

// ───── 제련 (원석 → 주괴) · 제작 (주괴 → 칼·총) ─────
const SMELT = ['cu', 'fe', 'ag', 'au', 'mi'];
const RECIPES = [['c_sword', { fe: 3, w: 2 }, 1], ['c_axe', { fe: 3, w: 3 }, 1], ['c_katana', { fe: 4, ag: 1 }, 1], ['c_big', { fe: 6, ag: 2, au: 1 }, 1],
  ['c_bow', { w: 6, cu: 1 }, 1], ['arrow', { w: 2, s: 1 }, 10], ['c_pistol', { fe: 4, cu: 3, w: 2 }, 1], ['c_rifle', { fe: 7, cu: 3, w: 4, ag: 1 }, 1], ['c_smg', { fe: 8, ag: 3, au: 1 }, 1], ['bullet', { cu: 1, s: 2 }, 12],
  ['c_bow2', { w: 8, fe: 2, ag: 1 }, 1], ['c_revolver', { fe: 5, cu: 3, ag: 2, w: 2 }, 1], ['c_shotgun', { fe: 8, cu: 4, w: 5 }, 1], ['c_sniper', { fe: 10, cu: 3, ag: 3, au: 2, w: 4 }, 1], ['c_auto', { fe: 10, ag: 4, au: 2, mi: 1 }, 1]];
let craftMode = 'forge';
function smeltOre(id, max) { const o = 'o_' + id, n = Math.min(max, Math.floor((P.res[o] || 0) / 2), P.res.w || 0); if (!n) { toast(`Needs 2 ${IT[o].n} + 1 wood`); sfx('cancel', .3); return; }
  P.res[o] -= n * 2; P.res.w -= n; const smul = myVT() === 'smith' ? 2 : 1; P.res[id] += n * smul; P.st.smelt = (P.st.smelt || 0) + n; sfx('fire', .5, .8); shake(1); fx('flam', P.x + rnd(-6, 6), P.y - 14, { scale: .7 }); burst('spark', P.x, P.y - 10, 6, { up0: 60, up1: 120 });
  num(P.x, P.y - 24, `${IT[id].n} +${n * smul}`, '#ffe08a'); toast(`Smelted ${n * 2} ${IT[o].n} into ${n * smul} ${IT[id].n} (${n} wood as fuel)${smul > 1 ? " · smithing village 2x" : ''}`); save(); openCraft(craftMode); }
function canCraft(c) { for (const k in c) if ((P.res[k] || 0) < c[k]) return false; return true; }
function craft(r) { const [k, c, n] = r; if (!canCraft(c)) { toast("Not enough materials"); sfx('cancel', .3); return; } if (IT[k].deg && P.inv.length >= MAXSLOT) { toast("Your bag is full"); return; }
  for (const x in c) P.res[x] -= c[x]; bagAdd(k, n); if (IT[k].gun) P.st.gun = (P.st.gun || 0) + 1; P.st.craft = (P.st.craft || 0) + 1;
  sfx('impact', .5, 1.2); later(.15, () => sfx('impact', .45, 1.5)); later(.3, () => sfx('levelup', .35, 1.3)); burst('spark', P.x, P.y - 10, 10, { up0: 60, up1: 140 }); fx('circle', P.x, P.y - 8, { scale: 1.2 });
  banner(`${IT[k].n} crafted!`, IT[k].deg ? "Equip it from your bag (I) · it rusts if left too long" : `${n} · put in your bag`); save(); openCraft(craftMode); }
function openCraft(mode) { craftMode = mode; const box = $('craftl'); box.textContent = ''; const full = mode !== 'mini';
  $('crafth').textContent = full ? "Furnace · Anvil (smelt & craft)" : "Mini Furnace (smelt)"; $('craftg').textContent = `Ore can't be used directly. Smelt it into ingots first, then ${full ? "Craft swords and guns at the anvil" : "Craft swords and guns at a smithy (smithing village · Hwanjang blacksmith)"} · wood ${P.res.w} · stone ${P.res.s}`;
  const h = document.createElement('b'); h.className = 'sub'; h.textContent = "Smelt: 2 ore + 1 wood → 1 ingot"; box.appendChild(h);
  for (const id of SMELT) { const o = 'o_' + id, row = document.createElement('div'); row.className = 'row'; row.append(icoImg('assets/' + IT[o].ic + '.png', 'rico'), icoImg('assets/' + IT[id].ic + '.png', 'rico'));
    const t = document.createElement('div'); t.textContent = `${IT[o].n} → ${IT[id].n}`; const sm = document.createElement('small'); sm.textContent = `Ore ${P.res[o] || 0} · ingots ${P.res[id] || 0}`; t.appendChild(sm); row.appendChild(t);
    for (const [l, m] of [["Smelt 1", 1], ["Smelt 10", 10]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + ((P.res[o] || 0) < 2 ? ' off' : ''); b.textContent = l; b.addEventListener('click', () => smeltOre(id, m)); row.appendChild(b); } box.appendChild(row); }
  const h2 = document.createElement('b'); h2.className = 'sub'; h2.textContent = full ? "Craft: make swords, bows and guns from ingots" : "Crafting is done at a smithy (smithing village · Hwanjang blacksmith)"; box.appendChild(h2);
  for (const r of RECIPES) { const [k, c, n] = r, d = IT[k], row = document.createElement('div'); row.className = 'row'; if (!full) row.classList.add('locked'); row.append(icoImg('assets/' + d.ic + '.png', 'rico'));
    const t = document.createElement('div'); t.textContent = `${d.n}${n > 1 ? ` ×${n}` : ''}`; const sm = document.createElement('small'); sm.textContent = `${d.d}${d.pow ? ` · attack ×${d.pow}` : ''}`; t.appendChild(sm);
    const cs = document.createElement('span'); cs.className = 'cost'; cs.style.justifyContent = 'flex-start'; for (const x in c) { const s = document.createElement('span'); s.append(icoImg('assets/' + IT[x].ic + '.png', 'ci'), document.createTextNode(`${c[x]}`)); if ((P.res[x] || 0) < c[x]) s.className = 'lack'; cs.appendChild(s); } t.appendChild(cs); { const lk = Object.keys(c).filter(x => (P.res[x] || 0) < c[x]); if (lk.length) { const h = document.createElement('small'); h.className = 'how'; h.textContent = "How to get missing materials · " + lk.map(getTxt).join(' / '); t.appendChild(h); } } row.appendChild(t);
    if (full) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (canCraft(c) ? '' : ' off'); b.textContent = "Craft"; b.addEventListener('click', () => craft(r)); row.appendChild(b); } box.appendChild(row); }
  $('craftw').classList.remove('hidden'); }

// ───── 원거리 무기 (활·총) ─────
function fireGun() { const d = eqD(); if (!d || !d.gun) return false; if (P.dead || NOW < (P.cds.atk || 0) || NOW < P.moveLock) return true;
  const cost = d.cost || 1; if (bag(d.gun) < cost) { if (NOW > (P.cds.noammo || 0)) { P.cds.noammo = NOW + 1.5; toast(`No ${IT[d.gun].n} · make one at a smithy`); sfx('cancel', .3); } return true; }
  let best = null, bd = 160; for (const m of mobs) { if (!hostile(m)) continue; const dd = Math.hypot(m.x - P.x, m.y - P.y); if (dd < bd) { bd = dd; best = m; } } if (best && !moveVec() && NOW - (P.aimT || -9) > .05) P.dir = dirOf(best.x - P.x, best.y - P.y);
  bagTake(d.gun, cost); P.cds.atk = NOW + d.cd; P.combat = NOW; P.gunKick = NOW + .1; gunShot(PC, d, eqQ()); sendFx('gun'); return true; }
function gunShot(c, d, q) { const [dx, dy] = DV[c.e.dir]; const n = d.pellets || 1; for (let i = 0; i < n; i++) proj(c, d.proj, d.spd, d.pow * q, { pierce: !!d.pierce, life: d.range || .8, spread: (i - (n - 1) / 2) * (d.spread || 0) });
  if (d.bang) { fx('sparkp', c.e.x + dx * 14, c.e.y - 8 + dy * 8, { fps: 40 }); fx('smoke', c.e.x + dx * 16, c.e.y - 8 + dy * 8, { scale: .35, add: false, alpha: .6 }); sfx('impact', .45, 2.1); sfx('launch', .3, .7); if (!c.remote) shake(1); } else sfx('launch', .35, 1.3); }
function drawGun(name, x, y, dir, kick) { const im = IMG['w_' + name]; if (!im) return; const [dx, dy] = DV[dir]; ctx.save(); ctx.translate(Math.round(x + dx * 5 - cam.x), Math.round(y - 7 + dy * 3 - cam.y));
  if (dir === 2) ctx.scale(-1, 1); else if (dir === 0) ctx.rotate(Math.PI / 2); else if (dir === 1) ctx.rotate(-Math.PI / 2);
  if (name === 'Bow' || name === 'Bow2') ctx.rotate(Math.PI / 2); ctx.drawImage(im, Math.round(-3 - kick * 3), Math.round(-im.height / 2)); ctx.restore(); }

// ───── 동물: 야생 · 길들이기 · 타기 · 같이 싸우기 ─────
const AN = {
  horse: { n: "Horse", im: 'Horse', side: 'Horse_s', ride: 2, food: ['grain', 'grass'], spd: 46, hp: 2, tame: 3, pass: 1 },
  horseb: { n: "Black Horse", im: 'HorseB', side: 'HorseB_s', ride: 2.2, food: ['grain', 'grass'], spd: 52, hp: 2.3, tame: 4, pass: 1 },
  donkey: { n: "Donkey", im: 'Donkey', side: 'Donkey_s', ride: 1.6, food: ['grass', 'grain'], spd: 36, hp: 2.2, tame: 2, pass: 1 },
  cow: { n: "Cow", im: 'Cow', side: 'Cow_s', food: ['grass', 'grain'], spd: 24, hp: 2.6, tame: 2, pass: 1, milk: 1, meat: 3 },
  pig: { n: "Pig", im: 'Pig', food: ['grain'], spd: 30, hp: 1.6, tame: 2, pass: 1, meat: 3 },
  chicken: { n: "Chicken", im: 'Chicken', food: ['seed', 'grain'], spd: 34, hp: .6, tame: 1, pass: 1, meat: 1 },
  dog: { n: "Wild Dog", im: 'Dog', food: ['meat', 'rawmeat'], spd: 54, hp: 1.2, tame: 2, atk: .9, neu: 1, meat: 1 },
  boar: { n: "Boar", im: 'Boar', food: ['grain', 'rawmeat'], spd: 48, hp: 2.2, tame: 3, atk: 1.2, ride: 1.7, neu: 1, meat: 3 },
  monkey: { n: "Monkey", im: 'Monkey', food: ['grain'], spd: 52, hp: 1, tame: 2, atk: .7, pass: 1 },
  hyena: { n: "Hyena", im: 'Hyena', food: ['rawmeat', 'meat'], spd: 54, hp: 1.5, tame: 3, atk: 1.1, meat: 1 },
  lion: { n: "Lion", im: 'Lion', side: 'Lion_s', food: ['meat', 'rawmeat'], spd: 50, hp: 3.6, tame: 4, atk: 2, ride: 2.1, weak: 1, meat: 2 },
  croc: { n: "Crocodile", ms: 'Croc', food: ['fish', 'rawmeat'], spd: 40, hp: 3, tame: 3, atk: 1.4, ride: 1.5, swim: 1, neu: 1, weak: 1, meat: 2 },
  eagle: { n: "Eagle", ms: 'Eagle', food: ['fish', 'rawmeat'], spd: 64, hp: 1.4, tame: 3, atk: 1.2, fly: 1, ride: 1.6, neu: 1, meat: 1 },
  parrot: { n: "Parrot", im: 'Parrot', food: ['seed', 'grain'], spd: 46, hp: .6, tame: 2, pass: 1, meat: 1 },
  fish: { n: "Fish", im: 'Fish', food: ['seed'], spd: 40, hp: .5, tame: 1, pass: 1, swim: 1, aqua: 1, still: 1, notame: 1, drop: 'fish', meat: 1 }, // 물가에서 J로 잡아요
  frog: { n: "Frog", im: 'Frog', food: ['seed'], spd: 36, hp: .6, tame: 1, pass: 1, swim: 1, meat: 1 },
};
for (const k in AN) { const a = AN[k]; if (a.ms) { a.im = a.ms; IMGS['m_' + a.ms] = 'm/' + a.ms; IMGS['anf_' + k] = 'm/' + a.ms + '_f'; } else { IMGS['an_' + a.im] = 'an/' + a.im; IMGS['anf_' + k] = 'an/' + a.im + '_f'; } if (a.side) IMGS['an_' + a.side] = 'an/' + a.side;
  MT['A_' + k] = { n: (a.pass ? '' : "Wild ") + a.n, s: 'a', sp: k, spd: a.spd, r: k === 'lion' || k === 'cow' ? 8 : 6, h: k === 'lion' ? 18 : 13, hpM: a.hp, passive: !!a.pass, neutral: !!a.neu, fly: !!a.fly, swim: !!a.swim, aqua: !!a.aqua }; }
IMGS.qarrow = 'ui/qarrow'; IMGS.emoH = 'ui/emote27'; IMGS.emoB = 'ui/emote26';
function animalSpawn(tx, ty, r1, inCoreZ, dv, m, B) { let pool;
  if (inCoreZ) pool = dv < 40 ? ['chicken', 'chicken', 'pig', 'cow', 'horse', 'dog', 'parrot'] : ['horse', 'cow', 'donkey', 'pig', 'boar', 'monkey', 'dog', 'parrot'];
  else if (B < -.28) pool = ['hyena', 'dog', 'boar', 'hyena', 'eagle']; else if (m > .05) pool = ['boar', 'monkey', 'dog', 'pig', 'boar', 'horseb', 'parrot', 'eagle'];
  else pool = dv > 140 ? ['lion', 'hyena', 'horseb', 'horse', 'donkey', 'cow', 'lion'] : ['horse', 'donkey', 'cow', 'chicken', 'pig', 'horse', 'hyena'];
  return 'A_' + pickH(pool, r1); }
function drawAnimalAt(sp, x, y, dir, moving, walk, hf, flash, alpha = 1, rider) { const a = AN[sp]; if (!a) return;
  if (a.ms) { const fr = moving ? Math.floor(walk * 7) % 4 : a.fly ? Math.floor(NOW * 6) % 4 : 0; drawMon(a.ms, x, y, dir, fr, flash, a.big || (a.fly ? 1.1 : 1.3), alpha, a.fly ? 12 : 0); return { fw: 20, fh: 20, X: x - 10, Y: y - 20 }; } const useSide = a.side && dir !== 0, im = IMG['an_' + (useSide ? a.side : a.im)]; if (!im) return;
  const rate = rider ? 10 : 8, fw = im.width / 2, fh = im.height, fr = a.still ? 0 : a.fly ? Math.floor(NOW * 6) % 2 : moving ? Math.floor(walk * rate) % 2 : 0, flip = (useSide || !a.side) ? hf < 0 : false;
  const hop = moving && !a.still && !a.fly ? Math.round(Math.abs(Math.sin(walk * Math.PI * rate)) * (rider ? 2 : 1.5)) : 0; /* 걸음마다 살짝 튀어요 */
  ctx.globalAlpha = alpha * .5; ctx.drawImage(IMG.shadow, Math.round(x - fw * .45 - cam.x), Math.round(y - 4 - cam.y), Math.round(fw * .9), 7); ctx.globalAlpha = alpha;
  const X = Math.round(x - fw / 2 - cam.x), Y = Math.round(y - fh + 1 - cam.y - (a.fly ? 12 : 0)) - hop + anPad(im, fw, fh); if (a.aqua) ctx.globalAlpha = alpha * .8;
  const dr = () => { if (flip) { ctx.save(); ctx.translate(X + fw, Y); ctx.scale(-1, 1); ctx.drawImage(im, fr * fw, 0, fw, fh, 0, 0, fw, fh); ctx.restore(); } else ctx.drawImage(im, fr * fw, 0, fw, fh, X, Y, fw, fh); };
  dr(); if (flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .7; dr(); ctx.globalCompositeOperation = 'source-over'; } ctx.globalAlpha = 1; return { fw, fh, X, Y, hop }; }
// 말 탄 사람: 사람 → 말 순서로 그려서 다리가 말 몸통에 가려지게 (앉은 모습)
function drawRider(e, sp, chName, moving, walk, hf, flash, alpha) { const a = AN[sp]; if (!a) return;
  if (a.ms) { drawAnimalAt(sp, e.x, e.y, e.dir, moving, walk, hf, flash, alpha, true); const im0 = IMG['c_' + chName], bob = moving ? Math.round(Math.abs(Math.sin(walk * Math.PI * 7)) * 2) : 0; if (im0) { ctx.globalAlpha = alpha; ctx.drawImage(im0, e.dir * 16, 0, 16, 16, Math.round(e.x - 8 - cam.x), Math.round(e.y - 24 - (a.fly ? 12 : 0) - bob - cam.y), 16, 16); ctx.globalAlpha = 1; } return; } const side = !!a.side, sideDir = hf < 0 ? 2 : 3;
  const front = e.dir === 0 && side, bob = moving ? Math.round(Math.abs(Math.sin(walk * Math.PI * 10)) * 2) : 0, lift = sp === 'lion' ? 9 : sp === 'boar' ? 6 : 8;
  const cdir = front || e.dir === 0 ? 0 : e.dir === 1 ? 1 : sideDir, im = IMG['c_' + chName];
  // 위로 달릴 때: 옆모습 대신 정면 말 위에 등 돌린 사람 (머리를 사람이 가려서 멀어지는 모습)
  if (e.dir === 1 && side) { const hm = IMG['an_' + a.im]; if (hm) { const fw = hm.width / 2, fh = hm.height, cut = Math.round(fh * .55), fr = moving ? Math.floor(walk * 10) % 2 : 0, X = Math.round(e.x - fw / 2 - cam.x), Y = Math.round(e.y - fh + 1 - cam.y) - bob;
      ctx.globalAlpha = alpha * .5; ctx.drawImage(IMG.shadow, Math.round(e.x - fw * .45 - cam.x), Math.round(e.y - 4 - cam.y), Math.round(fw * .9), 7); ctx.globalAlpha = alpha; ctx.drawImage(hm, fr * fw, cut, fw, fh - cut, X, Y + cut, fw, fh - cut); } // 말 머리는 빼고 몸통·다리만 (뒷모습처럼)
    if (im) { ctx.globalAlpha = alpha; ctx.drawImage(im, 16, 0, 16, 16, Math.round(e.x - 8 - cam.x), Math.round(e.y - 15 - Math.round(lift * .6) - bob - cam.y), 16, 16); } ctx.globalAlpha = 1; return; }
  if (im) { ctx.globalAlpha = alpha; ctx.drawImage(im, cdir * 16, 0, 16, 16, Math.round(e.x - 8 - cam.x), Math.round(e.y - 15 - lift - (front ? 4 : 0) - bob - cam.y), 16, 16); ctx.globalAlpha = 1; }
  drawAnimalAt(sp, e.x, e.y, front ? 0 : 2, moving, walk, hf, flash, alpha, true); }

function drawMobAnimal(m) { const fl = m.flash > NOW, alpha = m.dead ? Math.max(0, 1 - (NOW - m.deadAt) / .6) : 1, fd = m.fdir == null ? m.dir : m.fdir; if (fd === 2) m.hf = -1; else if (fd === 3) m.hf = 1;
  drawAnimalAt(m.t.sp, m.x, m.y, fd, m.moving, m.walk, m.hf || 1, fl, alpha); if (m.emoH && NOW < m.emoH.t) { const im = IMG[m.emoH.k], b = 0; if (im) ctx.drawImage(im, Math.round(m.x - 7 - cam.x), Math.round(m.y - m.h - 18 + b - cam.y)); } }
// 길들이기
const MAXPET = 3;
function tameMob(m) { if (m.dead) return; const a = AN[m.t.sp]; if (P.pets.length >= MAXPET) { toast(`You can take up to ${MAXPET} animals with you (release one to make room)`); return; }
  if (a.weak && m.hp > m.mhp * .35) { tameHelp(m, `${a.n} is too fierce! Hit it first to get its HP under 35%, then feed it.`); sfx('alert', .3); return; }
  const f = a.food.find(k => bag(k) > 0); if (!f) { tameHelp(m, `No food! You need ${a.food.map(k => IT[k].n).join(" or ")} in your bag.`); sfx('cancel', .3); return; }
  bagTake(f, 1); m.tp = (m.tp || 0) + 1; m.aggro = false; m.flee = 0; m.stun = NOW + 1.2; m.dir = dirOf(P.x - m.x, P.y - m.y); m.emoH = { k: 'emoH', t: NOW + 1.3 }; sfx('voice2', .35, 1.4);
  if (m.tp < a.tame) { num(m.x, m.y - m.h - 6, `${IT[f].n} munch! ♥ ${m.tp}/${a.tame}`, '#ff9ab0'); return; }
  m.dead = true; m.deadAt = NOW - .55; m.sp.respawn = NOW + 90; const pet = { u: ++uidSeq, sp: m.t.sp, x: m.x, y: m.y, hun: 80, thr: 80, zero: 0, stay: 0, dir: 0, walk: 0, moving: false, hf: 1, cd: 0, atk: 0, nm: a.n };
  P.pets.push(pet); P.st.tame = (P.st.tame || 0) + 1; burst('spark', m.x, m.y - 8, 12); fx('circle', m.x, m.y - 6, { scale: 1.4 }); sfx('bonus', .5);
  P.st['tame_' + m.t.sp] = (P.st['tame_' + m.t.sp] || 0) + 1; dexAdd('a', m.t.sp); window.__logA && window.__logA('tame', a.n); banner(`Tamed ${a.n}!`, `${a.ride ? "Ride with V · " : ''}${a.atk ? "Fights with you · " : ''}${a.milk ? "Milk with F · " : ''}Keep it fed and watered`); save(); }
function tameHelp(m, why) { const a = AN[m.t.sp], done = m.tp || 0;
  const txt = `${why}

How to tame: press F in front of the ${a.n} to feed it ${a.tame} times and it becomes your friend (now ♥${done}/${a.tame})${a.weak ? " · for fierce animals, get their HP under 35% first" : ''}

How to get food
` + a.food.map(k => `· ${getTxt(k)} (${bag(k)} in bag)`).join('\n') + `

Once friends: ${[a.ride ? `Ride it (V, speed ×${a.ride})` : '', a.atk ? "Fights with you" : '', a.milk ? "Milk it" : '', "Needs food and water"].filter(Boolean).join(' · ')}`;
  showDlg({ x: P.x, y: P.y, free: true }, `Tame ${a.n}`, IMG['anf_' + m.t.sp], txt, [["Got it", closeDlg]]); }
function petFood(p, kind) { const a = AN[p.sp]; if (kind === 'water') { if (!bag('water')) { toast("No water · Fetch some from water or a well"); return; } const r = bagTake('water', 1); p.thr = Math.min(100, p.thr + 60 * r.q); fx('water', p.x, p.y - 8, { scale: .5 }); sfx('magic', .3, 1.6); toast(`Gave water to ${p.nm}`); }
  else { const f = a.food.find(k => bag(k) > 0); if (!f) { toast(`No food: ${a.food.map(k => IT[k].n).join(" or ")}`); return; } const r = bagTake(f, 1); p.hun = Math.min(100, p.hun + 50 * r.q); sfx('heal', .3, 1.4); toast(`Gave ${IT[f].n} to ${p.nm}`); }
  p.emoH = { k: 'emoH', t: NOW + 1.2 }; save(); }
function openPetDlg(p) { const a = AN[p.sp], st = p.hun < 1 || p.thr < 1 ? `
Starving and weak! It'll leave if not fed within ${Math.ceil((300 - p.zero) / 60)} min` : p.hun < 25 || p.thr < 25 ? "\nIt's hungry or thirsty" : "\nIt looks happy";
  const opts = [["Feed & water", () => { if (p.hun < 95) petFood(p, 'food'); if (p.thr < 95) petFood(p, 'water'); if (p.hun >= 95 && p.thr >= 95) toast(`${p.nm} is full and not thirsty`); openPetDlg(p); }]];
  if (a.ride) opts.push([P.ride === p ? "Dismount" : "Ride", () => { closeDlg(); toggleRide(p); }]);
  if (a.milk) opts.push(["Milk it", () => { if (NOW < (p.milkT || 0)) { toast(`Milk isn't ready yet (${Math.ceil(p.milkT - NOW)}s)`); return; } if (p.hun < 40) { toast("Too hungry to give milk. Feed it first!"); return; } p.milkT = NOW + 120; p.hun -= 15; bagAdd('milk', 2); sfx('heal', .35, 1.6); toast("Got 2 bottles of milk"); openPetDlg(p); }]);
  opts.push([p.stay ? "Follow me!" : "Wait here", () => { p.stay = p.stay ? 0 : 1; toast(p.stay ? `${p.nm} waits here` : `${p.nm} follows you`); closeDlg(); save(); }]);
  opts.push(["More ▾", () => showDlg(p, `${p.nm} · More`, IMG['anf_' + p.sp], `How to get food
${a.food.map(k => '· ' + getTxt(k)).join('\n')}
· ${getTxt('water')}

Leave it by water and it'll drink by itself.`, [
    ["Release", () => { showDlg(p, `${p.nm}`, IMG['anf_' + p.sp], "Really return it to the wild?", [["Release", () => { if (P.ride === p) toggleRide(p); P.pets.splice(P.pets.indexOf(p), 1); fx('smoke', p.x, p.y - 6, { add: false }); closeDlg(); toast(`Released ${p.nm}`); save(); }], ["No", () => openPetDlg(p)]]); }],
    ["Back", () => openPetDlg(p)]])]);
  showDlg(p, `${p.nm}${P.ride === p ? " (riding)" : ''}`, IMG['anf_' + p.sp], `[${a.n}] Fullness ${Math.round(p.hun)} · Hydration ${Math.round(p.thr)}${a.atk ? " · fights" : ''}${a.ride ? ` · mount (speed ×${a.ride})` : ''}
Food: ${a.food.map(k => `${bag(k)} ${IT[k].n}`).join(' · ')} · Water ${bag('water')}${st}`, opts); }
function toggleRide(p) { if (P.ride) { const r = P.ride; P.ride = null; r.x = P.x + 10; r.y = P.y + 2; if (blocked(r.x, r.y)) { r.x = P.x; } P.x -= 6; sfx('jump', .3); toast(`Dismounted ${r.nm}`); sendFx('ride'); return; }
  if (!p) { let bd = 30; for (const q of P.pets) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (AN[q.sp].ride && d < bd) { bd = d; p = q; } } if (!p) { toast("No rideable animal nearby"); return; } }
  P.rv = [0, 0]; if (!AN[p.sp].ride) { toast("This animal can't be ridden"); return; } if (INTR) { toast("Can't ride indoors"); return; } if (p.hun < 5 || p.thr < 5) { toast(`${p.nm} is too tired. Food and water first!`); return; }
  P.ride = p; p.stay = 0; P.x = p.x; P.y = p.y; P.st.ride = (P.st.ride || 0) + 1; sfx('jump', .4, .8); later(.1, () => sfx('voice2', .3, .6)); toast(AN[p.sp].fly ? `Riding ${p.nm} into the sky! Fly over trees, rivers and seas (can't cross buildings or walls · V to dismount)` : `Riding ${p.nm}! (V to dismount)`); sendFx('ride'); }
function updPets(dt) { if (!P.trail) P.trail = []; if (P._trI !== INTR) { P._trI = INTR; P.trail = []; } if ((!INTR || INTR.cave) && (!P.trail.length || Math.hypot(P.x - P.trail[P.trail.length - 1][0], P.y - P.trail[P.trail.length - 1][1]) > 4)) { P.trail.push([P.x, P.y]); if (P.trail.length > 80) P.trail.shift(); }
  let fi = 0; for (let i = P.pets.length - 1; i >= 0; i--) { const p = P.pets[i], a = AN[p.sp], riding = P.ride === p;
    const k = riding && P.moving ? 1.6 : 1; p.hun = Math.max(0, p.hun - dt / 15 * k); p.thr = Math.max(0, p.thr - dt / 11 * k);
    if (p.hun <= 0 || p.thr <= 0) { p.zero += dt; if (p.zero > 300) { if (riding) P.ride = null; P.pets.splice(i, 1); banner(`${p.nm} left…`, "Hungry and thirsty, it went back to the wild"); sfx('cancel', .5); save(); continue; } } else p.zero = 0;
    if (riding) { p.x = P.x; p.y = P.y; p.dir = P.dir; if (P.dir === 2) p.hf = -1; else if (P.dir === 3) p.hf = 1; p.moving = P.moving; if (p.moving) p.walk += dt; continue; }
    if (INTR && !INTR.cave) continue; p.moving = false; const weak = p.hun < 15 || p.thr < 15;
    if (p.thr < 90) { const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS); let w = false; for (let dy = -1; dy <= 1 && !w; dy++) for (let dx = -1; dx <= 1; dx++) { const c = TCH.get(K2((tx + dx) >> 5, (ty + dy) >> 5)); if (c && c.wm[li(tx + dx, ty + dy)]) { w = true; break; } }
      if (w) { p.thr = Math.min(100, p.thr + 10 * dt); if (Math.random() < dt * .8) fx('water', p.x + rnd(-4, 4), p.y - 4, { scale: .35 }); } }
    let tg = null; if (a.atk && !weak && !p.stay) { let bd = 120; for (const m of mobs) { if (!hostile(m)) continue; const d = Math.hypot(m.x - p.x, m.y - p.y); if (d < bd && Math.hypot(m.x - P.x, m.y - P.y) < 180) { bd = d; tg = m; } } }
    if (NOW < p.atk) continue; const sp = a.spd * (weak ? .6 : 1.5);
    if (tg) { const d = Math.hypot(tg.x - p.x, tg.y - p.y); p.dir = dirOf(tg.x - p.x, tg.y - p.y); if (d > 12 + tg.r) { p.moving = moveEnt(p, (tg.x - p.x) / d * sp * 1.2 * dt, (tg.y - p.y) / d * sp * 1.2 * dt); }
      else if (NOW > p.cd) { p.cd = NOW + .8; p.atk = NOW + .25; later(.12, () => { if (tg.dead) return; fx('claw', tg.x, tg.y - 8, { fps: 22 }); damageMob(tg, Math.round((6 + P.lv * 3.2) * a.atk * rnd(.9, 1.1)), false, p.x, p.y, 1); }); } }
    else if (!p.stay) { fi++; const tr = P.trail, ti = tr.length - 1 - fi * 5, tp = ti >= 0 ? tr[ti] : [P.x, P.y], tx = tp[0], ty = tp[1], d = Math.hypot(tx - p.x, ty - p.y), dP = Math.hypot(P.x - p.x, P.y - p.y);
      if (dP > 260) { p.x = P.x - 10; p.y = P.y + 4; p.vx = p.vy = 0; } else { const want = dP < 14 + fi * 6 || d < 3 ? 0 : Math.min(sp * (d > 70 ? 1.8 : 1.15), d * 5), dvx = d > .01 ? (tx - p.x) / d * want : 0, dvy = d > .01 ? (ty - p.y) / d * want : 0, k = Math.min(1, dt * 7);
        p.vx = (p.vx || 0) + (dvx - (p.vx || 0)) * k; p.vy = (p.vy || 0) + (dvy - (p.vy || 0)) * k; const spd = Math.hypot(p.vx, p.vy); if (spd > 4) { moveEnt(p, p.vx * dt, p.vy * dt); p.moving = true; p.dir = dirOf(p.vx, p.vy); } } }
    else if (Math.random() < dt * .3) { p.wx = p.x + rnd(-12, 12); p.wy = p.y + rnd(-8, 8); }
    if (p.dir === 2) p.hf = -1; else if (p.dir === 3) p.hf = 1; if (p.moving) p.walk += dt; } }
function drawPet(p) { const fd = mobFace(p), hf = fd === 2 ? -1 : fd === 3 ? 1 : (p.hfS || p.hf); p.hfS = hf; drawAnimalAt(p.sp, p.x, p.y, fd, p.moving, p.walk, hf, false, 1); if (p.emoH && NOW < p.emoH.t) { const im = IMG[p.emoH.k]; if (im) ctx.drawImage(im, Math.round(p.x - 7 - cam.x), Math.round(p.y - 30 - cam.y)); }
  else if ((p.hun < 15 || p.thr < 15) && Math.floor(NOW * 2) % 2) { const im = IMG.emoB; if (im) ctx.drawImage(im, Math.round(p.x - 7 - cam.x), Math.round(p.y - 30 - cam.y)); } }
function updPetHUD() { const box = $('petp'); if (!P.pets.length) { box.classList.add('hidden'); return; } box.classList.remove('hidden'); const sig = P.pets.map(p => p.u).join();
  if (box.dataset.s !== sig) { box.dataset.s = sig; box.textContent = ''; for (const p of P.pets) { const r = document.createElement('div'); r.className = 'pet'; const im = icoImg('assets/' + (AN[p.sp].ms ? 'm/' : 'an/') + AN[p.sp].im + '_f.png', 'pf'); const t = document.createElement('div'); t.className = 'pn2'; const b = document.createElement('b'); t.appendChild(b);
      for (const c of ['ph', 'pt']) { const g = document.createElement('div'); g.className = 'gb ' + c; g.append(document.createElement('i'), document.createElement('em')); t.appendChild(g); } r.append(im, t); box.appendChild(r); } }
  [...box.children].forEach((r, i) => { const p = P.pets[i]; if (!p) return; r.querySelector('b').textContent = `${p.nm}${P.ride === p ? " · riding" : p.stay ? " · waiting" : ''}`; const g = r.querySelectorAll('.gb');
    g[0].firstChild.style.width = p.hun + '%'; g[0].lastChild.textContent = `Food ${Math.ceil(p.hun)}`; g[1].firstChild.style.width = p.thr + '%'; g[1].lastChild.textContent = `Water ${Math.ceil(p.thr)}`; r.classList.toggle('warn', p.hun < 15 || p.thr < 15); }); }

// ───── 농사: 씨 뿌리기 → 물 주기 → 자라기 → 수확(땅에 떨어진 곡식 줍기) → 밥 짓기 ─────
const WETMS = 150000;
function cropObj(k) { let c = P.crop[k]; if (c == null) return null; if (typeof c === 'number') { c = P.crop[k] = { g: Math.max(0, Date.now() - c), lu: Date.now(), w: 0 }; } return c; }
function cropTick(c, now, fu = 0) { const dt = Math.max(0, now - c.lu), wet = clamp(c.w - c.lu, 0, dt), g0 = wet + (dt - wet) * .25, lit = dt > 0 ? clamp(fu - c.lu, 0, dt) / dt : 0; c.g += g0 * (1 + .6 * lit); c.lu = now; }
function cropStage(b) { const c = cropObj(pkey(b)); if (!c) return -1; let fu = 0; for (const f of myFires()) if (Math.hypot(f.tx - b.tx, f.ty - b.ty) < 8) fu = Math.max(fu, f.fu || 0); cropTick(c, Date.now(), fu); const r = c.g / GROW; return r >= 1 ? 3 : r >= .55 ? 2 : r >= .2 ? 1 : 0; }
const isWet = b => { const c = cropObj(pkey(b)); return !!(c && c.w > Date.now()); };
function farmNear(b) { const mine = P.builds.filter(p => p.k === 'plot' && Math.abs(p.tx - b.tx) <= 4 && Math.abs(p.ty - b.ty) <= 4); let pl = 0, hv = 0, wt = 0, noSeed = 0, wl = 0; const now = Date.now();
  for (const p of mine) { const k = pkey(p), st = cropStage(p), px = (p.tx + .5) * TS, py = (p.ty + .8) * TS;
    if (st < 0) { if (bag('seed')) { bagTake('seed', 1); P.crop[k] = { g: 0, lu: now, w: 0 }; pl++; burst('grass', px, py, 2, { up0: 20, up1: 50, sp1: 20 }); } else noSeed++; continue; }
    if (st === 3) { delete P.crop[k]; hv++; dropLocal('grain', (2 + (Math.random() < .3 ? 1 : 0)) * (myVT() === 'farm' ? 2 : 1), px, py); dropLocal('seed', 1 + (Math.random() < .5 ? 1 : 0), px, py); if (Math.random() < .3) dropLocal('grass', 1, px, py); burst('grass', px, py - 4, 4, { up0: 50, up1: 100 }); continue; }
    const c = cropObj(k); if (c.w <= now) { if (wl <= 0) { if (bag('water')) { bagTake('water', 1); wl = bag('g_can') ? 8 : 4; } } if (wl > 0) { wl--; c.w = now + WETMS; wt++; later(wt * .05, () => fx('water', px, py - 6, { scale: .45, fps: 22 })); } } }
  if (hv) { P.st.farm += hv; const g = hv * 3; P.gold += g; num(P.x, P.y - 30, `Harvested ${hv} tiles! +${g}G`, '#ffe08a', true); sfx('bonus', .4); }
  if (pl) toast(`Planted ${pl} seeds · water them to grow 4x faster`); if (wt) { toast(`Watered ${wt} farm tiles (used ${Math.ceil(wt / 4)} water) · stays moist for 2m30s`); sfx('magic', .3, 1.7); }
  if (noSeed && !pl && !hv && !wt) toast("No seeds · get them from the farmer grandma in Hwanjang Village or from harvests");
  else if (!pl && !hv && !wt) { const left = Math.min(...mine.filter(p => cropStage(p) >= 0 && cropStage(p) < 3).map(p => { const c = cropObj(pkey(p)); return (GROW - c.g) / (c.w > Date.now() ? 1 : .25); })); toast(isFinite(left) ? `Still growing · about ${fmtMin(left)} left${bag('water') ? '' : " (grows faster with water)"}` : "Nothing to do on this farm"); }
  save(); }
// 환장리 시범 농장 (농부 할매가 돌보는 밭)
const FARM = { x0: 72 + OX, y0: 47 + OY, w: 7, h: 3 };
function farmDemoStage(i) { const t = (NOW * .25 + i * 3.7) % 16; return t < 3 ? 0 : t < 7 ? 1 : t < 11 ? 2 : 3; }
const FARMER = { id: 'farmer', n: "Farmer Grandma Potato", ch: 'OldMan3', x: (FARM.x0 + 3) * TS + 8, y: (FARM.y0 + FARM.h + 1) * TS + 8, dir: 1, act: 'farm', walk: 0, moving: false, gx: null, wait: 0 };
function updFarmer(dt) { const f = FARMER; if (Math.abs(f.x - P.x) > 600) return; f.moving = false; if (dlgOpen === f) { f.dir = dirOf(P.x - f.x, P.y - f.y); return; } if (NOW < f.wait) return;
  if (f.gx == null) { const i = Math.floor(Math.random() * FARM.w), j = Math.floor(Math.random() * FARM.h); f.gx = (FARM.x0 + i) * TS + 8; f.gy = (FARM.y0 + FARM.h) * TS + 6 + (j === 0 ? 0 : 0); f.ti = i; return; }
  const dx = f.gx - f.x, dy = f.gy - f.y, d = Math.hypot(dx, dy); if (d < 3) { f.gx = null; f.dir = 1; f.wait = NOW + rnd(2, 4); const px = (FARM.x0 + f.ti) * TS + 8, py = (FARM.y0 + 1) * TS + 8;
      if (Math.random() < .6) { fx('water', px, py, { scale: .45 }); sfx('magic', .15, 1.8); } else burst('grass', px, py + 4, 3, { up0: 30, up1: 70 }); return; }
  f.dir = dirOf(dx, dy); f.x += dx / d * 22 * dt; f.y += dy / d * 22 * dt; f.moving = true; f.walk += dt; }
function openFarmerDlg() { const left = Math.ceil(((P.farmGift || 0) + 10 * MIN - Date.now()) / 1000);
  showDlg(FARMER, FARMER.n, IMG['f_' + FARMER.ch], "Oh, you're here. This is how you farm.\n① B Build → drag to lay farm plots  ② F to plant seeds  ③ water them (F) to grow 4x faster  ④ when ripe, F to cut and pick up the grain\n⑤ 2 grain makes a bowl of rice at a campfire or oven. Harvests give seeds back, so keep it going and you're self-sufficient. Horses and cows love grain and fodder too.", [
    [left > 0 ? `Get seeds (in ${fmtMin(left * 1000)})` : "Get seeds, water & farm plots", () => { if (Date.now() < (P.farmGift || 0) + 10 * MIN) { toast("Come back a bit later"); return; } P.farmGift = Date.now(); bagAdd('seed', 8); bagAdd('water', 5); bagAdd('grain', 4); const np = P.builds.filter(b => b.k === 'plot').length + kitN('plot'); if (np < 6) P.kit.plot = kitN('plot') + (6 - np); sfx('accept', .4); toast(np < 6 ? `Got 8 seeds · 5 water · 4 grain · ${6 - np} farm plots → B → Farm Plot → 「Place」 to lay them` : "Got 8 seeds · 5 water · 4 grain (bag I)"); hint('farm'); closeDlg(); save(); }],
    ["Sell 10 grain (+40G)", () => { if (bag('grain') < 10) { toast("You need 10 grain"); return; } bagTake('grain', 10); P.gold += 40; sfx('coin', .4); toast("Grain sold +40G"); }], ["Thanks", closeDlg]]); }
function drawFarmDemo() { const vx0 = cam.x - 32, vx1 = cam.x + VWp + 32, vy0 = cam.y - 48, vy1 = cam.y + VHp + 32; if ((FARM.x0 + FARM.w) * TS < vx0 || FARM.x0 * TS > vx1 || (FARM.y0 + FARM.h) * TS < vy0 || FARM.y0 * TS > vy1) return [];
  const L = []; for (let j = 0; j < FARM.h; j++) for (let i = 0; i < FARM.w; i++) { const idx = j * FARM.w + i; L.push([-1e9 + (FARM.y0 + j + 1) * TS, 0, { demo: 1, tx: FARM.x0 + i, ty: FARM.y0 + j, st: farmDemoStage(idx), wet: (idx * 7) % 5 < 3 }]); } return L; }
function drawCropAt(tx, ty, st, wet, alpha = 1) { const X = tx * TS - cam.x, Y = ty * TS - cam.y; if (alpha !== 1) ctx.globalAlpha = alpha;
  if (wet) { ctx.globalAlpha = .8 * alpha; ctx.drawImage(IMG.F, 12 * TS, 15 * TS, TS, TS, X, Y, TS, TS); ctx.globalAlpha = alpha; }
  if (st === 0) { const im = IMG.ic_seed; if (im) { ctx.drawImage(im, X + 2, Y + 6); ctx.drawImage(im, X + 7, Y + 3); } }
  else if (st === 1) ctx.drawImage(IMG.N, 2 * TS, 11 * TS, TS, TS, X, Y + 1, TS, TS);
  else if (st === 2) ctx.drawImage(IMG.N, 9 * TS, 10 * TS, TS, TS, X, Y - 1, TS, TS);
  else if (st === 3) ctx.drawImage(IMG.EL, 12 * TS, 4 * TS, TS, 2 * TS, X, Y - TS + 2, TS, 2 * TS);
  ctx.globalAlpha = 1; }

// ───── 광산 갱도 (지하 동굴 — 들어가서 광맥을 캐요) ─────
Object.assign(OB, { ore_cu: ['N', 5, 14, 1, 1, 1, 0, 0], ore_cu2: ['N', 7, 14, 2, 2, 1, 0, 1], ore_fe: ['N', 4, 15, 1, 1, 1, 0, 0], ore_fe2: ['N', 9, 14, 2, 2, 1, 0, 1], ore_ag: ['N', 5, 16, 1, 1, 1, 0, 0], ore_ag2: ['N', 7, 16, 2, 2, 1, 0, 1],
  ore_au: ['N', 4, 17, 1, 1, 1, 0, 0], ore_au2: ['N', 9, 16, 2, 2, 1, 0, 1], ore_mi: ['N', 1, 14, 1, 1, 1, 0, 0], ore_gem: ['N', 2, 14, 1, 1, 1, 0, 0], ore_st: ['N', 6, 14, 1, 1, 1, 0, 0], ore_st2: ['N', 6, 15, 1, 1, 1, 0, 0],
  c_skull: ['RD', 2, 3, 1, 1, 1, 0, 0], c_rock: ['RD', 4, 3, 1, 1, 1, 0, 0], c_peb: ['RD', 0, 3, 1, 1, 0, 0, 0], c_peb2: ['RD', 0, 5, 1, 1, 0, 0, 0], c_board: ['RD', 1, 4, 1, 1, 1, 0, 0], c_hole: ['RD', 3, 7, 3, 3, 1, 0, 2] });
const ORESP = [['cu', 'ore_cu', 'ore_cu2'], ['fe', 'ore_fe', 'ore_fe2'], ['ag', 'ore_ag', 'ore_ag2'], ['au', 'ore_au', 'ore_au2'], ['mi', 'ore_mi', 'ore_mi']];
const CAVEF = msTiles(11, 14, 16, 15);
const oreTop = (tx, ty) => { const d = Math.hypot(tx - VX, ty - VY), need = [0, 60, 150, 280, 450]; let top = 0; for (let i = 0; i < 5; i++) if (d >= need[i]) top = i; return top; };
// 무한 갱도: 층마다 고정 시드(모든 플레이어가 같은 지형·광맥), 깊을수록 좋은 광석 + 센 몬스터
function ih(a, b, c) { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
const caveSeed = (tx, ty, dp) => (Math.imul(tx | 0, 73856093) ^ Math.imul(ty | 0, 19349663) ^ Math.imul(dp | 0, 83492791)) | 0;
const caveTier = (b, dp) => Math.min(4, Math.max(b.pub ? 1 : 0, oreTop(b.tx, b.ty)) + Math.floor((dp - 1) / 3));
const caveNodes = dp => Math.min(80, 34 + dp * 3);
function oreKind(seed, i, tier, dp) { const r = ih(seed, i, 1), hb = Math.floor(dp / 4);
  if (r < .22) return { ore: 's', hp: 3 + hb, big: ih(seed, i, 2) < .5 };
  if (tier >= 2 && r < .29) return { ore: ih(seed, i, 3) < .6 ? 'gem' : 'o_mi', hp: 5 + hb, big: false, rare: 1 };
  const ti = Math.min(4, ih(seed, i, 4) < .55 ? tier : Math.floor(ih(seed, i, 5) * (tier + 1))), big = ih(seed, i, 6) < .28 + Math.min(.3, dp * .01);
  return { ore: 'o_' + ORESP[ti][0], ti, hp: (big ? 6 : 3) + hb, big }; }
// 오프라인일 때만 쓰는 전리품 공식 (온라인이면 서버가 똑같은 공식으로 정해서 보내줘요)
function oreLoot(o, dp) { const R = Math.random; if (o.ore === 's') { const out = [['s', 2 + Math.floor(R() * 3)]]; if (dp >= 2 && R() < .3) out.push(['ice', 1 + Math.floor(dp / 10)]); return out; }
  const out = [[o.ore, Math.min(12, (o.big ? 2 : 1) + Math.floor(R() * 2) + (dp >= 3 ? 1 : 0) + Math.floor(dp / 6))]]; if (R() < .5) out.push(['s', 1]); if (R() < Math.min(.25, .04 + dp * .006)) out.push(['gem', 1]); return out; }
const CAVE_MOBS = dp => dp <= 2 ? ['Mole', 'Slime2', 'Mole', 'Eye'] : dp <= 5 ? ['Mole', 'Eye', 'Skull', 'Spirit'] : dp <= 9 ? ['Skull', 'Eye', 'Spirit', 'SkeletonDemon', 'Skeleton'] : ['SkeletonDemon', 'Cyclope', 'NinjaDark', 'Spirit', 'Skull'];
function makeCave(b, dp = 1) { const W = Math.min(110, 72 + dp * 2), H = Math.min(80, 52 + dp), seed = caveSeed(b.tx, b.ty, dp); let ri = 0; const R = () => hash2(seed, ri++, 777), dx = Math.floor(W / 2) - 1;
  const g = new Uint8Array(W * H), at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 1 : g[y * W + x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[y * W + x] = x < 2 || y < 2 || x >= W - 2 || y >= H - 2 ? 1 : R() < .44 ? 1 : 0;
  const clear = (cx, cy, r) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r - 1; x <= cx + r + 2; x++) if (x > 1 && y > 1 && x < W - 2 && y < H - 2) g[y * W + x] = 0; };
  clear(dx, H - 6, 3);
  for (let it = 0; it < 5; it++) { const s = g.slice(); for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && (s[(y + j) * W + x + i])) n++; g[y * W + x] = n >= 5 ? 1 : n <= 3 ? 0 : s[y * W + x]; } clear(dx, H - 6, 2); }
  for (let y = H - 4; y < H; y++) { g[y * W + dx] = 0; g[y * W + dx + 1] = 0; }
  // 넓은 갱도: 입구에서 위쪽으로 굽이치는 큰 통로를 파서 동굴 조각들을 이어줘요
  { let cx = dx, cy = H - 6; for (let k = 0; k < 6; k++) { const nx = 6 + Math.floor(R() * (W - 12)), ny = 4 + Math.floor(R() * (H - 14)); const st = Math.max(Math.abs(nx - cx), Math.abs(ny - cy)) || 1;
    for (let t = 0; t <= st; t++) { const x = Math.round(cx + (nx - cx) * t / st), y = Math.round(cy + (ny - cy) * t / st); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 2; i++) if (x + i > 1 && y + j > 2 && x + i < W - 2 && y + j < H - 2) g[(y + j) * W + x + i] = 0; } cx = nx; cy = ny; } }
  const flood = () => { const seen = new Uint8Array(W * H), q = [(H - 1) * W + dx]; seen[q[0]] = 1; for (let i = 0; i < q.length; i++) { const c = q[i], x = c % W, y = (c / W) | 0; for (const [a, bb] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + bb; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const n = ny * W + nx; if (!seen[n] && !g[n]) { seen[n] = 1; q.push(n); } } } for (let i = 0; i < W * H; i++) if (!g[i] && !seen[i]) g[i] = 1; };
  flood();
  for (let it = 0; it < 12; it++) { let ch = false; for (let x = 2; x < W - 2; x++) { let y = 0; while (y < H) { if (!g[y * W + x]) { y++; continue; } const s0 = y; while (y < H && g[y * W + x]) y++; if (s0 > 0 && y < H && y - s0 < 3) { for (let k = s0; k < y; k++) if (k >= 2) g[k * W + x] = 0; ch = true; } } } if (!ch) break; }
  for (let x = 0; x < W; x++) { g[x] = 1; g[W + x] = 1; g[2 * W + x] = 1; } flood();
  // 더 깊은 갱도 입구 자리: 들어온 곳에서 가장 먼 곳에 7×7 광장을 파요 (입구는 광장 위쪽 한가운데)
  let hx = dx, hy = 9; { const dist = new Int32Array(W * H).fill(-1), q = [(H - 2) * W + dx]; dist[q[0]] = 0; let best = -1;
    for (let i = 0; i < q.length; i++) { const c = q[i], x = c % W, y = (c / W) | 0; if (y >= 8 && y <= H - 12 && x >= 5 && x <= W - 6 && dist[c] > best) { best = dist[c]; hx = x; hy = y; }
      for (const [a, bb] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + bb, n = ny * W + nx; if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1 || g[n] || dist[n] >= 0) continue; dist[n] = dist[c] + 1; q.push(n); } }
    for (let y = hy - 4; y <= hy + 2; y++) for (let x = hx - 3; x <= hx + 3; x++) g[y * W + x] = 0; }
  // 바닥 그림 + 벽(절벽 면 3칸)
  const cv2 = document.createElement('canvas'); cv2.width = W * TS; cv2.height = H * TS; const gc = cv2.getContext('2d'); gc.imageSmoothingEnabled = false;
  const V = new Uint8Array((W + 1) * (H + 1)); for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) V[y * (W + 1) + x] = fbm(x * .18 + seed % 97, y * .18, 404) > .12 ? 1 : 0;
  const tile = (im, sx, sy, x, y) => gc.drawImage(im, sx * TS, sy * TS, TS, TS, x * TS, y * TS, TS, TS);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (at(x, y)) continue; const h = hash2(x, y, seed); tile(IMG.F, h < .1 ? 12 + Math.floor(h * 40) : 11, 19, x, y);
    const m = V[y * (W + 1) + x] * 8 + V[y * (W + 1) + x + 1] * 4 + V[(y + 1) * (W + 1) + x] * 2 + V[(y + 1) * (W + 1) + x + 1]; if (m) { const t = CAVEF[m]; tile(IMG.F, t[0], t[1], x, y); } }
  const faceRow = (x, y) => !at(x, y) ? -1 : !at(x, y + 1) ? 7 : at(x, y + 1) && !at(x, y + 2) ? 6 : at(x, y + 1) && at(x, y + 2) && !at(x, y + 3) ? 5 : -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = faceRow(x, y); if (r < 0) continue; const L = faceRow(x - 1, y) === r, Rr = faceRow(x + 1, y) === r;
    if (L && Rr) tile(IMG.RL, 5, r, x, y); else if (Rr) tile(IMG.RL, 4, r, x, y); else if (L) tile(IMG.RL, 6, r, x, y); else { gc.drawImage(IMG.RL, 4 * TS, r * TS, 8, TS, x * TS, y * TS, 8, TS); gc.drawImage(IMG.RL, 6 * TS + 8, r * TS, 8, TS, x * TS + 8, y * TS, 8, TS); } }
  if (IMG.RD) { const sx = 5 * TS, sy = 3 * TS, y0 = (H - 1) * TS; gc.drawImage(IMG.RD, sx, sy, 4, TS, dx * TS, y0, 4, TS); gc.drawImage(IMG.RD, sx + 4, sy, 8, TS, dx * TS + 4, y0, 24, TS); gc.drawImage(IMG.RD, sx + 12, sy, 4, TS, dx * TS + 28, y0, 4, TS); }
  // 광맥·장식·등불
  const objs = [], chests = [], occ = new Uint8Array(W * H), top = caveTier(b, dp);
  const free = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (at(i, j) || occ[j * W + i] || (Math.abs(i - dx - .5) < 3 && j > H - 9)) return false; return true; };
  const put = (k, x, y, ex) => { const d = OB[k]; if (!free(x, y, d[3], d[4])) return null; for (let j = y; j < y + d[4]; j++) for (let i = x; i < x + d[3]; i++) occ[j * W + i] = 1; const o = mkObj(k, IOX + x, y, ex); o.forced = false; objs.push(o);
    for (let j = y + d[4] - d[5]; j < y + d[4]; j++) for (let i = x + d[6]; i <= x + d[7]; i++) g[j * W + i] = 2; return o; };
  const wallAdj = (x, y) => at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
  // 광장 위쪽 가운데에 입구 + 양옆 등불, 광장은 비워둬요 (광맥·장식이 길을 막지 않게)
  const hole = put('c_hole', hx - 1, hy - 4, { hole: 1 }); put('lantern', hx - 3, hy - 4); put('lantern', hx + 3, hy - 4);
  for (let y = hy - 4; y <= hy + 2; y++) for (let x = hx - 3; x <= hx + 3; x++) occ[y * W + x] = 1;
  const N = caveNodes(dp); for (let i = 0; i < N; i++) { const kd = oreKind(seed, i, top, dp), k = kd.ore === 's' ? (kd.big ? 'ore_st2' : 'ore_st') : kd.rare ? (kd.ore === 'gem' ? 'ore_gem' : 'ore_mi') : ORESP[kd.ti][kd.big ? 2 : 1];
    for (let tries = 0; tries < 40; tries++) { const x = 2 + Math.floor(R() * (W - 4)), y = 2 + Math.floor(R() * (H - 4)); if (!free(x, y, OB[k][3], OB[k][4]) || (!wallAdj(x, y) && R() < .7)) continue; if (put(k, x, y, { ore: kd.ore, hp: kd.hp, big: kd.big, oi: i })) break; } }
  for (let i = 0; i < 40; i++) { const x = 2 + Math.floor(R() * (W - 4)), y = 2 + Math.floor(R() * (H - 4)); put(['c_peb', 'c_peb2', 'c_peb', 'c_skull', 'c_rock', 'c_board'][Math.floor(R() * 6)], x, y); }
  let lan = 0; for (let tries = 0; tries < 600 && lan < 14; tries++) { const x = 2 + Math.floor(R() * (W - 4)), y = 3 + Math.floor(R() * (H - 5)); if (at(x, y - 2) && !at(x, y - 1) && free(x, y - 1, 1, 2)) { put('lantern', x, y - 1); lan++; } }
  // 층마다 결정적으로 한 상자, 접근 가능한 가장자리 구석에 배치
  const corners = [[3, 3], [W - 4, 3], [3, H - 4], [W - 4, H - 4]], shift = Math.floor(R() * 4), chestDist = Math.hypot(b.tx - VX, b.ty - VY) + dp * 12;
  for (let step = 0; step <= 10 && !chests.length; step++) for (let j = 0; j < 4 && !chests.length; j++) { const ci = (j + shift) % 4, left = ci % 2 === 0, topSide = ci < 2, x = corners[ci][0] + (left ? step : -step), y = corners[ci][1] + (topSide ? step : -step);
    if (!free(x, y, 1, 1) || Math.hypot(x - dx, y - (H - 3)) < 12 || Math.hypot(x - hx, y - hy) < 9) continue;
    const roll = R(), tier = dp >= 9 ? 2 : dp >= 4 ? 1 : chestDist >= 50 && roll < .36 ? 2 : chestDist >= 28 && roll < .65 ? 1 : 0;
    chests.push({ x: (IOX + x) * TS + 8, y: y * TS + 14, d: chestDist, tier, open: 0 }); occ[y * W + x] = 1; g[y * W + x] = 2; }
  // 갱도 몬스터 (깊을수록 레벨·정예 확률·마릿수 ↑, 10층마다 보스)
  const spawns = [], lv = clamp(Math.round(6 + Math.hypot(b.tx - VX, b.ty - VY) / 6), b.pub ? 4 : 6, 199) + (dp - 1) * 4, types = CAVE_MOBS(dp), elite = Math.min(.45, dp * .03);
  for (let tries = 0; tries < 500 && spawns.length < Math.min(22, 7 + dp); tries++) { const x = 3 + Math.floor(R() * (W - 6)), y = 3 + Math.floor(R() * (H - 12)); if (!free(x, y, 1, 1)) continue; spawns.push({ type: types[Math.floor(R() * types.length)], x: (IOX + x) * TS + 8, y: y * TS + 8, lv: lv + Math.floor(R() * 3), elite: R() < elite, mob: null, respawn: 0 }); }
  if (dp % 10 === 0 && hole) spawns.push({ type: 'Boss', boss: true, x: (hole.tx + 1.5) * TS, y: (hole.ty + 6) * TS, lv: lv + 5, mob: null, respawn: 0 });
  if (b.own) { put('cart', dx + 3, H - 6, { cart: 1 }) || put('cart', dx - 4, H - 6, { cart: 1 }); }
  const grid = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) grid[i] = g[i] ? 1 : 0;
  return { b, f: 'mine', W, H, grid, objs, chests, cv: cv2, dx, cave: true, spawns, top, dp, hole, mine: false }; }
function clearCave() { for (let i = mobs.length - 1; i >= 0; i--) if (mobs[i].x < (IOX + 400) * TS) mobs.splice(i, 1); for (let i = GI.length - 1; i >= 0; i--) if (GI[i].x < (IOX + 400) * TS) { const g = GI.splice(i, 1)[0]; pickedUp(g.k, g.n, g.t); } }
function enterCave(b, dp = 1, up) { if (isBty(MYID)) { toast("Bounty targets can't hide in caves!"); sfx('cancel', .4); return; } window.__logA && window.__logA('cave', `Cave floor ${dp}`); if (P.ride) toggleRide(); const prev = INTR && INTR.cave ? INTR : null; if (prev) clearCave();
  const cave = makeCave(b, dp); cave.back = prev ? prev.back : doorOf(b); cave.key = b.tx + ',' + b.ty; cave.skey = cave.key + ',' + dp; cave.tb = ownerOf(b); INTR = cave;
  if (up && cave.hole) { P.x = (cave.hole.tx + 1.5) * TS; P.y = (cave.hole.ty + 3.8) * TS; } else { P.x = (IOX + cave.dx + 1) * TS; P.y = (cave.H - 3) * TS + 4; }
  P.dir = up ? 0 : 1; cam.x = P.x - VWp / 2; cam.y = P.y - VHp / 2; sfx('move', .4, .7); later(.1, () => sfx('impact', .2, .6)); fx('smoke', P.x, P.y - 6, { scale: .8, add: false });
  if (dp > (P.st.deep || 0)) P.st.deep = dp; later(1.2, () => { hint(dp >= 4 ? 'deep' : 'cave'); hint('oreshare'); }); if (window.__NET) window.__NET.cave(cave.skey, b.pub ? 1 : 0);
  const MN = ["Copper", "Iron", "Silver", "Gold", "Mithril"];
  banner(`${b.pub ? "Hwanjang Old Mine" : "Mine Tunnel"} B${dp}`, `Up to ${MN[cave.top]} · monsters Lv.${cave.spawns.length ? cave.spawns[0].lv : '?'}+ · go deeper through the hole (F)${dp % 10 === 0 ? " · ⚠ boss floor" : ''}`); }
function caveDown() { const r = INTR; if (!r || !r.cave) return; sfx('impact', .4, .5); shake(2); enterCave(r.b, r.dp + 1); }
function caveUp() { const r = INTR; if (!r || !r.cave) return; if (r.dp <= 1) { exitBuilding(); return; } enterCave(r.b, r.dp - 1, true); }
function updCave() { const r = INTR; if (!r || !r.cave) return; for (const sp of r.spawns) { if (sp.mob || NOW < sp.respawn) continue; if (Math.hypot(sp.x - P.x, sp.y - P.y) < 210) spawnMob(sp); } }
function hitOre(o) { if (NOW < (o.hcd || 0) || o.gone) return; o.hcd = NOW + .22; o.shake = NOW + .2; const d = eqD(), pw = (d && d.chop ? 2 : 1) + (bag('g_pick') ? 1 : 0); o.hp -= pw; const ox = (o.tx + o.w / 2) * TS, oy = (o.ty + o.h) * TS - 4;
  burst(o.ore === 's' ? 'rockg' : 'rock', ox, oy - 4, 2, { up0: 40, up1: 90 }); if (o.ore !== 's') burst('spark', ox, oy - 8, 2); sfx('impact', .25, .7 + Math.random() * .2);
  const N = window.__NET; if (N && N.on()) { N.ore(INTR.skey, o.oi, pw); return; } // 서버가 「깨졌다」고 알려줄 때만 부서져요
  if (o.hp > 0) return; breakOre(o, oreLoot(o, INTR.dp), true); }
function breakOre(o, loot, mine) { const r = INTR; if (!r || o.gone) return; o.gone = 1; const i = r.objs.indexOf(o); if (i >= 0) r.objs.splice(i, 1); const [, , , w, h, fr, c0, c1] = o.d, ox = (o.tx + o.w / 2) * TS, oy = (o.ty + o.h) * TS - 4;
  for (let y = o.ty + h - fr; y < o.ty + h; y++) for (let x = o.tx + c0; x <= o.tx + c1; x++) r.grid[y * r.W + (x - IOX)] = 0;
  if (mine === null) return; burst(o.ore === 's' ? 'rockg' : 'rock', ox, oy - 6, 7, { sp1: 80, up1: 140 }); fx('smoke', ox, oy - 6, { scale: .7 + o.w * .2, add: false }); if (!mine) return; shake(1.5); sfx('impact', .45, .6); P.st.rock++;
  for (const [k, n] of loot) { if (!IT[k] || n <= 0) continue; dropLocal(k, n, ox, oy); if (k !== 's') P.st.ore += n; } }
function chopCave(x, y, rr) { const r = INTR; if (!r || !r.cave) return; for (const o of r.objs.slice()) { if (!o.ore) continue; const ox = (o.tx + o.w / 2) * TS, oy = (o.ty + o.h) * TS - 6; if (Math.hypot(ox - x, oy - y) < rr + o.w * 5) hitOre(o); } }
// 서버 → 게임: 광맥 상태
let LOSTB_Q = [];
function applyLost(list, quiet) { let n = 0, flag = false; for (const [k, x, y] of list) { const i = P.builds.findIndex(b => b.k === k && b.tx === x && b.ty === y); if (i < 0) continue; if (isFlagB(k)) flag = true; P.builds.splice(i, 1); n++; }
  if (!n) return; rebuildSets(); setHome(); save(); savePB();
  if (flag && myT() && myT().leader === MYID) log("🚩 Your tribe flag was taken… You can make a new flag in the T (Tribe) window", 'k');
  log(quiet ? `💥 While you were away, ${n} of your buildings were destroyed in a war` : `💥 Your building was destroyed in a war and is gone for good${P.builds.some(baseB) ? '' : " · You have no buildings now, so you'll respawn in Hwanjang Village"}`, 'k'); }
window.__G = { lostB(k, x, y) { if (!started) { LOSTB_Q.push([k, x, y]); return; } applyLost([[k, x, y]]); },
  lostBs(l) { const list = (Array.isArray(l) ? l : []).filter(e => Array.isArray(e)).map(e => [String(e[0]), e[1] | 0, e[2] | 0]); if (!started) { LOSTB_Q.push(...list); return; } applyLost(list, true); },
  ruins(l) { for (const k in l) { const [x, y] = k.split(',').map(Number); if (isFinite(x) && isFinite(y)) RUIN.set(K2(x, y), Date.now() + (+l[k] || 0)); } rebuildSets(); },
  ruin(k, ms, by) { const [x, y] = String(k).split(',').map(Number); if (!isFinite(x) || !isFinite(y) || RUIN.has(K2(x, y))) return; RUIN.set(K2(x, y), Date.now() + (+ms || 600000)); let hit = null, tb = ''; for (const b of P.builds) if (b.tx === x && b.ty === y) { hit = b; tb = P.tribe; } if (!hit) for (const [, w] of WB) for (const b of w.list) if (b.tx === x && b.ty === y) { hit = b; tb = w.tb; }
    rebuildSets(); if (!hit) return; if (Math.hypot((x + hit.w / 2) * TS - P.x, (y + hit.h) * TS - P.y) < 400) boomAt(hit, !isWallB(hit.k)); if (tb && tb === P.tribe && by !== MYID) { banner0(`Our ${bName(hit)} was destroyed!`, "It'll be rebuilt in 10 min · Drive out the invaders!"); sfx('alert', .6); window.__underAttack = NOW + 240; } },
  chat(m) { if (!m || m.id === MYID || typeof m.s !== 'string') return; const t = hasInfo(m.s) ? "(hidden: personal info)" : censor(m.s.slice(0, 80)); chatLine(`${m.room ? "[Room] " : ''}${String(m.tb || "Wanderer").slice(0, 16)} adventurer`, t, m.room ? 'room' : '');
    for (const [, o] of others) if (o.id === m.id) { o.chat = t; o.chatUntil = Date.now() + 7000; } },
  chatno() { toast("You can only send one chat per second"); },
  warst(m) { const mine = (P.tribe && (P.tribe === m.ab || P.tribe === m.bb)) || (INV && INV.T.id === m.bb); if (!mine) return; const a = String(m.a || "Wandering group").slice(0, 16), b = String(m.b || '').slice(0, 16), n = m.need | 0;
    toast(`⚔ ${a} ${m.da | 0}/${n} down · ${b} ${m.db | 0}/${n} down — first to fall ${n} times loses`); },
  warend(m) { if (P.tribe && (P.tribe === m.wb || P.tribe === m.lb)) warMe = 0; const W = String(m.w || "Wandering group").slice(0, 16), L = String(m.l || '').slice(0, 16), meW = (P.tribe && P.tribe === m.wb) || m.wp === MYID, meL = P.tribe && P.tribe === m.lb;
    const why = m.why === 'flag' ? `${L}'s tribe flag was destroyed!` : m.why === 'razed' ? `All of ${L}'s buildings collapsed` : m.why === 'defend' ? `${L} fell 5 times and retreated` : `${L} fell 5 times`;
    const el = $('warban'); if (el) { el.querySelector('b').textContent = `🏆 ${W} wins!`; el.querySelector('span').textContent = why; el.querySelector('small').textContent = !m.wb ? (meL ? "Our tribe lost… Destroyed buildings are gone. Since they didn't attack as a tribe, we kept our land" : meW ? "If you had a tribe, you would have taken their territory! (Attack as a tribe to take land)" : `${W} defeated ${L}`) : meL ? "Our tribe lost… all our land was taken. You'll respawn in Hwanjang Village now. Attack again and win to take it back!" : meW ? `Took all of ${L}'s territory!` : `${W} took all of ${L}'s territory`;
      el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 6500); }
    if (meW) { sfx('bonus', .8); later(.3, () => sfx('levelup', .6)); for (let i = 0; i < 6; i++) later(i * .2, () => fx('pillar', P.x + rnd(-40, 40), P.y - 18 + rnd(-20, 10), { add: false })); P.st.warWin = (P.st.warWin || 0) + 1; if (INV) INV.until = NOW; }
    else if (meL) { sfx('cancel', .7); later(.3, () => sfx('alert', .5, .6)); shake(6); window.__underAttack = 0; } else sfx('alert', .5);
    if (meW || meL) WARUNTIL = 0; log(`🏆 War over: ${W} wins · ${why}`, 'k'); setTimeout(() => { try { rebuildSets(); } catch (e) {} }, 800); save(); },
  war(m) { const mine = !!(INV && INV.T.id === m.bb), victim = m.bb && m.bb === P.tribe; if (P.tribe && (P.tribe === m.ab || P.tribe === m.bb)) warMe = Date.now() + 2 * 3600e3; warAnnounce(String(m.a || "Someone").slice(0, 16), String(m.b || "Some tribe").slice(0, 16), mine, victim);
    if (victim || (P.tribe && P.tribe === m.ab)) log("🚩 If your tribe flag is destroyed, you lose instantly! Protect it", 'k'); if (mine) log("🚩 Destroy the enemy tribe flag to win instantly!", 'k'); },
  oreBroken(skey, i, loot, mine) { const r = INTR; if (!r || !r.cave || r.skey !== skey) return; const o = r.objs.find(x => x.oi === i && x.ore && !x.gone); if (o) breakOre(o, loot || [], !!mine); },
  caveState(skey, broken) { const r = INTR; if (!r || !r.cave || r.skey !== skey) return; const s = new Set(broken); for (const o of r.objs.slice()) if (o.ore && s.has(o.oi)) breakOre(o, [], null); },
  oreFail(skey, i, why) { const r = INTR; if (why) toast(why); if (!r || r.skey !== skey) return; const o = r.objs.find(x => x.oi === i && !x.gone); if (o) o.hp = Math.max(1, o.hp); },
  tradeAsk(m) { onTradeAsk(m); },
  tradeState(m) { onTradeState(m); },
  tradeDone(m) { onTradeDone(m); },
  tradeEnd(m) { onTradeEnd(m); },
  tradeMsg(m) { if (m && m.m) { toast(m.m); sfx(m.bad ? 'cancel' : 'move', .3); } } };
NPCS.push(FARMER);
if (window.__NET && window.__NET.takeRuins) { const l = window.__NET.takeRuins(); if (l) window.__G.ruins(l); }

// ═════ 규칙 · 필터 · 정지 (필수 안내는 건너뛸 수 없어요) ═════
const RULESV = 1, LS_RULES = 'hwanjang2d_rules', LS_BAN = 'hwanjang2d_ban', LS_STRIKE = 'hwanjang2d_strike';
const AFK_WARN = 240, AFK_KICK = 300; // 초
const SCHOOL = { days: [1, 2, 3, 4, 5], from: 9, to: 16 }; // 평일 9시~16시 (한국 시간) 접속 잠금
const BADW = ['시발', '씨발', '씨바', '시바', '쒸발', '씹', 'ㅅㅂ', 'ㅆㅂ', 'ㅅ1ㅂ', '병신', '븅신', '빙신', 'ㅂㅅ', 'ㅄ', '좆', '존나', '졸라', 'ㅈㄴ', '개새', '개색', '개세', '새끼', '섀끼', 'ㅅㄲ', '지랄', 'ㅈㄹ', '닥쳐', '꺼져', '미친', '미쳤냐', 'ㅁㅊ', '엠창', '느금', '니애미', '니미', '애미', '애비', '에미', '애자', '한남', '김치녀', '된장녀', '틀딱', '급식충', '찐따', '장애새', '등신', '호로', '후레', 'ㅗ', 'fuck', 'fck', 'shit', 'bitch', 'asshole', 'dick', 'porn', '섹스', 'sex', '보지', '자지', '야동', '창녀', '걸레', '죽어라', '자살'];
const INFO_RE = [/01[016789][\s.-]?\d{3,4}[\s.-]?\d{4}/, /\d{2,3}[\s.-]\d{3,4}[\s.-]\d{4}/, /(초|중|고)등?학교/, /\d+\s*학년\s*\d+\s*반/, /\d+\s*반\s*\d+\s*번/, /인스타|insta|ig\s*:|페북|facebook|카톡|kakao|오픈채팅|디스코드|discord|틱톡|tiktok|유튜브\s*채널|디엠|\bdm\b/i, /@[a-z0-9_.]{3,}/i, /\d+\s*동\s*\d+\s*호/, /(아파트|빌라|번지|도로명|사는\s*곳|우리\s*집\s*주소|주소는)/, /(실명|본명)\s*(은|는|이|:)/];
const SURN = '김이박최정강조윤장임한오서신권황안송류유전홍고문양손배백허남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용';
const normT = t => String(t || '').toLowerCase().replace(/[\s\d!-/:-@[-`{-~·…“”‘’]/g, '');
const hasBad = t => { const n = normT(t), r = String(t || '').toLowerCase().replace(/\s/g, ''); return BADW.some(w => n.includes(w) || r.includes(w)); };
const hasInfo = t => INFO_RE.some(re => re.test(String(t || '')));
function censor(t) { let s = String(t || ''); for (const w of BADW) { const re = new RegExp(w.split('').map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\d!-/:-@[-`{-~]*'), 'gi'); s = s.replace(re, m => '♡'.repeat(Math.min(4, m.replace(/\s/g, '').length))); } return s; }
function nickProblem(nm) { const s = String(nm || '').trim(); if (!s) return ''; if (hasBad(s)) return "Nicknames with swear words aren't allowed";
  if (hasInfo(s) || /\d{3,}/.test(s)) return "Nicknames with personal info like phone numbers, schools or social media aren't allowed";
  if (new RegExp(`^[${SURN}][가-힣]{1,2}$`).test(s.replace(/\s/g, ''))) return "Nicknames that look like real names aren't allowed (e.g. Kim Cheolsu). Please pick a nickname";
  if (/^(관리자|운영자|admin|gm)/i.test(s)) return "Nicknames that look like staff aren't allowed"; return ''; }
const seoulNow = () => { const d = new Date(Date.now() + 9 * 3600000); return { day: d.getUTCDay(), h: d.getUTCHours() + d.getUTCMinutes() / 60 }; };
// 수업 시간 자동 잠금은 없앴어요. 대신 개발자가 Firebase(config/lock)에서 켜고 끄는 잠금
let LOCK = { on: false, msg: '' }, lockSub = false;
const schoolLock = () => LOCK.on;
window.__G = window.__G || {};
window.__G.setLock = (on, msg) => { LOCK = { on: !!on, msg: String(msg || '').slice(0, 200) }; { const el = document.getElementById('lockscr'); if (el) { el.classList.toggle('hidden', !LOCK.on); const t = LOCK.msg.trim() || 'LOCK'; el.textContent = t; el.classList.toggle('long', t.length > 6); } }; if (!LOCK.on) { const m = $('gatemsg'); if (m && /운영자/.test(m.textContent)) m.classList.add('hidden'); } };
if (window.__LOCK) window.__G.setLock(window.__LOCK.on, window.__LOCK.msg);
function banInfo() { try { const b = JSON.parse(localStorage.getItem(LS_BAN) || 'null'); if (b && b.until > Date.now()) return b; } catch (e) {} return null; }
function banFor(min, why) { const b = { until: Date.now() + min * 60000, why }; try { localStorage.setItem(LS_BAN, JSON.stringify(b)); } catch (e) {} return b; }
function strikes() { try { const a = JSON.parse(localStorage.getItem(LS_STRIKE) || '[]'); return Array.isArray(a) ? a.filter(t => Date.now() - t < 60 * MIN) : []; } catch (e) { return []; } }
let chatMute = 0;
function addStrike(why) { const a = strikes(); a.push(Date.now()); try { localStorage.setItem(LS_STRIKE, JSON.stringify(a)); } catch (e) {} const n = a.length;
  if (n >= 6) { kickOut("Banned 1 hour", `${why} — 6 warnings, so you're banned for 1 hour.`, 60); return; }
  if (n >= 3) { chatMute = Date.now() + 10 * MIN; banner("Chat muted 10 min", `${why} warning ${n} · 6 warnings = ban`); sfx('alert', .5); return; }
  banner(`Warning ${n}/6`, `${why} · 3 = chat mute, 6 = ban`); sfx('alert', .4); }
function chatFilter(t) { if (Date.now() < chatMute) { toast(`You're muted (${fmtMin(chatMute - Date.now())} left)`); return null; }
  if (hasInfo(t)) { toast("Personal info (school, class, phone, social media, address, real name) can't be sent in chat. If your identity leaks, you could be pressured in real life"); addStrike("Tried to share personal info"); return null; }
  if (hasBad(t)) { addStrike("Swearing / bad language"); return censor(t); } return t; }
// AFK · 수업 시간 · 정지 → 접속 종료
let lastAct = 0, afkWarned = false, kicked = false;
const markAct = () => { lastAct = NOW; afkWarned = false; };
addEventListener('keydown', markAct, true); addEventListener('pointerdown', markAct, true);
function kickOut(title, msg, banMin) { if (kicked) return; kicked = true; if (banMin) banFor(banMin, msg); try { save(); savePB(); } catch (e) {} started = false; keys.clear();
  $('kickh').textContent = title; $('kickt').textContent = msg; $('hud').classList.add('hidden'); WINS.forEach(id => $(id).classList.add('hidden')); closeDlg(); $('kickw').classList.remove('hidden'); sfx('cancel', .5); }
let ruleT = 0;
function updRules() { if (!lockSub && DB && window.NSRPG_ARTIFACT) { lockSub = true; try { DB.doc('cfg/lock').onSnapshot(sn => { const v = sn.exists ? sn.data() : {}; window.__G.setLock(v.on, v.msg); }, () => {}); } catch (e) {} } if (!started || NOW < ruleT) return; ruleT = NOW + 1;
  if (schoolLock()) { kickOut("The game is locked right now", LOCK.msg || "The admin locked the game. Come back when it's unlocked!"); return; }
  const idle = NOW - lastAct; if (idle > AFK_KICK) { kickOut("Away (AFK)", "You were disconnected for doing nothing for 5 minutes. AFK is not allowed."); return; }
  if (idle > AFK_WARN && !afkWarned) { afkWarned = true; banner("AFK warning", "You'll be disconnected if you don't move within 1 minute"); sfx('alert', .5); } }
// 필수 안내 (건너뛰기 없음 · 페이지마다 다 읽을 시간 · 마지막에 전부 동의)
const RPAGES = [
  ["Welcome to Nameless Survival RPG", 'ach/Ring', "These rules must be followed before you start. You can't skip them.\n\n① Never reveal personal info\nDon't reveal your real name, school, grade/class, where you live, phone number, social media or face photos, in the game or in real life. If your identity leaks, things that happen in the game could follow you into real life.\nThat's why nicknames are hidden from each other in this game. Personal info in chat is blocked automatically and adds a warning."],
  ["Fights stay in the game", 'ach/Helmet', "② Raiding, looting and teasing are part of the fun. Go for it.\nBut say what you want to say only in game chat! Don't find people in real life or argue in messengers, DMs or group chats.\n\n③ Don't all pile onto one team\nIf everyone joins one tribe, the game stops being fun. Tribes are limited to 6 members.\n\n④ Playing solo is fine\nYou can have plenty of fun gathering resources and building a home without a tribe."],
  ["How to gather resources", 'ach/Harvest', "· Wood: hit a tree (J/click) until it falls and drops logs. Walk close to pick them up automatically\n· Stone/ore: hit rocks, or mine veins inside the 「Hwanjang Old Mine」 northwest of Hwanjang Village\n· Ingots: ore can't be used directly. Smelt it at a mini furnace or smithy (Hwanjang blacksmith) → craft swords, bows, guns\n· Fodder: cut bushes (horse/cow feed)\n· Grain: get seeds from the farmer grandma → plant in farm plots (B Build) → water → harvest\n· Meat: hunt wild animals → grill at a campfire · Water: F at water or a well\n· Food and weapons spoil or rust over time. Check what you've collected in your bag (I)!"],
  ["Things that get you banned", 'ach/Downgrade', "⑤ Don't play when you shouldn't, like during class\nWhen the admin locks the game (maintenance, class time, etc.), you can't connect.\n\n⑥ No cliques · No AFK\nDon't gang up and exclude others. Doing nothing for 5 minutes disconnects you automatically.\n\n⑦ Don't bully weaker players\nBeginners under Lv.5 and people in safe zones (Hwanjang square, inside buildings) can't be attacked. Repeatedly targeting only weak players gets you banned.\n\n⑧ Keep chat clean\nSwearing is hidden automatically and adds a warning. 3 = 10-min chat mute, 6 = 1-hour ban."],
  ["Nickname rules · Promise", 'ach/Scroll', "⑨ Nicknames can't contain real names, swear words, phone numbers or school names. Please pick a nickname.\n\nCheck every promise below to start."],
];
const RCHECK = ["I will never reveal my personal info (real name, school, where I live, contact)", "I'll keep raid and teasing talk in game chat and not take it into real life", "I won't play when I shouldn't, like during class", "I won't form cliques, go AFK, or bully/farm weak players (or I'll be banned)", "I'll keep my chat clean"];
let rPage = 0, rTimer = 0, rDone = null;
function rulesOK() { try { return +localStorage.getItem(LS_RULES) >= RULESV; } catch (e) { return false; } }
function showRules(done) { rDone = done; rPage = 0; $('title').classList.add('hidden'); $('rulew').classList.remove('hidden'); renderRule(); }
function renderRule() { const [h, ic, body] = RPAGES[rPage], last = rPage === RPAGES.length - 1; $('ruleh').textContent = h; $('ruleic').src = `assets/${ic}.png`; $('rulet').textContent = body; $('rulep').textContent = `${rPage + 1} / ${RPAGES.length}`;
  const box = $('rulec'); box.textContent = ''; const btn = $('ruleBtn'); btn.disabled = true; btn.classList.add('off'); clearInterval(rTimer);
  if (last) { const upd = () => { const ok = [...box.querySelectorAll('input')].every(i => i.checked); btn.disabled = !ok; btn.classList.toggle('off', !ok); btn.textContent = ok ? "Promise and start" : "Please check everything"; };
    for (const t of RCHECK) { const l = document.createElement('label'); l.className = 'rchk'; const i = document.createElement('input'); i.type = 'checkbox'; i.addEventListener('change', upd); l.append(i, document.createTextNode(t)); box.appendChild(l); } upd(); return; }
  let left = 6; const tick = () => { btn.textContent = left > 0 ? `Read carefully… ${left}` : "I've read it · Next"; if (left <= 0) { btn.disabled = false; btn.classList.remove('off'); clearInterval(rTimer); } left--; }; tick(); rTimer = setInterval(tick, 1000); }
function ruleNext() { if ($('ruleBtn').disabled) return; sfx('move', .3); if (rPage < RPAGES.length - 1) { rPage++; renderRule(); return; }
  try { localStorage.setItem(LS_RULES, String(RULESV)); } catch (e) {} $('rulew').classList.add('hidden'); const f = rDone; rDone = null; if (f) f(); else $('title').classList.remove('hidden'); }
function titleGate() { const b = banInfo(), msg = $('gatemsg'); if (b) { msg.textContent = `Banned · ${fmtMin(b.until - Date.now())} left
${b.why}`; msg.classList.remove('hidden'); return false; }
  if (schoolLock()) { msg.textContent = `The admin locked the game${LOCK.msg ? ' · ' + LOCK.msg : ''}`; msg.classList.remove('hidden'); return false; }
  const why = loadSave() ? '' : nickProblem($('nick').value); if (why) { msg.textContent = why; msg.classList.remove('hidden'); sfx('cancel', .3); return false; } msg.classList.add('hidden'); return true; }
function tryStart() { if (started) return; if (!titleGate()) return; if (!rulesOK()) { showRules(() => { $('title').classList.remove('hidden'); if (titleGate()) start(); }); return; } start(); }
// 공용 말풍선 (Ninja Adventure 말풍선 그림을 늘려서)
function bubble(t, x, y, icon) { ctx.font = FONT(); const im = IMG.bub; const k = Math.max(2, Math.round(Z * .75)), tw = icon ? 9 * k : ctx.measureText(t).width;
  if (!im) return; const aw = Math.max(19, Math.ceil(tw / k) + 9), s = aw - 17, sl = Math.floor(s / 2), sr = s - sl, X = Math.round(x - aw * k / 2), Y = Math.round(y - 16 * k);
  ctx.imageSmoothingEnabled = false; const seg = [[0, 5, 5], [5, 1, sl], [6, 7, 7], [13, 1, sr], [14, 5, 5]]; let cx = X;
  for (const [sx, sw, dw] of seg) { if (dw > 0) ctx.drawImage(im, sx, 0, sw, 16, cx, Y, dw * k, 16 * k); cx += dw * k; }
  if (icon) { const bw = 9 * k, sc = Math.min(bw / icon.width, bw / icon.height), w = Math.round(icon.width * sc), h = Math.round(icon.height * sc); ctx.drawImage(icon, Math.round(x - w / 2), Math.round(Y + 6.5 * k - h / 2), w, h); return; }
  ctx.fillStyle = '#3a2412'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, Y + 6.5 * k); ctx.textBaseline = 'alphabetic'; }
// ───── 퀘스트 추가 (자원·제련·제작·농사·요리·동물·사냥·보물) ─────
const OLDQ = QUESTS.slice(); OLDQ.forEach((q, i) => { q.id = 'o' + i; });
const NQ = {
  tree: { id: 'n_tree', t: "Lumberjack Debut", goal: { k: 'st', s: 'tree', n: 3, t: "Chop down trees" }, rew: { exp: 220, gold: 80 }, a: "You need wood to build a house! Keep hitting any tree and it'll come crashing down.\nWalk close to the logs to pick them up automatically. Chop down just 3 trees.", p: "Keep hitting trees. 3 of them!", d: "Heh, your arms got bigger! Those logs build houses and fuel furnaces." },
  ore: { id: 'n_ore', t: "Exploring the Old Mine", goal: { k: 'st', s: 'ore', n: 5, t: "Mine ore (Hwanjang Old Mine)" }, rew: { exp: 350, gold: 120 }, a: "Northwest of the village is the 「Hwanjang Old Mine」. Press F at the entrance to go down into the tunnels.\nHit the sparkly ore veins inside and bring back 5 ore. Watch out for moles!", p: "Hit the sparkly rocks in the mine. 5 ore!", d: "Ohh, you even got iron ore! But raw ore can't be used as is…" },
  smelt: { id: 'n_smelt', t: "Fiery Smelting", goal: { k: 'st', s: 'smelt', n: 3, t: "Smelt ingots (blacksmith/furnace)" }, rew: { exp: 450, gold: 150 }, a: "Ore turns into ingots when smelted in a furnace. Go to Old Man Dung (the blacksmith) and try 「Smelt ore」.\n2 ore + 1 wood = 1 ingot. Make 3 ingots!", p: "Go to the blacksmith and smelt ore. 3 ingots!", d: "Shiny ingots. Now you can forge anything." },
  craft: { id: 'n_craft', t: "My First Weapon", goal: { k: 'st', s: 'craft', n: 1, t: "Craft weapons & ammo at a smithy" }, rew: { exp: 600, gold: 200, hp: 2 }, a: "With ingots you can craft swords or bows at a smithy. Make anything.\nEquip it from your bag (I)! But it rusts if left too long, so don't save it, use it.", p: "Craft any weapon at the smithy (Old Man Dung).", d: "Nice sword! Swing it all you want before it rusts." },
  farm: { id: 'n_farm', t: "Farming Lesson", goal: { k: 'st', s: 'farm', n: 2, t: "Harvest a farm" }, rew: { exp: 900, gold: 250, hp: 2 }, a: "Now that you have a home, earn your own food. Grandma Potato east of the village gives seeds and farm plots for free.\n① F on Grandma → get seeds and farm plots\n② B → Farm Plot → 「Place」 → click the ground\n③ F at the farm = plant seeds, F again = water\n④ After about 2 min when ripe, F to harvest!\nHarvest just 2 tiles. The arrow will show you what to do.", p: "Grandma → place farm plot → F plant → F water → wait, then F harvest. 2 tiles!", d: "The start of self-sufficiency! Harvests give seeds too, so keep it going." },
  cook: { id: 'n_cook', t: "Rice Power", goal: { k: 'st', s: 'cook', n: 3, t: "Cook at a campfire/oven (rice, grilled meat)" }, rew: { exp: 900, gold: 250 }, a: "Raw grain won't fill you up. Cook 2 grain into rice at a campfire or oven.\nGrilled raw meat from hunting is filling too. Cook 3 times!", p: "F next to a campfire! Rice or meat, 3 times.", d: "Smells good! Freshly made food stays fresh for a long time." },
  tame: { id: 'n_tame', t: "Animal Friend", goal: { k: 'st', s: 'tame', n: 1, t: "Tame a wild animal (hold food and press F)" }, rew: { exp: 1500, gold: 400 }, a: "See all the horses, cows and dogs roaming the fields? Go close with food and press F to befriend them.\nHorses and cows like grain or fodder, dogs like meat. Tame one!", p: "Press F on an animal while holding food. Fill the hearts to succeed!", d: "What a cutie! It'll leave if you don't feed and water it, so take care of it." },
  ride: { id: 'n_ride', t: "Let's Ride", goal: { k: 'st', s: 'ride', n: 1, t: "Ride an animal (V)" }, rew: { exp: 1800, gold: 450 }, a: "If you tamed a horse or donkey, press V to hop on! It's twice as fast.\nI hear some crazy folks ride lions… that's up to you.", p: "Tame a rideable animal and press V!", d: "Feel the wind! You'll reach the edge of the continent in no time." },
  hunt: { id: 'n_hunt', t: "Hunter", goal: { k: 'st', s: 'hunt', n: 5, t: "Hunt wild animals" }, rew: { exp: 4000, gold: 900, hp: 3 }, a: "Boars and hyenas keep wrecking the farms. Hunt 5 wild animals.\nGrill the raw meat they drop at a campfire.", p: "5 wild animals!", d: "Meat party tonight!" },
  gun: { id: 'n_gun', t: "Gunslinger Training", goal: { k: 'st', s: 'gun', n: 1, t: "Craft a bow or gun" }, rew: { exp: 6000, gold: 1500 }, a: "Skeletons are best shot from afar. Craft a bow or gun at the smithy.\nGuns need bullets and bows need arrows, so make some too.", p: "A bow or gun at the smithy!", d: "Bang! What a satisfying sound. Use bullets before they get damp." },
  chest: { id: 'n_chest', t: "Treasure Hunt", goal: { k: 'st', s: 'chest', n: 5, t: "Open treasure chests" }, rew: { exp: 15000, gold: 3000, hp: 5 }, a: "Treasure chests are hidden all over the continent. Open 5.\nSometimes one has teeth (a mimic), so be careful!", p: "5 treasure chests!", d: "You're rich now! Is that mimic bite okay?" },
};
Object.assign(NQ, {
  fire: { id: 'n_fire', t: "Fire Gazing Time", goal: { k: 'st', s: 'fire', n: 30, t: "Rest by a campfire (sec)" }, rew: { exp: 300, gold: 100 }, a: "If you built a house, you need a campfire too. Build one with B and stand next to it for 30 seconds.\nNext to a campfire you heal 5x faster and stay warm.", p: "Stand still by a campfire for 30s!", d: "Warm, right? When you're hurt, find a campfire first." },
  nap: { id: 'n_nap', t: "A Good Nap", goal: { k: 'st', s: 'nap', n: 1, t: "Sleep in a sleeping bag or bed" }, rew: { exp: 350, gold: 100 }, a: "If you wander too long you'll start nodding off. Lay a sleeping bag with B or press F on the bed in your tent to sleep.", p: "F in front of a sleeping bag or bed!", d: "Refreshed? Sleep before your fatigue bar runs out." },
  boil: { id: 'n_boil', t: "Clean Water", goal: { k: 'st', s: 'boil', n: 3, t: "Draw water" }, rew: { exp: 600, gold: 180 }, a: "Being thirsty is bad news. Press F next to the sea, a lake or a well to get water. 3 times!", p: "F next to water or a well", d: "Well done. Drink water with G." },
  herb: { id: 'n_herb', t: "Herb Gathering", goal: { k: 'st', s: 'herb', n: 5, t: "Pick herbs" }, rew: { exp: 600, gold: 180, hp: 2 }, a: "Blue-leaf herbs hide in the field bushes. Go close and press F to pick them. One herb cures an upset stomach.", p: "F in front of herbs · 5 of them", d: "Brew them with island herbs and you get potions." },
  band: { id: 'n_band', t: "First Aid", goal: { k: 'st', s: 'band', n: 2, t: "Make bandages" }, rew: { exp: 700, gold: 200 }, a: "Getting hit by strong enemies makes you bleed. Cut bushes with J to collect fodder, then press fodder in your bag (I) and 「Make bandage」! Make 2.", p: "Cut bushes → I → fodder → make bandage", d: "When you bleed, apply a bandage from your bag." },
  stash: { id: 'n_stash', t: "Keep Food Safe", goal: { k: 'st', s: 'stash', n: 3, t: "Put food in house storage" }, rew: { exp: 800, gold: 250 }, a: "Food spoils over time. Press F on the chest or jar in your tent to open storage. Put 3 food items in.\nAdding grass or ice keeps it fresh much longer.", p: "F on the chest in your tent → put food in", d: "Now you don't have to worry about food rotting!" },
  deep3: { id: 'n_deep3', t: "Floor B3", goal: { k: 'st', s: 'deep', n: 3, abs: 1, t: "Reach tunnel floor B3" }, rew: { exp: 1500, gold: 400 }, a: "The old mine has no end. Press F at the big cave entrance inside to go down one floor at a time. Get to B3! Deeper means better ore, but it's colder and monsters are stronger.", p: "F at the big entrance in the tunnel → down to B3", d: "B3, impressive! Pack rice and bandages and go deeper." },
  ore30: { id: 'n_ore30', t: "A Miner's Day", goal: { k: 'st', s: 'ore', n: 30, t: "Mine ore" }, rew: { exp: 2500, gold: 700, hp: 2 }, a: "Bring back 30 ore. Just keep hitting tunnel veins with J.", p: "Tunnel veins · 30 ore", d: "Now you're a real miner!" },
  goods: { id: 'n_goods', t: "First Specialty", goal: { k: 'st', s: 'goods', n: 2, t: "Make a specialty at the workshop" }, rew: { exp: 4000, gold: 900 }, a: "Now that you have a tribe, it's time to trade! Inside your village land, press K → 「Workshop」 to make specialties. If the chieftain picks a specialty, that field is doubled.", p: "K in your village → Workshop → Make", d: "Fine goods. Now try selling them at the market!" },
  sold: { id: 'n_sold', t: "First Sale", goal: { k: 'st', s: 'sold', n: 150, t: "Sell to merchants (G)" }, rew: { exp: 4500, gold: 600 }, a: "Press K in Hwanjang square to open the market. Sell specialties to merchants and earn 150G. Today's hot category sells for 1.5x!", p: "K in Hwanjang square → sell to merchants", d: "You've got a head for business! Trading with other villages makes everyone rich." },
  deep10: { id: 'n_deep10', t: "Into the Abyss", goal: { k: 'st', s: 'deep', n: 10, abs: 1, t: "Reach tunnel floor B10" }, rew: { exp: 25000, gold: 6000, hp: 8, mp: 8 }, a: "Rumor says a boss lives on B10. Pack plenty of warm rice, bandages and water before heading down.", p: "Down to B10!", d: "You made it back alive! You're a true hero of the Hwanjang Continent." },
});
Object.assign(NQ, {
  night: { id: 'n_night', t: "Night Hunter", goal: { k: 'st', s: 'nkill', n: 10, t: "Defeat monsters at night" }, rew: { exp: 30000, gold: 4000, hp: 5 }, a: "Monsters get fiercer after sunset. Light a campfire and defeat 10 monsters at night.", p: "🌙 10 monsters at night (shown top right)", d: "The night doesn't scare you anymore!" },
  kitchen: { id: 'n_kitchen', t: "Our Kitchen", goal: { k: 'st', s: 'b_kitchen_b', n: 1, t: "Build a kitchen" }, rew: { exp: 32000, gold: 3000 }, a: "You need hearty meals. B → build a kitchen. It has an oven inside so you can make rations too.", p: "B → Kitchen → 「Place」", d: "Smells great!" },
  smithy: { id: 'n_smithy', t: "Build a Smithy", goal: { k: 'st', s: 'b_smithy_b', n: 1, t: "Build a smithy" }, rew: { exp: 36000, gold: 3500 }, a: "Weapons are best when you forge them yourself. B → build a smithy. It needs 2 copper ingots.", p: "B → Smithy → 「Place」", d: "I can hear the clang of metal!" },
  brew: { id: 'n_brew', t: "Master Brewer", goal: { k: 'st', s: 'brew', n: 5, t: "Brew potions & tea" }, rew: { exp: 40000, gold: 4000 }, a: "Put grain and water in a campfire pot to make barley tea. Get 「island herbs」 from the faraway island across the sea and you can brew real potions in the brewing cauldron. 5 in total!", p: "Campfire F → Cook → 2 grain + 1 water = barley tea", d: "Refreshing!" },
  croc: { id: 'n_croc', t: "Crocodile Tamer", goal: { k: 'st', s: 'tame_croc', n: 1, t: "Tame a crocodile" }, rew: { exp: 50000, gold: 5000, hp: 5 }, a: "Crocodiles live in Seasick Lake to the southeast. Wear it down, then feed it fish or raw meat 3 times to befriend it. Ride it and you can run on water!", p: "Seasick Lake crocodile: HP under 35% → feed 3 times", d: "You rode a crocodile?! You're crazy!" },
  trench: { id: 'n_trench', t: "Build Walls", goal: { k: 'st', s: 'b_post', n: 10, t: "Build plank walls" }, rew: { exp: 45000, gold: 4000 }, a: "Wars last a long time. B → choose Plank Wall, then hold and drag to build a long line. Surround your village.", p: "B → Plank Wall → drag 10 tiles", d: "Now you can hold out!" },
  dex: { id: 'n_dex', t: "Collector", goal: { k: 'st', s: 'dex', n: 40, abs: 1, t: "Fill encyclopedia entries (K)" }, rew: { exp: 60000, gold: 6000, hp: 5, mp: 5 }, a: "Press K to open the encyclopedia. Defeat monsters, tame animals and collect items to fill entries. Fill 40!", p: "K encyclopedia · defeat new monsters, get new items", d: "A continent expert!" },
  daily: { id: 'n_daily', t: "Diligent Adventurer", goal: { k: 'st', s: 'daily', n: 3, t: "Days with all daily requests done" }, rew: { exp: 70000, gold: 8000 }, a: "Press O for 「Today's Requests」, which change daily. Come back when you've finished all 3 on 3 days. Streaks give better chests!", p: "Finish all 3 daily requests (O) on 3 days", d: "Consistency is king!" },
  wboss: { id: 'n_wboss', t: "World Boss Raid", goal: { k: 'st', s: 'wboss', n: 1, t: "Join a world boss fight" }, rew: { exp: 90000, gold: 10000, hp: 10, mp: 10 }, a: "Every day at 12:30 and 19:00, a giant world boss appears in the field east of Hwanjang Village. Join forces and take it down!", p: "12:30 · 19:00, field east of Hwanjang Village", d: "You saved the continent!" },
  war: { id: 'n_war', t: "War Hero", goal: { k: 'st', s: 'warWin', n: 1, t: "Win a war" }, rew: { exp: 120000, gold: 12000, hp: 10 }, a: "Win a war between tribes. Defeat the enemy 5 times or destroy all their buildings to win.", p: "F at another tribe's door → start raid", d: "A great chieftain!" },
  deep20: { id: 'n_deep20', t: "Endless Abyss", goal: { k: 'st', s: 'deep', n: 20, abs: 1, t: "Reach tunnel floor B20" }, rew: { exp: 150000, gold: 15000, hp: 15, mp: 15 }, a: "B20… nobody has ever made it that far. Pack plenty of rations and bandages.", p: "Down to B20!", d: "You've become a legend!" },
});
QUESTS.length = 0; QUESTS.push(OLDQ[0], OLDQ[1], NQ.tree, NQ.ore, NQ.smelt, NQ.craft, OLDQ[2], NQ.fire, NQ.nap, NQ.farm, NQ.cook, NQ.boil, NQ.herb, NQ.band, NQ.stash, OLDQ[3], NQ.tame, NQ.ride, NQ.deep3, OLDQ[4], NQ.hunt, NQ.ore30, OLDQ[5], NQ.gun, OLDQ[6], NQ.chest, OLDQ[7], NQ.goods, NQ.sold, OLDQ[8], OLDQ[9], NQ.deep10, NQ.night, NQ.kitchen, NQ.smithy, NQ.brew, NQ.croc, NQ.trench, NQ.war, NQ.deep20);
// 오늘의 의뢰: 날마다(한국 시간) 3개 · 다 받으면 연속 출석 상자
const DPOOL = [['kills', 15, "Defeat 15 monsters"], ['tree', 12, "Chop 12 trees"], ['rock', 10, "Break rocks 10 times"], ['ore', 15, "Mine 15 ore"], ['farm', 3, "Harvest crops 3 times"], ['cook', 4, "Cook 4 times"], ['hunt', 4, "Hunt 4 wild animals"],
  ['herb', 3, "Pick 3 herbs"], ['built', 3, "Build 3 buildings"], ['brew', 2, "Brew 2 drinks"], ['nkill', 5, "Defeat 5 monsters at night"], ['boil', 2, "Boil river water 2 times"], ['chest', 1, "Open 1 treasure chest"], ['smelt', 3, "Smelt ingots 3 times"]];
const dayKey = (off = 0) => new Date(Date.now() + 9 * 3600e3 - off * 86400e3).toISOString().slice(0, 10);
const stOf = k => k === 'kills' ? P.kills : (P.st[k] || 0);
function dailyGet() { const d = dayKey(); if (!P.daily || P.daily.d !== d) { let h = 0; for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0; const pool = DPOOL.slice(), pick = []; while (pick.length < 3) { h = (h * 1103515245 + 12345) >>> 0; pick.push(pool.splice(h % pool.length, 1)[0]); }
    P.daily = { d, q: pick.map(([k, n, t]) => ({ k, n, t, b: stOf(k), got: 0 })) }; } return P.daily; }
function dailyRew() { return { g: 80 + P.lv * 12, e: Math.round(need(P.lv) * .06) }; }
function openDaily() { $('dailyw').classList.remove('hidden'); const D = dailyGet(), L = $('dailyl'); L.innerHTML = ''; const r = dailyRew();
  for (const q of D.q) { const cur = Math.min(q.n, stOf(q.k) - q.b), done = cur >= q.n, row = document.createElement('div'); row.className = 'drow' + (q.got ? ' got' : done ? ' done' : '');
    row.innerHTML = `<b></b><div class="dbar"><i style="width:${Math.round(cur / q.n * 100)}%"></i></div><small></small>`; row.querySelector('b').textContent = q.t; row.querySelector('small').textContent = q.got ? "Claimed ✔" : `${cur} / ${q.n} · reward ${r.g}G + EXP`;
    if (done && !q.got) { const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'btn'; bt.textContent = "Claim"; bt.addEventListener('click', () => { q.got = 1; P.gold += r.g; gainExp(r.e); sfx('coin', .5); num(P.x, P.y - 26, `+${r.g}G`, '#ffd66b', true);
        if (D.q.every(x => x.got)) { const st = P.streak || { n: 0, d: '' }; st.n = st.d === dayKey(1) ? st.n + 1 : 1; st.d = D.d; P.streak = st; P.st.daily = (P.st.daily || 0) + 1; const g = 150 + Math.min(st.n, 7) * 100; P.gold += g; const extra = st.n % 7 === 0 ? ['mi', 2] : st.n % 3 === 0 ? ['gem', 2] : ['au', 1]; P.res[extra[0]] = (P.res[extra[0]] || 0) + extra[1];
          banner(`🎁 ${st.n}-day streak chest!`, `+${g}G · ${extra[1]} ${IT[extra[0]] ? IT[extra[0]].n : ({ mi: "Mithril Ingot", gem: "Gem", au: "Gold Ingot" })[extra[0]]} · come back tomorrow for better rewards`); sfx('bonus', .7); }
        save(); openDaily(); }); row.appendChild(bt); } L.appendChild(row); }
  const st = P.streak && (P.streak.d === dayKey() || P.streak.d === dayKey(1)) ? P.streak.n : 0; $('dailyh').textContent = `${st}-day streak · claim all 3 for a streak chest (day 3 gem · day 7 mithril) · new requests tomorrow`; }
function dailyTick() { if (!started) return; const D = dailyGet(); const n = D.q.filter(q => !q.got && stOf(q.k) - q.b >= q.n).length; const el = $('dailybadge'); if (el) { el.textContent = n ? String(n) : ''; el.classList.toggle('hidden', !n); } if (n && !D.told) { D.told = 1; toast("Today's requests done! Press O to claim rewards"); sfx('coin', .3); } }

// 도감 (K): 몬스터·동물·아이템을 처음 만나면 한 칸
function dexAdd(c, k) { return; if (!P.dex) P.dex = {}; const key = c + ':' + k; if (P.dex[key]) return; P.dex[key] = 1; P.st.dex = Object.keys(P.dex).length; if (started && P.st.dex > 3) { toast(`📖 New encyclopedia entry: ${c === 'm' ? (MT[k] || {}).n || k : c === 'a' ? (AN[k] || {}).n : (IT[k] || {}).n}`); dexMile(); } }
const DEXALL = () => [...MONS.filter(m => MT[m]).map(m => ['m', m]), ...Object.keys(MT).filter(k => MT[k].s === 'c' && !MT[k].boss).map(k => ['m', k]), ...Object.keys(AN).map(k => ['a', k]), ...Object.keys(IT).map(k => ['i', k])];
function dexMile() { const all = DEXALL().length, have = DEXALL().filter(([c, k]) => P.dex[c + ':' + k]).length, pc = have / all, got = P.dexM || 0, steps = [.1, .25, .5, .75, 1];
  for (let i = got; i < steps.length; i++) if (pc >= steps[i]) { P.dexM = i + 1; const g = [300, 1000, 3000, 8000, 20000][i]; P.gold += g; P.res.gem = (P.res.gem || 0) + i + 1; banner(`📖 Encyclopedia ${Math.round(steps[i] * 100)}% complete!`, `+${g}G · ${i + 1} gems${i === 4 ? " · Title 「Continent Expert」" : ''}`); sfx('bonus', .7); save(); } }
function openDex() { $('dexw').classList.remove('hidden'); if (!P.dex) P.dex = {}; const L = $('dexl'); L.innerHTML = ''; const all = DEXALL(); let have = 0;
  for (const [c, k] of all) { const on = !!P.dex[c + ':' + k]; if (on) have++; const d = document.createElement('div'); d.className = 'dex' + (on ? ' on' : ''); const im = document.createElement('img');
    im.src = c === 'm' ? (MT[k].s === 'c' ? `assets/c/${k}_f.png` : `assets/m/${k}_f.png`) : c === 'a' ? `assets/${AN[k].ms ? 'm/' : 'an/'}${AN[k].im}_f.png` : `assets/${IT[k].ic}.png`; im.alt = ''; im.onerror = () => { im.style.visibility = 'hidden'; };
    const n = document.createElement('small'); n.textContent = on ? (c === 'm' ? MT[k].n : c === 'a' ? AN[k].n : IT[k].n) : '???'; d.append(im, n); L.appendChild(d); }
  $('dexh').textContent = `${have} / ${all.length} entries (${Math.round(have / all.length * 100)}%) · gold and gems at 10%, 25%, 50%, 75%, 100% · defeat monsters, tame animals or get items to fill entries`; }
const QBLK = { n_kitchen: 'cook', n_smithy: 'smith', n_brew: 'brew' }, qBlocked = q => !!(q && QBLK[q.id] && myVT() && QBLK[q.id] !== myVT());
function questSkip() { while (P.q < QUESTS.length && (P.qdone.includes(QUESTS[P.q].id) || qBlocked(QUESTS[P.q]))) P.q++; }
function questTick() { if (qBlocked(QUESTS[P.q])) { P.q++; questSkip(); P.qs = 0; P.qc = 0; } const q = questDef(); if (P.qs === 1 && q.goal.k === 'st' && (P.st[q.goal.s] || 0) - (P.qb || 0) >= q.goal.n) { P.qs = 2; toast("Quest complete!"); sfx('bonus', .5); save(); } }

// ───── 입력 ─────
const keys = new Set(); const joy = { on: false, x: 0, y: 0 }; let started = false, chatting = false;
const WINS = ['setw', 'jobw', 'shopw', 'buildw', 'tribew', 'achw', 'forgew', 'storew', 'invw', 'craftw', 'stashw', 'notew', 'mktw', 'tradew', 'stnw', 'bmw', 'stabw', 'wmapw', 'updw'], anyWin = () => WINS.some(id => !$(id).classList.contains('hidden'));
const keyOf = e => { const c = e.code || ''; if (c.startsWith('Key')) return c.slice(3).toLowerCase(); if (c.startsWith('Digit')) return c.slice(5); if (c === 'Space') return ' '; if (c.startsWith('Arrow')) return c.toLowerCase(); if (c === 'Enter' || c === 'NumpadEnter') return 'enter'; if (c === 'Escape') return 'escape'; if (c === 'Tab') return 'tab'; return (e.key || '').toLowerCase(); };
addEventListener('keydown', e => { if (!started) return;
  if (chatting) { if (e.key === 'Enter' && !e.isComposing) { sendChat($('cin').value); $('cin').value = ''; endChat(); e.preventDefault(); } else if (e.key === 'Escape') endChat(); return; }
  const k = keyOf(e); if (e.target && e.target.tagName === 'INPUT' && e.target.id !== 'cin') return;
  if (k === 'x' && !placing) { if (P.flagCarry) { plantFlag(); return; } askDemolish(); return; }
  if (k === 'enter') { chatting = true; $('cin').classList.remove('hidden'); $('cin').focus(); keys.clear(); e.preventDefault(); return; }
  if (k === 'o') { toggleWin('setw', openSet); return; }
  if (k === 'escape') { if (placing) { placing = null; toast("Cancel build"); return; } closeDlg(); WINS.forEach(id => $(id).classList.add('hidden')); return; }
  if (k === 'b') { if (placing) { placing = null; return; } toggleWin('buildw', openBuild); return; }
  if (k === 't') { toggleWin('tribew', openTribes); return; }
  if (k === 'y') { toggleWin('achw', openAch); return; }
  if (k === 'c' && INTR && INTR.dg && !dlgOpen) { dgHint(); return; }
  if (k === 'n') { toggleWin('notew', openNote); return; }
  if (k === 'k') { toggleWin('mktw', () => openMarket()); return; }
  if (k === 'm') { toggleWin('wmapw', openMap); return; }
  if (k === 'u') { toggleWin('updw', openUpd); return; }
  if (k === 'i' || k === 'tab') { e.preventDefault(); toggleWin('invw', openInv); return; }
  if (!dlgOpen && !anyWin()) {
    if (k === 'j' || k === 'z') useSkill('atk'); else if (k === 'q' || k === 'e' || k === 'r') useSkill(k); else if (k === ' ') { dodge(); e.preventDefault(); } else if (k === 'f') interact(); else if (k === 'h') eat(); else if (k === 'g') drink(); else if (k === 'v') { if (P.ride || !boatKey()) toggleRide(); } else if (k === 'l') igniteKey(); else if (k === '1') potion('hp'); else if (k === '2') potion('mp');
    else { const ei = '34567890'.indexOf(k); if (ei >= 0 && k.length === 1) emote(ei); } }
  if (k.startsWith('arrow')) e.preventDefault(); keys.add(k); });
$('cin').addEventListener('blur', () => { if (chatting) endChat(); });
addEventListener('keyup', e => { keys.delete(keyOf(e)); keys.delete((e.key || '').toLowerCase()); }); addEventListener('blur', () => keys.clear());
function toggleWin(id, fn) { closeDlg(); if ($(id).classList.contains('hidden')) { WINS.forEach(w => $(w).classList.add('hidden')); fn(); } else $(id).classList.add('hidden'); }
document.querySelectorAll('#hbtn [data-o]').forEach(b => b.addEventListener('click', () => { if (!started) return; const o = b.dataset.o; if (o === 'b') { placing = null; toggleWin('buildw', openBuild); } else if (o === 't') toggleWin('tribew', openTribes); else if (o === 'i') toggleWin('invw', openInv); else if (o === 'o') toggleWin('setw', openSet); else if (o === 'k') toggleWin('mktw', () => openMarket()); else if (o === 'm') toggleWin('wmapw', openMap); else if (o === 'u') toggleWin('updw', openUpd); else toggleWin('achw', openAch); }));
function endChat() { chatting = false; $('cin').classList.add('hidden'); $('cin').blur(); }
const toWorld = e => [e.clientX * DPR / Z + cam.x, e.clientY * DPR / Z + cam.y];
cv.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; [mouse.x, mouse.y] = toWorld(e); mouse.t = NOW;
  if (painting && placing) { const g = ghostPos(), gs = g.join(); if (gs !== paintLast) { const [lx, ly] = paintLast.split(',').map(Number); let x = lx, y = ly; const sx = Math.sign(g[0] - lx), sy = Math.sign(g[1] - ly);
      for (let n = 0; n < 80 && (x !== g[0] || y !== g[1]); n++) { if (x !== g[0] && (y === g[1] || Math.abs(g[0] - x) * Math.abs(g[1] - ly) >= Math.abs(g[1] - y) * Math.abs(g[0] - lx))) x += sx; else y += sy; forceGhost = [x, y]; confirmPlace(true); forceGhost = null; if (!placing) break; }
      paintLast = gs; } } });
addEventListener('pointerup', () => { if (painting) { painting = false; rebuildSets(); savePB(); save(); } });
cv.addEventListener('pointerdown', e => { if (!started || dlgOpen) return; if (placing) { if (e.pointerType !== 'touch') { [mouse.x, mouse.y] = toWorld(e); mouse.t = NOW; } if (isPaint(placing.k)) { painting = true; paintLast = ghostPos().join(); } confirmPlace(); return; }
  if (e.pointerType === 'touch') return; if (e.button === 0) { const [wx, wy] = toWorld(e); P.dir = dirOf(wx - P.x, wy - (P.y - 7)); P.aimT = NOW; useSkill('atk'); } });
cv.addEventListener('contextmenu', e => e.preventDefault());
function moveVec() { let x = 0, y = 0; if (keys.has('w') || keys.has('arrowup')) y--; if (keys.has('s') || keys.has('arrowdown')) y++; if (keys.has('a') || keys.has('arrowleft')) x--; if (keys.has('d') || keys.has('arrowright')) x++; if (joy.on && Math.hypot(joy.x, joy.y) > .2) { x = joy.x; y = joy.y; } return x || y ? [x, y] : null; }
function nearChunks(r, fn) { const pcx = Math.floor(P.x / TS / CH), pcy = Math.floor(P.y / TS / CH); for (let cy = pcy - r; cy <= pcy + r; cy++) for (let cx = pcx - r; cx <= pcx + r; cx++) fn(tchunk(cx, cy)); }
function nearestInteract() { let best = null, bd = 22; const tr = (d, o) => { if (d < bd) { bd = d; best = o; } };
  for (const n of NPCS) tr(Math.hypot(n.x - P.x, n.y - P.y) - (n.act === 'xtree' ? 26 : 0), { npc: n });
  if (!INTR) for (const [, f] of FIRE3) tr(Math.hypot(f.x * TS + 8 - P.x, f.y * TS + 10 - P.y) - 12, { fire3: f });
  if (!INTR) nearChunks(1, c => { for (const ch of c.chests) if (ch.open <= NOW) tr(Math.hypot(ch.x - P.x, ch.y - P.y), { chest: ch }); });
  if (INTR && INTR.cave) for (const ch of INTR.chests) if (ch.open <= NOW) tr(Math.hypot(ch.x - P.x, ch.y - P.y), { chest: ch });
  for (const m of mobs) if (m.chief && !m.dead && m.tribe.st !== 'war') tr(Math.hypot(m.x - P.x, m.y - P.y) - 4, { chief: m });
  for (const b of P.builds) { const f = (bdef(b.k) || {}).f; if (f === 'mine') continue; if (f === 'bed' || f === 'meat' || f === 'rack' || f === 'farm' || f === 'board' || f === 'bake' || f === 'stall' || f === 'plot' || f === 'well' || f === 'smelt' || f === 'mini' || f === 'fire' || f === 'stable' || PRODF[f] || INDF[f]) tr(Math.hypot((b.tx + b.w / 2) * TS - P.x, (b.ty + b.h) * TS + 4 - P.y), { build: b, f }); }
  for (const [, o] of others) tr(Math.hypot(o.x - P.x, o.y - P.y) + 2, { player: o });
  for (const v of VILLS) tr(Math.hypot(v.x - P.x, v.y - P.y) + 3, { vill: v });
  for (const [, g] of GD) if (!!INTR === g.x < (IOX + 400) * TS) tr(Math.hypot(g.x - P.x, g.y - P.y) - 4, { gd: g });
  if (!INTR) { for (const p of P.pets) if (p !== P.ride) tr(Math.hypot(p.x - P.x, p.y - P.y) + 1, { pet: p }); for (const m of mobs) if (m.t.s === 'a' && !m.dead) if (!AN[m.t.sp].notame) tr(Math.hypot(m.x - P.x, m.y - P.y) - 2, { tame: m }); }
  if (INTR) { if (!INTR.cave) { best = null; bd = 22; } for (const [, g] of GD) if (g.x < (IOX + 400) * TS) tr(Math.hypot(g.x - P.x, g.y - P.y) - 4, { gd: g }); for (const o of INTR.objs) { if (o.hole) tr(Math.hypot((o.tx + 1.5) * TS - P.x, (o.ty + 3) * TS + 2 - P.y) - 6, { hole: o }); if (o.key === 'i_bed' && INTR.mine) tr(Math.hypot((o.tx + o.w / 2) * TS - P.x, (o.ty + o.h) * TS + 4 - P.y), { ibed: o }); if (o.cart) tr(Math.hypot((o.tx + 1) * TS - P.x, (o.ty + 2) * TS + 4 - P.y), { cart: o }); } for (const o of INTR.objs) if (o.loot) tr(Math.hypot((o.tx + o.w / 2) * TS - P.x, (o.ty + o.h) * TS + 4 - P.y), { iobj: o }); for (const o of INTR.objs) if (o.station) tr(Math.hypot((o.tx + o.w / 2) * TS - P.x, (o.ty + o.h) * TS + 4 - P.y) - 3, { station: o }); for (const m of mobs) if (0) tr(0, {}); if (P.y > (INTR.H - 1.6) * TS) tr(1, { exit: 1 }); return best; }
  if (!INTR) { const ptx = Math.floor(P.x / TS), pty = Math.floor(P.y / TS); let wt = false; for (let dy = -1; dy <= 1 && !wt; dy++) for (let dx = -1; dx <= 1; dx++) { const c = tAt(ptx + dx, pty + dy); if (c.wm[li(ptx + dx, pty + dy)]) { wt = true; break; } } if (wt && bag('water') + bag('rwater') < WCAP) tr(16, { water: 1 }); if ((bag('grain') >= 2 || bag('rawmeat') || bag('rwater') || bag('fish')) && nearFire()) tr(19, { cookf: 1 });
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = ptx + dx, y = pty + dy, c = tAt(x, y), i = li(x, y); if (c.dec[i] >= 0 && HERBD.has(c.dec[i])) tr(Math.hypot((x + .5) * TS - P.x, (y + .5) * TS - P.y) + 3, { herb: [c, i, x, y] }); } }
  const doorChk = b => { if (!canEnter(b) || RUIN.has(K2(b.tx, b.ty))) return; const [x, y] = doorOf(b); tr(Math.hypot(x - P.x, y - P.y) - 2, { door: b }); };
  const nearB = b => Math.abs(b.tx * TS - P.x) < 120 && Math.abs(b.ty * TS - P.y) < 140;
  for (const b of P.builds) doorChk(b); for (const [, w] of WB) for (const b of w.list) if (nearB(b)) doorChk(b);
  for (const o of TOWN) if (nearB(o)) doorChk(o); for (const T of nearbyTribes(1)) for (const o of T.objs) if (nearB(o)) doorChk(o);
  return best; }
const USEN = { herb: "Pick herbs from the herb garden", well: "Draw water from the well", smelt: "Smithy (smelt ore · make swords & guns)", mini: "Mini furnace (smelt ore)", fire: "Campfire", plot: "Tend farm (plant · water · harvest)", mine: "Take ore from the mine", lumber: "Lumber mill (logs → planks · build boats)", stable: "Stable (upgrade mounts)", quarry: "Take stone from the quarry", bake: "Bake bread", stall: "Collect shop income", bed: "Nap in a sleeping bag", meat: "Grill and eat meat", rack: "Maintain weapon", shop: "Open tribe shop", store: "Open tribe storehouse", farm: "Harvest wheat", board: "View tribe board" };
function interact() { if (placing) { confirmPlace(); return; } if (P.sail || P.sleep) return; const n = nearestInteract(); if (!n) return; if (n.fire3) { douse(n.fire3); return; }
  if (n.npc) { n.npc.dir = dirOf(P.x - n.npc.x, P.y - n.npc.y); openDlg(n.npc); } else if (n.chest) openChest(n.chest);
  else if (n.chief) { n.chief.dir = dirOf(P.x - n.chief.x, P.y - n.chief.y); openTribeDlg(n.chief.tribe, n.chief); } else if (n.build) useBuild(n.build); else if (n.player) openPlayerDlg(n.player); else if (n.herb) pickHerb(n.herb); else if (n.water) fetchWater("Waterside"); else if (n.cookf) cook("Campfire"); else if (n.door) enterBuilding(n.door); else if (n.ibed) sleepBed(true); else if (n.station) { const st = n.station.station; if (st === 'forge') openCraft('forge'); else if (st === 'brew') openBrew(); else kitchenMenu(); } else if (n.iobj) lootObj(n.iobj); else if (n.exit) { if (INTR.cave && INTR.dp > 1) caveUp(); else exitBuilding(); } else if (n.hole) caveDown(); else if (n.gd) pickShared(n.gd); else if (n.pet) openPetDlg(n.pet); else if (n.tame) tameMob(n.tame); else if (n.cart) collectProd(INTR.b); else if (n.vill) { const v = n.vill; v.dir = dirOf(P.x - v.x, P.y - v.y); v.wait = NOW + 4; sfx('voice', .35); showDlg(v, v.name, IMG['f_' + v.ch], pick(VLINES), [["I see", closeDlg]]); } }

document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b) setTimeout(() => b.blur(), 0); }, true);
$('demoBtn').addEventListener('click', () => decoMode() ? removeFurn() : demolish());
$('colBtn').addEventListener('click', () => { const mt = myT(); if (mt && mt.leader !== MYID) { toast("Only the chieftain can change the flag color"); return; } P.col = ((mt ? mt.col : P.col) + 1) % NBAN; if (mt) { mt.col = P.col; P.tribeInfo = mt; saveTribeDoc(mt); } for (const b of P.builds) if (/^(tb|fl)\d$/.test(b.k)) { b.k = b.key = b.k.slice(0, 2) + P.col; b.d = OB[b.k]; } rebuildSets(); savePB(); save(); openBuild(); sfx('move', .3); });
// 터치 조작은 mobInit() (확장)

// ───── HUD ─────
function buildBar() { const bar = $('bar'); bar.textContent = ''; const lb = { atk: 'J', q: 'Q', e: 'E', r: 'R' };
  for (const k of KEYS) { const s = SK[P.job][k], gd = k === 'atk' && eqD() && eqD().gun ? eqD() : null; const d = document.createElement('div'); d.className = 'sk'; d.dataset.k = k; d.title = gd ? `${gd.n} · used ${IT[gd.gun].n}` : `${s.n} · mana ${s.mp} · ${s.cd}s`; const im = document.createElement('img'); im.src = gd ? 'assets/' + gd.ic + '.png' : 'assets/ui/sk_' + s.ic + '.png'; im.alt = s.n; if (gd) im.style.objectFit = 'contain';
    const kk = document.createElement('span'); kk.className = 'k'; kk.textContent = lb[k]; const cd = document.createElement('div'); cd.className = 'cd'; d.append(im, kk); if (k === 'atk') { const q = document.createElement('span'); q.className = 'q'; d.appendChild(q); } d.appendChild(cd); bar.appendChild(d); }
  for (const [k, lbl, src] of [['php', '1', 'i/LifePot'], ['pmp', '2', 'i/WaterPot']]) { const d = document.createElement('div'); d.className = 'sk'; d.dataset.k = k; const im = document.createElement('img'); im.src = 'assets/' + src + '.png'; im.alt = ''; im.style.width = '20px'; im.style.height = '24px';
    const kk = document.createElement('span'); kk.className = 'k'; kk.textContent = lbl; const q = document.createElement('span'); q.className = 'q'; const cd = document.createElement('div'); cd.className = 'cd'; d.append(im, kk, q, cd); bar.appendChild(d); }
  bar.querySelectorAll('.sk').forEach(d => d.addEventListener('click', () => { const k = d.dataset.k; if (k === 'php') potion('hp'); else if (k === 'pmp') potion('mp'); else useSkill(k); })); }
const hc = {}; function st(id, v) { if (hc[id] !== v) { hc[id] = v; $(id).textContent = v; } }
const GOALT = { deep: "Go deep into the tunnels", job: "Transform at the Transformation Priest (Lv.3+)", build: "Press B to set up a tent (get wood by chopping trees)", ally: "Sign a pact with any tribe (check locations with T)", conquer: "Challenge any tribe to a duel and defeat their chieftain", village: "Make a village with 12 tribe buildings (check progress with T)" };
function updHUD() { st('pname', P.name); st('plv', `Lv.${P.lv} ${JOBS[P.job].n}`);
  $('hpb').firstChild.style.width = (P.hp / P.mhp * 100) + '%'; $('hpb').lastChild.textContent = `${Math.ceil(P.hp)}/${P.mhp}`;
  $('mpb').firstChild.style.width = (P.mp / P.mmp * 100) + '%'; $('mpb').lastChild.textContent = `${Math.floor(P.mp)}/${P.mmp}`;
  $('hgb').firstChild.style.width = P.hun + '%'; $('hgb').lastChild.textContent = `Fullness ${Math.ceil(P.hun)}`; $('thb').firstChild.style.width = P.thr + '%'; $('thb').lastChild.textContent = `Hydration ${Math.ceil(P.thr)}`;
  st('bagt', `Rice ${bag('meal')} · meat ${bag('meat') + bag('rawmeat')} · grain ${bag('grain')} · water ${bag('water')}`); updPetHUD();
  { const d = eqD(), q = document.querySelector('#bar [data-k=atk] .q'); if (q) q.textContent = d && d.gun ? bag(d.gun) : ''; }
  $('xpb').firstChild.style.width = (P.lv >= 200 ? 100 : P.exp / need(P.lv) * 100) + '%'; st('pgold', `${P.gold.toLocaleString()} G · weapon +${P.enh}`);
  const q = questDef(); st('qt', (P.q >= QUESTS.length ? "[Repeat] " : `[${P.q + 1}/${QUESTS.length}] `) + q.t);
  st('qd', P.qs === 0 ? "Talk to Chief Kim Hwanjang of Hwanjang Village (F)" : P.qs === 2 ? "Done! Getting reward…" : q.goal.k === 'st' ? `${q.goal.t} ${Math.min(q.goal.n, (P.st[q.goal.s] || 0) - (P.qb || 0))}/${q.goal.n}` : GOALT[q.goal.k] || `Defeat ${q.goal.boss ? "Demon King Kim Bones" : q.goal.m === '*' ? "any monster" : MT[q.goal.m[0]].n + (q.goal.m.length > 1 ? " etc." : '')} ${P.qc}/${q.goal.n}`);
  document.querySelectorAll('#bar .sk').forEach(d => { const k = d.dataset.k; let p = 0; if (SK[P.job][k]) { const s = SK[P.job][k], gd = k === 'atk' && eqD() && eqD().gun ? eqD() : null; p = Math.max(0, ((P.cds[k] || 0) - NOW) / (gd ? gd.cd : s.cd)); d.style.opacity = P.mp < s.mp ? .5 : 1; } else { const t = k === 'php' ? 'hp' : 'mp'; p = Math.max(0, (P.cds['p' + t] || 0) - NOW); d.querySelector('.q').textContent = P.pots[t]; } d.lastChild.style.setProperty('--p', (p * 100).toFixed(1) + '%'); });
  if (skT && NOW > skT) { $('skname').textContent = ''; skT = 0; }
  updRes(); const vl = INTR ? [INTR.cave ? `Floor B${INTR.dp} (best B${P.st.deep || INTR.dp})` : "Indoors"] : [`Hwanjang Village ${far(VX * TS, VY * TS)}`]; if (P.home && !INTR) vl.push(`Base ${far(P.home.x, P.home.y)}`);
  const T = INTR ? null : nearbyTribes(1)[0]; if (T && Math.hypot(T.x - P.x, T.y - P.y) > 18 * TS) vl.push(`${T.name} ${far(T.x, T.y)}`);
  if (!INTR) { if (W3.boss) vl.push(`Boss ${far(W3.boss.x * TS, W3.boss.y * TS)}`); else if (W3.mer) vl.push(`Black market ${far(W3.mer.x * TS, W3.mer.y * TS)}`); if (btyOn() && W3.bty.pid !== MYID) vl.push(`Bounty ${far(W3.bty.x * TS, W3.bty.y * TS)}`); }
  while (vl.length < 4) vl.push(' '); st('comp', vl.slice(0, 4).join('\n')); st('clock', `${clockTxt()} ${nightK() > .5 ? "Night" : "Day"} · ${INTR ? "Indoors" : P.bio === 6 && onWater(P.x, P.y) ? "Open sea" : BN[P.bio | 0]}`); }
const RESL = [['w', "Wood", 'Branch'], ['s', "Stone", 'Rock'], ...ORES];
for (const [id] of SMELT.map(x => ['o_' + x])) RESL.push([id, IT[id].n, null]);
function updRes() { const box = $('resrow'); if (!box.children.length) for (const [id, n, f] of RESL) { const s = document.createElement('span'); s.title = n; s.dataset.r = id; s.append(icoImg(f ? `assets/icon/${f}.png` : `assets/${IT[id].ic}.png`, 'ci'), document.createElement('b')); box.appendChild(s); }
  for (const s of box.children) { const v = P.res[s.dataset.r] || 0; s.hidden = !v && !['w', 's', 'pl'].includes(s.dataset.r); if (s.lastChild.textContent !== String(v)) s.lastChild.textContent = v; } }
let lastBan = -1e9; function log(t, c = '') { if ((c === 'sys' || c === 'k') && performance.now() - lastBan < 30) return; const d = document.createElement('div'); d.className = c; d.textContent = t; const L = $('log'), atEnd = L.scrollHeight - L.scrollTop - L.clientHeight < 40; L.appendChild(d); while (L.children.length > 60) L.firstChild.remove(); if (atEnd) L.scrollTop = L.scrollHeight; }
function toast(t) { log('· ' + t, 'nt'); }
function toast0(t) { const d = document.createElement('div'); d.className = 'pn'; d.textContent = t; $('toast').appendChild(d); while ($('toast').children.length > 4) $('toast').firstChild.remove(); setTimeout(() => d.remove(), 3100); }
let bannerT = 0; function banner(a, b = '') { lastBan = -1e9; log(`★ ${a}${b ? ' — ' + b : ''}`, 'sys'); lastBan = performance.now(); }
function banner0(a, b = '') { const el = $('banner'); el.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; el.appendChild(s); } el.classList.add('on'); bannerT = NOW + 2.4; }

// ───── 실시간 멀티 (claude room presence) ─────
let room = null; const others = new Map(); let fxSeq = 0, lastFx = null, chatMsg = '', chatAt = 0, lastPres = 0, rqSeq = 0, hSeq = Math.floor(Date.now() / 100) % 1e9;
let MYID = ''; try { MYID = localStorage.getItem('hwanjang2d_id') || ''; if (!MYID) { MYID = Math.random().toString(36).slice(2, 10); localStorage.setItem('hwanjang2d_id', MYID); } } catch (e) { MYID = Math.random().toString(36).slice(2, 10); }
const PAL = new Set(); // 협약 맺은 플레이어 부족
const otherById = id => { for (const [, o] of others) if (o.id === id) return o; return null; };
const allyPlayerNear = () => { for (const [, o] of others) if (PAL.has(o.id) && Math.hypot(o.x - P.x, o.y - P.y) < 100) return true; return false; };
function sendFx(k) { fxSeq++; lastFx = [fxSeq, k, Math.round(P.x), Math.round(P.y), P.dir]; }
function sendChat(t) { t = (t || '').trim().slice(0, 80); if (!t) return; t = chatFilter(t); if (!t) return; chatLine(INTR && !INTR.cave ? "[Room] Me" : "Me", t, 'me'); chatMsg = t; chatAt = Date.now(); if (window.__NET && window.__NET.chat) window.__NET.chat(t); }
function chatLine(who, t, cls = '') { const d = document.createElement('div'); d.className = 'ch ' + cls; const b = document.createElement('b'); b.textContent = who; d.append(b, document.createTextNode(t)); const L = $('log'), atEnd = L.scrollHeight - L.scrollTop - L.clientHeight < 40; L.appendChild(d); while (L.children.length > 60) L.firstChild.remove(); if (atEnd) L.scrollTop = L.scrollHeight; }
/* 플레이어와의 협약 끊기: 내 쪽에서 지우고, 상대에게도 알려요 (상대가 멀리 있거나 접속 중이 아니면 상대 쪽엔 늦게 반영돼요) */
function breakPal(o) { if (!PAL.has(o.id)) return; PAL.delete(o.id); save(); toast(`Broke the pact with ${o.tb}`); sfx('cancel', .4); log(`Broke the pact with ${o.tb}`, 'k');
  if (room) { rqSeq++; P.rq = { to: o.id, k: 'break', s: rqSeq * 1000 + Math.floor(Math.random() * 999), exp: NOW + 8 }; } }
function askBreakPal(o) { showDlg({ x: P.x, y: P.y, free: true }, o.tb, IMG['f_' + (JOBS[o.job] || JOBS.none).ch], `Break the pact with ${o.tb}?
If you do, you can attack each other and you lose the attack bonus when together.`, [["Break pact", () => { closeDlg(); breakPal(o); }], ["Cancel", closeDlg]]); }
function sendReq(o, k) { if (!room) { toast("No live connection"); return; } if (k === 'duel' && P.duel) { toast("Already in a duel"); return; } 
  rqSeq++; P.rq = { to: o.id, k, s: rqSeq * 1000 + Math.floor(Math.random() * 999), exp: NOW + 20 }; toast(`Sent a ${k === 'ally' ? "pact" : "duel"} request to ${o.tb}`); sfx('accept', .3); $('tribew').classList.add('hidden'); }
function startDuel(o, key) { P.duel = { id: o.id, key, until: NOW + 120 }; P.hs = []; o.hsSeen = o.lastHs || 0; P.hp = P.mhp; banner("Duel start!", `1:1 with the ${o.tb} adventurer! You lose when your HP runs out`); sfx('alert', .6); shake(3); log("Duel started (2 min)", 'k'); }
const inSafe = (x, y) => Math.hypot(x / TS - VX, y / TS - VY) < 20 || (INTR && !INTR.cave);
const whyTag = w => /안전/.test(w) ? "Safe zone" : /Lv\.5/.test(w) ? "Beginner protection (under Lv.5)" : /동맹/.test(w) ? "Allied" : "Protected";
const whyCode = w => /안전/.test(w) ? -2 : /Lv\.5/.test(w) ? -3 : /동맹/.test(w) ? -4 : -2;
// 이 상대를 때릴 수 있나? 이유 문자열(못 때림) 또는 '' (때릴 수 있음)
function pvpWhy(o) { if (!o || o.dead) return 'x'; if (P.duel && P.duel.id === o.id) return ''; if (!RU('pvp', 1)) return "The admin has turned off player attacks right now"; if (isBty(o.id) || isBty(MYID)) return ''; if (hasEv('peace')) return "You can't attack players during the peace event"; if (PAL.has(o.id)) return "You can't attack allies"; if (inSafe(P.x, P.y) || inSafe(o.x, o.y)) return "Hwanjang square and building interiors are safe zones";
  if (P.lv < 5 || (o.lv | 0) < 5) return "Beginners under Lv.5 are protected"; return ''; }
let pvpWarnT = 0;
function pvpHit(x, y, r, mult) { if (!P.hs) P.hs = []; for (const [, o] of others) { const d0 = Math.min(Math.hypot(o.x - x, o.y - y), Math.hypot(o.tx - x, o.ty - y)); if (o.dead || d0 > r + 10) continue; const why = pvpWhy(o);
    if (why) { if (why !== 'x' && NOW > pvpWarnT) { pvpWarnT = NOW + 2; toast(why); num(o.x, o.y - 28, whyTag(why), '#9ad0ff'); } continue; }
    const [d, crit] = playerDmg(mult), lvF = clamp(((o.lv | 0) + 10) / (P.lv + 10), .5, 1.6), dd = Math.max(1, Math.round(d * .35 * lvF)); /* 레벨 차이 보정: 고수는 덜, 초보는 더 아프게 */ hSeq++; P.hs.push([hSeq, dd, o.id, crit ? 1 : 0]); if (P.hs.length > 12) P.hs.shift(); P.combat = NOW; P.fightT = Date.now();
    o.pend = o.pend || {}; o.pend[hSeq] = NOW; o.flash = NOW + .15; burst('spark', o.x, o.y - 8, 3); sfx('hit', .25, 1.2); } }
function handleReq(o, s) {
  if (!P.ha) P.ha = []; if (!P.hs) P.hs = [];
  if (s.rq && s.rq.to === MYID && s.rq.k === 'break' && s.rq.s !== o.rqSeen) { o.rqSeen = s.rq.s; if (PAL.delete(o.id)) { save(); banner("Pact broken", `${o.tb} broke the pact`); sfx('cancel', .4); log(`${o.tb} broke the pact`, 'k'); } }
  if (s.rq && s.rq.to === MYID && s.rq.s !== o.rqSeen) { o.rqSeen = s.rq.s; const k = s.rq.k === 'duel' ? 'duel' : 'ally', key = o.id + ':' + s.rq.s; sfx('alert', .4);
    showDlg({ x: P.x, y: P.y, free: true }, o.tb, IMG['f_' + (JOBS[o.job] || JOBS.none).ch], `An adventurer (Lv.${o.lv}) ${k === 'ally' ? "proposed a pact! Allies get attack +10% when together" : "challenged you to a duel! 1:1 for 2 minutes (the loser ends at 30% HP)"}`, [
      ["Accept", () => { P.ak = { to: o.id, k, s: s.rq.s, exp: NOW + 15 }; if (k === 'ally') { PAL.add(o.id); banner("Pact signed!", `Allied with ${o.tb}`); save(); } else startDuel(o, key); closeDlg(); }],
      ["Decline", () => { P.ak = { to: o.id, k: 'no', s: s.rq.s, exp: NOW + 15 }; closeDlg(); }]]); }
  if (s.ak && s.ak.to === MYID && P.rq && s.ak.s === P.rq.s && P.rq.to === o.id) { const k = P.rq.k, key = MYID + ':' + P.rq.s; P.rq = null;
    if (s.ak.k === 'no') { toast(`${o.tb} declined`); sfx('cancel', .4); } else if (k === 'ally') { PAL.add(o.id); banner("Pact signed!", `Allied with ${o.tb}`); sfx('bonus', .5); save(); } else startDuel(o, key); }
  if (Array.isArray(s.hs)) { let mx = o.hsSeen || 0;
    for (const h of s.hs) { if (!Array.isArray(h)) continue; const q = +h[0] || 0, to = h[2] === undefined ? s.ht : h[2]; if (to !== MYID || q <= (o.hsSeen || 0)) continue; mx = Math.max(mx, q);
      { const w = pvpWhy(o); if (w) { P.ha.push([o.id, q, whyCode(w)]); continue; } } // 안전 지대 등: 무효
      P.lastPvpBy = o.id; P.lastPvpT = NOW; const got = hurtPlayer(clamp(+h[1] || 0, 0, P.mhp * .4), true); P.ha.push([o.id, q, got, h[3] ? 1 : 0]); if (got > 0 && !P.duel) { P.pvpT = NOW; if (NOW > (o.warnT || 0)) { o.warnT = NOW + 10; log(`The ${o.tb} adventurer is attacking you!`, 'k'); } } }
    if (P.ha.length > 16) P.ha.splice(0, P.ha.length - 16); if (mx > (o.hsSeen || 0)) P.haT = NOW; o.hsSeen = mx; o.lastHs = mx; }
  // 때린 쪽: 상대가 「맞았다」고 확인해준 것만 숫자로 보여줘요
  if (Array.isArray(s.ha)) for (const a of s.ha) { if (!Array.isArray(a) || a[0] !== MYID) continue; const q = +a[1] || 0; if (q <= (o.haSeen || 0)) continue; o.haSeen = q; if (o.pend) delete o.pend[q];
    const g = +a[2]; if (g > 0) { num(o.x, o.y - 22, '-' + g, a[3] ? '#ffd66b' : '#ff4a3a', true); o.flash = NOW + .18; o.myHitT = NOW; burst('spark', o.x, o.y - 8, a[3] ? 12 : 6, { up0: 40, up1: 120 }); fx(a[3] ? 'cutx' : 'claw', o.x, o.y - 8, { fps: 24, scale: a[3] ? 1.3 : 1 }); shake(a[3] ? 3 : 1.5); sfx(a[3] ? 'hit2' : 'hit', .5); if (a[3]) later(.05, () => sfx('impact', .4, .8)); if (!P.pvpHint) { P.pvpHint = 1; hint('pvp'); } } else if (g === 0) num(o.x, o.y - 22, "Dodge", '#aef'); else if (g <= -2) num(o.x, o.y - 22, g === -3 ? "Beginner protection (under Lv.5)" : g === -4 ? "Allied" : "Safe zone", '#9ad0ff'); }
  if (P.duel && P.duel.id === o.id && s.ls === P.duel.key) { P.duel = null; P.wins++; const g = 100 + o.lv * 10; P.gold += g; gainExp(Math.round(need(P.lv) * .08)); banner("Duel won!", `Defeated ${o.tb} · +${g}G`); sfx('bonus', .6); P.cheer = NOW + 1.5; save(); } }
async function initRoom() { for (let i = 0; i < 40 && !(window.claude && typeof window.claude.use === 'function'); i++) await new Promise(r => setTimeout(r, 250));
  if (!(window.claude && typeof window.claude.use === 'function')) return; try { room = await window.claude.use('room'); } catch (e) { room = null; } if (!room) return;
  room.onPeers(ch => { for (const p of ch.left) dropOther(p.peer); for (const p of ch.peers) if (!p.sameTab) syncOther(p); updOnline(); }, () => { room = null; updOnline(); }); updOnline(); }
function updOnline() { const n = others.size; $('online').textContent = room ? (n ? `${n + 1} online` : "Live connected") : "Solo play"; }
function syncOther(p) { const s = p.presence || {}; if (typeof s.x !== 'number' || typeof s.y !== 'number' || !JOBS[s.j]) { dropOther(p.peer); return; }
  let o = others.get(p.peer); if (!o) { o = { x: s.x, y: s.y, dir: 0, job: s.j, walk: 0, atk: 0, atkLen: .3, jump: 0, cheer: 0, fxSeq: Array.isArray(s.fx) ? s.fx[0] : 0, emS: Array.isArray(s.em) ? s.em[0] : 0, blSig: '' }; o.c = { e: o, remote: true }; others.set(p.peer, o); log("Another adventurer appeared", 'sys'); }
  o.job = s.j; o.wn = typeof s.wn === 'string' && WNAMES.has(s.wn) ? s.wn : null; o.rd = typeof s.rd === 'string' && AN[s.rd] ? s.rd : null; o.rt = Array.isArray(s.rt) && TRAILS[s.rt[0]] && TRAILS[s.rt[1]] ? s.rt : null; o.bt = clamp(+s.bt || 0, 0, 1); o.sw = s.sw ? 1 : 0; o.enh = clamp(s.en | 0, 0, 99); o.sl = Array.isArray(s.sl) && typeof s.sl[1] === 'number' && typeof s.sl[2] === 'number' ? { k: s.sl[0] === 1 ? 1 : 2, x: s.sl[1], y: s.sl[2] } : null;
  { const pt = Array.isArray(s.pt) ? s.pt.filter(a => Array.isArray(a) && AN[a[0]] && typeof a[1] === 'number' && typeof a[2] === 'number').slice(0, 3) : []; o.pc = o.pc || []; o.pc.length = pt.length;
    pt.forEach((a, i) => { const q = o.pc[i] || (o.pc[i] = { x: a[1], y: a[2], walk: 0, hf: 1 }); if (q.sp !== a[0]) { q.x = a[1]; q.y = a[2]; } q.sp = a[0]; q.tx = a[1]; q.ty = a[2]; netSample(q, a[1], a[2], netTime(o, s.tm)); q.dir = a[3] | 0; q.mv = !!a[4]; if (q.dir === 2) q.hf = -1; else if (q.dir === 3) q.hf = 1; }); } o.tx = s.x; o.ty = s.y; const stt = netTime(o, s.tm); netSample(o, s.x, s.y, stt); o.dir = s.d | 0; o.mv = !!s.m; o.name = "Adventurer"; o.lv = s.l | 0; o.hp = clamp(+s.h || 0, 0, 1); { const was = o.dead; o.dead = !!s.dd; if (!was && o.dead && (NOW - (o.myHitT || -99) < 5 || Object.values(o.pend || {}).some(t => NOW - t < 5))) pvpKO(o); }
  o.id = typeof s.id === 'string' ? s.id.slice(0, 16) : p.peer; o.tb = typeof s.tb === 'string' && s.tb ? s.tb.slice(0, 20) : "Wandering tribe";
  if (!(o.chatUntil > Date.now())) { o.chat = typeof s.c === 'string' && Date.now() - (+s.ct || 0) < 7000 ? (hasInfo(s.c) ? "(hidden: personal info)" : censor(s.c.slice(0, 80))) : ''; if (o.chat && o.lastChat !== s.ct) { o.lastChat = s.ct; chatLine(`${o.tb} adventurer`, o.chat); } }
  if (Array.isArray(s.em) && s.em[0] !== o.emS) { o.emS = s.em[0]; const i = s.em[1] | 0; if (i >= 0 && i < EMO.length) o.emo = { i, t: NOW + 2.6 }; }
  if (!DB && Array.isArray(s.b)) { const sig = JSON.stringify(s.b).length + ':' + (s.tbid || ''); if (sig !== o.blSig) { o.blSig = sig; WB.set(o.id, parsePB({ n: o.name, tb: s.tbid, l: s.b })); rebuildSets(); } }
  if (!DB && s.tr && typeof s.tbid === 'string' && s.tbid) TRB.set(s.tbid.slice(0, 24), parseTribe(s.tbid.slice(0, 24), { name: s.tr.n, col: s.tr.c, lname: s.tr.l, cx: s.tr.x, cy: s.tr.y, leader: o.id }));
  if (Array.isArray(s.fx) && s.fx[0] !== o.fxSeq) { o.fxSeq = s.fx[0]; const [, k, x, y, d] = s.fx; if (typeof x === 'number') { o.tx = x; o.ty = y; netSample(o, x, y); o.dir = d | 0; } if (k === 'cannon') cannonShot(o.c); else if (k === 'gun') { const d = Object.values(IT).find(x => x.gun && x.wp === o.wn); if (d) { o.gunKick = NOW + .1; gunShot(o.c, d, 1); } } else if (SK[o.job] && SK[o.job][k]) { try { SK[o.job][k].run(o.c); } catch (e) {} } }
  handleReq(o, s); }
function pvpKO(o) { if (isBty(o.id)) net3({ t: 'bclaim', id: o.id }); P.st.pk = (P.st.pk || 0) + 1; P.kos = (P.kos || 0) + 1; const st = NOW - (P.koT || -99) < 20 ? (P.koS || 0) + 1 : 1; P.koS = st; P.koT = NOW;
  fx('explosion', o.x, o.y - 10, { scale: 1.6 }); fx('smoke', o.x, o.y - 12, { add: false, alpha: .8, scale: 1.8 }); burst('spark', o.x, o.y - 8, 26, { up0: 80, up1: 200 }); later(.08, () => fx('pillar', o.x, o.y - 18, { add: false }));
  num(o.x, o.y - 34, 'K.O.!', '#ff3a2a', true); shake(7); sfx('boom', .6); later(.12, () => sfx('hit2', .6, .7)); later(.35, () => sfx('bonus', .55));
  banner0(st >= 3 ? `${st} kill streak!!` : st === 2 ? "Double kill!" : "Kill!", `Defeated the ${o.tb === "our tribe" ? "Wanderer" : o.tb} adventurer (Lv.${o.lv}) · total ${P.kos}`); log(`⚔ Defeated the ${o.tb === "our tribe" ? "Wanderer" : o.tb} adventurer! (streak ${st})`, 'k'); save(); }
function dropOther(id) { const o = others.get(id); if (!o) return; others.delete(id); if (!DB && WB.delete(o.id)) rebuildSets(); if (P.duel && P.duel.id === o.id) { P.duel = null; toast("Your opponent fled. Duel void!"); } log("An adventurer left", 'sys'); }
// 다른 플레이어 위치: 그 사람 화면에서 실제로 지나간 점들을 순서대로 따라가요 (벽을 가로지르지 않음)
const NDELAY = .11;
// 다른 사람 위치: 보낸 쪽 시각(tm)을 내 시계로 맞춰 저장해요. 도착이 들쭉날쭉해도 움직임은 일정해요
function netTime(o, tm) { if (typeof tm !== 'number' || !isFinite(tm)) return NOW; const d = NOW * 1000 - tm; if (o.toff == null || d < o.toff || Math.abs(d - o.toff) > 2000) o.toff = d; else o.toff += (d - o.toff) * .01;
  const late = Math.max(0, (d - o.toff) / 1000); o.jd = o.jd == null ? late : o.jd * .92 + late * .08; o.jv = o.jv == null ? 0 : o.jv * .92 + Math.abs(late - o.jd) * .08;
  if (o.lastTm != null && tm > o.lastTm) { const iv = (tm - o.lastTm) / 1000; if (iv < .2) o.iv = o.iv == null ? iv : o.iv * .9 + iv * .1; } o.lastTm = tm; return (tm + o.toff) / 1000; }
// 목표 보간 지연 = 보내는 간격 1.5배 + 평균 늦음 + 흔들림 4배 (0.08~0.35초)
function netDelay(o) { return clamp((o.iv || .05) * 1.5 + (o.jd || 0) + 4 * (o.jv || 0), .08, .35); }
function netSample(o, x, y, t = NOW) { const b = o.buf || (o.buf = []), l = b[b.length - 1];
  if (l && Math.hypot(l.x - x, l.y - y) > 96 + 420 * Math.max(0, t - l.t)) { b.length = 0; o.x = x; o.y = y; o.sx = x; o.sy = y; } // 순간이동(입장·부활)은 바로
  if (l && t <= l.t) { if (t > l.t - .001) { l.x = x; l.y = y; } return; } b.push({ t, x, y }); if (b.length > 40) b.shift(); }
// 버퍼에서 (지금 - 지연) 시각의 위치. 다음 위치가 늦으면 같은 속도로 0.15초까지만 이어가요
function netTarget(o) { const b = o.buf; if (!b || !b.length) return null; const rt = NOW - (o.nd || NDELAY); while (b.length > 2 && b[1].t <= rt) b.shift();
  if (b.length >= 2 && rt <= b[b.length - 1].t) { let a = b[0], c = b[1]; for (let i = 0; i < b.length - 1; i++) if (b[i].t <= rt && b[i + 1].t >= rt) { a = b[i]; c = b[i + 1]; break; }
    const k = c.t > a.t ? clamp((rt - a.t) / (c.t - a.t), 0, 1) : 1, dt0 = Math.max(.03, c.t - a.t); o.vx = (c.x - a.x) / dt0; o.vy = (c.y - a.y) / dt0; return [a.x + (c.x - a.x) * k, a.y + (c.y - a.y) * k]; }
  const l = b[b.length - 1], late = Math.min(.25, Math.max(0, rt - l.t)); if (o.mv && o.vx != null && Math.hypot(o.vx, o.vy) < 260) return [l.x + o.vx * late, l.y + o.vy * late]; return [l.x, l.y]; }
function netPlace(o, x, y) { if (!blocked(x, y)) { o.x = x; o.y = y; return; } if (!blocked(x, o.y)) { o.x = x; return; } if (!blocked(o.x, y)) o.y = y; }
function netFollow(e, dt) { const g = netTarget(e); if (!g) return; const d = Math.hypot(g[0] - e.x, g[1] - e.y), k = d > 160 ? 1 : 1 - Math.exp(-dt * 20); e.x += (g[0] - e.x) * k; e.y += (g[1] - e.y) * k; }
// 캐릭터끼리 안 겹치게: 내 캐릭터를 가까운 사람·주민에게서 살짝 밀어내요 (상대도 자기 화면에서 똑같이 밀려나요)
// 다른 캐릭터 쪽으로 파고드는 움직임은 빼고, 옆으로 비껴가는 건 그대로
function sepBlock(mx, my) { const R = (P.ride ? 13 : 10); const near = []; for (const [, o] of others) if (!o.dead) near.push([o.x, o.y, R + (o.rd ? 4 : 0)]); for (const n of NPCS) near.push([n.x, n.y, R]); for (const v of VILLS) near.push([v.x, v.y, R]);
  for (const [x, y, r] of near) { const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); if (d >= r + 2 || d < .01) continue; const nx = dx / d, ny = dy / d, dot = mx * nx + my * ny; if (dot > 0) { mx -= nx * dot; my -= ny * dot; } } return [mx, my]; }
// 몬스터·동물·펫끼리 밀어내기 (화면 근처만, 살살)
function sepCrowd(dt) { const L = []; const vx0 = cam.x - 40, vx1 = cam.x + VWp + 40, vy0 = cam.y - 40, vy1 = cam.y + VHp + 40;
  for (const m of mobs) if (!m.dead && !m.boss && m.x > vx0 && m.x < vx1 && m.y > vy0 && m.y < vy1) L.push([m, (m.r || 6) + 1]); if (!INTR || INTR.cave) for (const p of P.pets) if (p !== P.ride) L.push([p, 6]);
  if (L.length > 80) L.length = 80; const pr = [P.x, P.y, P.ride ? 12 : 8];
  for (let i = 0; i < L.length; i++) { const [a, ra] = L[i]; let px = 0, py = 0;
    for (let j = 0; j < L.length; j++) { if (i === j) continue; const [b, rb] = L[j]; if (!!(a.t && a.t.fly) !== !!(b.t && b.t.fly)) continue; const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), rr = ra + rb - 2; if (d >= rr) continue; if (d < .01) { px += (i < j ? 1 : -1); continue; } const k = (rr - d) / rr; px += dx / d * k; py += dy / d * k; }
    if (px || py) { const vx = clamp(px, -1, 1) * 35 * dt, vy = clamp(py, -1, 1) * 35 * dt; a.sepX = (a.sepX || 0) * .7 + vx * .3; a.sepY = (a.sepY || 0) * .7 + vy * .3; moveEnt(a, a.sepX, a.sepY); } } }
function sepChars(dt) { if (P.moving) return; const R = P.ride ? 13 : 10; let px = 0, py = 0; /* 걷는 중엔 sepBlock 만 (서로 밀다가 떨리는 것 방지) */
  const push = (x, y, r) => { const dx = P.x - x, dy = P.y - y, d = Math.hypot(dx, dy); if (d >= r - 1.5) return; const k = (r - d) / r; if (d < .01) { px += (MYID.charCodeAt(0) % 2 ? 1 : -1) * k; return; } px += dx / d * k; py += dy / d * k; };
  for (const [, o] of others) if (!o.dead) push(o.x, o.y, R + (o.rd ? 4 : 0)); for (const n of NPCS) push(n.x, n.y, R); for (const v of VILLS) push(v.x, v.y, R); for (const a of allies) push(a.x, a.y, R);
  if (px || py) moveEnt(P, clamp(px, -1.5, 1.5) * 90 * dt, clamp(py, -1.5, 1.5) * 90 * dt); }
function updOthers(dt) { for (const [, o] of others) { { if (!o.buf) o.buf = [{ t: NOW, x: o.tx, y: o.ty }]; const g = netTarget(o);
      { const tg = netDelay(o); o.nd = o.nd == null ? tg : o.nd + (tg - o.nd) * Math.min(1, dt * (tg > o.nd ? 3 : .4)); } /* 늘릴 땐 빨리, 줄일 땐 천천히 (재생 속도가 눈에 띄게 안 바뀌게) */
      if (g) { const d = Math.hypot(g[0] - o.x, g[1] - o.y); if (d > 240) { o.x = g[0]; o.y = g[1]; } else { const k = 1 - Math.exp(-dt * 20); o.x += (g[0] - o.x) * k; o.y += (g[1] - o.y) * k; } } } /* 벽 판정 없이 그 사람이 실제로 지나간 길을 그대로 (날거나 헤엄치는 탈것도 안 걸림) */
    if (o.mv) o.walk += dt; if (o.pc) for (const q of o.pc) { q.nd = o.nd; netFollow(q, dt); if (q.mv) q.walk += dt; } } }
function pushPresence(moving) { if (!room || NOW - lastPres < (moving || P.moving || NOW - P.combat < 1 ? .05 : .25)) return; lastPres = NOW; if (!P.hs) P.hs = []; if (!P.ha) P.ha = []; if (P.hs.length && NOW - P.combat > 3) P.hs.length = 0; if (P.ha.length && NOW - (P.haT || 0) > 3) P.ha.length = 0;
  if (P.rq && NOW > P.rq.exp) { if (P.rq.k !== 'break') toast("The request expired"); P.rq = null; } if (P.ak && NOW > P.ak.exp) P.ak = null; if (P.lost && NOW - P.lostT > 10) P.lost = null;
  room.presence({ tm: Math.round(performance.now()), v: 4, pl: INTR ? (INTR.cave ? 'c:' + INTR.skey : 'b:' + INTR.b.tx + ',' + INTR.b.ty) : '', wn: eqSprite() || wpnOf(P.job, P.wt[P.job] || 0), rd: P.ride ? P.ride.sp : null, rt: P.ride ? [tuneOf(P.ride).t, tuneOf(P.ride).dt, P.drift ? 1 : 0] : null, bt: P.sail && P.boat ? +(P.boat.hp / boatMax()).toFixed(2) || .01 : 0, sw: P.swim ? 1 : 0, en: P.enh, sl: P.sleep ? [P.sleep.k, Math.round(P.sleep.x), Math.round(P.sleep.y)] : null, pt: INTR ? null : P.pets.filter(p => p !== P.ride).slice(0, 3).map(p => [p.sp, Math.round(p.x), Math.round(p.y), p.dir, p.moving ? 1 : 0]), id: MYID, n: '', tb: tribeName(), j: P.job, x: Math.round(P.x), y: Math.round(P.y), d: P.dir, m: moving ? 1 : 0, l: P.lv, h: +(P.hp / P.mhp).toFixed(2), dd: P.dead ? 1 : 0, c: window.__NET && window.__NET.chat ? null : chatMsg || null, ct: chatAt || null, fx: lastFx,
    em: P.emo ? [P.emo.s, P.emo.i] : null, b: DB ? null : P.builds.map(b => [b.k, b.tx, b.ty]), tbid: P.tribe || '', tr: !DB && myT() ? { n: myT().name, c: myT().col, l: '', x: myT().cx, y: myT().cy } : null, rq: P.rq ? { to: P.rq.to, k: P.rq.k, s: P.rq.s } : null, ak: P.ak ? { to: P.ak.to, k: P.ak.k, s: P.ak.s } : null,
    hs: P.hs.length ? P.hs : null, ht: P.duel ? P.duel.id : null, ha: P.ha.length ? P.ha : null, ls: P.lost, x2: window.__TMX ? window.__TMX() : null }).catch(() => {}); }

// ───── 저장 ─────
const SAVE = 'hwanjang2d_v2';
function save() { try { localStorage.setItem(SAVE, JSON.stringify({ sat: Date.now(), name: P.name, job: P.job, lv: P.lv, exp: P.exp, gold: P.gold, enh: P.enh, pots: P.pots, q: P.q, qid: questDef().id || '', qs: P.qs, qc: P.qc, qb: P.qb, qdone: P.qdone.slice(0, 80), qv: 2, kills: P.kills,
  cut: [...CUT].slice(-6000).map(([k, t]) => [k, Math.floor(t / 60000)]), res: P.res, kit: P.kit, clr: P.clr, prod: P.prod, crop: P.crop, hun: P.hun, thr: P.thr, vt: P.vt, pack: P.pack, flagCarry: P.flagCarry ? 1 : 0, flagDone: P.flagDone ? 1 : 0, daily: P.daily, streak: P.streak, dex: P.dex, dexM: P.dexM, tmp: Math.round(P.tmp), slp: Math.round(P.slp), sick: Math.round(P.sick), bleed: Math.round(P.bleed), hints: P.hints, stash: P.stash, inv: P.inv.slice(0, MAXSLOT).map(e => [e.k, e.n, e.t, e.u || 0]), eq: P.eq, pets: P.pets.map(p => [p.sp, Math.round(p.hun), Math.round(p.thr), p.stay ? 1 : 0, p.tune || 0]), boat: P.boat, stn: P.stn, farmGift: P.farmGift || 0, builds: P.builds.map(b => [b.k, b.tx, b.ty, b.dec || 0, bornMin(b)]), col: P.col, conq: P.conq, wins: P.wins, tribes: SAVED_T, pal: [...PAL].slice(0, 50), tribe: P.tribe, tribeInfo: P.tribeInfo || (myT() && myT().leader === MYID ? myT() : null), ach: P.ach, st: P.st, wt: P.wt, lstore: P.lstore || null, ext: window.__EXTS ? window.__EXTS() : null, seenRaid: P.seenRaid || 0 })); } catch (e) {} }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (s && typeof s.lv === 'number') { if (s.clog) window.__CLOG = 1; return s; }
  const o = JSON.parse(localStorage.getItem('hwanjang2d_v1') || 'null'); if (o && typeof o.lv === 'number') { o.q = (o.q || 0) >= 2 ? o.q + 1 : o.q || 0; return o; } } catch (e) {} return null; }

// ───── 렌더 ─────
const FONT = () => `${11 * Math.max(1, Math.round(DPR))}px Galmuri11`;
let lastEvict = 0;
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#5bb7d6'; ctx.fillRect(0, 0, cv.width, cv.height);
  let sx = 0, sy = 0; if (shakeA > 0) { sx = rnd(-1, 1) * shakeA; sy = rnd(-1, 1) * shakeA; }
  ctx.setTransform(Z, 0, 0, Z, Math.round(sx * Z), Math.round(sy * Z)); ctx.imageSmoothingEnabled = false;
  cam.x = Math.round(cam.x); cam.y = Math.round(cam.y);
  const S = CH * TS, c0 = Math.floor(cam.x / S), c1 = Math.floor((cam.x + VWp) / S), r0 = Math.floor(cam.y / S), r1 = Math.floor((cam.y + VHp) / S);
  if (INTR) { ctx.fillStyle = '#14110f'; ctx.fillRect(cam.x - cam.x - 10, -10, VWp + 20, VHp + 20); ctx.drawImage(INTR.cv, IOX * TS - cam.x, -cam.y); }
  else for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) ctx.drawImage(chunkCanvas(tchunk(cx, cy)), cx * S - cam.x, cy * S - cam.y);
  drawRipples(); drawLava(); drawFX(1); drawBossUnder();
  if (NOW - lastEvict > 3) { lastEvict = NOW; for (const [, c] of TCH) if (c.cv && (Math.abs(c.cx - (c0 + c1) / 2) > 4 || Math.abs(c.cy - (r0 + r1) / 2) > 4)) c.cv = null; }
  // y 정렬 목록
  const L = [], vx0 = cam.x - 64, vx1 = cam.x + VWp + 64, vy0 = cam.y - 16, vy1 = cam.y + VHp + 160;
  const addO = o => { if (o.y < vy0 || o.y - (o.h + 2) * TS > vy1 || (o.tx + o.w) * TS < vx0 || o.tx * TS > vx1) return; L.push([GROUNDK.has(o.key) ? -1e9 + o.y : o.y, 0, o]); };
  if (INTR) for (const o of INTR.objs) { L.push([o.y, 0, o]); }
  if (INTR && INTR.cave) for (const ch of INTR.chests) L.push([ch.y, 1, ch]);
  for (let i = DYING.length - 1; i >= 0; i--) { if (NOW - DYING[i].t > 1.05) DYING.splice(i, 1); else if (!INTR) L.push([DYING[i].y, 8, DYING[i]]); }
  if (!INTR) for (let cy = r0 - 1; cy <= r1 + 1; cy++) for (let cx = c0 - 1; cx <= c1 + 1; cx++) { const c = tchunk(cx, cy); for (const o of c.objs) addO(o); for (const ch of c.chests) if (ch.x > vx0 && ch.x < vx1 && ch.y > vy0 && ch.y < vy1) L.push([ch.y, 1, ch]); }
  if (!INTR) { for (const b of P.builds) addO(b); for (const [, w] of WB) for (const b of w.list) addO(b); for (const o of VPROPS) addO(o); }
  for (const v of VILLS) if (v.x > vx0 && v.x < vx1 && v.y > vy0 && v.y < vy1) L.push([v.y, 7, v]);
  for (const n of NPCS) if (n.x > vx0 && n.x < vx1 && n.y > vy0 && n.y < vy1) L.push([n.y, 2, n]);
  for (const m of mobs) if (m.x > vx0 && m.x < vx1 && m.y > vy0 && m.y < vy1) L.push([m.y, 3, m]);
  for (const [, o] of others) { L.push([o.y, 4, o]); if (o.pc) for (const q of o.pc) L.push([q.y, 11, q]); }
  for (const a of allies) L.push([a.y, 6, a]);
  if (!INTR || INTR.cave) for (const p of P.pets) if (p !== P.ride) L.push([p.y, 10, p]); if (!INTR) for (const e of drawFarmDemo()) L.push(e);
  if (started) L.push([P.y, 5, P]);
  { const v = (x, y) => Math.abs(x - P.x) < VWp && Math.abs(y - P.y) < VHp; for (const g of GI) if (v(g.x, g.y)) L.push([g.y - .5, 12, g]); for (const [, g] of GD) if (v(g.x, g.y) && !!INTR === g.x < (IOX + 400) * TS) L.push([g.y - .5, 13, g]); for (const c of coins) L.push([c.y - .5, 14, c]); }
  for (const r of L) r[0] += flyZ(r[1], r[2]); L.sort((a, b) => a[0] - b[0]);
  // 내 캐릭터 앞을 가리는 지붕·천막·나무는 반투명하게 (뒤에 들어가도 보이게)
  let pDrawn = false; const pr = started && !P.dead ? [P.x - 9, P.y - (P.ride ? 30 : 22), P.x + 9, P.y] : null;
  const covers = e => pr && pDrawn && e.h && !(e.k && isFlat(e.k)) && e.tx * TS < pr[2] && (e.tx + e.w) * TS > pr[0] && e.y - e.h * TS < pr[3] && e.y > pr[1];
  for (const [, k, e] of L) {
    if (k === 5) pDrawn = true;
    if (k === 0) { if (e.demo) drawCropAt(e.tx, e.ty, e.st, e.wet); else drawObj(e, (e.looted ? .55 : 1) * (covers(e) ? .4 : 1)); }
    else if (k === 10) drawPet(e);
    else if (k === 11) drawAnimalAt(e.sp, e.x, e.y, e.dir, e.mv, e.walk, e.hf, false, 1);
    else if (k === 8) drawDying(e);
    else if (k === 12) drawGIone(e.k, e.x, e.y, e.z, NOW);
    else if (k === 13) drawGIone(e.k, e.x, e.y, 0, NOW);
    else if (k === 14) ctx.drawImage(IMG.coin, Math.round(e.x - 3 - cam.x), Math.round(e.y + e.z - 3 - cam.y));
    else if (k === 1) drawChest(e);
    else if (k === 2 && e.act === 'xtree') drawXtree(e);
    else if (k === 2) drawChar(e.ch, e.x, e.y, e.dir, e.moving ? Math.floor(e.walk * 7) % 4 : 0);
    else if (k === 3) drawMob(e);
    else if (k === 4) { drawPlayerLike(e, JOBS[e.job], e.mv, e.dead ? .5 : 1); if (e.flash > NOW) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .55; drawPlayerLike(e, JOBS[e.job], e.mv, 1); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; } }
    else if (k === 7) drawChar(e.ch, e.x, e.y, e.dir, e.moving ? Math.floor(e.walk * 7) % 4 : 0);
    else if (k === 6) drawChar(e.ch, e.x, e.y, e.dir, NOW < e.atk ? 4 : e.moving ? Math.floor(e.walk * 8) % 4 : 0, false, NOW > e.until - 3 && Math.floor(NOW * 8) % 2 ? .5 : 1);
    else drawPlayerLike(P, JOBS[P.job], P.moving, P.dead ? .4 : (NOW < P.ifr && Math.floor(NOW * 20) % 2 ? .5 : 1));
  }
  if (placing) { const [tx, ty] = ghostPos(), why = canPlace(placing.k, tx, ty); drawObj(mkBuild(placing.k, tx, ty), why ? (Math.floor(NOW * 6) % 2 ? .2 : .4) : .75); }
  drawProj(); drawBossOver(); drawParts(); drawFires();
  if (P.flagCarry && !P.dead) { const t = myT(), d = OB['tb' + ((t && t.col) | 0)]; if (d && IMG[d[0]]) ctx.drawImage(IMG[d[0]], d[1] * 16, d[2] * 16, 16, 32, Math.round(P.x + 4 - cam.x), Math.round(P.y - 40 - cam.y), 16, 32); }
  drawFX(); drawSky(); if (started) drawQuestArrow(); if (FISH) { drawWeapon('Stick', P.x, P.y, P.dir, FISH.bite ? .75 + Math.sin(NOW * 30) * .05 : NOW - FISH.t0 < .35 ? (NOW - FISH.t0) / .35 : .95);
    const bob = IMG.ic_seed; if (bob) { const dip = FISH.bite ? 3 + Math.sin(NOW * 30) * 2 : Math.sin(NOW * 3) * 1; ctx.drawImage(bob, Math.round(FISH.x - 4 - cam.x), Math.round(FISH.y - 8 + dip - cam.y), 8, 8); }
    if (FISH.bite && IMG.emo21) ctx.drawImage(IMG.emo21, Math.round(FISH.x - 7 - cam.x), Math.round(FISH.y - 28 - cam.y)); }
  if (CATCH) { const k = (NOW - CATCH.t) / .55; if (k > 1) CATCH = null; else { const im = CATCH.k === 'coin' ? IMG.coin : IMG.ic_fish; if (im) { const x = CATCH.x + (P.x - CATCH.x) * k, y = CATCH.y + (P.y - 14 - CATCH.y) * k - Math.sin(k * Math.PI) * 30, sc = CATCH.big ? 1.6 : 1.2; ctx.drawImage(im, Math.round(x - 6 * sc - cam.x), Math.round(y - 6 * sc - cam.y), Math.round(12 * sc), Math.round(12 * sc)); } } }
  drawWeather(1 / 60);
  { const nk = INTR || !SET.night ? 0 : nightK(); if (nk > .01) { if (!window.__nc) { window.__nc = document.createElement('canvas'); } const nc = window.__nc, W = Math.ceil(VWp) + 4, H = Math.ceil(VHp) + 4; if (nc.width !== W || nc.height !== H) { nc.width = W; nc.height = H; }
      const g = nc.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = `rgba(7,9,32,${.88 * nk})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r) => { const gx = x - cam.x + 1, gy = y - cam.y + 1; if (gx < -r || gy < -r || gx > W + r || gy > H + r) return; const gr = g.createRadialGradient(gx, gy, r * .2, gx, gy, r); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(gx, gy, r, 0, 7); g.fill(); };
      if (started) hole(P.x, P.y - 8, 62); for (const [, f] of FIRE3) hole(f.x * TS + 8, f.y * TS, 52); if (W3.boss) hole(W3.boss.x * TS, W3.boss.y * TS - 40, 150); if (disOn() === 'lava') hole(P.x, P.y, 190); for (const [, o] of others) hole(o.x, o.y - 8, 46); for (const n of NPCS) hole(n.x, n.y - 8, 30);
      for (const L of LIGHTS) hole(L[0], L[1], L[2]); ctx.drawImage(nc, -1, -1); } if (INTR && INTR.dg) dgDark(); }
  // 이모트 (머리 위)
  const emoAt = (em, x, y) => { if (!em || NOW > em.t) return; const im = IMG['emo' + EMO[em.i]]; if (!im) return; const b = 0; ctx.drawImage(im, Math.round(x - 7 - cam.x), Math.round(y - 36 + b - cam.y)); };
  if (started) emoAt(P.emo, P.x, P.y); for (const [, o] of others) emoAt(o.emo, o.x, o.y); for (const v of VILLS) emoAt(v.emo, v.x, v.y);
  // 화면 좌표 텍스트
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.font = FONT(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  const SC = (x, y) => [Math.round((x - cam.x) * Z + sx * Z), Math.round((y - cam.y) * Z + sy * Z)];
  const text = (t, x, y, col, lw = 3) => { ctx.lineWidth = lw * DPR; ctx.strokeStyle = '#000'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); }; window.__SC = SC; window.__TXT = text;
  if (started) {
    for (const n of NPCS) { if (Math.abs(n.x - P.x) > VWp || Math.abs(n.y - P.y) > VHp) continue; const [x, y] = SC(n.x, n.y - 18); const qn = QT && QT.n && Math.hypot(n.x - QT.x, n.y - QT.y) < 3; text(qn ? '❗ ' + n.n : n.n, x, y, qn ? '#7dff6a' : '#ffd66b');
      if (n.act === 'quest' && P.qs !== 1) { ctx.drawImage(P.qs === 2 ? IMG.emo2 : IMG.emo, x - 7 * Z / 2, y - 24 * DPR - 13 * Z / 2 * 1.2, 14 * Z / 2 * 1.2, 13 * Z / 2 * 1.2); } }
    if (INTR && INTR.cave) { for (const ch of INTR.chests) { if (ch.open > NOW || ch.tier < 1 || Math.abs(ch.x - P.x) > 110 || Math.abs(ch.y - P.y) > 90) continue; const [x, y] = SC(ch.x, ch.y - 18); text(CT[ch.tier].n, x, y, CT[ch.tier].col); } }
    else if (!INTR) nearChunks(1, c => { for (const ch of c.chests) { if (ch.open > NOW || ch.tier < 1 || Math.abs(ch.x - P.x) > 110 || Math.abs(ch.y - P.y) > 90) continue; const [x, y] = SC(ch.x, ch.y - 18); text(CT[ch.tier].n, x, y, CT[ch.tier].col); } });
    for (const T of nearbyTribes(1)) { if (Math.abs(T.x - P.x) > VWp || Math.abs(T.y - P.y) > VHp + 100) continue; const [x, y] = SC(T.x, (T.cy - 11) * TS - 4); text(`${T.name} · Lv.${T.lv} · ${STN[T.st]}`, x, y, STC[T.st], 4); }
    if (P.home && Math.abs(P.home.x - P.x) < VWp && Math.abs(P.home.y - P.y) < VHp) { const b = P.home.b; const [x, y] = SC(P.home.x, b.ty * TS - 4); text(`My home · ${rotTxt(b)} left`, x, y, rotStage(b) >= 2 ? '#ffb27a' : '#9ff'); }
    if (!INTR) { const f0 = ctx.font; ctx.font = `${10 * Math.max(1, Math.round(DPR))}px Galmuri11`; const lb = b => { const cx = (b.tx + b.w / 2) * TS, by = (b.ty + b.h) * TS; if (Math.abs(cx - P.x) > VWp * .6 || Math.abs(by - P.y) > VHp * .65 || isFlagB(b.k) || (P.home && P.home.b === b) || RUIN.has(K2(b.tx, b.ty)) || (TRAPK && TRAPK[b.k] && !b.mine)) return; if (window.__FLATK && window.__FLATK.has(b.k)) return; if ((isWallB(b.k) || isFlat(b.k) || (TRAPK && TRAPK[b.k])) && Math.hypot(cx - P.x, by - 8 - P.y) > 26) return; const top = OBX[b.k] ? by - OBX[b.k].height : b.ty * TS - (isWallB(b.k) ? TS : 0), [x, y] = SC(cx, top - 2), r = rotStage(b); text(`${rotTxt(b)} left`, x, y, r >= 3 ? '#ff7a6a' : r === 2 ? '#ffb27a' : r === 1 ? '#ffe9a0' : '#d8ffd0'); }; for (const b of P.builds) lb(b); for (const [, w] of WB) for (const b of w.list) lb(b); ctx.font = f0; }
    for (const [, t] of TRB) { if (Math.abs(t.cx * TS - P.x) > VWp || Math.abs(t.cy * TS - P.y) > VHp || !tribeBuilds(t.id)) continue; const [x, y] = SC(t.cx * TS + 8, t.cy * TS - 40);
      text(`${t.name} · ${TLV[tribeLv(t.id)][1]}`, x, y, t.id === P.tribe ? '#9ff' : '#f0e6a0', 4); }
    if (window.__OHS) window.__OHS(); for (const m of mobs) { if (m.dead || Math.hypot(m.x - P.x, m.y - P.y) > 160) continue; const [x, y] = SC(m.x, m.y - m.h - 4); if (window.__BTY) window.__BTY(m, x, m.wb ? SC(m.x, m.y - m.d.fh * m.d.sc * .72)[1] : y - 4 * DPR); if (m.aggro || m.hp < m.mhp || m.boss) { const bw = (m.wb ? 0 : m.boss ? 60 : m.chief ? 34 : 22) * Z / 2, bh = 3 * Z / 2; ctx.fillStyle = '#000'; ctx.fillRect(x - bw / 2 - 1, y, bw + 2, bh + 2); ctx.fillStyle = m.boss ? '#ff3a2a' : '#e8484f'; ctx.fillRect(x - bw / 2, y + 1, bw * m.hp / m.mhp, bh); }
      text(m.wb ? m.name : `Lv.${m.lv} ${m.name}`, x, m.wb ? SC(m.x, m.y - m.d.fh * m.d.sc * .72)[1] : y - 4 * DPR, m.tribe ? STC[m.tribe.st] : m.boss ? '#ff7a5a' : m.elite ? '#ffb64a' : '#fff'); }
    for (const a of allies) { const [x, y] = SC(a.x, a.y - 18); text(a.name, x, y, '#7dff8a'); }
    for (const [, o] of others) { const [x, y] = SC(o.x, o.y - (o.rd ? 26 : 18)); const duel = P.duel && P.duel.id === o.id; if (window.__OHD) window.__OHD(o, x, y); if (window.__TML && window.__TML(o, x, y)) {} else if (duel || PAL.has(o.id)) text(duel ? "[Duel]" : "[Ally]", x, y, duel ? '#ff7a5a' : '#7dff8a'); if (isBty(o.id)) text("☠ Bounty", x, y - 12 * DPR, '#ff5a4a', 4); if (o.bt) { const w = 36 * Z / 2; ctx.fillStyle = '#000'; ctx.fillRect(x - w / 2 - 1, y - 40 * Z / 2, w + 2, 6); ctx.fillStyle = '#e8a23a'; ctx.fillRect(x - w / 2, y - 40 * Z / 2 + 1, w * o.bt, 4); } if (o.chat) bubble(o.chat, x, y - 6 * DPR); }
    const [px, py] = SC(P.x, P.y - 18); if (chatMsg && Date.now() - chatAt < 7000) bubble(chatMsg, px, py - 6 * DPR);
    const pr = $('prompt');
    if (placing) { const [tx, ty] = ghostPos(), why = canPlace(placing.k, tx, ty); pr.classList.remove('hidden'); st('prompt', `${placing.b.n}: ${why || "F/click = place"} · Esc cancel · wood ${P.res.w} stone ${P.res.s}`); }
    else { const ni = nearestInteract(); if (P.sail && !P.dead) { pr.classList.remove('hidden'); st('prompt', "J  cannon · V  leave boat"); } else if (ni && !dlgOpen && !P.dead) { pr.classList.remove('hidden'); st('prompt', ni.dgo ? ni.dgo.pr : ni.fire3 ? `F  spray water to put out fire (water ${bag('water') + bag('rwater')})` : ni.npc ? `F  talk to ${ni.npc.n}` : ni.chest ? `F  open ${CT[ni.chest.tier].n}` : ni.chief ? `F  talk to the ${ni.chief.tribe.name} chieftain` : ni.herb ? "F  pick flower (herb)" : ni.water ? "F  draw water" : ni.cookf ? `F  cook rice / grill meat at campfire (grain ${bag('grain')} · raw meat ${bag('rawmeat')})` : ni.gd ? (ni.gd.k === 'pack' ? `F  ${P.pack && P.pack.id === ni.gd.id ? "Recover my backpack" : "Loot dropped backpack"} (${Object.keys(ni.gd.c || {}).length} kinds)` : `F  pick up ${ni.gd.n} ${IT[ni.gd.k].n}`) : ni.pet ? `F  care for ${ni.pet.nm} (fullness ${Math.round(ni.pet.hun)} · hydration ${Math.round(ni.pet.thr)})${AN[ni.pet.sp].ride ? " · V ride" : ''}` : ni.tame ? `F  tame ${AN[ni.tame.t.sp].n} (food: ${AN[ni.tame.t.sp].food.map(k => IT[k].n).join('/')} ♥${ni.tame.tp || 0}/${AN[ni.tame.t.sp].tame})` : ni.cart ? `F  empty ore cart (${prodReady(INTR.b)} piled)` : ni.build ? `F  ${USEN[ni.f]}${PRODF[ni.f] ? ` (${prodReady(ni.build)} piled)` : ni.f === 'fire' ? (fireLit(ni.build) ? ` (🔥 ${Math.ceil(fireLeft(ni.build) / 60000)} min · add firewood · cook)` : " (out · add firewood)") : ni.f === 'bake' ? ` (grain ${bag('grain')} · raw meat ${bag('rawmeat')})` : ''}` : ni.door ? `F  enter ${bName(ni.door)}` : ni.ibed ? "F  sleep well in bed (fully restores fatigue)" : ni.station ? (ni.station.station === 'forge' ? "F  furnace & anvil (smelt ore · craft weapons)" : ni.station.station === 'brew' ? "F  brewing cauldron (brew potions)" : "F  oven (rice · grilled meat · grilled fish)") : ni.iobj ? (ni.iobj.looted ? "Already looted" : canStash(ni.iobj) ? "F  open storage (keep food · lasts longer with ice/grass)" : INTR && INTR.mine && INTR.f === 'store' && ni.iobj.key === 'i_chest' ? "F  open tribe storehouse" : "F  search") : ni.exit ? (INTR && INTR.cave && !INTR.dg && INTR.dp > 1 ? `F  go up (to B${INTR.dp - 1})` : "F  go outside") : ni.hole ? INTR.dg ? `F  go down the stairs (B${INTR.dp + 1} · harder puzzles)` : `F  go deeper (B${INTR.dp + 1} · better ore, stronger monsters)` : ni.vill ? `F  chat with ${ni.vill.name}` : `F  talk to ${ni.player.tb}`); } else pr.classList.add('hidden'); }
  }
  for (const n of nums) { const [x, y] = SC(n.x, n.y - n.t * 18); ctx.globalAlpha = n.t > .7 ? (1 - n.t) / .3 : 1; ctx.font = `${(n.big ? 22 : 11) * Math.max(1, Math.round(DPR))}px Galmuri11`; text(n.s, x, y, n.c, 4); ctx.globalAlpha = 1; }
}
const wpnOf = (job, t) => t > 0 ? WPN[job][Math.min(4, t) - 1][0] : null;
function drawPlayerLike(e, job, moving, alpha) { const S = evScale3(); if (S === 1) { drawPlayerLike0(e, job, moving, alpha); return; } ctx.save(); ctx.translate((e.x - cam.x) * (1 - S), (e.y - cam.y) * (1 - S)); ctx.scale(S, S); drawPlayerLike0(e, job, moving, alpha); ctx.restore(); }
function drawPlayerLike0(e, job, moving, alpha) { const slp = e === P ? P.sleep : e.sl; if (slp) { drawSleeper(job.ch, slp); return; } const sail = e === P ? P.sail : e.bt; if (sail) { drawShip(e, job.ch, e.dir | 0, false, e.flash > NOW, alpha); return; } e._wasB = false; if (e === P ? P.swim : e.sw) { drawSwimmer(job.ch, e.x, e.y, e.dir | 0, moving, e.walk, e.flash > NOW, alpha); return; }
  job = { ...job, w: e === P ? (eqSprite() || wpnOf(P.job, P.wt[P.job] || 0)) : (e.wn && WNAMES.has(e.wn) ? e.wn : job.w) }; if (e.dir === 2) e.hf = -1; else if (e.dir === 3) e.hf = 1;
  const gun = job.w && GUNS.has(job.w), kick = NOW < (e === P ? P.gunKick || 0 : e.gunKick || 0) ? 1 : 0, rd = e === P ? (P.ride ? P.ride.sp : null) : e.rd;
  if (rd) { drawRider(e, rd, job.ch, moving, e === P ? P.ride.walk : (e.walk || 0), e.hf || 1, e.flash > NOW, alpha); return; }
  let row = moving ? Math.floor((e.walk || 0) * 8) % 4 : 0; let x = e.x, y = e.y; const atk = NOW < e.atk && !gun;
  if (atk) row = 4; if (NOW < e.jump) { const k = 1 - (e.jump - NOW) / e.jumpLen; y -= Math.sin(k * Math.PI) * 14; row = 5; } if (NOW < e.cheer) row = 6; if (e === P && NOW < P.roll) row = 5;
  drawChar(job.ch, x, y, row === 6 ? 1 : e.dir, row, e.flash > NOW, alpha); }
// 몹이 실제로 움직인 방향으로 얼굴·걸음 맞추기 (옆으로 가면 옆모습). 대각선은 흔들리지 않게 여유를 둬요
/* 몹·동물·펫이 바라보는 방향: 프레임마다 생기는 아주 작은 흔들림(밀어내기·추격 떨림)으로 좌우가 번쩍번쩍 바뀌지 않게
   - 움직임을 부드럽게 평균 내서 방향을 정하고
   - 새 방향이 0.2초 넘게 이어질 때만 돌아서요 */
function mobFace(m) { const vx = m.x - (m.lx == null ? m.x : m.lx), vy = m.y - (m.ly == null ? m.y : m.ly); m.lx = m.x; m.ly = m.y;
  const hold = (nd, t = .2) => { if (m.vd == null) { m.vd = nd; return nd; } if (nd === m.vd) { m.vdC = null; return nd; } if (m.vdC !== nd) { m.vdC = nd; m.vdCT = NOW; } else if (NOW - m.vdCT > t) { m.vd = nd; m.vdC = null; } return m.vd; };
  if (NOW < (m.atk || 0)) { m.vd = m.dir; m.vdC = null; return m.dir; } /* 때리는 순간은 목표 쪽 */
  if (Math.abs(m.kx || 0) + Math.abs(m.ky || 0) > 1) return m.vd != null ? m.vd : m.dir; /* 밀려날 때는 그대로 */
  if (Math.hypot(vx, vy) > 12) { m.svx = 0; m.svy = 0; } /* 순간이동은 무시 */
  m.svx = (m.svx || 0) * .82 + vx * .18; m.svy = (m.svy || 0) * .82 + vy * .18; const sp = Math.hypot(m.svx, m.svy);
  if (sp < .12) { if (m.aggro && m.dir != null && NOW - (m.vdT || 0) > .4) return hold(m.dir, .35); return m.vd != null ? m.vd : m.dir; }
  m.vdT = NOW; const ax = Math.abs(m.svx), ay = Math.abs(m.svy), cur = m.vd; let nd;
  if (cur === 2 || cur === 3) nd = ay > ax * 1.6 ? (m.svy < 0 ? 1 : 0) : (m.svx < 0 ? 2 : 3); else if (cur === 0 || cur === 1) nd = ax > ay * 1.6 ? (m.svx < 0 ? 2 : 3) : (m.svy < 0 ? 1 : 0); else nd = dirOf(m.svx, m.svy);
  return hold(nd); }
function drawMob(m) { { const f = mobFace(m); m.fdir = f; } if (m.t.s === 'a') { drawMobAnimal(m); return; } if (m.t.s === 'w') { drawWB(m); return; } if (m.t.s === 'ship') { if (m.dead) return; drawShip(m, 'RedGladiator', m.fdir | 0, true, m.flash > NOW); if (m.moving) wake(m.x, m.y); return; } const fl = m.flash > NOW, alpha = m.dead ? Math.max(0, 1 - (NOW - m.deadAt) / .6) : 1;
  if (m.t.s === 'b') { const walk = m.moving; const im = fl ? IMG.boss_hit : walk ? IMG.boss_walk : IMG.boss_idle; const n = fl ? 3 : walk ? 6 : 5; const fr = Math.floor(NOW * 8) % n; const left = walk && (m.fdir === 2 || m.fdir === 3) ? m.fdir === 2 : P.x < m.x;
    ctx.globalAlpha = .5 * alpha; ctx.drawImage(IMG.shadow, Math.round(m.x - 18 - cam.x), Math.round(m.y - 6 - cam.y), 36, 12); ctx.globalAlpha = alpha; ctx.save(); ctx.translate(Math.round(m.x - cam.x), Math.round(m.y - cam.y)); if (left) ctx.scale(-1, 1); ctx.drawImage(im, fr * 50, 0, 50, 50, -25, -48, 50, 50); ctx.restore(); ctx.globalAlpha = 1; return; }
  const fr = m.moving ? Math.floor(m.walk * 7) % 4 : 0;
  if (m.t.s === 'c') { drawChar(m.type, m.x, m.y, m.fdir, NOW < m.atk ? 4 : NOW < (m.cheer || 0) ? 6 : fr, fl, alpha); return; }
  drawMon(m.type, m.x, m.y, m.fdir, NOW < m.atk ? 1 : m.t.fly ? Math.floor(NOW * 6) % 4 : fr, fl, m.sc, alpha, m.t.fly ? 12 : 0); }

// ───── 메인 루프 ─────
let last = performance.now(), titleT = 0, zoneName = '';
function zoneAt() { if (INTR && INTR.dg) return [`Ancient Ruins · B${INTR.dp}`, 'dungeon']; if (INTR && INTR.cave) return [`${INTR.b.pub ? "Hwanjang Old Mine" : "Mine Tunnel"} · B${INTR.dp}`, 'ruins']; if (INTR) { const t = TRB.get(INTR.tb); return [`Inside ${t ? t.name : INTR.camp ? INTR.camp.name : INTR.mine ? "Our" : "Hwanjang Village"} ${bName(INTR.b)}`, INTR.enemy ? 'boss' : 'village']; } for (const k in ZONES) { const z = ZONES[k]; if (Math.hypot(P.x / TS - z.x, P.y / TS - z.y) < (k === 'village' ? 13 : 16)) return [z.name, z.music]; }
  const T = nearbyTribes(1)[0]; if (T && Math.hypot(T.x - P.x, T.y - P.y) < 17 * TS) return [T.name, T.st === 'war' ? 'boss' : 'village'];
  const own = terrAt(Math.floor(P.x / TS), Math.floor(P.y / TS)); if (own) { const t = TRB.get(own); return [`${t ? t.name : "Some tribe"} ${TLV[tribeLv(own)][1]}${own === P.tribe ? " (our land)" : " · can raid from T"}`, INV ? 'boss' : 'village']; }
  const tx = P.x / TS, ty = P.y / TS, lv = Math.round(6 + Math.hypot(tx - VX, ty - VY) / 6); const dir = ty < 0 && tx > W ? "Northeast" : ty < 0 ? "North" : tx > W ? "East" : '';
  return [inCore(tx, ty) ? "Wild" : `${dir} Endless Lands · danger Lv.${lv}`, inCore(tx, ty) ? 'field' : (Math.floor(lv / 30) % 2 ? 'ruins' : 'field')]; }
function loop(t) { requestAnimationFrame(loop); let dt = Math.min(.05, (t - last) / 1000); last = t; if (performance.now() < HSTOP) dt *= .1; NOW += dt;
  for (let i = timers.length - 1; i >= 0; i--) if (NOW >= timers[i].at) { const f = timers[i].fn; timers.splice(i, 1); try { f(); } catch (e) { console.error(e); } }
  if (started) { let moving = false;
    if (!P.dead && NOW > P.moveLock && NOW > P.roll && !chatting && !dlgOpen) { const v = moveVec(); if (P.ride) moving = rideMove(v, dt); else if (v) { const l = Math.hypot(v[0], v[1]); const sp = 72 * spd3() * (P.buff.rage > NOW ? 1.25 : 1) * (P.job === 'rogue' ? 1.1 : 1) * Math.min(1, l) * (NOW < P.atk ? .4 : 1) * survSpd();
        if (NOW > P.atk) P.dir = dirOf(v[0], v[1]); let mx = v[0] / l * sp * dt, my = v[1] / l * sp * dt; [mx, my] = sepBlock(mx, my); moving = moveEnt(P, mx, my); } }
    if (!P.dead) sepChars(dt); sepCrowd(dt);
    P.moving = moving; if (moving) P.walk += dt;
    if (!P.dead && !INV && RU('hunger', 1)) { const wk = (warOn() ? 1.5 : 1) * wk3(); P.hun = Math.max(0, P.hun - dt / 20 * wk); P.thr = Math.max(0, P.thr - dt / 14 * wk * thr3()); // 배고픔 약 33분, 목마름 약 23분
      for (const [v, k, m] of [[P.hun, 'h', "You're hungry! Eat rice with H (harvest farms → cook at a campfire or oven)"], [P.thr, 't', "You're thirsty! Drink water with G (draw water with F at water or a well)"]]) { if (v < 20 && !P['w' + k]) { P['w' + k] = 1; toast(m); sfx('alert', .4); } if (v > 30) P['w' + k] = 0; }
      if ((P.hun <= 0 || P.thr <= 0) && P.hp > P.mhp * .1) { P.hp -= P.mhp * .004 * dt; } }
    if (!P.dead && P.hun > 0 && P.thr > 0) { const rg = (NOW - P.combat > 5 ? 1 : .15) * (nearFire() ? 5 : 1) * survRegen() * (stormOut() ? 0 : 1); P.hp = Math.min(P.mhp, P.hp + P.mhp * .012 * rg * dt); P.mp = Math.min(P.mmp, P.mp + P.mmp * .03 * (nearFire() ? 3 : 1) * dt); }
    if (P.buff.rage > NOW && Math.random() < .15) fx('flam', P.x + rnd(-6, 6), P.y - rnd(4, 14), { scale: .6, fps: 20 });
    if (nearFire()) P.st.fire += dt; if (NOW > achT) { achT = NOW + 1; checkAch(); }
    if (INTR && P.y > (INTR.H - .45) * TS) { if (INTR.cave && INTR.dp > 1) caveUp(); else exitBuilding(); }
    if (NOW > (P.invT || 0)) { P.invT = NOW + .5; updInvasion(); subStore(); }
    updRules(); updSurv(dt); updQuestGuide(); updVillagers(dt); updFarmer(dt); updCave(); updMobs(dt); updAllies(dt); updPets(dt); updGI(dt); flushPick(); invClean(); updTowers(); updRaid(); updProj(dt); updOthers(dt); updExt(dt); pushPresence(moving);
    if (P.duel && NOW > P.duel.until) { P.duel = null; banner("Duel draw", "Time's up! Both were amazing"); sfx('cancel', .4); }
    let tcx = P.x - VWp / 2, tcy = P.y - 8 - VHp / 2; if (BZ > 1 && W3.boss) { tcx += (W3.boss.x * TS - P.x) * .4; tcy += clamp((W3.boss.y * TS - 60 - P.y) * .5, -95, 95); } if (INTR) { if (INTR.W * TS < VWp) tcx = IOX * TS + INTR.W * TS / 2 - VWp / 2; if (INTR.H * TS < VHp) tcy = INTR.H * TS / 2 - VHp / 2; }
    cam.x = lerp(cam.x, tcx, Math.min(1, dt * 8)); cam.y = lerp(cam.y, tcy, Math.min(1, dt * 8));
    if (dlgOpen && !dlgOpen.free && Math.hypot(dlgOpen.x - P.x, dlgOpen.y - P.y) > 40) closeDlg();
    updHUD();
    const [zn0, zm0] = zoneAt(); let zm = zm0; const zn = zn0 + (started && inSafe(P.x, P.y) ? (isBty(MYID) ? " · no safe zones for bounty targets" : " · safe zone") : '') + (!INTR && nightK() > .5 ? " · 🌙 night" : '');
    const bossNear = mobs.some(m => (m.boss || (m.chief && m.aggro) || m.raider) && !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 150); if (bossNear) zm = 'boss'; music(zm);
    if (zn !== zoneName) { const first = !zoneName; zoneName = zn; st('zone', zn); if (!first && !zn.includes("Endless Lands") && zn !== "Wild") toast(zn); }
    if (bannerT && NOW > bannerT) { $('banner').classList.remove('on'); bannerT = 0; }
  } else { titleT += dt; cam.x = VX * TS - VWp / 2 + Math.sin(titleT * .1) * 200; cam.y = VY * TS - VHp / 2 + Math.cos(titleT * .08) * 120; }
  for (const n of nums) n.t += dt; for (let i = nums.length - 1; i >= 0; i--) if (nums[i].t > 1) nums.splice(i, 1);
  updFX(dt); updParts(dt); if (shakeA > 0) shakeA = Math.max(0, shakeA - dt * 14);
  render(); }

// ═════ 확장 3: 기후 · 바다(헤엄·배·해적·섬) · 재해 · 암상인 · 현상범 · 월드 보스 · 마구간 · 작업대 ═════
const W3 = { ev: [], dis: null, mer: null, bty: null, boss: null, xg: 0, xgoal: 50, off: 0 }; // 서버가 알려준 세계 상태
const sNow = () => Date.now() + W3.off, N3 = () => window.__NET || null, net3 = o => { const n = N3(); if (n && n.raw) n.raw(o); };
window.__logA = (k, v) => { try { net3({ t: 'log', k, s: String(v || '') }); } catch (e) {} };
const hasEv = k => W3.ev.some(e => e.k === k && e.until > sNow());
const RU = (k, d) => { const v = W3.rules && W3.rules[k]; return typeof v === 'number' ? v : d; }; // 관리자가 정한 게임 규칙
const disOn = () => W3.dis && sNow() >= W3.dis.from && sNow() < W3.dis.until ? W3.dis.k : '';
const outside = () => !INTR, stormOut = () => !!(disOn() && outside());
for (const [k, v] of Object.entries({ boat: 'w2/Boat', sail: 'w2/Sail', swim: 'w2/Swim', rip: 'w2/Ripples', fog: 'w2/Fog', p_Snow: 'p/Snow', p_Rain: 'p/Rain', p_RainF: 'p/RainOnFloor', p_Fire: 'p/Fire' })) IMGS[k] = v;
Object.assign(PSH, { fire: ['p_Fire', 8, 12, 12], snow: ['p_Snow', 8, 8, 7] });
{ const add = { claw2: [32, 32, 4], cut2: [32, 32, 5], slash2: [32, 32, 4], slashc: [32, 32, 4], iceb: [32, 32, 9], flake: [32, 32, 9], plant: [30, 28, 8], meteor: [30, 30, 14], boost: [53, 35, 8], cspark: [32, 32, 6], cspark2: [32, 32, 5], corange: [32, 32, 4], shieldb: [24, 26, 6], shieldy: [24, 26, 6], mspark: [30, 35, 9], spiritb: [32, 32, 5], spirit2: [32, 32, 5], sarc: [38, 34, 6], scirc: [63, 55, 6], smulti: [27, 30, 10], sbig: [66, 50, 6], smid: [57, 42, 4], bigball: [24, 24, 4], bigshu: [23, 23, 2], cannon: [16, 16, 5], icespike: [18, 10, 8], plantspike: [24, 20, 4], magshu: [16, 16, 2], dust: [40, 14, 6] };
  for (const k in add) { FXD[k] = add[k]; IMGS['fx_' + k] = 'fx/' + k; } }
for (const n of ['Sultan', 'Vampire', 'KnightGold', 'NinjaBomb']) { IMGS['c_' + n] = 'c/' + n; IMGS['f_' + n] = 'c/' + n + '_f'; }
SFX.push('storm', 'wave', 'boom2', 'splash', 'hit3', 'impact2', 'siren');

// ───── 새 아이템 ─────
Object.assign(IT, {
  sherb: { n: "Island Herb", ic: 'it/sherb', life: 600 * MIN, rot: 200 * MIN, d: "An herb that only grows on the faraway island across the sea · trade with the black market" },
  frost: { n: "Frost Crystal", ic: 'it/frost', d: "Found in snowy lands" }, sunst: { n: "Sunstone", ic: 'it/GemYellow', d: "Found in desert trees, rocks and crystals" }, vcrystal: { n: "Poison Crystal", ic: 'it/vcrystal', d: "Found in the purple swamp" },
  honey: { n: "Honey", ic: 'it/Honey', life: 180 * MIN, rot: 60 * MIN, food: [25, 12], heal: .1, d: "Found in trees of the dense forest" }, nut: { n: "Cherry Blossom Fruit", ic: 'it/Nut', life: 180 * MIN, rot: 60 * MIN, food: [22, 0], d: "Found in trees of the cherry blossom land" },
  dcore: { n: "Disaster Core", ic: 'it/GemPurple', d: "Sometimes drops from monsters during natural disasters · the black market wants it" }, scale: { n: "Boss Scale", ic: 'it/BarPurple', d: "Proof of a world boss · trade it with the black market" },
  lighter: { n: "Lighter", ic: 'it/ScrollFire', d: "Press L to start a fire ahead · goes out after 20s, can be put out with water" },
  boat: { n: "Sailboat", ic: 'it/boat', d: "Board with V at the water · 2x walking speed at sea · J for cannon" },
  xgift: { n: "Gift Box", ic: 'it/gift', use: "Open", d: "Christmas gift · open it or hang it on the Hwanjang tree" },
  p_rage: { n: "Rage Potion", ic: 'i/LifePot', use: "Drink", d: "Attack +30% for 3 minutes" }, p_swift: { n: "Swift Potion", ic: 'i/WaterPot', use: "Drink", d: "Move speed +25% for 3 minutes" },
  p_fish: { n: "Waterbreath Potion", ic: 'it/MilkPot', use: "Drink", d: "Swim fast without tiring for 5 minutes" }, p_warm: { n: "Disaster Resistance Potion", ic: 'it/EmptyPot', use: "Drink", d: "Take half wind, cold and damage from disasters for 3 minutes" },
  c_void: { n: "Obsidian Rapier", ic: 'w/Rapier', wp: 'Rapier', pow: 2.6, crit: .15, dark: 1, hfx: 'spirit2', d: "Dark weapon · crit +15%" },
  c_frost: { n: "Glacier Spear", ic: 'w/Lance2', wp: 'Lance2', pow: 2.5, dark: 1, hfx: 'iceb', slow: 1, d: "Dark weapon · slows on hit" },
  c_flame: { n: "Lava Hammer", ic: 'w/Hammer', wp: 'Hammer', pow: 2.8, dark: 1, hfx: 'flam', d: "Dark weapon · flames on every hit" },
  c_dragon: { n: "Boss Hunter's Greatsword", ic: 'w/BigSword', wp: 'BigSword', pow: 3.3, crit: .08, dark: 1, hfx: 'explosion', d: "A legendary sword that only drops from world bosses" },
  c_star: { n: "Star Shuriken", ic: 'it/ScrollThunder', gun: 'arrow', wp: 'Star', pow: 2.5, cd: .32, spd: 300, proj: 'magshu', pierce: 1, dark: 1, hfx: 'mspark', d: "Dark weapon · uses arrows to throw piercing stars" } });

// ───── 새 검 8종 (대장간 제작) ─────
Object.assign(IT, {
  c_ninjaku: { n: "Ninjato", ic: 'w/Ninjaku', wp: 'Ninjaku', pow: 1.5, crit: .12, d: "A light, fast blade · crit +12%" },
  c_sai: { n: "Twin-Prong Sai", ic: 'w/Sai', wp: 'Sai', pow: 1.45, crit: .18, d: "Thrust specialist · crit +18%" },
  c_sword2: { n: "Knight's Longsword", ic: 'w/Sword2', wp: 'Sword2', pow: 1.8, d: "A heavy longsword used by knights" },
  c_fire: { n: "Flame Sword", ic: 'w/SwordFire', wp: 'SwordFire', pow: 2.05, hfx: 'flam', d: "Sparks fly with every slash" },
  c_ice: { n: "Frost Sword", ic: 'w/SwordIce', wp: 'SwordIce', pow: 1.95, hfx: 'iceb', slow: 1, d: "Enemies hit are slowed for 2s" },
  c_thunder: { n: "Lightning Katana", ic: 'w/KatanaThunder', wp: 'KatanaThunder', pow: 2.2, crit: .1, hfx: 'thunder', d: "Lightning strikes down · crit +10%" },
  c_shadow: { n: "Shadow Ninja Blade", ic: 'w/NinjakuShadow', wp: 'NinjakuShadow', pow: 2.15, crit: .2, hfx: 'spirit2', d: "An unseen strike · crit +20%" },
  c_mithril: { n: "Mithril Greatsword", ic: 'w/BigSwordMithril', wp: 'BigSwordMithril', pow: 2.45, crit: .05, hfx: 'mspark', d: "The strongest sword you can make at a smithy" },
});
for (const w of ['SwordFire', 'SwordIce', 'KatanaThunder', 'NinjakuShadow', 'BigSwordMithril']) IMGS['w_' + w] = 'i/w_' + w;
RECIPES.push(['c_ninjaku', { fe: 4, ag: 1, w: 2 }, 1], ['c_sai', { fe: 3, cu: 2 }, 1], ['c_sword2', { fe: 6, ag: 2 }, 1], ['c_fire', { fe: 6, au: 3, gem: 1 }, 1], ['c_ice', { ag: 5, mi: 1, gem: 1 }, 1], ['c_thunder', { au: 4, mi: 2, gem: 1 }, 1], ['c_shadow', { ag: 4, mi: 2, gem: 2 }, 1], ['c_mithril', { mi: 4, au: 3, gem: 2 }, 1]);
for (const k of ['c_ninjaku', 'c_sai', 'c_sword2', 'c_fire', 'c_ice', 'c_thunder', 'c_shadow', 'c_mithril', 'sherb', 'frost', 'sunst', 'vcrystal', 'honey', 'nut', 'dcore', 'scale', 'lighter', 'boat', 'xgift', 'p_rage', 'p_swift', 'p_fish', 'p_warm', 'c_void', 'c_frost', 'c_flame', 'c_dragon', 'c_star']) { IMGS['ic_' + k] = IT[k].ic; if (/^c_/.test(k)) Object.assign(IT[k], { life: 720 * MIN, rot: 1440 * MIN, deg: 1 }); }
IMGS.w_Star = 'fx/bigshu'; WNAMES.add('Star'); GUNS.add('Star');
Object.assign(GET, { pl: "Lumber mill (B): 2 logs → 1 plank", sherb: "Sail across the sea and pick it with F on the faraway island", frost: "Trees, rocks and crystals of the northern snow lands", sunst: "Trees, rocks and crystals of the eastern desert", vcrystal: "Trees, rocks and crystals of the purple swamp", honey: "Trees of the dense forest", nut: "Trees of the cherry blossom land", dcore: "Hunt monsters outside during natural disasters · survive as a bounty target", scale: "Defeat a world boss", lighter: "Furnace & anvil: 1 iron + 1 copper → 5 uses", boat: "Lumber mill: 30 planks + 4 iron", xgift: "Hunt monsters during the Christmas event" });
Object.assign(USE, { pl: "Build houses & buildings · boats · stables", sherb: "Black market trades", frost: "Black market · stable · material", sunst: "Resistance potion · black market · stable", vcrystal: "Waterbreath potion · black market", honey: "Rage potion · eat", nut: "Swift potion · eat", dcore: "Black market weapons", scale: "Black market weapons", lighter: "Start fires with L", boat: "V at the water" });
RECIPES.push(['lighter', { fe: 1, cu: 1 }, 5]);
RESL.splice(2, 0, ['pl', "Plank", null]); ORN.pl = "Plank"; P.res.pl = 0; P.boat = null; P.stn = {}; P.stab = {};

// ───── 짤린 그림 고치기: 원래 그림 전체를 발밑에 맞춰 그려요 ─────
const OBX = {}; // key → [이미지, w, h]
function buildOBX() { const mk = (w, h, parts) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (const [im, sx, sy, sw, sh, dx, dy] of parts) g.drawImage(IMG[im], sx * 16, sy * 16, sw * 16, sh * 16, dx * 16, dy * 16, sw * 16, sh * 16); return c; };
  OBX.house_big = mk(64, 112, [['HO', 25, 7, 4, 7, 0, 0]]); OBX.moss_dome = mk(64, 112, [['HO', 25, 12, 4, 2, 0, 5], ['AB', 16, 5, 4, 5, 0, 0]]);
  OBX.silo = mk(32, 64, [['HO', 19, 9, 2, 4, 0, 0]]); OBX.watertower = mk(48, 80, [['HO', 16, 6, 3, 5, 0, 0]]); }
const OBXR = new Map();
function obxImg(k, st) { if (!st) return OBX[k]; const key = k + st; let c = OBXR.get(key); if (c) return c; const im = OBX[k]; c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = ROTF[st]; g.drawImage(im, 0, 0); OBXR.set(key, c); return c; }

// ───── 기후: 0 초원 1 짙은 숲 2 벚꽃 땅 3 독 늪 4 사막 5 눈 땅 6 외딴섬 ─────
const BN = ["Meadow", "Dense Forest", "Cherry Blossom Land", "Poison Swamp", "Desert", "Snow Land", "Faraway Island"], REG = [null, 'honey', 'nut', 'vcrystal', 'sunst', 'frost', 'sherb'];
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const seaD = (x, y) => Math.max(coastW(y) - x, y - coastS(x)); // 바다로 얼마나 나갔나 (육지면 음수)
function biomeAt(x, y) { if (x < -30000) return 0; if (x < 60 || y > 120) { if (seaD(x, y) > 30) return 6; }
  const k = smooth(52, 105, Math.hypot(x - VX, y - VY)); if (k <= 0) return 0;
  const t = ((y - VY) / 170 + (x - VX) / 330) * .62 + vnoise(x * .013, y * .013, 401) * .55 + vnoise(x * .05, y * .05, 402) * .13, m = vnoise(x * .011 + 9, y * .011, 403) * .8 + vnoise(x * .045, y * .045, 404) * .16;
  if (t * k < -.3 && m < .42) return 5; if (t * k > .33 && m < .25) return 4; if (m * k > .3) return t > .16 ? 1 : 2; if (m * k < -.38) return 3; return 0; }
function isleAt(x, y) { if (x < -30000 || seaD(x, y) < 42) return false; const S = 120, cx = Math.floor(x / S), cy = Math.floor(y / S); if (hash2(cx, cy, 501) > .62) return false;
  const ox = cx * S + 35 + hash2(cx, cy, 502) * 50, oy = cy * S + 35 + hash2(cx, cy, 503) * 50, r = 11 + hash2(cx, cy, 504) * 9; return Math.hypot(x - ox, y - oy) + fbm(x * .13, y * .13, 505) * 8 < r && seaD(ox, oy) > 60; }
const GROUNDT = [[0, 12], [11, 12], [11, 5], [11, 19], [0, 5], [0, 19], [0, 5]]; // 기후별 바닥 (TilesetFloor)
const DIRTB = [DIRT, msTiles(11, 7, 16, 8), msTiles(11, 0, 16, 1), msTiles(11, 14, 16, 15), msTiles(0, 0, 5, 1), msTiles(0, 14, 5, 15), msTiles(0, 0, 5, 1)];
const WATERB = [WATER, WATER, WATER, msTiles(13, 6, 18, 7), msTiles(0, 0, 5, 1), msTiles(13, 0, 18, 1), msTiles(0, 0, 5, 1)];
const BORD = [0, 2, 1, 3, 4, 5, 4], SNOWT = msTiles(0, 0, 5, 1); // 겹쳐 그리는 순서
const gTile = (b, gr) => { const g = GRASS[gr], c = g[1] === 12 ? g[0] : g[0] === 2 ? 1 : 4; return [GROUNDT[b][0] + c, GROUNDT[b][1]]; };
const MASKT = {}; // 기후 경계: 눈 타일의 뭉게뭉게한 모양을 빌려 다른 땅 그림을 덮어요
function maskTile(code, idx, gx, gy, edge, sheet = 'F') { const key = code + '_' + idx; let c = MASKT[key]; if (c) return c; c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), t = SNOWT[idx]; g.drawImage(IMG.SNB, t[0] * 16, t[1] * 16, 16, 16, 0, 0, 16, 16);
  const m = g.getImageData(0, 0, 16, 16), f = document.createElement('canvas'); f.width = f.height = 16; const h = f.getContext('2d'); h.drawImage(IMG[sheet], gx * 16, gy * 16, 16, 16, 0, 0, 16, 16); const s = h.getImageData(0, 0, 16, 16);
  for (let i = 0; i < 1024; i += 4) { if (m.data[i + 3] < 99) { m.data[i + 3] = 0; continue; } const e = m.data[i] < 205; for (let j = 0; j < 3; j++) { const tn = code === 'lava' ? [.93, .42, .2] : code === 'lavb' ? [1.06, .88, .42] : null, v = Math.min(255, s.data[i + j] * (tn ? tn[j] : 1)); m.data[i + j] = e ? v * edge | 0 : v | 0; } m.data[i + 3] = 255; } g.putImageData(m, 0, 0); return MASKT[key] = c; }
IMGS.SNB = 't/TilesetFloorB'; IMGS.DS = 't/TilesetDesert';
function chunkBio(c) { if (c.bm) return c.bm; const n = CH + 1, a = c.bm = new Uint8Array(n * n), x0 = c.cx * CH, y0 = c.cy * CH; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) a[y * n + x] = biomeAt(x0 + x, y0 + y); return a; }
// 땅 색만 투명하게 뺀 물·흙 그림 → 어떤 기후 위에 올려도 이음새가 없어요
const KEYSH = {}; function keySheet(name) { let c = KEYSH[name]; if (c) return c; const im = IMG[name]; c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (const t of name === 'WA' ? WATERB : DIRTB) { const [ox, oy] = t[1], k = (oy * 16 * c.width + ox * 16) * 4; if (!p[k + 3]) continue; const r = p[k], gg = p[k + 1], b = p[k + 2]; for (let y = oy * 16; y < (oy + 5) * 16; y++) for (let x = ox * 16; x < (ox + 11) * 16; x++) { const q = (y * c.width + x) * 4; if (Math.abs(p[q] - r) + Math.abs(p[q + 1] - gg) + Math.abs(p[q + 2] - b) < 6) p[q + 3] = 0; } }
  g.putImageData(d, 0, 0); return KEYSH[name] = c; }
function paintGround(g, c, x, y, px, py) { const B = chunkBio(c), n = CH + 1, i = y * CH + x, q = y * n + x, cs = [B[q], B[q + 1], B[q + n], B[q + n + 1]], wm = c.wm[i], dm = c.dm[i], maj = cs.reduce((a, b) => cs.filter(v => v === b).length > cs.filter(v => v === a).length ? b : a);
  if (wm === 15) { const t = WATER[15]; g.drawImage(IMG.WA, t[0] * 16, t[1] * 16, 16, 16, px, py, 16, 16); for (const b of [3, 5]) { const ix = cs.reduce((a, v, j) => a + (v === b ? 8 >> j : 0), 0), t2 = WATERB[b][15]; if (ix === 15) g.drawImage(IMG.WA, t2[0] * 16, t2[1] * 16, 16, 16, px, py, 16, 16); else if (ix) g.drawImage(maskTile('w' + b, ix, t2[0], t2[1], .94, 'WA'), px, py); } return; }
  const base = cs.reduce((a, b) => BORD[b] < BORD[a] ? b : a), gt = gTile(base, c.gr[i]); g.drawImage(IMG.F, gt[0] * 16, gt[1] * 16, 16, 16, px, py, 16, 16);
  for (const b of [...new Set(cs)].sort((a, b2) => BORD[a] - BORD[b2])) { if (b === base) continue; const ix = cs.reduce((a, v, j) => a + (BORD[v] >= BORD[b] ? 8 >> j : 0), 0); if (ix === 15) { const t = gTile(b, c.gr[i]); g.drawImage(IMG.F, t[0] * 16, t[1] * 16, 16, 16, px, py, 16, 16); } else if (ix) g.drawImage(maskTile(b, ix, GROUNDT[b][0], GROUNDT[b][1], .86), px, py); }
  if (wm) { const t = WATERB[maj][wm]; g.drawImage(keySheet('WA'), t[0] * 16, t[1] * 16, 16, 16, px, py, 16, 16); return; }
  if (dm) { const t = DIRTB[maj][dm]; g.drawImage(keySheet('F'), t[0] * 16, t[1] * 16, 16, 16, px, py, 16, 16); } }
// 기후마다 다른 나무·바위·수정
Object.assign(OB, { sn_pine: ['N', 8, 0, 2, 2, 1, 0, 1], sn_pine2: ['N', 10, 0, 2, 2, 1, 0, 1], sn_round: ['N', 12, 0, 2, 2, 1, 0, 1], sn_big: ['N', 4, 5, 4, 3, 1, 0, 3], sn_big2: ['N', 8, 5, 4, 3, 1, 0, 3], sn_oak: ['N', 6, 18, 3, 3, 1, 0, 2], sn_rock: ['N', 2, 12, 2, 2, 1, 0, 1],
  palm: ['DS', 10, 10, 2, 2, 1, 0, 1], palm2: ['DS', 12, 10, 2, 2, 1, 0, 1], palm_big: ['DS', 10, 7, 4, 3, 1, 0, 3], dbush: ['DS', 8, 10, 2, 2, 1, 0, 1],
  cr_sun: ['N', 7, 14, 2, 2, 1, 0, 1], cr_frost: ['N', 9, 14, 2, 2, 1, 0, 1], cr_venom: ['N', 7, 16, 2, 2, 1, 0, 1], cr_leaf: ['N', 9, 16, 2, 2, 1, 0, 1], stable: ['HO', 22, 9, 3, 3, 2, 0, 2] });
for (const k of ['sn_pine', 'sn_pine2', 'sn_round', 'sn_oak', 'palm', 'palm2', 'dbush']) CHOP[k] = ['w', 4]; for (const k of ['sn_big', 'sn_big2', 'palm_big']) CHOP[k] = ['w', 7]; CHOP.sn_rock = ['s', 4]; for (const k of ['cr_sun', 'cr_frost', 'cr_venom', 'cr_leaf']) CHOP[k] = ['s', 6];
const BTREE = [null, [['tree_round', 'tree_oak', 'bamboo', 'small_tree'], ['big_round', 'big_pine']], [['tree_pink', 'oak_pink', 'tree_pink', 'oak_orange'], ['big_pink']], [['tree_dead', 'moss_tree2', 'tree_dead', 'moss_pillar'], ['big_dead', 'moss_tree']], [['palm', 'palm2', 'dbush', 'palm'], ['palm_big', 'palm']], [['sn_pine', 'sn_pine2', 'sn_round', 'sn_oak'], ['sn_big', 'sn_big2']], [['palm', 'palm2', 'palm'], ['palm_big']]];
const BCRY = [null, 'cr_leaf', null, 'cr_venom', 'cr_sun', 'cr_frost', null];
function natureKey(x, y, h, h2) { if (!inCore(x, y) && siteAt(x, y, 2)) return null; const b = biomeAt(x, y); if (b === 6) return h < .34 ? pickH(BTREE[6][h2 < .3 ? 1 : 0], hash2(x, y, 611)) : h > .95 ? 'rock_brown' : null; const k = natureKey0(x, y, h, h2); if (!b || !k || k === 'BAMBOO') return k;
  const h3 = hash2(x, y, 612); if (/rock|boulder|stump/.test(k)) { if (BCRY[b] && h3 < .3) return BCRY[b]; return b === 5 && /boulder|rock_/.test(k) ? 'sn_rock' : k; }
  if (/graves|ruin|statue/.test(k)) return k; if (b === 4 && h3 < .55) return null; /* 사막은 듬성듬성 */ return pickH(BTREE[b][OB[k][3] >= 4 ? 1 : 0], h3); }
DECOR.push(['DS', 14, 11]); const SHERB = DECOR.length - 1; HERBD.add(SHERB);
function decorFix(c, i, tx, ty, d) { if (!inCore(tx, ty)) { const sd = siteDecor(tx, ty); if (sd > -2) return sd; } const b = biomeAt(tx, ty); if (b === 6) return hash2(tx, ty, 613) < .5 ? SHERB : -1; if (d < 0) return d; return (b === 4 || b === 5) && hash2(tx, ty, 614) < .75 ? -1 : d; }
const BMON = [null, ['Bamboo', 'Panda', 'Spider', 'Racoon', 'Beast', 'Butterfly'], ['Butterfly', 'Slime', 'Racoon', 'Owl', 'Samurai'], ['Mushroom', 'Larva', 'Snail', 'Spider', 'Slime', 'Skull'], ['Lizard', 'Snake', 'Reptile', 'Mouse', 'Cyclope', 'Flam'], ['Eskimo', 'Bear', 'Owl', 'Spirit', 'Eskimo', 'Mole'], ['Lizard', 'Axolot', 'Snail', 'FishMan', 'Caveman']];
const bioMon = (tx, ty, type, r) => { const b = biomeAt(tx, ty); return b && (b === 6 || r < .8) && !inCoreLand(tx, ty) ? pickH(BMON[b], hash2(tx, ty, 615)) : type; };
const inCoreLand = (x, y) => inCore(x, y) && seaD(x, y) < 0;
function seaSpawns(c, x0, y0) { if (x0 > 60 && y0 < 120) return; if (hash2(c.cx, c.cy, 620) > .42) return; const tx = x0 + 6 + Math.floor(hash2(c.cx, c.cy, 621) * 20), ty = y0 + 6 + Math.floor(hash2(c.cx, c.cy, 622) * 20), d = seaD(tx, ty); if (d < 22 || x0 < -29000) return;
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (vAt0(tx + x, ty + y) !== 2) return; c.spawns.push({ type: 'Pirate', x: tx * TS + 8, y: ty * TS + 8, lv: clamp(Math.round(8 + d / 6), 8, 150), mob: null, respawn: 0, elite: hash2(tx, ty, 623) < .12 }); }
MT.Pirate = { n: "Pirate Ship", s: 'ship', spd: 44, r: 15, h: 34, hpM: 2.6, swim: 1, aqua: 1, ranged: 'cannon', range: 130 };
function natDrop(o, ox, oy) { const b = biomeAt(o.tx + 1, o.ty + 1), k = REG[b], cr = /^cr_/.test(o.key), m = hasEv('drop2') ? 2 : 1; if (hasEv('drop2')) dropLocal(CHOP[o.key][0], 2, ox, oy); if (b === 5 && CHOP[o.key][0] === 's' && Math.random() < .5) dropLocal('ice', 1, ox, oy); if (!k) return;
  if (cr || Math.random() < (b === 6 ? .12 : .24)) { dropLocal(k, (cr ? 2 : 1) * m, ox, oy, Date.now(), { sp: 35 }); fx('mspark', ox, oy - 12, { fps: 14 }); hint3(`Found ${IT[k].n}! A material only found in ${BN[b]}`); } }
const H3 = new Set(); function hint3(t) { if (H3.has(t)) return; H3.add(t); toast(t); }

// ───── 바다: 헤엄 · 배 ─────
const onWater = (x, y) => x > (IOX + 400) * TS && isWaterT(Math.floor(x / TS), Math.floor((y - 2) / TS));
const solidP = (px, py) => { const tx = Math.floor(px / TS), ty = Math.floor(py / TS); return solidAt(tx, ty) && !(tx >= IOX + 400 && isWaterT(tx, ty)); }; // 총알·화살은 물 위를 날아가요
const boatMax = () => 400 + P.lv * 30;
function nearWater(x, y, r) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (!isWaterT(tx + i, ty + j) || !isWaterT(tx + i + 1, ty + j) || !isWaterT(tx + i, ty + j + 1) || !isWaterT(tx + i - 1, ty + j)) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = [(tx + i + .5) * TS, (ty + j + .7) * TS]; } } return best; }
// 배 몸통이 땅에 하나도 안 걸치는 가장 가까운 바다 (반지름 3칸 안이 전부 물)
const fullW = (tx, ty) => { const c = tAt(tx, ty); return c.wm[li(tx, ty)] === 15; };
function hullOk(x, y, a) { const ca = Math.cos(a), sa = Math.sin(a); for (const [u, v] of [[0, 0], [36, 0], [-36, 0], [20, 11], [20, -11], [-20, 11], [-20, -11], [0, 13], [0, -13]]) { const px = x + ca * u - sa * v, py = y + sa * u * .9 + ca * v; if (!fullW(Math.floor(px / TS), Math.floor(py / TS))) return false; } return true; }
function openSea(x, y, R) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); let best = null, bd = 1e9;
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = i * i + j * j; if (d >= bd || d > R * R) continue; let ok = true; for (let b = -3; b <= 3 && ok; b++) for (let a = -3; a <= 3; a++) { if (a * a + b * b > 10) continue; if (!fullW(tx + i + a, ty + j + b)) { ok = false; break; } } if (ok) { bd = d; best = [(tx + i + .5) * TS, (ty + j + .5) * TS]; } } return best; }
function boatKey() { if (P.sail) { const tx = Math.floor(P.x / TS), ty = Math.floor(P.y / TS); let best = null, bd = 1e9; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { if (solidAt(tx + i, ty + j)) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = [(tx + i + .5) * TS, (ty + j + .7) * TS]; } }
    P.sail = 0; window.__logA && window.__logA('boat', "Left boat"); if (best) { P.x = best[0]; P.y = best[1]; toast("You left the boat"); } else toast("You jumped into the sea! Swimming too long tires you out"); sfx('splash', .5); return true; }
  if (P.ride || INTR || !bag('boat')) return false; if (!nearWater(P.x, P.y, 2)) return false; const w = openSea(P.x, P.y, 14); if (!w) { toast("No sea nearby wide enough to launch a boat"); sfx('cancel', .3); return true; } P.x = w[0]; P.y = w[1]; P.sail = 1; P.sailAt = NOW; P._ba = null; window.__logA && window.__logA('boat', `Boat launched (${Math.round(P.x / TS)},${Math.round(P.y / TS)})`); if (!P.boat || P.boat.hp <= 0) P.boat = { hp: boatMax() }; P.boat.hp = Math.min(P.boat.hp, boatMax()); sfx('splash', .6); burst('drop', P.x, P.y, 10, { up0: 40, up1: 100, rx: 14 }); toast("Raise the sails! J cannon · V leave"); return true; }
function sinkBoat() { P.sail = 0; P.boat = null; bagTake('boat', 1); window.__logA && window.__logA('boat', "Boat destroyed"); banner3("Your boat was destroyed!", "Swim to the nearest land"); sfx('boom2', .6); shake(6); fx('explosion', P.x, P.y - 8, { scale: 2 }); burst('wood', P.x, P.y - 6, 16, { sp1: 90, up1: 160 }); for (let i = 0; i < 4; i++) dropLocal('pl', 2, P.x, P.y); save(); }
function boatHurt(d) { if (!P.sail || !P.boat) return false; d = Math.round(d); P.boat.hp -= d; num(P.x, P.y - 34, '-' + d, '#ffb27a', true); burst('wood', P.x + rnd(-12, 12), P.y - 6, 4); shake(2); sfx('impact2', .4); P.combat = NOW; if (P.boat.hp <= 0) sinkBoat(); return true; }
function fireCannon() { if (NOW < (P.cds.atk || 0)) return; P.cds.atk = NOW + .85; P.combat = NOW; cannonShot(PC); sendFx('cannon'); shake(1.5); }
function cannonShot(c) { proj(c, 'cannon', 220, 1.9, { aoe: 26, end: 'explosion', boom: true, life: 1 }); const [dx, dy] = DV[c.e.dir]; fx('smoke', c.e.x + dx * 24, c.e.y - 8 + dy * 14, { add: false, scale: .8 }); sfx('boom', .3, 1.3); }
let BOATB = null;
function boatImg(dark) { if (dark && !BOATB && IMG.boat) { const c = document.createElement('canvas'); c.width = 80; c.height = 32; const g = c.getContext('2d'); g.filter = 'saturate(.5) brightness(.5)'; g.drawImage(IMG.boat, 0, 0); BOATB = c; } return dark ? BOATB : IMG.boat; }
// 배 방향: 움직이는 쪽으로 천천히 돌아요 (e._ba = 지금 각도)
function boatAng(e, dir) { const t = performance.now() / 1000, dt = Math.min(.1, t - (e._bt || t)); e._bt = t;
  let tg = e._bta; const mv = e === P && !chatting ? moveVec() : null; if (mv) tg = Math.atan2(mv[1], mv[0]); else if (e !== P && e._bx != null) { const dx = e.x - e._bx, dy = e.y - e._by; if (dx * dx + dy * dy > .04) tg = Math.atan2(dy, dx); } e._bx = e.x; e._by = e.y;
  if (tg == null) { const v = DV[dir | 0]; tg = Math.atan2(v[1], v[0]); } e._bta = tg; if (e._ba == null) e._ba = tg;
  let d = tg - e._ba; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; const na = e._ba + d * Math.min(1, dt * 4.5); if (e !== P || hullOk(e.x, e.y, na) || !hullOk(e.x, e.y, e._ba)) e._ba = na; return e._ba; }
function drawShip(e, ch, dir, dark, flash, alpha = 1) { const im = boatImg(dark); if (!im) return 0; const a = boatAng(e, dir), ca = Math.cos(a), sa = Math.sin(a), bob = Math.sin(NOW * 2.4 + e.x * .01) * 1.2, flip = ca < 0;
  if (!dark && e._wasB !== true) { e._wasB = true; e._bsp = NOW; if (e === P || e.bt) { burst('drop', e.x, e.y, 14, { up0: 40, up1: 110, rx: 18 }); fx('water', e.x, e.y - 6, { scale: 1.2 }); } }
  const sp = e._bsp ? clamp((NOW - e._bsp) / .55, 0, 1) : 1, k = sp < 1 ? (1 - Math.pow(1 - sp, 3)) * (1 + Math.sin(sp * Math.PI) * .12) : 1, rise = (1 - sp) * 10;
  const X = Math.round(e.x - cam.x), Y = Math.round(e.y - 2 + bob + rise - cam.y);
  if (sp < 1) { ctx.save(); ctx.globalAlpha = .5 * (1 - sp); ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(X, Y + 4, 20 + sp * 30, 8 + sp * 10, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  ctx.save(); ctx.translate(X, Y); ctx.rotate(a); if (flip) ctx.scale(1, -1); ctx.scale(k, k); ctx.globalAlpha = alpha * (.35 + .65 * sp); ctx.drawImage(im, -40, -16); ctx.restore();
  if (sp < .35) return bob; // 배가 다 떠오른 뒤에 사람·돛
  const cx = e.x - ca * 9, cy = e.y - sa * 4 + bob + rise, cd = dirOf(ca, sa), sx = e.x - ca * 2, sy = e.y + bob + rise - 1;
  drawChar(ch, cx, cy - 4, cd, 0, flash, alpha);
  return bob; }
function wake(x, y) { if (Math.random() < .35) burst('drop', x + rnd(-16, 16), y + rnd(-4, 6), 1, { up0: 10, up1: 40 }); if (Math.random() < .1) fx('dust', x, y + 2, { add: false, alpha: .35, under: 1 }); }
function drawSwimmer(ch, x, y, dir, moving, walk, flash, alpha) { const im = IMG['c_' + ch], sw = IMG.swim; if (!im) return; const bob = Math.round(Math.sin(NOW * 4 + x * .02)), X = Math.round(x - 8 - cam.x), Y = Math.round(y - 12 + bob - cam.y), fr = Math.floor(NOW * (moving ? 7 : 3)) % 4; ctx.globalAlpha = alpha; ctx.drawImage(im, dir * 16, 0, 16, 11, X, Y, 16, 11);
  if (sw) { if (!IMG.swimL) { const c = document.createElement('canvas'); c.width = sw.width; c.height = sw.height; const g = c.getContext('2d'); g.drawImage(sw, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) if (d.data[i] < 235 || d.data[i + 1] < 235 || d.data[i + 2] < 225) d.data[i + 3] = 0; g.putImageData(d, 0, 0); IMG.swimL = c; } ctx.drawImage(IMG.swimL, dir * 32, fr * 32, 32, 32, X - 8, Y - 7, 32, 32); }
  ctx.globalAlpha = 1; if (moving && Math.random() < .12) burst('drop', x + rnd(-6, 6), y, 1, { up0: 10, up1: 40 }); }
function drawRipples() { if (INTR || !IMG.rip) return; const x0 = Math.floor(cam.x / TS), y0 = Math.floor(cam.y / TS); for (let y = y0; y <= y0 + VHp / TS + 1; y++) for (let x = x0; x <= x0 + VWp / TS + 1; x++) { const h = hash2(x, y, 640); if (h > .07) continue; const c = tAt(x, y); if (c.wm[li(x, y)] !== 15) continue; const k = (NOW * .7 + h * 90) % 4; if (k < 1) ctx.drawImage(IMG.rip, Math.floor(k * 4) * 16, 0, 16, 16, x * TS - cam.x, y * TS - cam.y, 16, 16); } }

// ───── 자기 (침대에 실제로 눕기) ─────
function layDown(kind, ox, oy) { P.sleep = { k: kind, x: ox, y: oy, t: NOW, until: NOW + 3.4 }; P.moveLock = NOW + 3.4; P.cheer = 0; }
function drawSleeper(ch, s) { const im = IMG['c_' + ch]; if (!im) return; const br = Math.sin(NOW * 2.2) > 0 ? 0 : 1; if (s.k === 1) { const X = s.x - cam.x, Y = s.y - cam.y; ctx.drawImage(im, 0, 6 * 16, 16, 16, Math.round(X + 8), Math.round(Y + 3), 16, 16); ctx.drawImage(IMG.BD, 0, 17, 32, 31, Math.round(X), Math.round(Y + 17 - br), 32, 31 + br); }
  else { ctx.save(); ctx.translate(Math.round(s.x - cam.x), Math.round(s.y - cam.y)); ctx.rotate(-Math.PI / 2); ctx.drawImage(im, 0, 6 * 16, 16, 16, -8, -8, 16, 16 + br); ctx.restore(); }
  const z = (NOW * .8) % 1; ctx.globalAlpha = 1 - z; if (IMG.emo28) ctx.drawImage(IMG.emo28, Math.round((s.k === 1 ? s.x + 18 : s.x + 2) - cam.x), Math.round(s.y - 10 - z * 10 - cam.y)); ctx.globalAlpha = 1; }

// 동물 그림 아래쪽 투명한 줄 수 (프레임 중 가장 작은 값) → 발이 땅에 닿게 내려 그려요
const ANPAD = new WeakMap();
function anPad(im, fw, fh) { let v = ANPAD.get(im); if (v !== undefined) return v; v = 0;
  try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data; let best = fh;
    for (let f = 0; f * fw < im.width; f++) { let pad = fh; for (let y = fh - 1; y >= 0; y--) { let any = false; for (let x = f * fw; x < (f + 1) * fw && x < im.width; x++) if (d[(y * im.width + x) * 4 + 3] > 20) { any = true; break; } if (any) { pad = fh - 1 - y; break; } } best = Math.min(best, pad); }
    v = best >= fh ? 0 : Math.min(best, 8); } catch (e) { v = 0; } ANPAD.set(im, v); return v; }
window.__dbgNet = () => others;

// ───── 전투 손맛: 멈칫 · 화면 펀치 · 연타 · 무기/레벨 효과 ─────
let HSTOP = 0, punch = 0, combo = 0, comboT = 0;
const HFX = ['smid', 'sarc', 'slash2', 'cut2'];
function hitFx3(m, d, crit) { const now = performance.now(); HSTOP = Math.max(HSTOP, now + (crit ? 75 : 32)); punch = Math.max(punch, crit ? 1 : .4); combo = NOW - comboT < 2.6 ? combo + 1 : 1; comboT = NOW; const x = m.x, y = m.y - Math.min(40, m.h / 2), w = eqD();
  fx(crit ? 'sbig' : HFX[combo % 4], x, y, { rot: rnd(-.7, .7), fps: 26, scale: crit ? 1 : .75 }); if (crit) { fx('mspark', x, y, { fps: 22, scale: 1.2 }); burst('spark', x, y, 10, { up0: 50, up1: 160, sp1: 110 }); sfx('impact2', .35); shake(3); }
  if (w && w.hfx && Math.random() < .6) fx(w.hfx, x, y, { fps: 18 }); if (w && w.slow) m.slow = NOW + 2; const t = enhTier(P.enh); if (t && Math.random() < .25 + t * .1) fx(ENHT[t].h, x + rnd(-5, 5), y, { fps: 18, scale: .8 + t * .12 }); }
function killFx3(m) { HSTOP = Math.max(HSTOP, performance.now() + 90); punch = 1; fx('scirc', m.x, m.y - 8, { fps: 22, scale: .9 }); fx('explosion', m.x, m.y - 8, { fps: 20, scale: m.elite ? 1.5 : .9 }); burst('spark', m.x, m.y - 8, 12, { up0: 60, up1: 170, sp1: 110 }); sfx('hit3', .45); }
// 강화 단계: 확률은 화면에 그대로 보여줘요
const ENHT = [null, { n: 5, t: "Shining Day", f: 'mspark', h: 'mspark' }, { n: 8, t: "Blue Aura", f: 'spiritb', h: 'spiritb' }, { n: 11, t: "Blazing Flame", f: 'flam', h: 'flam' }, { n: 14, t: "Freezing Frost", f: 'iceb', h: 'iceb' }, { n: 17, t: "Thunder's Wrath", f: 'thunder', h: 'thunder' }, { n: 20, t: "Mythic", f: 'cspark', h: 'explosion' }];
const enhTier = e => { let t = 0; for (let i = 1; i < ENHT.length; i++) if (e >= ENHT[i].n) t = i; return t; };
const enhMul = e => 1 + e * .08 + e * e * .004; // 갈수록 한 단계가 더 세져요
const enhRate = () => Math.min(100, ENH[Math.min(P.enh, ENH.length - 1)] * (hasEv('half') ? 1.5 : 1));
const enhTxt = () => { const nx = ENHT.find(t => t && t.n > P.enh); return `Success ${enhRate()}% · fail ${(100 - enhRate()).toFixed(0)}% · attack +${Math.round((enhMul(P.enh) - 1) * 100)}% → +${Math.round((enhMul(P.enh + 1) - 1) * 100)}%${P.enh >= 5 ? " · drops one level on fail" : " · stays on fail"}${nx ? ` · 「${nx.t}」 effect at +${nx.n}` : ''}`; };
// 레벨 아우라: 걸을 때 발밑에 남는 자취 (모두에게 보여요)
const AURA = [[10, 'spark'], [25, 'leafp'], [40, 'boost'], [60, 'ember'], [80, 'spiritb'], [100, 'thunder'], [130, 'frost'], [160, 'gold'], [190, 'myth']];
const AURAN = { spark: "Starlight", leafp: "Petals", boost: "Halo", ember: "Embers", spiritb: "Blue Soul", thunder: "Thunder", frost: "Frost", gold: "Gold", myth: "Mythic" };
const auraOf = lv => { let a = ''; for (const [l, k] of AURA) if (lv >= l) a = k; return a; };
function trailFx(k, x, y, big) { const s = big ? 1.3 : 1; switch (k) {
  case 'spark': fx('mspark', x + rnd(-5, 5), y - 2, { scale: .45 * s, fps: 14, under: 1 }); break; case 'leafp': burst('leafp', x, y - 6, big ? 4 : 2, { z0: 4, up0: 10, up1: 40 }); break; case 'leaf': burst('leaf', x, y - 4, big ? 4 : 2, { z0: 2, up0: 10, up1: 50 }); break;
  case 'boost': fx('boost', x, y - 6, { scale: .55 * s, fps: 14, under: 1 }); break; case 'ember': fx('flam', x + rnd(-4, 4), y - 6, { scale: .5 * s, fps: 16, under: 1 }); burst('fire', x, y, 1, { up0: 10, up1: 50 }); break;
  case 'spiritb': fx('spiritb', x + rnd(-6, 6), y - 6, { scale: .65 * s, fps: 12, under: 1 }); break; case 'thunder': fx('thunder', x + rnd(-8, 8), y - 8, { scale: .8 * s, fps: 20, under: 1 }); fx('cspark', x, y, { scale: .7 * s, fps: 16, under: 1 }); break;
  case 'frost': fx('iceb', x + rnd(-6, 6), y - 5, { scale: .6 * s, fps: 18, under: 1 }); fx('flake', x, y - 8, { scale: .6, fps: 14 }); break; case 'gold': fx('cspark2', x, y, { scale: .9 * s, fps: 14, under: 1 }); fx('mspark', x + rnd(-8, 8), y - 8, { scale: .6, fps: 16 }); break;
  case 'myth': fx('cspark2', x, y, { scale: 1.1, fps: 16, under: 1 }); fx(pick(['flam', 'iceb', 'spiritb', 'thunder']), x + rnd(-9, 9), y - 7, { scale: .8, fps: 18, under: 1 }); burst('spark', x, y - 4, 2); break; case 'dust': fx('smoke', x, y - 3, { scale: .45 * s, add: false, alpha: .6, under: 1 }); } }
function auraTick(e, lv, mv, enh) { if (e.sleep || e.sl || e.dead) return; if (NOW < (e.auT || 0)) return; e.auT = NOW + (mv ? .16 : .55); const k = auraOf(lv); if (k && (mv || lv >= 60)) trailFx(k, e.x, e.y, false); const t = enhTier(enh); if (t && Math.random() < .35 + t * .06) { const [dx, dy] = DV[e.dir | 0]; fx(ENHT[t].f, e.x + dx * 7 + rnd(-3, 3), e.y - 9 + dy * 5, { scale: .35 + t * .05, fps: 18 }); } }

// ───── 탈것: 관성 · 드리프트 · 부스트 · 자취 ─────
const TRAILS = { dust: ["Dust", {}], leaf: ["Leaves", { honey: 3 }], leafp: ["Cherry Petals", { nut: 4 }], ember: ["Sparks", { sunst: 5 }], frost: ["Frost", { frost: 5 }], spark: ["Stardust", { gem: 3 }], spiritb: ["Blue Soul", { vcrystal: 6 }], thunder: ["Thunder", { dcore: 2, gem: 3 }], gold: ["Gold", { au: 6, gem: 5 }] };
const tuneOf = p => p.tune || (p.tune = { e: 0, d: 0, t: 'dust', dt: 'dust', own: ['dust'] });
function rideMove(v, dt) { const p = P.ride, T = tuneOf(p), a = AN[p.sp]; if (!P.rv) P.rv = [0, 0]; const l = v ? Math.hypot(v[0], v[1]) || 1 : 1, sp = 72 * a.ride * (1 + T.e * .1) * (p.hun < 15 || p.thr < 15 ? .55 : 1) * survSpd() * spd3() * (NOW < (P.bst || 0) ? 1.45 : 1), tx = v ? v[0] / l * sp : 0, ty = v ? v[1] / l * sp : 0, sh = keys.has('shift');
  const k = Math.min(1, dt * (sh ? Math.max(1.1, 2.6 - T.d * .4) : v ? 9 : 7)); P.rv[0] += (tx - P.rv[0]) * k; P.rv[1] += (ty - P.rv[1]) * k; const s = Math.hypot(P.rv[0], P.rv[1]); let dr = false;
  if (sh && v && s > 45) { const c = (P.rv[0] * tx + P.rv[1] * ty) / (s * sp); dr = c < .93; } P.drift = dr; if (dr) { P.dch = Math.min(2, (P.dch || 0) + dt); if (NOW > (P.drT || 0)) { P.drT = NOW + .05; trailFx(T.dt, P.x - P.rv[0] * .04, P.y, true); trailFx('dust', P.x, P.y, true); if (Math.random() < .3) sfx('whoosh', .12, 1.6); } }
  else if (!sh && (P.dch || 0) > .35) { P.bst = NOW + .5 + P.dch * (.5 + T.d * .15); P.dch = 0; sfx('launch', .5); punch = .7; fx('boost', P.x, P.y - 6, { scale: 1.2, fps: 18 }); num(P.x, P.y - 34, "Boost!", '#ffe08a', true); } else if (!sh) P.dch = 0;
  if (v && NOW > P.atk) P.dir = dirOf(v[0], v[1]); if (s < 4) { P.rv[0] = P.rv[1] = 0; return false; } const [mx, my] = sepBlock(P.rv[0] * dt, P.rv[1] * dt); const ok = moveEnt(P, mx, my); if (!ok) { P.rv[0] *= .3; P.rv[1] *= .3; } if (ok && NOW > (P.trT || 0)) { P.trT = NOW + .13; trailFx(T.t, P.x - P.rv[0] * .05, P.y); } return ok; }
function openStable() { const L = $('stabl'); L.textContent = ''; $('stabg').textContent = "Customize each mount separately · while running, hold Shift and turn to drift, release to boost!"; const rs = P.pets.filter(p => AN[p.sp].ride); if (!rs.length) { const d = document.createElement('div'); d.textContent = "No rideable animals · tame a horse, donkey, lion etc. first"; L.appendChild(d); }
  const pay = c => { for (const k in c) if (bag(k) < c[k]) { toast(`Not enough materials: ${ct(c)}`); sfx('cancel', .3); return false; } for (const k in c) bagTake(k, c[k]); return true; }, ct = c => Object.keys(c).map(k => `${IT[k].n} ${c[k]}`).join(' · ') || "Free";
  for (const p of rs) { const T = tuneOf(p), h = document.createElement('b'); h.className = 'sub'; h.textContent = `${p.nm} · top speed ×${(AN[p.sp].ride * (1 + T.e * .1)).toFixed(2)}`; L.appendChild(h);
    const up = (n, key, max, cost, d) => { const r = document.createElement('div'); r.className = 'row'; r.append(icoImg('assets/ui/' + (key === 'e' ? 'st_Upgrade' : 'sk_Camouflage') + '.png', 'rico')); const t = document.createElement('div'); t.textContent = `${n} ${'★'.repeat(T[key])}${'☆'.repeat(max - T[key])}`; const s = document.createElement('small'); s.textContent = T[key] >= max ? `${d} · max level` : `${d} · ${ct(cost)}`; t.appendChild(s); const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = T[key] >= max ? "Done" : "Upgrade"; b.disabled = T[key] >= max; b.addEventListener('click', () => { if (!pay(cost)) return; T[key]++; sfx('levelup', .5); save(); openStable(); }); r.append(t, b); L.appendChild(r); };
    up("Engine (leg power)", 'e', 5, { pl: 8 * (T.e + 1), fe: 4 * (T.e + 1), ...(T.e > 1 ? { sunst: T.e } : {}) }, "Speed +10% per level"); up("Drift", 'd', 3, { pl: 10, cu: 6 * (T.d + 1), ...(T.d ? { frost: 3 * T.d } : {}) }, "Slide longer and boost lasts longer");
    for (const [key, nm] of [['t', "Running trail"], ['dt', "Drift trail"]]) { const d = document.createElement('div'); d.className = 'trl'; const l = document.createElement('span'); l.textContent = nm; d.appendChild(l); for (const k in TRAILS) { const own = T.own.includes(k), b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (T[key] === k ? ' on' : own ? '' : ' off'); b.textContent = TRAILS[k][0]; b.title = own ? "Select" : ct(TRAILS[k][1]); b.addEventListener('click', () => { if (!own) { if (!pay(TRAILS[k][1])) return; T.own.push(k); sfx('bonus', .4); } T[key] = k; sfx('move', .3); trailFx(k, P.x, P.y, true); save(); openStable(); }); d.appendChild(b); } L.appendChild(d); } }
  $('stabw').classList.remove('hidden'); }

// ───── 작업대: 칸에 재료를 올려서 만들기 (요리 · 양조 · 벌목장) ─────
const STNK = {
  cook: { n: "Cooking Pot", t: 4, fuel: 1, ic: 'ach/Cook', r: [[{ grain: 2 }, 'meal', 1], [{ rawmeat: 1 }, 'meat', 1], [{ fish: 1 }, 'cfish', 1], [{ rwater: 1 }, 'water', 1], [{ meal: 1, meat: 1 }, 'ration', 2], [{ meal: 1, cfish: 1 }, 'ration', 2], [{ grain: 2, water: 1 }, 'btea', 2], [{ herb: 2, water: 1 }, 'htea', 1], [{ grain: 1, milk: 1, water: 1 }, 'sikhye', 2]] },
  brew: { n: "Brewing Cauldron", t: 8, fuel: 1, ic: 'ach/Alchemy', r: [[{ herb: 2, water: 1 }, '@hp', 3], [{ herb: 1, water: 2 }, '@mp', 3], [{ honey: 1, water: 1 }, 'p_rage', 2], [{ nut: 1, water: 1 }, 'p_swift', 2], [{ vcrystal: 1, water: 1 }, 'p_fish', 2], [{ sunst: 1, water: 1 }, 'p_warm', 2]] },
  mill: { n: "Lumber Mill Saw", t: 1.6, fuel: 0, ic: 'icon/ToolAxe', r: [[{ w: 2 }, 'pl', 1]] } };
const outN = k => k === '@hp' ? "HP Potion" : k === '@mp' ? "MP Potion" : IT[k].n, outI = k => 'assets/' + (k === '@hp' ? 'i/LifePot' : k === '@mp' ? 'i/WaterPot' : IT[k].ic) + '.png';
let stnO = null;
function stnGet(key) { const s = P.stn[key] || (P.stn[key] = { s: [null, null, null], f: 0, fw: 0, o: null, p: 0 }); return s; }
function stnMatch(kind, s) { const have = {}; for (const e of s.s) if (e) have[e[0]] = (have[e[0]] || 0) + e[1]; const ks = Object.keys(have); if (!ks.length) return null; return STNK[kind].r.find(([c]) => Object.keys(c).length === ks.length && ks.every(k => c[k] && have[k] >= c[k])) || null; }
function stnMul(kind, k) { const v = myVT(); return (kind === 'mill' && v === 'wood') || (kind === 'brew' && v === 'brew') || (k === 'ration' && v === 'cook') || (/tea$|sikhye/.test(k) && v === 'brew') ? 2 : 1; }
function stnTick(kind, s, free) { const S = STNK[kind], now = Date.now(); let n = 0; for (let g = 0; g < 400; g++) { const r = stnMatch(kind, s); if (!r || (s.o && s.o[0] !== r[1])) { s.p = 0; break; } if (S.fuel && !free && s.f <= 0) { if (s.fw > 0) { s.fw--; s.f = 5; } else { s.p = 0; break; } } if (!s.p) { s.p = now; break; } if (now - s.p < S.t * 1000) break; s.p += S.t * 1000; if (S.fuel && !free) s.f--;
    for (const k in r[0]) { let q = r[0][k]; for (let i = 0; i < 3; i++) { const e = s.s[i]; if (!e || e[0] !== k || !q) continue; const u = Math.min(q, e[1]); e[1] -= u; q -= u; if (!e[1]) s.s[i] = null; } } const a = r[2] * stnMul(kind, r[1]); s.o = [r[1], (s.o ? s.o[1] : 0) + a]; n++;
    if (kind === 'cook') { if (r[1] === 'water') P.st.boil++; else P.st.cook++; } if (kind === 'brew' || /tea$|sikhye/.test(r[1])) P.st.brew = (P.st.brew || 0) + a; } return n; }
function openStn(kind, key, o = {}) { stnO = { kind, key: key || (INTR ? INTR.key + ':' + kind : kind), free: !!o.free, b: o.b || null, x: P.x, y: P.y, sig: '' }; WINS.forEach(w => $(w).classList.add('hidden')); closeDlg(); $('stnw').classList.remove('hidden'); $('stnh').textContent = o.n || STNK[kind].n; $('stni').src = 'assets/' + STNK[kind].ic + '.png'; drawStn(true); }
const stnIn = k => STNK[stnO.kind].r.some(([c]) => c[k]);
function stnPut(k, all) { const s = stnGet(stnO.key), have = bag(k); if (!have) return; let i = s.s.findIndex(e => e && e[0] === k); if (i < 0) i = s.s.findIndex(e => !e); if (i < 0) { toast("Slots are full · tap a loaded material to remove it"); return; } const n = all ? Math.min(have, 64) : 1; bagTake(k, n); if (s.s[i]) s.s[i][1] += n; else s.s[i] = [k, n]; sfx('move', .35, 1.5); drawStn(true); save(); }
function stnBack(i) { const s = stnGet(stnO.key), e = s.s[i]; if (!e) return; bagAdd(e[0], e[1]); s.s[i] = null; s.p = 0; sfx('move', .3, 1.1); drawStn(true); save(); }
function stnTake() { const s = stnGet(stnO.key); if (!s.o) return; const [k, n] = s.o; s.o = null; window.__logA && window.__logA('craft', `${outN(k)} ×${n}`); if (k[0] === '@') P.pots[k.slice(1)] += n; else bagAdd(k, n); num(P.x, P.y - 26, `${outN(k)} +${n}`, '#ffe08a', true); sfx('coin', .4, 1.3); questTick(); drawStn(true); save(); }
function slotEl(ic, n, title, fn, cls = '') { const b = document.createElement('button'); b.type = 'button'; b.className = 'islot ' + cls; b.title = title; if (ic) b.append(icoImg(ic, '')); if (n) { const s = document.createElement('span'); s.className = 'n'; s.textContent = n; b.appendChild(s); } if (fn) b.addEventListener('click', fn); return b; }
function drawStn(force) { if (!stnO) return; const { kind, key, free } = stnO, S = STNK[kind], s = stnGet(key); stnTick(kind, s, free); const r = stnMatch(kind, s), run = s.p && r, pr = run ? clamp((Date.now() - s.p) / S.t / 1000, 0, 1) : 0; $('stnp').style.width = pr * 100 + '%'; $('stnf').style.height = S.fuel ? (free ? 100 : s.f * 20) + '%' : '0%';
  const sig = JSON.stringify([s.s, s.o, s.fw, s.f > 0]) + P.inv.length + P.res.w; if (!force && sig === stnO.sig) return; stnO.sig = sig;
  const I = $('stns'); I.textContent = ''; s.s.forEach((e, i) => I.appendChild(slotEl(e ? outI(e[0]) : '', e ? e[1] : '', e ? `${IT[e[0]].n} · tap to remove` : "Load materials from your bag below", () => stnBack(i)))); const O = $('stno'); O.textContent = ''; O.appendChild(slotEl(s.o ? outI(s.o[0]) : r ? outI(r[1]) : '', s.o ? s.o[1] : '', s.o ? `${outN(s.o[0])} · tap to take` : "Output", stnTake, s.o ? 'ready' : 'ghost'));
  $('stnfw').classList.toggle('hidden', !S.fuel || free); const F = $('stnfs'); F.textContent = ''; F.appendChild(slotEl('assets/it/log.png', s.fw || '', "Fuel (logs) · tap to add 5", () => { const n = Math.min(5, P.res.w || 0); if (!n) { toast("No logs"); return; } P.res.w -= n; s.fw += n; sfx('fire', .4); drawStn(true); save(); }));
  $('stng').textContent = r ? `Making ${outN(r[1])}…${S.fuel && !free && s.f <= 0 && !s.fw ? " No fuel!" : ''}` : s.s.some(e => e) ? "This combination makes nothing" : "Put materials in the slots above and they're made automatically (tap = 1, Shift+tap = all)";
  const R = $('stnr'); R.textContent = ''; for (const [c, k, n] of S.r) { const ok = Object.keys(c).every(x => bag(x) >= c[x]), b = document.createElement('button'); b.type = 'button'; b.className = 'rcp' + (ok ? '' : ' off'); b.title = Object.keys(c).map(x => `${IT[x].n} ${c[x]}`).join(' + '); for (const x in c) { b.append(icoImg(outI(x), 'ci'), document.createTextNode(c[x] + ' ')); } b.append(icoImg('assets/ui/wood/arrow_right.png', 'ca'), icoImg(outI(k), 'ci'), document.createTextNode(`${outN(k)} ×${n * stnMul(kind, k)}`)); b.addEventListener('click', () => { if (!ok) { toast(`Not enough materials: ${b.title}`); sfx('cancel', .3); return; } s.s.forEach((e, i) => { if (e && !c[e[0]]) { bagAdd(e[0], e[1]); s.s[i] = null; } }); for (const x in c) { const i0 = s.s.findIndex(e => e && e[0] === x), i = i0 >= 0 ? i0 : s.s.findIndex(e => !e); bagTake(x, c[x]); if (s.s[i]) s.s[i][1] += c[x]; else s.s[i] = [x, c[x]]; } sfx('move', .4, 1.4); drawStn(true); save(); }); R.appendChild(b); }
  const X = $('stnx'); X.textContent = ''; if (kind === 'mill') { const btn = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; b.addEventListener('click', fn); X.appendChild(b); }; if (stnO.b) btn(`Take piled logs (${prodReady(stnO.b)})`, () => { collectProd(stnO.b); drawStn(true); }); btn("Build sailboat (30 planks · 4 iron)", () => { if (bag('boat')) { toast("You already have a boat"); return; } if (bag('pl') < 30 || bag('fe') < 4) { toast("You need 30 planks and 4 iron ingots"); sfx('cancel', .3); return; } bagTake('pl', 30); bagTake('fe', 4); bagAdd('boat', 1); P.boat = { hp: boatMax() }; sfx('levelup', .5); banner3("Sailboat built!", "Press V at the water to board"); save(); drawStn(true); }); if (P.boat && P.boat.hp < boatMax()) btn("Repair boat (8 planks)", () => { if (bag('pl') < 8) { toast("You need 8 planks"); return; } bagTake('pl', 8); P.boat.hp = boatMax(); sfx('impact', .4); toast("Boat repaired like new"); save(); drawStn(true); }); }
  const B = $('stnb'); B.textContent = ''; const seen = new Set(); for (const k of [...RESK, ...P.inv.map(e => e.k)]) { if (seen.has(k) || !stnIn(k) || bag(k) <= 0) continue; seen.add(k); B.appendChild(slotEl(outI(k), bag(k), `${IT[k].n} · load (Shift = all)`, e => stnPut(k, e.shiftKey))); } if (!seen.size) { const d = document.createElement('div'); d.textContent = "No usable materials in your bag"; B.appendChild(d); } }
setInterval(() => { if (!started || !stnO) return; if ($('stnw').classList.contains('hidden')) { stnO = null; return; } if (Math.hypot(P.x - stnO.x, P.y - stnO.y) > 60) { $('stnw').classList.add('hidden'); stnO = null; return; } drawStn(); if (stnO && stnGet(stnO.key).p && Math.random() < .25) { fx(stnO.kind === 'mill' ? 'smoke' : 'flam', P.x + rnd(-8, 8), P.y - 20, { scale: .5, add: stnO.kind !== 'mill' }); if (stnO.kind === 'mill') burst('wood', P.x, P.y - 12, 2); } }, 200);

// ───── 아이템 쓰기 · 버프 ─────
function useItem3(k) { if (!bag(k)) return; if (k === 'xgift') { bagTake(k, 1); const r = Math.random(); if (r < .35) { const g = 60 + Math.floor(Math.random() * 120); P.gold += g; toast(`${g}G from the gift box!`); } else { const [i, n] = pick([['pl', 8], ['honey', 2], ['nut', 2], ['frost', 3], ['gem', 1], ['ration', 2], ['p_swift', 1], ['p_rage', 1], ['sikhye', 2]]); bagAdd(i, n); toast(`${n} ${IT[i].n} from the gift box!`); } fx('mspark', P.x, P.y - 12, { scale: 1.3 }); sfx('bonus', .5); save(); return; }
  const D = { p_rage: 180, p_swift: 180, p_fish: 300, p_warm: 180 }[k]; if (!D) return; bagTake(k, 1); P.buff[k] = NOW + D; fx('aura', P.x, P.y - 8, { follow: P, loop: 1 }); fx('boost', P.x, P.y - 8, { scale: 1.2 }); sfx('heal', .5, 1.2); toast(`${IT[k].n}! ${IT[k].d}`); save(); }
const bf3 = k => (P.buff[k] || 0) > NOW, resist = () => bf3('p_warm') ? .5 : 1;
const dmg3 = () => (bf3('p_rage') ? 1.3 : 1) * (stormOut() ? 1 - .3 * resist() : 1), spd3 = () => (window.__HSP || 1) * (bf3('p_swift') ? 1.25 : 1) * (P.trSlow > NOW ? P.trSlowK || .5 : 1) * (hasEv('fast') ? 1.3 : 1) * (P.ride && hasEv('rudolph') ? 1.6 : 1) * (stormOut() && disOn() !== 'meteor' ? 1 - .42 * resist() : 1) * (P.swim ? (bf3('p_fish') ? .85 : .55) : 1) * (P.sail ? 2 : 1);
const expM = () => (window.__HEX || 1) * RU('exp', 1) * (hasEv('exp2') ? 2 : 1) * (hasEv('whitex') ? 1.3 : 1) * (hasEv('hunt') ? 1.3 : 1) * (stormOut() ? 1.5 : 1), goldM = () => (window.__HGD || 1) * RU('gold', 1) * (hasEv('gold2') ? 2 : 1) * (hasEv('hunt') ? 1.3 : 1) * (stormOut() ? 1.5 : 1);
const wk3 = () => (stormOut() ? 2.5 : 1) * (P.swim ? 1.6 : 1), thr3 = () => !INTR && P.bio === 4 ? 1.8 : 1;
const temp3 = () => INTR ? 0 : (P.bio === 5 ? -34 : P.bio === 4 ? (nightK() > .5 ? -10 : 14) : 0) + (disOn() === 'snow' ? -55 * resist() : disOn() === 'lava' ? 25 : 0) + (P.swim ? -18 : 0);
function onKill3(m) { onKillEv3(m); kAgg3[m.name || m.type] = (kAgg3[m.name || m.type] || 0) + 1; if (m.type === 'Pirate') { for (let i = 0; i < 5; i++) dropLocal('pl', 2, m.x, m.y); if (Math.random() < .35) dropLocal('gem', 1, m.x, m.y); if (Math.random() < .3) dropLocal('sherb', 1, m.x, m.y); fx('explosion', m.x, m.y - 8, { scale: 2 }); sfx('boom2', .5); P.st.pirate = (P.st.pirate || 0) + 1; }
  if (stormOut() && Math.random() < (m.elite ? .6 : .14)) { dropLocal('dcore', 1, m.x, m.y); hint3("A disaster core dropped! The black market wants these"); } if (hasEv('xmas') && Math.random() < (m.elite ? .7 : .22)) dropLocal('xgift', 1, m.x, m.y); killFx3(m); }

// ───── 자연재해 ─────
const DISN = { snow: ["Blizzard", "Outside you'll be blown away and freeze. Get inside!", 'ach/Snow'], storm: ["Typhoon", "Strong winds blow you away and lightning strikes. Get inside!", 'ui/st_Rain'], lava: ["Lava Eruption", "The ground is covered in lava! Flee to the sea or a lake (even houses get hot)", 'ui/st_BookFire'], meteor: ["Meteor Shower", "Fireballs are raining down. Dodge the glowing circles!", 'ach/Explosion'] };
const disK = () => W3.dis ? clamp((sNow() - W3.dis.from) / (W3.dis.until - W3.dis.from), 0, 1) : 0;
const LV = new Map(); let LVS = 0; function lavaF(x, y) { if (LVS !== W3.dis.seed) { LVS = W3.dis.seed; LV.clear(); } const k = K2(x, y); let v = LV.get(k); if (v === undefined) { if (LV.size > 20000) LV.clear(); v = fbm(x * .075 + LVS % 97, y * .075, 77) + vnoise(x * .3, y * .3, 78) * .1; LV.set(k, v); } return v; }
const lavaThr = () => { const k = disK(); return k < .55 ? lerp(.62, -.72, k / .55) : k < .88 ? -.72 : lerp(-.72, .8, (k - .88) / .12); };
const lavaV = (x, y, th) => lavaF(x, y) > th; const lavaAt3 = (x, y) => { const tx = Math.floor(x / TS), ty = Math.floor((y - 2) / TS); return !isWaterT(tx, ty) && tAt(tx, ty).wm[li(tx, ty)] === 0 && lavaV(tx, ty, lavaThr()); };
function drawLava() { if (disOn() !== 'lava' || INTR) return; const th = lavaThr(), x0 = Math.floor(cam.x / TS), y0 = Math.floor(cam.y / TS), nx = Math.ceil(VWp / TS) + 2, ny = Math.ceil(VHp / TS) + 2, V = (x, y) => lavaV(x, y, th); for (let y = y0; y < y0 + ny; y++) for (let x = x0; x < x0 + nx; x++) { if (tAt(x, y).wm[li(x, y)]) continue; const ix = V(x, y) * 8 + V(x + 1, y) * 4 + V(x, y + 1) * 2 + V(x + 1, y + 1); if (!ix) continue; ctx.drawImage(maskTile('lava', ix, 12, 22, .35), x * TS - cam.x, y * TS - cam.y); if (ix === 15) { const pu = .34 + Math.sin(NOW * 1.3) * .05, V2 = (x, y) => lavaF(x, y) + Math.sin(x * 1.7 + y * 2.3) * .05 > th + pu, i2 = V2(x, y) * 8 + V2(x + 1, y) * 4 + V2(x, y + 1) * 2 + V2(x + 1, y + 1); if (i2) ctx.drawImage(maskTile('lavb', i2, 12, 22, .82), x * TS - cam.x, y * TS - cam.y); }
    if (Math.random() < .0016) fx('flam', x * TS + 8, y * TS + 2, { scale: rnd(.6, 1.1), fps: 12 }); if (Math.random() < .002) burst('fire', x * TS + 8, y * TS + 8, 2, { up0: 40, up1: 110 }); } }
let disT = 0, gustT = 0, warnD = 0, skyS = -1; const WP = [];
function windNow() { const a = (W3.dis ? W3.dis.seed % 628 : 0) / 100 + Math.sin(sNow() / 23000) * .7, g = Math.max(0, Math.sin(sNow() / 1700) * Math.sin(sNow() / 4300)); return [Math.cos(a), Math.sin(a) * .6, g]; }
function hurtEnv(f) { if (P.dead) return; const d = Math.max(1, Math.round(P.mhp * f * resist())); if (P.sail && boatHurt(d)) return; P.hp -= d; P.flash = NOW + .12; num(P.x, P.y - 22, '-' + d, '#ff8a5a'); shake(1.5); if (P.hp <= 0) hurtPlayer0(1); }
// 하늘에서 떨어지는 것: 시간과 자리로 정해져서 누가 봐도 같은 곳에 떨어져요
const SKY = []; function skyTick(kind) { const s = Math.floor(sNow() / 600); if (s === skyS) return; skyS = s; const G = 190, gx = Math.floor(P.x / G), gy = Math.floor(P.y / G); for (let y = gy - 2; y <= gy + 2; y++) for (let x = gx - 2; x <= gx + 2; x++) { if (hash2(x * 7 + s, y * 13 + s * 3, 701) > (kind === 'meteor' ? .2 : .07)) continue; SKY.push({ x: (x + hash2(x + s, y, 702)) * G, y: (y + hash2(x, y + s, 703)) * G, at: NOW + 1.5, k: kind }); } }
function updSky() { for (let i = SKY.length - 1; i >= 0; i--) { const m = SKY[i]; if (NOW < m.at) continue; SKY.splice(i, 1); const d = Math.hypot(P.x - m.x, P.y - m.y); if (d < 300) { if (m.k === 'meteor') { fx('explosion', m.x, m.y - 10, { scale: 2 }); fx('rockspike', m.x, m.y - 14, { add: false, fps: 18 }); burst('fire', m.x, m.y, 10, { up0: 50, up1: 150 }); } else for (let k = 0; k < 4; k++) fx('thunder', m.x, m.y - 12 - k * 34, { scale: 1.6, fps: 16 }); shake(d < 120 ? 4 : 1.5); sfx(m.k === 'meteor' ? 'boom' : 'boom2', d < 150 ? .5 : .2); } if (d < 30 && !INTR && NOW > P.ifr) hurtEnv(.24); for (const q of mobs) if (!q.dead && !q.wb && Math.hypot(q.x - m.x, q.y - m.y) < 30) damageMob(q, Math.round(q.mhp * .3), false, m.x, m.y, 2); } }
function drawSky() { for (const m of SKY) { const k = 1 - (m.at - NOW) / 1.5, im = IMG.fx_corange; if (im) { ctx.globalAlpha = .5 + .5 * Math.sin(NOW * 22); const s = 60 * (1.25 - k * .25); ctx.drawImage(im, 64, 0, 32, 32, Math.round(m.x - s / 2 - cam.x), Math.round(m.y - s / 2.6 - cam.y), s, s * .72); ctx.globalAlpha = 1; } if (m.k === 'meteor' && k > .45 && IMG.fx_meteor) { const q = (k - .45) / .55; ctx.drawImage(IMG.fx_meteor, (2 + Math.floor(NOW * 14) % 5) * 30, 0, 30, 30, Math.round(m.x - 24 + (1 - q) * 70 - cam.x), Math.round(m.y - 34 - (1 - q) * 170 - cam.y), 48, 48); } } }
function updDis(dt) { const D = W3.dis, on = disOn(); if (D && !on && sNow() < D.from && warnD !== D.seed) { warnD = D.seed; popup(`${DISN[D.k][0]} Alert`, `Starts in 1 minute!
${DISN[D.k][1]}
Pack food and water and survive 5 minutes. Fight outside for 1.5x EXP and gold!`, 'assets/' + DISN[D.k][2] + '.png', D.from); sfx('siren', .6); } if (!on) { SKY.length = 0; return; } if (on === 'meteor' || on === 'storm') skyTick(on); updSky(); if (P.dead) return;
  if (INTR) { if (on === 'lava' && disK() > .25 && disK() < .95 && NOW > disT) { disT = NOW + 2; hurtEnv(INTR.cave ? .06 : .035); hint3("Even houses are hot! Go to the sea or a lake to be safe"); } return; }
  if (on === 'snow' || on === 'storm') { const [wx, wy, g] = windNow(), f = ((on === 'storm' ? 34 : 20) + g * (on === 'storm' ? 150 : 95)) * resist() * (P.sail ? .6 : 1); if (NOW > P.moveLock) moveEnt(P, wx * f * dt, wy * f * dt); if (g > .8 && NOW > gustT) { gustT = NOW + 5; P.roll = NOW + .5; num(P.x, P.y - 30, "Aaaah~", '#dff', true); sfx('whoosh', .6, .7); for (let i = 1; i <= 10; i++) later(i * .05, () => moveEnt(P, wx * 11 * resist(), wy * 11 * resist())); } if (NOW > disT) { disT = NOW + 3; hurtEnv(on === 'snow' ? .03 : .02); } if (Math.random() < .004) sfx('storm', .25); }
  if (on === 'lava' && NOW > disT && lavaAt3(P.x, P.y) && !(P.ride && AN[P.ride.sp].fly)) { disT = NOW + .5; hurtEnv(.07); fx('flam', P.x, P.y - 6, { scale: .9 }); sfx('fire', .3); } }
// 화면 날씨 (에셋 입자)
function drawWeather(dt) { if (INTR) { WP.length = 0; return; } const on = disOn(), snow = on === 'snow' ? 3 : hasEv('whitex') ? 1.6 : P.bio === 5 || hasEv('xmas') ? .55 : 0, rain = on === 'storm' ? 3 : 0, W = VWp, H = VHp, w = windNow(), gust = on ? .5 + w[2] : .15, ash = on === 'lava' ? 1 : 0; const want = snow * 60 + rain * 60 + ash * 45; while (WP.length < want) WP.push({ x: Math.random() * W, y: Math.random() * H, k: rain ? 1 : ash ? 2 : 0, f: Math.floor(Math.random() * 7), s: rnd(.7, 1.3), t: Math.random() * 9 }); if (WP.length > want) WP.length = Math.floor(want); const cx = cam.x - (W3.cx ?? cam.x), cy = cam.y - (W3.cy ?? cam.y); W3.cx = cam.x; W3.cy = cam.y;
  for (const p of WP) { p.t += dt; const vx = p.k === 1 ? -90 + w[0] * 160 * gust : p.k === 2 ? Math.sin(p.t) * 14 : Math.sin(p.t * 1.6) * 12 + (on ? w[0] * 260 * gust : 0), vy = p.k === 1 ? 330 : p.k === 2 ? -26 : (on ? 70 + w[1] * 120 : 26); p.x = ((p.x + vx * p.s * dt - cx) % W + W) % W; p.y = ((p.y + vy * p.s * dt - cy) % H + H) % H; if (p.k === 1) ctx.drawImage(IMG.p_Rain, (p.f % 3) * 8, 0, 8, 8, p.x, p.y, 8, 8); else if (p.k === 2) ctx.drawImage(IMG.p_Fire, (5 + p.f % 6) * 8, 0, 8, 12, p.x, p.y, 8, 12); else ctx.drawImage(IMG.p_Snow, p.f * 8, 0, 8, 8, p.x, p.y, 8, 8); }
  if (rain) for (let i = 0; i < 14; i++) ctx.drawImage(IMG.p_RainF, Math.floor(Math.random() * 3) * 8, 0, 8, 8, Math.random() * W, Math.random() * H, 8, 8);
  if ((on === 'snow' || on === 'storm') && IMG.fog) { ctx.globalAlpha = on === 'snow' ? .2 + w[2] * .16 : .1; const fx0 = ((NOW * 60 * Math.sign(w[0] || 1)) % 320 + 320) % 320, fy0 = (NOW * 14) % 180; for (let y = -180; y < H; y += 180) for (let x = -320; x < W + 320; x += 320) ctx.drawImage(IMG.fog, x + fx0, y + fy0); ctx.globalAlpha = 1; }
  if (on) { ctx.fillStyle = on === 'lava' ? 'rgba(190,40,0,.16)' : on === 'storm' ? 'rgba(16,24,60,.34)' : on === 'snow' ? 'rgba(205,225,250,.17)' : 'rgba(120,30,20,.13)'; ctx.fillRect(-4, -4, W + 8, H + 8); } }

// ───── 새 직업 3종: 물닌자 · 불닌자 · 주술사 ─────
Object.assign(JOBS, {
  wninja: { n: "Water Ninja", ch: 'NinjaWater', w: 'Sai', hpM: 1.05, mpM: 1.2, dmgM: 1, desc: "Flows like water. Enemies hit by skills are slowed." },
  fninja: { n: "Fire Ninja", ch: 'NinjaFire', w: 'Katana', hpM: .95, mpM: 1, dmgM: 1.15, crit: .08, desc: "Flaming combos. Burns crowds of enemies at once." },
  shaman: { n: "Shaman", ch: 'Shaman', w: 'Stick', hpM: 1.05, mpM: 1.4, dmgM: .95, desc: "Summons spirits. Attacks from afar and heals itself." },
});
for (const j of ['NinjaWater', 'NinjaFire', 'Shaman']) { IMGS['c_' + j] = 'c/' + j; IMGS['f_' + j] = 'c/' + j + '_f'; }
Object.assign(WPN, {
  wninja: [['Sai', "Water Sai"], ['Ninjaku', "Wave Ninja Blade"], ['Rapier', "Current Rapier"], ['Katana', "Deep Sea Katana"]],
  fninja: [['Ninjaku', "Ember Ninja Blade"], ['Katana', "Flame Katana"], ['Sword2', "Lava Greatsword"], ['BigSword', "Sun Greatsword"]],
  shaman: [['Stick', "Spirit Staff"], ['Bone', "Totem Bone"], ['Club', "Earth Club"], ['Book', "Book of Souls"]],
});
for (const k of ['wninja', 'fninja', 'shaman']) if (P.wt[k] == null) P.wt[k] = 1;
const slowAround = (x, y, r, t) => { for (const m of mobs) if (!m.dead && Math.hypot(m.x - x, m.y - y) < r) m.slow = NOW + t; };
Object.assign(SK, {
  wninja: {
    atk: { n: "Water Blade", ic: 'Cut', cd: .4, mp: 0, run: c => { swing(c, .22); melee(c, 14, .85, 'sarc', 'slash'); } },
    q: { n: "Water Drop Shot", ic: 'OrbWater', cd: 4, mp: 12, run: c => { swing(c, .3); proj(c, 'bigball', 190, 1.9, { aoe: 26, end: 'water' }); const [x, y] = ahead(c, 60); later(.3, () => slowAround(x, y, 40, 2.5)); sfx('splash', .45); } },
    e: { n: "Water Pillar", ic: 'WaterCanon', cd: 7, mp: 18, run: c => { swing(c, .4); const [x, y] = ahead(c, 34); fx('pillar', x, y - 16, { scale: 1.5, fps: 14 }); later(.3, () => { aoe(c, x, y, 34, 2.4, 30); slowAround(x, y, 40, 3); shake(2); sfx('wave', .5); }); } },
    r: { n: "Tsunami", ic: 'Mist', cd: 24, mp: 38, run: c => { swing(c, .7); for (let k = 0; k < 6; k++) later(.05 + k * .14, () => { const [x, y] = ahead(c, 16 + k * 16); fx('water', x, y - 10, { scale: 1.5, fps: 16 }); aoe(c, x, y, 26, 1.7, 22); slowAround(x, y, 30, 3); }); if (!c.remote) heal(.12); sfx('wave', .6); shake(3); } },
  },
  fninja: {
    atk: { n: "Flame Slash", ic: 'Cut', cd: .38, mp: 0, run: c => { swing(c, .2); melee(c, 14, .9, 'slashc', 'slash'); const [x, y] = ahead(c, 12); fx('flam', x, y - 8, { scale: .6, fps: 20 }); } },
    q: { n: "Flame Dash", ic: 'Fireball', cd: 5, mp: 12, run: c => { swing(c, .3); for (let k = 0; k < 4; k++) later(k * .06, () => fx('flam', c.e.x, c.e.y - 8, { scale: .8, fps: 18 })); dash(c, 76, .25, 1.8, 'cut'); sfx('fire', .5); } },
    e: { n: "Fire Shuriken", ic: 'BookFire', cd: 5, mp: 15, run: c => { swing(c, .3); for (let k = -1; k <= 1; k++) proj(c, 'fireball', 230, 1.5, { pierce: true, spread: k * .2, end: 'flam' }); sfx('fireball', .45); } },
    r: { n: "Firestorm", ic: 'OrbFire', cd: 26, mp: 40, run: c => { swing(c, .8); for (let k = 0; k < 8; k++) later(.1 + k * .12, () => { const a = k / 8 * 6.28, x = c.e.x + Math.cos(a) * 30, y = c.e.y + Math.sin(a) * 20; fx('flam', x, y - 10, { scale: 1.4, fps: 16 }); aoe(c, x, y, 28, .12, 14); sfx('fire', .25); }); later(1.1, () => { fx('explosion', c.e.x, c.e.y - 10, { scale: 2.2 }); aoe(c, c.e.x, c.e.y, 46, .25, 30); shake(4); sfx('boom', .5); }); } },
  },
  shaman: {
    atk: { n: "Spirit Shot", ic: 'OrbPlant', cd: .55, mp: 0, run: c => { swing(c, .25); proj(c, 'energy', 190, 1.05, { end: 'spiritb' }); sfx('magic', .25, 1.2); } },
    q: { n: "Vine Thorns", ic: 'BookPlant', cd: 4, mp: 12, run: c => { swing(c, .3); proj(c, 'plantspike', 210, 2, { pierce: true, life: 1 }); sfx('launch', .4, .8); } },
    e: { n: "Spirit Heal", ic: 'Heal', cd: 12, mp: 22, run: c => { swing(c, .4); fx('aura', c.e.x, c.e.y - 8, { follow: c.e, loop: 2, fps: 10, scale: 1.3 }); fx('spirit2', c.e.x, c.e.y - 14, { scale: 1.6 }); if (!c.remote) heal(.3); aoe(c, c.e.x, c.e.y, 30, .8, 20); sfx('heal', .55); } },
    r: { n: "Soul Storm", ic: 'Necromancy', cd: 26, mp: 45, run: c => { swing(c, .6); const ts = targets(c, 120, 6); if (!ts.length) { const [x, y] = ahead(c, 40); fx('spirit2', x, y - 10, { scale: 2 }); if (!c.remote) pvpHit(x, y, 30, 2.5); }
      ts.forEach((m, i) => later(i * .1, () => { fx('spirit2', m.x, m.y - 10, { scale: 2 }); fx('mspark', m.x, m.y - 12); if (!c.remote) hitMob(m, 2.7, 0); m.slow = NOW + 2; })); if (!c.remote) heal(.12); sfx('spirit', .5); } },
  },
});

// ───── 황금기사 ─────
JOBS.gknight = { n: "Golden Knight", ch: 'KnightGold', w: 'Sword2', hpM: 1.35, mpM: 1, dmgM: 1.05, def: .25, desc: "Golden armor. Takes 25% less damage, with a shield that grants brief invincibility." };
WPN.gknight = [['Sword2', "Golden Longsword"], ['Lance', "Golden Spear"], ['Lance2', "Sun Order Spear"], ['BigSword', "Golden King's Greatsword"]]; if (P.wt.gknight == null) P.wt.gknight = 1;
SK.gknight = {
  atk: { n: "Golden Slash", ic: 'Cut', cd: .5, mp: 0, run: c => { swing(c, .25); melee(c, 15, 1.05, 'slashc', 'slash'); } },
  q: { n: "Golden Shield", ic: 'DefenseUpgrade', cd: 9, mp: 14, run: c => { swing(c, .3); fx('shieldy', c.e.x, c.e.y - 10, { follow: c.e, loop: 3, fps: 12, scale: 1.4 }); if (!c.remote) { P.ifr = NOW + 1.5; toast("Golden Shield! 1.5s invincible"); } aoe(c, c.e.x, c.e.y, 24, .8, 30); sfx('magic', .45, .7); } },
  e: { n: "Holy Sword Spin", ic: 'MagicWeapon', cd: 7, mp: 18, run: c => { swing(c, .5); for (let k = 0; k < 2; k++) later(.1 + k * .22, () => { aoe(c, c.e.x, c.e.y - 6, 34, 1.1, 18); fx('corange', c.e.x, c.e.y - 6, { scale: 2.4, fps: 16 }); fx('spin', c.e.x, c.e.y - 6, { scale: 2, fps: 20 }); sfx('slash2', .35); }); } },
  r: { n: "Golden Judgment", ic: 'BookLight', cd: 26, mp: 40, run: c => { swing(c, .6); const [x, y] = ahead(c, 30); fx('circle', x, y, { scale: 3.2, fps: 10 }); for (let k = 0; k < 10; k++) later(.15 + k * .05, () => fx('mspark', x + rnd(-34, 34), y + rnd(-24, 16) - 10, { scale: 1.2 }));
    later(.6, () => { aoe(c, x, y, 50, 3.5, 24); fx('corange', x, y - 8, { scale: 4, fps: 12 }); fx('explosion', x, y - 10, { scale: 1.8 }); shake(4); sfx('boom', .45); if (!c.remote) heal(.15); }); sfx('magic', .5, 1.2); } },
};

// ───── 관리자 로그: 몬스터 처치는 1분마다 묶어서 ─────
const kAgg3 = {}; setInterval(() => { const ks = Object.keys(kAgg3); if (!ks.length) return; const t = ks.map(k => `${(MT[k] && MT[k].n) || k} ${kAgg3[k]}`).join(', '); for (const k of ks) delete kAgg3[k]; window.__logA && window.__logA('kill', t); }, 60000);

// ───── 월드 보스 (밤에만 · 협동 박자 전투) ─────
const BOSSD = [{ k: 'TenguRed', n: "Blood Great Tengu", fw: 82, fh: 82, idle: 6, atk: ['Attack', 15, 82], hit: 8, sc: 2.4 }, { k: 'SquidRed', n: "Abyssal Giant Octopus", fw: 76, fh: 79, idle: 4, atk: ['Attack', 6, 79], hit: 4, sc: 2.4 }, { k: 'GiantRedSamurai', n: "Red Giant Warrior", fw: 96, fh: 48, idle: 6, atk: ['AttackRight', 4, 96], hit: 4, sc: 2.6 }, { k: 'GiantRacoonGold', n: "Golden Raccoon King", fw: 60, fh: 60, idle: 6, atk: ['Attack', 4, 60], hit: 0, sc: 3 }, { k: 'GiantBamboo2', n: "Furious Bamboo Lord", fw: 62, fh: 62, idle: 6, atk: ['Attack', 5, 62], hit: 4, sc: 3 }, { k: 'GiantFlam', n: "Fire Incarnate", fw: 50, fh: 50, idle: 5, atk: null, hit: 3, sc: 3.4 }];
for (const b of BOSSD) { IMGS['b_' + b.k + '_i'] = `b/${b.k}/Idle`; if (b.hit) IMGS['b_' + b.k + '_h'] = `b/${b.k}/Hit`; if (b.atk) IMGS['b_' + b.k + '_a'] = `b/${b.k}/${b.atk[0]}`; IMGS['bf_' + b.k] = `b/${b.k}/Faceset`; }
const WBCYC = 12000, BEATS = [4000, 5000, 6000, 7000]; let WB3 = null, wbPrev = -1, wbCyc = -1, wbAtk = 0, wbTg = [], wbRing = [], wbHitB = new Set(), wbN = [0, 0, 0, 0], wbSeen = 0, wbShot = 0;
const wbKind3 = (seed, i) => { const r = ih(seed, i, 7); return i % 2 === 0 ? (r < .5 ? 0 : 3) : r < .5 ? 1 : 2; };
const wbPil = (seed, cyc, part) => { const n = clamp(part, 1, 3), a0 = ih(seed, cyc, 9) * Math.PI * 2, o = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; o.push([Math.cos(a) * 120, Math.sin(a) * 80 + 20]); } return o; };
const wbXY = () => [W3.boss.x * TS, W3.boss.y * TS], wbPh = () => (sNow() - W3.boss.t0) % WBCYC, wbStun = () => W3.boss && sNow() < W3.boss.stun;
function setBoss(m) { if (!m || !m.on) { if (WB3) { const i = mobs.indexOf(WB3); if (i >= 0) mobs.splice(i, 1); fx('smoke', WB3.x, WB3.y - 30, { scale: 4, add: false }); } WB3 = null; W3.boss = null; return; } W3.boss = m; W3.off = m.now - Date.now(); const [x, y] = [m.x * TS, m.y * TS], d = BOSSD[m.k] || BOSSD[0];
  if (!WB3) { WB3 = { wb: true, boss: true, type: 'Boss', t: { n: d.n, s: 'w', spd: 0, r: 34, h: 90 }, sp: { x, y, respawn: 9e9 }, x, y, dir: 0, lv: 99, r: 34, h: 90, sc: 1, dead: false, aggro: true, kx: 0, ky: 0, flash: 0, atk: 0, stun: 0, name: d.n, d, wt: 0 }; wbCyc = -1; wbTg = []; wbRing = []; } WB3.mhp = m.max; WB3.hp = m.hp; if (!mobs.includes(WB3)) mobs.push(WB3);
  if (started && wbSeen !== m.t0) { wbSeen = m.t0; popup(`World boss appeared: ${d.n}`, `Appeared ${far(x, y)} away! (direction shown top right)
50,000 HP · until morning, the more people the easier
· Dodge glowing circles and fire rings (Space)
· When 「All together!」 shows, press J on the beat
· When pillars rise, stand one person per pillar
Succeed and the boss is stunned, boosting your damage a lot.`, `assets/b/${d.k}/Faceset.png`, m.end); sfx('siren', .7); later(.4, () => sfx('boom2', .6)); } }
function bossZoom(on) { if (BZ === (on ? 1.35 : 1)) return; BZ = on ? 1.35 : 1; resize(); cam.x = P.x - VWp / 2; cam.y = P.y - 8 - VHp / 2; } // 보스가 화면에 다 들어오게
function bossHurt(f) { if (!P.dead) { if (NOW < P.ifr) { num(P.x, P.y - 22, "Dodge!", '#aef', true); return; } hurtPlayer(P.mhp * f * .6 / (1 - (JOBS[P.job].def || 0)) * .97); } }
function updBoss(dt) { const b = $('wbbar'), B = W3.boss, hud = $('wbcue'); if (!B || !WB3) { bossZoom(false); b.classList.add('hidden'); hud.classList.add('hidden'); return; } const [bx, by] = wbXY(), dist = Math.hypot(P.x - bx, P.y - by), near = dist < 420 && !INTR; b.classList.toggle('hidden', !near); bossZoom(near); if (near) { b.querySelector('i').style.width = B.hp / B.max * 100 + '%'; b.querySelector('span').textContent = `${WB3.name} · ${Math.max(0, Math.round(B.hp)).toLocaleString()} / ${B.max.toLocaleString()} · ${fmtLeft(B.end)} until morning${wbStun() ? " · Stunned! 3x damage" : ''}`; }
  const n = sNow(); if (n < B.t0 || !near) { hud.classList.toggle('hidden', !near); if (near) hud.innerHTML = `<b>The boss is waking up… ${Math.ceil((B.t0 - n) / 1000)}</b>`; return; } const cyc = Math.floor((n - B.t0) / WBCYC), ph = wbPh(), k = wbKind3(B.seed, cyc); if (cyc !== wbCyc) { wbCyc = cyc; wbPrev = -1; wbTg = []; wbRing = []; wbHitB = new Set(); wbN = [0, 0, 0, 0]; } const at = t => wbPrev < t && ph >= t;
  if (k === 0) for (let w = 0; w < 4; w++) { const t = 3200 + w * 1700; if (at(t - 1300)) { wbAtk = NOW; for (let i = 0; i < 6; i++) { const a = ih(B.seed, cyc * 40 + w * 8 + i, 11) * 6.28, r = 55 + ih(B.seed, cyc * 40 + w * 8 + i, 12) * 170; wbTg.push([bx + Math.cos(a) * r, by + Math.sin(a) * r * .75, NOW + 1.3]); } wbTg.push([P.x, P.y, NOW + 1.3]); sfx('alert', .25, .7); } }
  if (k === 3) for (let w = 0; w < 5; w++) if (at(2600 + w * 1500)) { wbAtk = NOW; wbRing.push({ t: NOW, hit: 0 }); sfx('fireball', .4, .7); shake(2); }
  if (k === 1) BEATS.forEach((t, i) => { if (at(t - 1000)) sfx('move', .5, .8 + i * .12); if (at(t)) { sfx('impact2', .45); fx('cspark', bx, by - 40, { scale: 5, fps: 16 }); } });
  if (k === 2 && at(900)) sfx('spirit', .5); if (k === 2 && at(7000)) sfx('boom', .4);
  if (!wbStun() && k !== 1 && NOW > wbShot) { wbShot = NOW + 2.6; wbAtk = NOW; const o = cyc + Math.floor(ph / 2600) * .37; for (let i = 0; i < 12; i++) { const a = o + i / 12 * 6.283; projs.push({ name: B.k === 1 ? 'bigball' : B.k === 4 ? 'plantspike' : 'fireball', x: bx + Math.cos(a) * 30, y: by - 20 + Math.sin(a) * 24, vx: Math.cos(a) * 78, vy: Math.sin(a) * 78, t: 0, life: 3.4, mult: 0, o: {}, remote: true, hit: new Set(), rot: a, enemy: true, dmg: P.mhp * .07, c: { remote: true } }); } sfx('launch', .25, .7); }
  for (let i = wbTg.length - 1; i >= 0; i--) { const t = wbTg[i]; if (NOW < t[2]) continue; wbTg.splice(i, 1); fx('explosion', t[0], t[1] - 10, { scale: 1.9 }); fx('rockspike', t[0], t[1] - 14, { add: false, fps: 20 }); shake(3); sfx('boom', .3); if (Math.hypot(P.x - t[0], P.y - t[1]) < 30) bossHurt(.33); }
  for (let i = wbRing.length - 1; i >= 0; i--) { const r = wbRing[i], R = 34 + (NOW - r.t) * 165; if (R > 330) { wbRing.splice(i, 1); continue; } if (!r.hit && Math.abs(Math.hypot(P.x - bx, (P.y - by) / .8) - R) < 10) { r.hit = 1; bossHurt(.24); } } wbPrev = ph;
  let h = ''; if (wbStun()) h = bannerT ? '' : "<b class=\"g\">Stunned! Everyone attack now!</b>"; else if (k === 1 && ph < 8300) { h = `<b>All together! J the moment the circle closes (${B.need} needed)</b><div class="bts">${BEATS.map((t, i) => `<i class="${wbN[i] >= B.need ? 'ok' : ph > t + 500 ? 'no' : ph > t - 1000 && ph <= t + 500 ? 'now' : ''}">${wbN[i]}/${B.need}</i>`).join('')}</div>`; } else if (k === 2 && ph < 7000) h = `<b>One person per pillar! ${Math.ceil((7000 - ph) / 1000)}</b>`; else if (k === 0 && ph > 1800 && ph < 9200) h = "<b>Dodge the glowing circles!</b>"; else if (k === 3 && ph > 2000 && ph < 10500) h = "<b>Roll with Space when the fire ring hits!</b>"; hud.classList.toggle('hidden', !h); if (hud.dataset.h !== h) { hud.dataset.h = h; hud.innerHTML = h; } }
function wbBeat() { const B = W3.boss; if (!B || !WB3 || INTR || wbKind3(B.seed, wbCyc) !== 1) return; const ph = wbPh(); BEATS.forEach((t, i) => { if (Math.abs(ph - t) < 300 && !wbHitB.has(i)) { wbHitB.add(i); net3({ t: 'wbsync', i: wbCyc, n: i }); num(P.x, P.y - 34, "Hit!", '#7dffb0', true); fx('cspark2', P.x, P.y - 8, { scale: 1.3 }); punch = .8; } }); }
function drawBossUnder() { const B = W3.boss; if (!B || !WB3 || INTR) return; const [bx, by] = wbXY(), ring = (x, y, s, a) => { const im = IMG.fx_corange; if (!im) return; ctx.globalAlpha = a; ctx.drawImage(im, 64, 0, 32, 32, Math.round(x - s / 2 - cam.x), Math.round(y - s * .36 - cam.y), s, s * .72); ctx.globalAlpha = 1; };
  for (const t of wbTg) ring(t[0], t[1], 62 * (1 + (t[2] - NOW) * .35), .55 + .45 * Math.sin(NOW * 24)); const n = sNow(); if (n < B.t0) { ring(bx, by, 120 + 40 * Math.sin(NOW * 6), .8); return; } const k = wbKind3(B.seed, wbCyc), ph = wbPh();
  if (k === 1 && ph < 8000) BEATS.forEach(t => { const d = t - ph; if (d > 0 && d < 1600) ring(bx, by, 90 + d * .22, 1 - d / 2200); }); if (k === 1 && ph < 8000) ring(bx, by, 90, .9);
  if (k === 2 && ph < 7000) for (const [px, py] of wbPil(B.seed, wbCyc, B.part)) { const x = bx + px, y = by + py, im = IMG.fx_pillar, on = [P, ...[...others.values()]].some(e => Math.hypot(e.x - x, e.y - y) < 34); ring(x, y, 72, on ? 1 : .55 + .4 * Math.sin(NOW * 9)); if (im) { ctx.globalAlpha = on ? .95 : .5; ctx.drawImage(im, (1 + Math.floor(NOW * 8) % 4) * 30, 0, 30, 41, Math.round(x - 22 - cam.x), Math.round(y - 56 - cam.y), 44, 60); ctx.globalAlpha = 1; } } }
function drawBossOver() { const B = W3.boss; if (!B || INTR) return; const [bx, by] = wbXY(), im = IMG.fx_fireball; for (const r of wbRing) { const R = 34 + (NOW - r.t) * 165, n = Math.min(64, Math.floor(R / 5)); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + NOW; if (im) ctx.drawImage(im, (Math.floor(NOW * 12 + i) % 4) * 16, 0, 16, 16, Math.round(bx + Math.cos(a) * R - 8 - cam.x), Math.round(by + Math.sin(a) * R * .8 - 8 - cam.y), 16, 16); } } }
function drawWB(m) { const d = m.d, st = wbStun(), fl = m.flash > NOW && d.hit, atk = d.atk && NOW - wbAtk < .9 && !st; let im = IMG['b_' + d.k + '_i'], n = d.idle, fh = d.fh, fr = Math.floor(NOW * (st ? 2 : 7)) % n; if (fl) { im = IMG['b_' + d.k + '_h']; n = d.hit; fr = Math.min(n - 1, 1); if (d.k === 'TenguRed' || d.k === 'GiantRedSamurai') fh = d.fh; } else if (atk) { im = IMG['b_' + d.k + '_a']; n = d.atk[1]; fh = d.atk[2]; fr = Math.min(n - 1, Math.floor((NOW - wbAtk) / .9 * n)); } if (!im) return; const s = d.sc, w = d.fw * s, h = fh * s, up = sNow() < W3.boss.t0 ? clamp(1 - (W3.boss.t0 - sNow()) / 10000, .1, 1) : 1;
  ctx.globalAlpha = .55 * up; ctx.drawImage(IMG.shadow, Math.round(m.x - 46 - cam.x), Math.round(m.y - 14 - cam.y), 92, 30); ctx.globalAlpha = up; ctx.drawImage(im, fr * d.fw, 0, d.fw, fh, Math.round(m.x - w / 2 - cam.x), Math.round(m.y - h + 8 * s * .6 - cam.y), w, h); ctx.globalAlpha = 1; if (st && Math.random() < .2) fx('cspark2', m.x + rnd(-30, 30), m.y - 80 + rnd(-10, 10), { scale: 1 }); }

// ───── 창: 이벤트·재해 알림 (닫기 버튼) ─────
const POPQ = []; let popOn = false; function popup(t, m, ic, until) { POPQ.push([t, m, ic, until || 0]); tryPop(); }
function tryPop() { if (!popOn && POPQ.length && !anyWin() && !dlgOpen) popNext(); } // 다른 창이 열려 있으면 닫힐 때까지 기다렸다가 하나씩
function popNext() { const p = POPQ.shift(); const w = $('popw'); if (!p || anyWin() || dlgOpen) { if (p) POPQ.unshift(p); popOn = false; w.classList.add('hidden'); return; } popOn = p; $('popt').textContent = p[0]; $('popm').textContent = p[1]; $('popi').src = p[2] || 'assets/ach/Scroll.png'; w.classList.remove('hidden'); w.classList.remove('in'); void w.offsetWidth; w.classList.add('in'); popTick(); }
const fmtLeft = u => { const s = Math.max(0, Math.ceil((u - sNow()) / 1000)), d = Math.floor(s / 86400); return d ? `${d}d ${Math.floor(s % 86400 / 3600)}h` : s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m` : s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`; };
function popTick() { if (popOn) $('poptm').textContent = popOn[3] > sNow() ? `Time left ${fmtLeft(popOn[3])}` : ''; }
$('popx').addEventListener('click', () => { sfx('move', .3); popNext(); }); $('popok').addEventListener('click', () => { sfx('accept', .3); popNext(); });
const banner3 = (a, b) => { banner(a, b); banner0(a, b); };
const EVIC = { exp2: 'ui/st_Upgrade', gold2: 'ach/Money', drop2: 'ach/Harvest', fast: 'ui/st_Boot', hunt: 'ach/Death', peace: 'ach/Guard', half: 'ui/st_LuckUpgrade', xmas: 'it/gift', notice: 'ach/Talk' };
const evSeen = new Set(); try { for (const i of JSON.parse(localStorage.getItem('nsrpg_ev') || '[]')) evSeen.add(i); } catch (e) {}
function evPop() { if (!started) return; let ch = false; for (const e of W3.ev) { if (evSeen.has(e.id)) continue; evSeen.add(e.id); ch = true; popup(e.k === 'notice' ? "Admin notice" : `Event started: ${e.ti}`, e.msg, `assets/${EVIC[e.k] || 'ach/Scroll'}.png`, e.until); sfx('bonus', .6); log(`📢 ${e.ti}: ${e.msg}`, 'sys'); } if (ch) try { localStorage.setItem('nsrpg_ev', JSON.stringify([...evSeen].slice(-40))); } catch (e) {} }

// ───── 암상인 ─────
const BMT = [['c_void', 1, { dcore: 3, gem: 8, mi: 3 }], ['c_frost', 1, { frost: 14, dcore: 2, gem: 5 }], ['c_flame', 1, { sunst: 12, dcore: 2, au: 4 }], ['c_star', 1, { scale: 2, vcrystal: 8, gem: 4 }], ['c_dragon', 1, { scale: 6, dcore: 5, gem: 12 }], ['lighter', 5, { sunst: 2, fe: 2 }], ['p_rage', 2, { honey: 4, sherb: 1 }], ['boat', 1, { pl: 20, gem: 2 }], ['gem', 4, { frost: 5, sunst: 5, vcrystal: 5 }], ['sherb', 3, { honey: 4, nut: 4 }], ['mi', 3, { scale: 1, dcore: 1 }]];
let MERN = null, merG = 0; function setMer(m) { if (MERN && (!m || MERN.mid !== m.id)) { NPCS.splice(NPCS.indexOf(MERN), 1); MERN = null; if (!$('bmw').classList.contains('hidden')) { $('bmw').classList.add('hidden'); toast("The black market vanished into the dark"); } } W3.mer = m || null; if (m && !MERN) { MERN = { id: 'bm', mid: m.id, n: "Black Market", ch: 'Sultan', x: m.x * TS + 8, y: m.y * TS + 8, dir: 0, act: 'bm' }; NPCS.push(MERN); if (started) { log(`🕯 The black market appeared! ${far(MERN.x, MERN.y)} · leaves in ${fmtLeft(m.until)} (direction shown top right)`, 'sys'); sfx('spirit', .5); } } }
function updMer() { if (!MERN || INTR || P.dead) return; const d = Math.hypot(P.x - MERN.x, P.y - MERN.y); if (d < 230 && merG !== MERN.mid) { merG = MERN.mid; const lv = Math.max(15, P.lv + 6); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = MERN.x + Math.cos(a) * 70, y = MERN.y + Math.sin(a) * 55; if (blocked(x, y)) continue; const m = spawnMob({ type: i % 2 ? 'Vampire' : 'NinjaDark', x, y, lv, mob: null, respawn: 9e9, elite: i === 0 || i === 3 }); m.name = "Black Market Guard"; } toast("Black market guards block the way! Defeat them to trade"); sfx('alert', .5); } if (Math.random() < .03) fx('smoke', MERN.x + rnd(-10, 10), MERN.y - 4, { add: false, alpha: .4, scale: .7 }); }
MT.Vampire = { n: "Night Assassin", s: 'c', spd: 46, r: 6, h: 15, hpM: 1.5 };
function openBM() { if (mobs.some(m => !m.dead && m.name === "Black Market Guard" && MERN && Math.hypot(m.x - MERN.x, m.y - MERN.y) < 130)) { toast("Guards remain! Defeat them first to trade"); sfx('cancel', .4); return; }
  const L = $('bml'); L.textContent = ''; $('bmg').textContent = `Stuff you can only buy here. Gold and rare goods only… · leaves in ${fmtLeft(W3.mer ? W3.mer.until : 0)}`;
  const s = (MERN ? MERN.mid : 1) % 100000, pickN = (arr, n, salt) => arr.map((e, i) => [hash2(s, i, salt), e]).sort((a, b) => a[0] - b[0]).slice(0, n).map(e => e[1]);
  const ls = [...pickN(BMW, 3, 801), ...pickN(BMP, 4, 802), ...pickN(BMT, 2, 803)];
  const have = x => x === 'G' ? P.gold : bag(x), nm = x => x === 'G' ? "Gold" : IT[x].n, icn = x => x === 'G' ? 'assets/i/GoldCoin.png' : 'assets/' + IT[x].ic + '.png';
  const sec = t => { const h = document.createElement('div'); h.className = 'bmsec'; h.textContent = t; L.appendChild(h); };
  ls.forEach(([k, n, c], idx) => { if (idx === 0) sec("Black market weapons"); else if (idx === 3) sec("Black market potions"); else if (idx === 7) sec("Other goods");
    const it = IT[k], r = document.createElement('div'); r.className = 'row'; r.append(icoImg('assets/' + it.ic + '.png', 'rico')); const t = document.createElement('div'); t.textContent = `${it.n}${n > 1 ? ` ×${n}` : ''}${it.pow ? ` · attack ×${it.pow}` : ''}`; const sm = document.createElement('small'); sm.textContent = it.d; t.appendChild(sm);
    const cs = document.createElement('span'); cs.className = 'cost'; cs.style.justifyContent = 'flex-start'; let ok = true;
    for (const x in c) { const e = document.createElement('span'); e.title = nm(x); e.append(icoImg(icn(x), 'ci'), document.createTextNode(x === 'G' ? `${c[x].toLocaleString()}G` : `${nm(x)} ${bag(x)}/${c[x]}`)); if (have(x) < c[x]) { e.className = 'lackd'; ok = false; } cs.appendChild(e); }
    t.appendChild(cs); const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (ok ? '' : ' off'); b.textContent = "Buy";
    b.addEventListener('click', () => { for (const x in c) if (have(x) < c[x]) { toast(x === 'G' ? "Not enough gold" : "Not enough materials"); sfx('cancel', .3); return; }
      if (!bagFits(k)) { toast("No room in your bag"); sfx('cancel', .3); return; }
      for (const x in c) { if (x === 'G') P.gold -= c[x]; else bagTake(x, c[x]); } bagAdd(k, n); window.__logA && window.__logA('merchant', `${it.n} ×${n} ← ${Object.keys(c).map(x => nm(x) + ' ' + c[x]).join(', ')}`); sfx('levelup', .5, .8); fx('spirit2', P.x, P.y - 10, { scale: 1.4 }); toast(`Got ${it.n}`); save(); openBM(); });
    r.append(t, b); L.appendChild(r); });
  $('bmw').classList.remove('hidden'); }

// ───── 현상범 ─────
const btyOn = () => W3.bty && sNow() >= W3.bty.from && sNow() < W3.bty.until, isBty = id => !!(btyOn() && W3.bty.pid === id);
function btyRoll(m) { if (!started) return; const w = $('btyw'), S = $('btys'), c = m.cand, N = 34; w.classList.remove('hidden'); S.textContent = ''; $('btyt').textContent = "Today's bounty target is…?"; $('btym').textContent = ''; S.style.transition = 'none'; S.style.transform = 'translateX(0)'; const seq = Array.from({ length: N + 4 }, (_, i) => i === N ? m.win : Math.floor(Math.random() * c.length)); for (const i of seq) { const e = c[i], d = document.createElement('div'); d.className = 'bc'; d.append(icoImg(`assets/c/${(JOBS[e.j] || JOBS.none).ch}_f.png`, '')); const b = document.createElement('b'); b.textContent = String(e.tb).slice(0, 10); const s = document.createElement('small'); s.textContent = `Lv.${e.lv}`; d.append(b, s); S.appendChild(d); }
  requestAnimationFrame(() => requestAnimationFrame(() => { const it = S.children[N]; S.style.transition = 'transform 6s cubic-bezier(.08,.7,.12,1)'; S.style.transform = `translateX(${-(it.offsetLeft + it.offsetWidth / 2 - S.parentElement.clientWidth / 2)}px)`; })); let k = 0; const tick = () => { if (k++ > 22) return; sfx('move', .35, 1 + k * .02); setTimeout(tick, 60 + k * k * 1.15); }; tick();
  setTimeout(() => { S.children[N].classList.add('win'); const me = m.pid === MYID; $('btyt').textContent = me ? "The bounty target is YOU!" : `Bounty: ${c[m.win].tb} adventurer (Lv.${c[m.win].lv})`; $('btym').textContent = me ? `Avoid capture for ${m.min} minutes for a big reward. Safe zones won't help. Run!` : `Defeat them within ${m.min} minutes for a dark weapon and the bounty! Their rough location shows top right every 20s.`; sfx(me ? 'siren' : 'bonus', .7); shake(5); }, 6300); setTimeout(() => w.classList.add('hidden'), 11500); }
$('btyx').addEventListener('click', () => $('btyw').classList.add('hidden'));
function btyEnd(m) { const tb = String(m.tb || '').slice(0, 16); popup(m.why === 'killed' ? "Bounty caught!" : m.why === 'alive' ? "Bounty survived!" : "Bounty canceled", m.why === 'killed' ? `The ${String(m.by || '').slice(0, 16)} adventurer defeated the ${tb} bounty target and got a dark weapon.` : m.why === 'alive' ? `The ${tb} bounty target survived to the end and claimed the reward.` : "The bounty target disconnected, so today's bounty is over.", 'assets/ach/Death.png'); }

// ───── 라이터와 불 ─────
const FIRE3 = new Map(); let fireHurt = 0;
function igniteKey() { if (INTR || P.dead) return; if (!bag('lighter')) { toast("No lighter · make one at a furnace with 1 iron + 1 copper"); sfx('cancel', .3); return; } if (NOW < (P.cds.ign || 0)) return; const [dx, dy] = DV[P.dir], x = Math.floor((P.x + dx * 18) / TS), y = Math.floor((P.y - 3 + dy * 16) / TS); if (Math.hypot(x - VX, y - VY) < 24) { toast("No playing with fire in Hwanjang Village!"); return; } if (isWaterT(x, y)) { toast("Water doesn't burn"); return; } P.cds.ign = NOW + 3; bagTake('lighter', 1); sfx('fire', .5); if (N3()) net3({ t: 'ign', i: x, n: y }); else fireSet(x, y, 20000); }
function fireSet(x, y, ms) { const k = K2(x, y); if (ms > 0) { FIRE3.set(k, { x, y, until: NOW + ms / 1000 }); fx('flam', x * TS + 8, y * TS + 2, { scale: 1.2 }); } else if (FIRE3.delete(k)) { fx('smoke', x * TS + 8, y * TS + 4, { add: false }); burst('drop', x * TS + 8, y * TS + 4, 10, { up0: 30, up1: 90 }); sfx('splash', .4, 1.4); } }
function douse(f) { const k = bag('rwater') ? 'rwater' : 'water'; if (!bag(k)) { toast("No water! Fetch some from the water"); return; } bagTake(k, 1); fx('water', f.x * TS + 8, f.y * TS + 2, { scale: .7 }); if (N3()) net3({ t: 'douse', i: f.x, n: f.y }); else fireSet(f.x, f.y, 0); toast("Fire put out!"); save(); }
function drawFires() { if (INTR) return; const im = IMG.fx_flam; for (const [k, f] of FIRE3) { const l = f.until - NOW; if (l <= 0) { FIRE3.delete(k); fx('smoke', f.x * TS + 8, f.y * TS, { add: false, alpha: .6 }); continue; } if (im) for (const [ox, s] of [[-3, .8], [5, .65], [1, 1]]) { const q = s * Math.min(1, l / 4) * 1.1; ctx.drawImage(im, (Math.floor(NOW * 11 + ox) % 5 + 1) * 25, 0, 25, 30, Math.round(f.x * TS + 8 + ox - 12 * q - cam.x), Math.round(f.y * TS + 12 - 30 * q - cam.y), 25 * q, 30 * q); } if (Math.random() < .03) fx('smoke', f.x * TS + 8, f.y * TS - 12, { add: false, alpha: .4, scale: .7 }); } }
function updFires() { for (const [, f] of FIRE3) if (Math.hypot(P.x - f.x * TS - 8, P.y - f.y * TS - 10) < 11 && NOW > fireHurt && !P.dead && !INTR) { fireHurt = NOW + .8; hurtEnv(.02); } }

// ───── 크리스마스 트리 ─────
const XTREE = { id: 'xtree', n: "Christmas Tree", ch: '', x: (VX + 6) * TS, y: (VY - 4) * TS, dir: 0, act: 'xtree' };
const XTREES = [XTREE];
function xmasTick() { const on = hasEv('xmas'); if (on && !xtreeOK) { xtreeOK = true; xtreePlaceAll(); }
  for (const t of XTREES) { const i = NPCS.indexOf(t); if (on && i < 0 && t.ok) NPCS.push(t); else if ((!on || !t.ok) && i >= 0) NPCS.splice(i, 1); if (on && t.ok && Math.hypot(P.x - t.x, P.y - t.y) < 300 && Math.random() < .3) fx('mspark', t.x + rnd(-30, 30), t.y - rnd(8, 60), { scale: .6, fps: 10 }); } }
function openXtree(T = XTREE) { const n = bag('xgift'); showDlg(T, "Christmas Tree", IMG.f_Princess, `Hang gift boxes together and everyone online gets a big gift at each stage!
Now ${W3.xg} / ${W3.xgoal} · my gift boxes ${n}`, [[`Hang all ${n} gifts`, () => { if (!n) { toast("No gift boxes · monsters drop them"); return; } const N = N3(); if (N && N.saveNow) N.saveNow(); bagTake('xgift', n); save(); if (N && N.saveNow) N.saveNow(); net3({ t: 'xgift', n }); fx('mspark', T.x, T.y - 40, { scale: 2 }); sfx('bonus', .6); closeDlg(); }], ["Open one", () => { if (!n) { toast("No gift boxes"); return; } useItem3('xgift'); openXtree(T); }], ["Close", closeDlg]]); }

// ───── 세계 지도 (M) · 땅 모양과 내 위치만 ─────
const MAPC = new Map(), MB = 64, MP = 4, MG = 6; let mapV = null; // 색은 에셋 팔레트(Palette.png)
const PALB = [[[173, 188, 58], [116, 163, 52], [86, 134, 76]], [[86, 134, 76], [52, 90, 82], [45, 70, 66]], [[242, 173, 125], [239, 149, 151], [207, 115, 109]], [[141, 151, 127], [95, 113, 96], [84, 60, 82]], [[255, 225, 141], [255, 203, 141], [241, 196, 113]], [[255, 255, 255], [242, 234, 241], [184, 220, 229]], [[255, 225, 141], [255, 203, 141], [241, 196, 113]]],
  PALD = [[200, 150, 107], [163, 117, 78], [129, 104, 85]], SEA = [[143, 239, 241], [113, 221, 238], [121, 184, 206], [84, 135, 137], [45, 105, 123]], RIM = [150, 83, 64], SAND = [255, 173, 93];
function mapBlock(bx, by) { const key = K2(bx, by); let c = MAPC.get(key); if (c) return c; if (MAPC.size > 120) MAPC.delete(MAPC.keys().next().value);
  const N = MB + MG * 2, x0 = bx * MB - MG, y0 = by * MB - MG, T = new Int8Array(N * N), D = new Uint8Array(N * N), id = (i, j) => j * N + i;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = rawV(x0 + i, y0 + j); T[id(i, j)] = v === 2 ? -1 : (v === 1 ? 10 : 0) + biomeAt(x0 + i, y0 + j); D[id(i, j)] = v === 2 ? 99 : 0; }
  for (let p = 1; p < 9; p++) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = id(i, j); if (D[q] === 99 && (D[q - 1] === p - 1 || D[q + 1] === p - 1 || D[q - N] === p - 1 || D[q + N] === p - 1)) D[q] = p; }
  const band = (i, j) => { const d = D[id(i, j)], z = Math.max(d, seaD(x0 + i, y0 + j)); return d <= 1 ? 0 : z < 4 ? 1 : z < 16 ? 2 : z < 40 ? 3 : 4; },
    hs = (x, y) => vnoise(x * .07, y * .07, 931) * .7 + vnoise(x * .2, y * .2, 932) * .3;
  c = document.createElement('canvas'); c.width = c.height = MB * MP; const g = c.getContext('2d'), im = g.createImageData(MB * MP, MB * MP), px = im.data,
    put = (x, y, col) => { const o = (y * MB * MP + x) * 4; px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255; };
  for (let j = 0; j < MB; j++) for (let i = 0; i < MB; i++) { const I = i + MG, J = j + MG, t = T[id(I, J)], X = x0 + I, Y = y0 + J, wet = (a, b) => T[id(a, b)] < 0;
    if (t < 0) { const b = band(I, J), deeper = Math.max(band(I + 1, J), band(I, J + 1), band(I - 1, J), band(I, J - 1));
      for (let y = 0; y < MP; y++) for (let x = 0; x < MP; x++) { let col = SEA[b]; if (deeper > b && (x + y + i + j) % 2 && hash2(X * 4 + x, Y * 4 + y, 7) < .5) col = SEA[b + 1];
        if ((x === 0 && !wet(I - 1, J)) || (x === MP - 1 && !wet(I + 1, J)) || (y === 0 && !wet(I, J - 1)) || (y === MP - 1 && !wet(I, J + 1))) col = [255, 255, 255]; put(i * MP + x, j * MP + y, col); } continue; }
    const coast = wet(I - 1, J) || wet(I + 1, J) || wet(I, J - 1) || wet(I, J + 1) || wet(I - 1, J - 1) || wet(I + 1, J + 1) || wet(I + 1, J - 1) || wet(I - 1, J + 1), b = t % 10, dirt = t >= 10;
    const sh = hs(X - .5, Y - .5) - hs(X + .5, Y + .5), k = sh > .045 ? 0 : sh < -.045 ? 2 : 1, P = dirt ? PALD : PALB[b], base = coast && b !== 5 ? (b === 4 || b === 6 ? SAND : [255, 203, 141]) : P[k];
    for (let y = 0; y < MP; y++) for (let x = 0; x < MP; x++) { let col = base; if (!coast && k !== 1 && (x + y) % 2 && hash2(X * 4 + x, Y * 4 + y, 8) < .35) col = P[1];
      if ((x === 0 && wet(I - 1, J)) || (x === MP - 1 && wet(I + 1, J)) || (y === 0 && wet(I, J - 1)) || (y === MP - 1 && wet(I, J + 1))) col = RIM; put(i * MP + x, j * MP + y, col); } }
  g.putImageData(im, 0, 0); g.imageSmoothingEnabled = false;
  for (let j = 0; j < MB; j += 3) for (let i = 0; i < MB; i += 3) { const X = bx * MB + i, Y = by * MB + j, t = T[id(i + MG + 1, j + MG + 1)]; if (t < 0 || t >= 10) continue;
    let n = 0, kk = null; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const x = X + a, y = Y + b; if (T[id(i + MG + a, j + MG + b)] < 0) continue; const k = natureKey(x, y, hash2(x, y, 99), hash2(x, y, 98)); if (k && OB[k === 'BAMBOO' ? 'bamboo' : k]) { n++; kk = k; } }
    if (n < 3 || hash2(X, Y, 902) > .85) continue; const d = OB[kk === 'BAMBOO' ? 'bamboo' : kk], w = 9 + Math.min(n, 6), h = w * d[4] / d[3], ox = (hash2(X, Y, 903) - .5) * 5, oy = (hash2(X, Y, 904) - .5) * 5;
    g.drawImage(IMG[d[0]], d[1] * 16, d[2] * 16, d[3] * 16, d[4] * 16, Math.round(i * MP + 6 - w / 2 + ox), Math.round(j * MP + 10 - h + oy), Math.round(w), Math.round(h)); }
  MAPC.set(key, c); return c; }
const myMapPos = () => INTR && INTR.back ? [INTR.back[0] / TS, INTR.back[1] / TS] : [P.x / TS, P.y / TS];
function openMap() { if (!mapV) mapV = { z: 1.5 }; [mapV.x, mapV.y] = myMapPos(); $('wmapw').classList.remove('hidden'); drawMap(); }
function drawMap() { const w = $('wmapw'); if (w.classList.contains('hidden')) return; const c = $('wmapc'), R = c.parentElement.getBoundingClientRect(), W2 = Math.floor(R.width), H2 = Math.floor(R.height); if (c.width !== W2 || c.height !== H2) { c.width = W2; c.height = H2; } const g = c.getContext('2d'), s = 2 * mapV.z, X = t => (t - mapV.x) * s + W2 / 2, Y = t => (t - mapV.y) * s + H2 / 2; g.imageSmoothingEnabled = s < MP; g.fillStyle = `rgb(${SEA[4]})`; g.fillRect(0, 0, W2, H2); let made = 0, pend = false;
  for (let by = Math.floor((mapV.y - H2 / 2 / s) / MB); by <= Math.floor((mapV.y + H2 / 2 / s) / MB); by++) for (let bx = Math.floor((mapV.x - W2 / 2 / s) / MB); bx <= Math.floor((mapV.x + W2 / 2 / s) / MB); bx++) { if (!MAPC.has(K2(bx, by)) && made++ > 2) { pend = true; continue; } const q = mapBlock(bx, by), x0 = Math.round(X(bx * MB)), y0 = Math.round(Y(by * MB)); g.drawImage(q, x0, y0, Math.round(X((bx + 1) * MB)) - x0, Math.round(Y((by + 1) * MB)) - y0); }
  g.imageSmoothingEnabled = false; const [mx, my] = myMapPos(), im = IMG['c_' + JOBS[P.job].ch], x = X(mx), y = Y(my); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 15 + Math.sin(performance.now() / 250) * 3, 0, 7); g.stroke(); if (im) g.drawImage(im, 0, 0, 16, 16, Math.round(x - 12), Math.round(y - 14), 24, 24);
  if (btyOn() && W3.bty.pid !== MYID && W3.bty.x != null) { // 현상범 대략 위치 (20초마다 갱신)
    const bx = X(W3.bty.x), by = Y(W3.bty.y), ex = clamp(bx, 26, W2 - 26), ey = clamp(by, 26, H2 - 44), out = ex !== bx || ey !== by, fi = IMG['f_' + (JOBS[W3.bty.j] || JOBS.none).ch], pr = (performance.now() / 600) % 1;
    if (!out) { g.strokeStyle = `rgba(255,80,80,${1 - pr})`; g.lineWidth = 3; g.beginPath(); g.arc(bx, by, 10 + pr * 26, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(40,10,10,.75)'; g.fillRect(Math.round(ex - 15), Math.round(ey - 15), 30, 30); if (fi) g.drawImage(fi, Math.round(ex - 13), Math.round(ey - 13), 26, 26); g.strokeStyle = '#ff5a5a'; g.lineWidth = 2; g.strokeRect(Math.round(ex - 15), Math.round(ey - 15), 30, 30);
    g.font = 'bold 12px Galmuri11'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const t = `Bounty (approx.)${out ? ' ' + arrow(bx - ex, by - ey) : ''}`; g.lineWidth = 4; g.strokeStyle = 'rgb(59,54,67)'; g.strokeText(t, ex, ey + 25); g.fillStyle = '#ff8a8a'; g.fillText(t, ex, ey + 25); }
  if (W3.mer && W3.mer.until > sNow() && W3.mer.x != null) { // 암상인 위치
    const mx2 = X(W3.mer.x + .5), my2 = Y(W3.mer.y + .5), ex = clamp(mx2, 26, W2 - 26), ey = clamp(my2, 26, H2 - 44), out = ex !== mx2 || ey !== my2, fi = IMG.f_Sultan || IMG.c_Sultan, pr = (performance.now() / 700) % 1;
    if (!out) { g.strokeStyle = `rgba(255,214,107,${1 - pr})`; g.lineWidth = 3; g.beginPath(); g.arc(mx2, my2, 10 + pr * 24, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(30,20,40,.8)'; g.fillRect(Math.round(ex - 15), Math.round(ey - 15), 30, 30); if (fi) g.drawImage(fi, 0, 0, fi === IMG.f_Sultan ? fi.width : 16, fi === IMG.f_Sultan ? fi.height : 16, Math.round(ex - 13), Math.round(ey - 13), 26, 26); g.strokeStyle = '#ffd66b'; g.lineWidth = 2; g.strokeRect(Math.round(ex - 15), Math.round(ey - 15), 30, 30);
    g.font = 'bold 12px Galmuri11'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const t = `Black market · ${fmtLeft(W3.mer.until)}${out ? ' ' + arrow(mx2 - ex, my2 - ey) : ''}`; g.lineWidth = 4; g.strokeStyle = 'rgb(59,54,67)'; g.strokeText(t, ex, ey + 25); g.fillStyle = '#ffd66b'; g.fillText(t, ex, ey + 25); }
  if (hasEv('xmas')) { let near = null, nd = 1e9; for (const t of XTREES) { if (!t.ok) continue; const d = Math.hypot(t.x - P.x, t.y - P.y); if (d < nd) { nd = d; near = t; } } // 크리스마스 트리 위치
    for (const t of XTREES) { if (!t.ok) continue; const tx = X(t.x / TS), ty = Y(t.y / TS - 1), ex = clamp(tx, 22, W2 - 22), ey = clamp(ty, 22, H2 - 40), out = ex !== tx || ey !== ty; if (out && t !== near) continue;
      g.fillStyle = 'rgba(20,50,30,.85)'; g.fillRect(Math.round(ex - 12), Math.round(ey - 12), 24, 24); if (IMG.N) g.drawImage(IMG.N, 0, 32, 64, 48, Math.round(ex - 11), Math.round(ey - 9), 22, 17); if (IMG.orn_y) g.drawImage(IMG.orn_y, Math.round(ex - 4), Math.round(ey - 13), 8, 8); g.strokeStyle = '#ff6a5a'; g.lineWidth = 2; g.strokeRect(Math.round(ex - 12), Math.round(ey - 12), 24, 24);
      if (t === near) { g.font = 'bold 12px Galmuri11'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const s2 = `Nearest tree · ${Math.round(nd / TS)}m${out ? ' ' + arrow(tx - ex, ty - ey) : ''}`; g.lineWidth = 4; g.strokeStyle = 'rgb(59,54,67)'; g.strokeText(s2, ex, ey + 22); g.fillStyle = '#ffd0c8'; g.fillText(s2, ex, ey + 22); } } }
  { const dg = TOWN.find(o => o.key === 'dgate'); if (dg) { const gx = X(dg.tx + 1.5), gy = Y(dg.ty + 3), ex = clamp(gx, 26, W2 - 26), ey = clamp(gy, 26, H2 - 44), out = ex !== gx || ey !== gy, ic = IMG.ic_relic; // 고대 유적 입구
    g.fillStyle = 'rgba(20,40,30,.85)'; g.fillRect(Math.round(ex - 14), Math.round(ey - 14), 28, 28); if (ic) g.drawImage(ic, Math.round(ex - 10), Math.round(ey - 10), 20, 20); g.strokeStyle = '#7ce0a0'; g.lineWidth = 2; g.strokeRect(Math.round(ex - 14), Math.round(ey - 14), 28, 28);
    g.font = 'bold 12px Galmuri11'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const t = `Ancient Ruins${P.st.dgclr ? ` · cleared floor ${P.st.dgclr}` : ''}${out ? ' ' + arrow(gx - ex, gy - ey) : ''}`; g.lineWidth = 4; g.strokeStyle = 'rgb(59,54,67)'; g.strokeText(t, ex, ey + 24); g.fillStyle = '#9ff0b8'; g.fillText(t, ex, ey + 24); } }
  if (pend) requestAnimationFrame(drawMap); }
{ const c = $('wmapc'); let dr = null; c.addEventListener('pointerdown', e => { dr = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (!dr) return; const s = 2 * mapV.z; mapV.x -= (e.clientX - dr[0]) / s; mapV.y -= (e.clientY - dr[1]) / s; dr = [e.clientX, e.clientY]; drawMap(); }); c.addEventListener('pointerup', () => { dr = null; });
  c.addEventListener('wheel', e => { e.preventDefault(); const r = c.getBoundingClientRect(), s0 = 2 * mapV.z, px = e.clientX - r.left - r.width / 2, py = e.clientY - r.top - r.height / 2, wx = mapV.x + px / s0, wy = mapV.y + py / s0; mapV.z = clamp(mapV.z * (e.deltaY < 0 ? 1.25 : .8), .5, 4); const s1 = 2 * mapV.z; mapV.x = wx - px / s1; mapV.y = wy - py / s1; drawMap(); }, { passive: false }); setInterval(drawMap, 500); }

// ───── 상태 카드 (오른쪽 창 아래) ─────
function cards3() { const a = [], L = u => u > NOW ? Math.ceil(u - NOW) : 0, add = (ic, n, d, t, c) => a.push([ic, n, d, t ? (t > 5940 ? `${Math.floor(t / 3600)}h` : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`) : '', c]), sv = u => Math.max(0, (u - sNow()) / 1000);
  if (disOn()) add(DISN[disOn()][2], DISN[disOn()][0], "Dangerous outside", sv(W3.dis.until), 'bad'); else if (W3.dis && sNow() < W3.dis.from) add(DISN[W3.dis.k][2], `${DISN[W3.dis.k][0]} Alert`, "Starting soon", sv(W3.dis.from), 'bad'); if (isBty(MYID)) add('ach/Death', "I'm the bounty", "Survive", sv(W3.bty.until), 'bad');
  if (P.hun >= 70 && P.thr >= 70) add('ach/Dish', "Full", "Attack +15%", 0, 'good'); else { if (P.hun < 25) add('ach/Dish', "Hungry", "Attack -20%", 0, 'bad'); if (P.thr < 25) add('ui/st_Water', "Thirsty", "Attack speed -15%", 0, 'bad'); }
  if (P.tmp < 15) add('ach/Snow', "Frozen", "Losing HP", 0, 'bad'); else if (P.tmp < 35) add('ach/Snow', "Cold", "Slowed", 0, 'bad'); if (P.slp < 25) add('ach/Moon', P.slp <= 0 ? "Exhausted" : "Sleepy", "Slowed", 0, 'bad'); if (P.sick > 0) add('ui/st_Downgrade', "Upset stomach", "Losing HP", P.sick, 'bad'); if (P.bleed > 0) add('ach/Cut', "Bleeding", "Apply a bandage", P.bleed, 'bad'); if (warOn()) add('ach/Counter', "At War", "Hunger 1.5x", 0, 'bad');
  if (P.swim && !bf3('p_fish')) add('ui/st_WaterCanon', "Swimming", (P.swimT || 0) > 35 ? "Exhausted!" : "Tiring", Math.max(0, 35 - (P.swimT || 0)), (P.swimT || 0) > 25 ? 'bad' : ''); if (P.sail && P.boat) add('it/boat', "Sailboat", `Durability ${Math.ceil(P.boat.hp / boatMax() * 100)}%`, 0, ''); if (NOW < (P.warmT || 0)) add('ach/Sun', "Well fed", "Attack +8%", L(P.warmT), 'good');
  for (const [k, ic, n, d] of [['meat', 'it/Meat', "Meat power", "Attack +20%"], ['rack', 'ach/Repair', "Sharpened", "Crit +15%"], ['bread', 'ach/DefenseUpgrade', "Fresh bread", "Damage -15%"], ['rage', 'ui/sk_MagicWeapon', "Berserk", "Attack +80%"], ['p_rage', 'i/LifePot', "Rage", "Attack +30%"], ['p_swift', 'ui/st_Boot', "Swift", "Speed +25%"], ['p_fish', 'ui/st_OrbWater', "Waterbreath", "No tiring"], ['p_warm', 'ach/Guard', "Disaster resist", "Half damage"], ['p_iron', 'i/PotIron', "Iron skin", "Damage taken -30%"], ['p_vamp', 'i/PotVamp', "Lifesteal", "Heal on hit"], ['p_hawk', 'i/PotHawk', "Hawk Eye", "Crit +15%"], ['p_wise', 'i/PotWise', "Wisdom", "EXP +50%"], ['p_regen', 'i/PotRegen', "Regen", "Heal every second"]]) if ((P.buff[k] || 0) > NOW) add(ic, n, d, L(P.buff[k]), 'good');
  if (nearFire()) add('ach/BookFire', "Campfire", "Healing 5x", 0, 'good'); if (allies.length) add('ach/Interact', `Mercenary ${allies.length}`, "Fighting together", 0, 'good'); if (P.duel) add('ach/Punch', "duel", "1:1 duel", L(P.duel.until), 'bad'); if (INV) add('ach/Death', "Raiding", "Loot and run!", L(INV.until), 'bad');
  for (const e of W3.ev) if (e.k !== 'notice' && e.until > sNow()) add(EVIC[e.k] || 'ach/Scroll', e.ti.replace(/^🎄 /, ''), "Event", sv(e.until), 'ev');
  const S = $('sts'), key = a.map(x => x[0] + x[1] + x[2]).join('|'); if (S.dataset.k !== key) { S.dataset.k = key; S.textContent = ''; for (const [ic, n, d, , c] of a) { const e = document.createElement('div'); e.className = 'card ' + c; const t = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), m = document.createElement('i'); b.textContent = n; s.textContent = d; t.append(b, s); e.append(icoImg(`assets/${ic}.png`, ''), t, m); S.appendChild(e); } } a.forEach((x, i) => { const m = S.children[i] && S.children[i].lastChild; if (m && m.textContent !== x[3]) m.textContent = x[3]; }); }

// ───── 업데이트 노트 (U) ─────
const UPV = '2026-12-30a'; const UPN = [["2026-12-30 · 🤖 Robots · Factories · Team Battles", [["🤖 Build robots", "Make parts at the Assembly Bench (tribe at Town stage) and build your own robots. Brain (combat/collector) + arm (drill/saw/cannon/claw) + steam cores. Name them and bring up to 3 along · others can see them too"], ["⚔ Your own weapon", "At the Assembly Bench pick a body (sword/axe/hammer/lance/steam gun) + grip + core (fire/ice/thunder/steam engine) to make a one-of-a-kind weapon"], ["🏭 Factory automation", "Conveyor belts (drag to lay) · splitter · sorter · collector box · shipping box. Lay a belt pointing away from a furnace or workshop and finished goods ride out on their own"], ["♨ Steam power", "Build a steam boiler by the water and burn coal: 4 machines connected by steam pipes start running. Auto Drill (stone/ore) · Auto Logger (logs)"], ["🧪 Potion factory", "Still (3 herbs + 1 water → essence) → Bottler: Steel Skin · Giant · Invisibility · Grand Healing potions. They sell high at the trade post"], ["🎩 Style shop", "P Style: buy hats (miner helmet, crown…) + accessories (turtle shell, monkey tail, vampire fang…). They change your stats and show above your head"], ["🌬 Windmills · 💰 Bounties", "Windmills earn gold and EXP while you are online. Bosses and elites show how much gold they are worth above their heads"], ["⚔ Team battles", "Teams button: split nearby adventurers into Team A and Team B and invite them → start when everyone accepts. Run out of HP and you are out; knock out the whole other team to win!"]]], ["2026-12-29 · ⚙ Industrial Age", [["The Industrial Age begins", "Once your tribe reaches the Village stage you can build machines. It goes Charcoal Kiln → Blast Furnace → Machine Workshop → Steam Engine. Load a machine with materials and it keeps working even while you're away."], ["Charcoal Kiln · Blast Furnace", "The Charcoal Kiln bakes 3 logs into 2 coal. The Blast Furnace burns coal to melt ore into ingots automatically, and turns 2 iron ingots + 1 coal into steel."], ["Machine Workshop · Steam Engine", "Make gears, copper pipes, machine parts and steam engines. Fit a steam engine to a quarry, mine, lumber mill or herb garden and it works twice as fast and stores twice as much."], ["Steam Sawmill", "From the Town stage. A big coal-powered saw cuts 2 logs into 2 planks in a flash."], ["Decorate your factory", "Build a factory with conveyor belts, copper piping, control panels, metal workbenches, coal piles and cargo crates. The new materials can be sold at the Trade Post too."], ["Industrial quests", "After you finish the original quests, 8 Industrial Age quests follow."]]], ["2026-12-29 · Flying pets · Where to go?", [["Flying pets", "Green dragons, blue dragons, forest spirits, bats, owls and butterflies are here. They fly over trees and water, and you can ride dragons through the sky. Find and tame them in faraway lands."], ["Where to go? (P)", "Shows hunting grounds for your level and where to get materials. Press \"Guide\" and an arrow leads you there. You can also tap \"📍 Find hunting spots & materials\" in the quest box."]]], ["2026-12-29 · Easier play", [["Instant quest rewards", "Finish a quest and get the reward right away — no need to walk back to the chief. The next quest starts automatically."], ["Beginner protection", "Up to Lv.5, monsters hit softer and you keep your bag items when you fall."], ["Monster jitter fixed", "Monsters blocked by walls or bases now wait in place instead of shaking."], ["More riders and raids", "Wanderer riders and base raids come more often."]]], ["2026-12-28 · Wanderer Riders", [["Mounted wanderer tribe", "Wanderer riders on horses and donkeys sometimes storm the fields. They circle you, ram you, throw spears, and steal your gold."], ["Get your gold back", "Chase down the rider carrying your gold to get 1.5x back. They retreat if you enter a village (safe zone)."], ["Rout reward", "Defeat the whole band for bonus gold and EXP. Sometimes a riderless horse is left behind to tame."]]], ["2026-12-28 · New trap art", [["Traps redrawn", "All traps now use real trap art that rises from the ground. Spikes, ice spikes, fire traps, bear traps, collapsing floors, rising saws, rising spears, vine hands, cursed books and dirt-mound mines animate when stepped on. Most are 2×2 tiles."], ["Bear trap added", "Snap! You can't move for 2 seconds. Shuriken launchers and geysers were removed from the shop."]]], ["2026-12-28 · 9 new traps", [["Traps from the shop", "Traps can no longer be crafted from materials; buy them with gold at the Rip-off Shop (Mr. Park). Place bought traps with 「Place」 in B Build (you need a tribe)."], ["New traps", "Pressure plates, pits, conveyor belts, smoke traps, vine thorns, geysers, shuriken launchers, spinning blades and rolling boulders are here. You can now place up to 24 traps."], ["Chain traps", "Stepping on a pressure plate sets off every trap within 5 tiles at once. Use conveyor belts to carry enemies onto other traps, or launch them into pits with geysers."], ["More natural traps", "Forests hide vine thorns and geysers, swamps hide smoke, deserts hide rolling boulders and pits, and snow lands hide shuriken launchers."]]], ["2026-12-27 · Traps & multiplayer", [["7 traps", "Traps are now in B Build. Place spike traps, landmines, arrow launchers, flame vents, ice spikes, quicksand and lightning pillars. Your traps attack monsters and anyone who invades your land (up to 24 per person)."], ["Hidden natural traps", "The farther from the village, and around ruins, canyons and watchtowers, traps lie hidden. Other players' traps and natural traps are hard to see, so watch your step. You can also lure monsters into them."], ["Smoother multiplayer", "Fixed other players stuttering and teleporting. The server now batches positions, and movement is smoothed automatically to match your connection."], ["Pets touch the ground", "Fixed some animals like dogs, monkeys and frogs looking like they were floating."]]], ["2026-12-27 · Weapon durability", [["Wears with use", "Besides rusting over time, swords, guns and bows now wear a little every time you hit an enemy. The more you fight, the faster they weaken and eventually break. Check their condition in your bag."], ["Paused while offline", "While the game is off, time doesn't pass for items in your bag and house storage. Weapons and food stay as they were when you come back."]]], ["2026-12-27 · Terrain", [["7 new places", "Rocky canyons, stone pillar plateaus, ancient stone altars, abandoned village sites, giant tree rests, abandoned watchtowers and wildflower hills now appear all over the map. Each climate has different places."], ["Place discovery", "Visiting for the first time gives 「New place discovered!」 and EXP. Canyons, village sites and watchtowers have treasure chests too."], ["Winding trails", "Winding dirt trails now cross the fields. Follow them and you might find new places."], ["Wildflower hill", "Covered in herb flowers. Stop by when you need herbs."], ["New black market goods", "6 weapons (poison, lifesteal, chain lightning and more) and 6 potions (Iron, Lifesteal, Hawk Eye, Wisdom, Regen, Giant) that you can only buy from the black market. Pay with gold and rare materials. The stock changes every visit."]]], ["2026-12-25 · Mobile", [["Play on your phone", "You can now connect from phones and tablets and continue with the same account."], ["Touch controls", "Press and drag anywhere on the left side to move; use the right buttons to attack, use skills, roll, pick up, ride, eat and drink. Hold the attack button to keep attacking."], ["Menu", "Bag, map, build and chat are at the top; tribe, market, achievements, settings and emotes are in the ☰ menu. Close windows with ✕ at the top right."], ["Building & ruins", "Place/cancel buttons appear when placing buildings, and a hint button appears inside ruins. Pinch the map with two fingers to zoom."]]], ["2026-12-24 · Small fixes", [["When your bag is full", "Fixed items you couldn't fit following you around. They now stay on the ground, and you can pick them up after freeing a slot."], ["Ground item cleanup", "Dropped items now spread out slightly so they don't overlap."], ["Christmas Tree", "Trees now stand on empty meadows all over the continent, not just in villages. The map (M) shows tree locations and the distance to the nearest one, and any tree fills the same shared gift goal."]]], ["2026-12-23 · Save system overhaul", [["Server-only saves", "Game progress is no longer kept in the browser (cookies, local storage); it's saved only on your account's server (Firebase). Log in from any computer and it's the same progress."], ["Save confirmation", "Saves are resent until the server answers 「saved」. If your internet drops briefly, it finishes saving when reconnected, and warns you if you try to close the window mid-save."], ["Moving old progress", "Progress that was only in this browser is moved to the server once on first login and deleted from the browser."]]], ["2026-12-22 · Account protection", [["Fixed progress resets", "Fixed an issue where leaving the nickname blank or typing a different name started a new character and overwrote your progress. Now if you have progress, you always continue it, and the server blocks saves that would overwrite with a lower level."], ["Gift mailbox", "Admin gifts and rewards are kept in a server mailbox and only deleted after the game confirms receipt. They don't vanish if you disconnect or your bag is full; you get them automatically when there's room."]]], ["2026-12-22 · Shop weapons", [["New weapons in Mr. Park's shop", "Some smithy and ancient weapons can be bought at the Hwanjang shop for very high prices (38,000–600,000 G). Including the Jade Ancient Sword and Sand King's Sai."]]], ["2026-12-22 · Ruins overhaul · New weapons", [["5 new puzzles", "O/X tablets, math altars, box pushing, monster rooms and matching pairs were added for 9 types total. Rooms and devices are neatly centered, and sealed doors are now glowing crystals."], ["Hints (C)", "Press C inside a puzzle room for a hint. 3 free per floor, then 1 ruin shard each. Overall difficulty was lowered a bit too."], ["Pets come along", "Pets now follow you into caves and ruins and fight with you."], ["13 new weapons", "4 smithy weapons (Silver Rapier, Order Spear, Spiked Mace, Furnace Axe) and 9 ancient weapons only found in ruins. Get them by trading ruin shards, first guardian kills every 5 floors, and golden ruin chests. 「Ancient King's Sword」 is only obtained by first clearing floor B30."]]], ["2026-12-22 · Ancient Ruins", [["Ancient Ruins open", "An underground ruin entrance appeared in the middle of the graveyard west of Hwanjang Village (shown on map M). Each floor has connected rooms; solve guardian statue quizzes, memory orbs, light-up, pressure plate and color code puzzles to open sealed doors."], ["Endless depths", "Puzzles get harder the deeper you go, and the ruins change look every 10 floors. Guardians protect every 5th floor; clear it and a camp appears there so you can start from it next time."], ["Ruin shards", "Solving puzzles or first clearing a new floor gives ruin shards. Trade them at the ruin entrance for gems, mithril, disaster cores, weapon upgrades and boss scales."]]], ["2026-12-22 · Small update", [["Black market on the map", "When the black market is out, its location and remaining time show on the map (M)."], ["Admin rules", "Admins can now change whether your bag drops on death, healing fees, EXP/gold multipliers, night, hunger and more."]]], ["2026-12-21 · Small update", [["New events", "🎅 Santa Thieves · 🎁 Gift Rain · ❄ White Christmas · 🦌 Rudolph Sleigh · 🗿 Giant Day · 🐜 Tiny Day · 🍀 Lucky Hour · 🎣 Fishing Contest · 🐔 Chicken Chaos happen now and then."], ["8 new swords", "At the smithy (furnace & anvil) you can make the Ninja Blade, Twin-Prong Sai, Knight's Longsword, Flame Sword, Frost Sword, Lightning Katana, Shadow Ninja Blade and Mithril Greatsword."], ["Boss rewards", "World boss loot doesn't drop on the ground; it goes straight into your bag based on contribution."], ["Potions", "You can now brew potions in the brewing cauldron with just herbs, water and regional materials, without island herbs."], ["Faraway Island", "On the faraway island across the sea you can build regardless of tribe territory, as long as it's not another tribe's land."], ["Map", "The map (M) only shows the land shape and your location."], ["Water", "Water drawn with F from the sea or a lake can be drunk right away without boiling."], ["Boss", "World boss HP was reduced to 50,000 and it's much easier. Beat-matching and pillars work even solo."], ["New classes", "At the Temple of Transformation you can become a Water Ninja (slowing water skills), Fire Ninja (flame combos), Shaman (spirit shots and healing) or Golden Knight (invincible shield and Golden Judgment)."], ["Notification windows", "Boss and event notices now appear one by one after other windows close."], ["Safe zone", "If you stay in a Hwanjang safe zone (square, village building interiors) for over 5 minutes, you're moved outside after a warning. The timer goes back down while you're out."], ["No escaping", "If you leave mid-fight (within 10s of being hit or hitting a player) with F5 or by closing the window, you pay a 10% healing fee and restart at your spawn. You don't lose items."]]], ["2026-12-20 · Big sea & disaster update", [["A new world", "Each land has its own climate: Dense Forest (honey) · Cherry Blossom Land (fruit) · Poison Swamp (poison crystals) · Desert (sunstone) · Snow Land (frost crystals). Some materials only come from that land."], ["Sea", "Swimming, sailboats (built at the lumber mill, 2x speed), cannon battles, pirate ships, faraway islands (you can build tribe buildings)."], ["Natural disasters", "Every 30 min there's a 20% chance of a blizzard, typhoon, lava or meteor shower for 5 minutes. Stock up food and take shelter at home or at sea. Fighting outside gives 1.5x rewards."], ["World Boss", "Appears at a set place every night (game time). Beat-matching and pillar defense together make it easy. Loot goes straight to your bag based on contribution."], ["Bounty", "Picked by roulette once a day after 7 PM. Catch them for a dark weapon; survive and you get the reward."], ["Black Market", "Appears somewhere every 10 minutes. Defeat the guards and trade materials for weapons."], ["Stable", "Upgrade your mount's speed, drift and trail. Drift with Shift while running!"], ["Workbenches", "Cooking, brewing and the lumber mill now work by loading materials into slots."], ["Building", "Big buildings need planks sawn at the lumber mill. Remaining lifetime shows above every placed object. Wooden railings, fences and trenches were removed."], ["Upgrades & auras", "Success rates and attack are shown directly, and weapon effects change at each level. From level 10, an aura appears when you walk."], ["Other", "World map (M, market moved to K) · Lighter (L) · store items in storehouses · actually lie down in beds · darker nights · fixed cut-off sprites · after losing a war, founding a new tribe clears old land markers."]]]];
function openUpd() { const L = $('updl'); L.textContent = ''; for (const [h, l] of UPN) { const a = document.createElement('h3'); a.textContent = h; L.appendChild(a); for (const [t, d] of l) { const n = document.createElement('div'); n.className = 'note'; const b = document.createElement('b'); b.textContent = t; n.append(b, document.createElement('br'), document.createTextNode(d)); L.appendChild(n); } } $('updw').classList.remove('hidden'); try { localStorage.setItem('nsrpg_upd', UPV); } catch (e) {} }

// ───── 서버 메시지 · 매 프레임 ─────
// ───── 우편함 받기: 관리자 지급·보상. 받은 것만 서버에 확인(agiveok) → 확인 못 받은 건 서버가 다시 보내요 ─────
let mailPend = [], mailMsg = '';
function mailRecv(m) { if (!started) return; // 처음 화면에서 온 우편은 시작 뒤 mailreq로 다시 받아요 (기록 불러오며 덮이지 않게)
  const list = Array.isArray(m.l) ? m.l : []; if (m.m) mailMsg = m.m; P.st.agot = Array.isArray(P.st.agot) ? P.st.agot : []; P.st.apart = P.st.apart && typeof P.st.apart === 'object' ? P.st.apart : {};
  const ids = [], got = [], pend = [];
  for (const it of list) { const id = String(it.id || ''), k = String(it.k || ''), done = Math.max(+it.done || 0, +(P.st.apart[id] || 0)), total = +it.n || 0; let n = total - done;
    if (id && P.st.agot.includes(id)) { ids.push(id); continue; } if (!k || n <= 0) { if (id) { ids.push(id); P.st.agot.push(id); delete P.st.apart[id]; } continue; }
    // 들어갈 자리만큼만 지금 받고, 나머지는 우편함에 남겨요 (무기는 한 칸에 하나, 펫은 최대 3마리)
    let room = n;
    if (it.kind === 'inv' && IT[k] && !isRes(k)) room = IT[k].deg ? Math.max(0, MAXSLOT - P.inv.length) : (P.inv.some(e => e.k === k && !e.u) || P.inv.length < MAXSLOT ? n : 0);
    if (it.kind === 'pet') { if (!AN[k] || AN[k].notame) { if (id) ids.push(id); continue; } room = Math.max(0, MAXPET - P.pets.length); }
    if (it.kind === 'inv' && !IT[k]) { if (id) ids.push(id); continue; }
    const g = Math.min(n, room); if (g <= 0) { pend.push(it); continue; }
    if (it.kind === 'res') P.res[k] = (P.res[k] || 0) + g; else if (it.kind === 'kit') P.kit[k] = (P.kit[k] || 0) + g;
    else if (it.kind === 'etc') { if (k === 'gold') P.gold += g; else if (k === 'enh') P.enh = Math.max(0, Math.min(30, g)); else if (k === 'lv') { P.lv = Math.max(1, Math.min(200, g)); P.exp = 0; recalc(); P.hp = P.mhp; P.mp = P.mmp; } else if (k === 'exp') gainExp(g); else P.pots[k] = (P.pots[k] || 0) + g; }
    else if (it.kind === 'inv') bagAdd(k, g, Date.now(), true);
    else if (it.kind === 'pet') { for (let i = 0; i < g; i++) P.pets.push({ u: ++uidSeq, sp: k, x: P.x + rnd(-16, 16), y: P.y + rnd(4, 14), hun: 100, thr: 100, zero: 0, stay: 0, dir: 0, walk: 0, moving: false, hf: 1, cd: 0, atk: 0, nm: AN[k].n }); fx('circle', P.x, P.y - 6, { scale: 1.4 }); }
    const nm = it.kind === 'pet' ? "Pet " + AN[k].n : k === 'gold' ? "Gold" : k === 'enh' ? "Weapon upgrade +" : k === 'lv' ? "Level → Lv." : k === 'exp' ? "EXP" : it.kind === 'etc' ? (k === 'hp' ? "HP Potion" : "MP Potion") : (IT[k] || {}).n || RESN3(k);
    got.push(`${nm} ${k === 'enh' || k === 'lv' ? g : '×' + g}${g < n ? ` (${n - g} more waiting in the mailbox)` : ''}`);
    if (!id) continue; if (g < n) { P.st.apart[id] = done + g; ids.push([id, done + g]); pend.push(it); } else { ids.push(id); P.st.agot.push(id); delete P.st.apart[id]; } }
  P.st.agot = P.st.agot.slice(-300);
  if (got.length) { recalc(); popup(mailMsg || "Sent by the admin", got.join('\n'), 'assets/ach/Money.png'); sfx('bonus', .6); }
  if (ids.length) { save(); const N = N3(); if (N && N.saveNow) N.saveNow(); if (N && N.raw) N.raw({ t: 'agiveok', d: ids }); }
  const was = mailPend.length; mailPend = pend;
  if (pend.length && (!was || got.length)) { const names = pend.map(it => { const left = (+it.n || 0) - Math.max(+it.done || 0, +(P.st.apart[it.id] || 0)); return `${left} ${it.kind === 'pet' ? "Pet " + ((AN[it.k] || {}).n || it.k) : (IT[it.k] || {}).n || it.k}`; }).join(', ');
    toast(`Gifts left in mailbox: ${names} · ${pend.some(it => it.kind === 'pet') ? "Pets max " + MAXPET + ", " : ''}Weapons take one slot each, so you'll receive the rest automatically as bag slots free up`); } }
setInterval(() => { if (!started) return; const N = N3(); if (!N || !N.raw) return; if (!window.__mailAsk) { window.__mailAsk = 1; N.raw({ t: 'mailreq' }); }
  if (mailPend.length) { const fits = mailPend.some(it => it.kind === 'pet' ? P.pets.length < MAXPET : P.inv.length < MAXSLOT || P.inv.some(e => e.k === it.k && !e.u)); if (fits) mailRecv({ l: mailPend }); } }, 3000);
window.__W3 = m => { switch (m.t) { case 'agive': mailRecv(m); break;
  case 'world': W3.off = m.now - Date.now(); W3.ev = Array.isArray(m.ev) ? m.ev : []; W3.rules = m.rules && typeof m.rules === 'object' ? m.rules : {}; W3.dis = m.dis || null; W3.bty = m.bty || null; W3.xg = m.xg | 0; W3.xgoal = m.xgoal | 0; setMer(m.mer); setBoss(m.boss); evPop(); break;
  case 'wb': setBoss(m); break; case 'wbs': wbN[m.b] = m.n; break;
  case 'wbres': { if (!W3.boss || !WB3) break; W3.boss.stun = m.stun; const [x, y] = wbXY(), d = Math.hypot(P.x - x, P.y - y); if (d > 460) break; if (m.ok) { banner0("Teamwork success!", "The boss is stunned · 3x damage for 7s"); sfx('levelup', .6); fx('cspark2', x, y - 50, { scale: 5 }); shake(5); } else { banner0("Teamwork failed…", "The boss exploded and recovered HP"); for (let i = 0; i < 8; i++) later(i * .05, () => fx('explosion', x + Math.cos(i * .785) * 90, y + Math.sin(i * .785) * 65, { scale: 2.2 })); sfx('boom2', .7); shake(9); if (d < 330) { P.ifr = 0; bossHurt(.45); } } break; }
  case 'wbend': { const bk = W3.boss && BOSSD[W3.boss.k] ? BOSSD[W3.boss.k].k : null; setBoss(null); if (m.win) { P.st.wboss = (P.st.wboss || 0) + 1; popup("World boss defeated!", "Loot doesn't drop on the ground; it goes straight to your bag based on damage dealt (contribution).\nThe top player gets the boss weapon!", bk ? `assets/b/${bk}/Faceset.png` : 'assets/ach/AttackUpgrade.png'); sfx('levelup', .7); } else { log("The world boss vanished in the morning sunlight…", 'sys'); sfx('cancel', .5); } break; }
  case 'btyroll': btyRoll(m); break; case 'btyend': btyEnd(m); break; case 'fire': fireSet(m.x, m.y, m.ms); break; case 'pop': popup(m.ti, m.m, 'assets/it/gift.png'); break; case 'xgoal': popup(`Tree stage ${m.n} reached!`, "Everyone worked together to fill the tree. Gifts have arrived for everyone online!", 'assets/it/gift.png'); break;
  case 'healall': if (started && !P.dead) { P.hp = P.mhp; P.mp = P.mmp; P.hun = P.thr = P.slp = 100; P.sick = P.bleed = 0; fx('pillar', P.x, P.y - 18, { add: false }); toast("The admin healed everyone!"); } break;
  case 'singe': { const b = P.builds.find(b => b.k === m.k && b.tx === m.x && b.ty === m.y); if (b) { b.born -= m.min * 60000; savePB(); save(); log(`🔥 Your ${bName(b)} got scorched (lifetime -${m.min} min) · put it out with water!`, 'k'); } break; } } };
if (Array.isArray(window.__W3Q)) { const q = window.__W3Q; window.__W3Q = null; setTimeout(() => q.forEach(m => window.__W3(m)), 0); }
let t3 = 0, first3 = 0; function updExt(dt) { if (!first3) { first3 = 1; if (P.lv > 2 || P.q > 1) openUpd(); /* 처음 온 사람한테는 업데이트 노트 안 띄워요 */ checkClog(); evPop(); if (W3.boss) { const b = W3.boss; wbSeen = 0; setBoss(b); } } if (popOn && (anyWin() || dlgOpen)) { POPQ.unshift(popOn); popOn = false; $('popw').classList.add('hidden'); } tryPop(); updSafe(dt); updEv3(dt); if (INTR && !P.dead && isBty(MYID)) { exitBuilding(); banner3("Bounty targets can't hide!", "You were kicked out of buildings and caves. Safe zones won't help"); sfx('siren', .5); }
  P.swim = !INTR && !P.sail && !P.ride && !P.dead && onWater(P.x, P.y) ? 1 : 0; if (P.swim) { if (P.moving) P.swimT = (P.swimT || 0) + dt; if (P.swimT > 35 && !bf3('p_fish') && NOW > (P.drownT || 0)) { P.drownT = NOW + 1; hurtEnv(.03); hint3("You swam too long and got exhausted! Get to land or board a boat"); } } else P.swimT = Math.max(0, (P.swimT || 0) - dt * 3);
  if (P.sail && (INTR || P.dead)) P.sail = 0; if (P.sail && P.moving) wake(P.x, P.y); if (P.sleep && (NOW > P.sleep.until || P.dead)) P.sleep = null;
  auraTick(P, P.lv, P.moving, P.enh); for (const [, o] of others) { if (o.dead) continue; auraTick(o, o.lv | 0, o.mv, o.enh | 0); if (o.rt && o.rd && o.mv && NOW > (o.rtT || 0)) { o.rtT = NOW + (o.rt[2] ? .06 : .13); trailFx(o.rt[2] ? o.rt[1] : o.rt[0], o.x, o.y, !!o.rt[2]); } if (o.bt && o.mv) wake(o.x, o.y); }
  updDis(dt); updBoss(dt); updMer(); updFires(); if (NOW > t3) { t3 = NOW + .5; P.bio = INTR ? 0 : biomeAt(Math.floor(P.x / TS), Math.floor(P.y / TS)); xmasTick(); if (INTR && INTR.mine && INTR.b && !P.builds.includes(INTR.b)) { const b = P.builds.find(b => b.tx === INTR.b.tx && b.ty === INTR.b.ty); if (b) INTR.b = b; } cards3(); popTick(); const c = $('combo'); c.classList.toggle('hidden', combo < 3 || NOW - comboT > 2.2); if (!$('bmw').classList.contains('hidden') && (!MERN || Math.hypot(P.x - MERN.x, P.y - MERN.y) > 70)) $('bmw').classList.add('hidden'); } if (combo >= 3 && NOW - comboT < .1) $('combo').textContent = `${combo} combo!`;
  if (punch > 0) { punch = Math.max(0, punch - dt * 7); cv.style.transform = punch > .02 ? `scale(${1 + punch * .022})` : ''; } }

// ───── 싸우다 나가면(F5·창 닫기) 죽은 걸로 ─────
const FIGHT_MS = 10000; const inFight = () => started && !P.dead && Date.now() - (P.fightT || 0) < FIGHT_MS;
function markClog() { if (!inFight()) return; try { save(); const sv = JSON.parse(localStorage.getItem(SAVE)); sv.clog = 1; localStorage.setItem(SAVE, JSON.stringify(sv)); if (window.__NET) window.__NET.flushSave(); } catch (e) {} }
addEventListener('beforeunload', markClog); addEventListener('pagehide', markClog);
function checkClog() { if (!window.__CLOG) return; window.__CLOG = 0; if (!RU('clog', 1)) { save(); return; } if (P.dead) { save(); return; } // 가방·아이템은 그대로 두고 치료비만 (맞짱이든 아니든)
  const lost = Math.floor(P.gold * .1); P.gold -= lost; P.duel = null; P.st.die = (P.st.die || 0) + 1; if (P.ride) toggleRide(); [P.x, P.y] = spawnPoint(); P.hp = P.mhp; P.ifr = NOW + 3; P.fightT = 0; save(); window.__logA('clog', `Healing fee ${lost}G`);
  popup("Leaving mid-fight counted as falling", `Refreshing or closing the window during combat (within 10s of being hit or hitting another player)
counts as falling. You pay a ${lost}G healing fee and restart at your spawn.
Items in your bag are kept.`, 'assets/ach/Death.png'); }

const RESN3 = k => ({ w: "Wood", s: "Stone", cu: "Copper", fe: "Iron", ag: "Silver", au: "Gold", mi: "Mithril", gem: "Gem", pl: "Plank" })[k] || k;
// ───── 안전 지대에 너무 오래 있으면 밖으로 ─────
const SAFE_MAX = 300, SAFE_WARN = 240; let safeT = 0, safeW = 0; // 초
function inVillageSafe() { if (!started || P.dead) return false; if (INTR) return !INTR.cave && INTR.back && Math.hypot(INTR.back[0] / TS - VX, INTR.back[1] / TS - VY) < 20; return Math.hypot(P.x / TS - VX, P.y / TS - VY) < 20; }
function safeKick() { if (INTR) exitBuilding(); const a0 = Math.random() * 6.28; for (let k = 0; k < 24; k++) { const a = a0 + k / 24 * 6.28, tx = Math.round(VX + Math.cos(a) * 25), ty = Math.round(VY + Math.sin(a) * 25); if (rawV(tx, ty) === 2 || solidAt(tx, ty) || solidAt(tx, ty - 1)) continue; if (P.ride) toggleRide(); P.x = tx * TS + 8; P.y = ty * TS + 8; break; }
  fx('smoke', P.x, P.y - 6, { scale: 1.5 }); sfx('alert', .5); safeT = 0; safeW = 0; popup("Moved outside the safe zone", "You stayed in the Hwanjang safe zone for over 5 minutes, so you were moved outside.\nYou can't be attacked in safe zones, but you can't hide there forever.", 'assets/ach/Guard.png'); }
function updSafe(dt) { if (inVillageSafe() && RU('safe', 1)) { safeT += dt; if (safeT >= SAFE_WARN && !safeW) { safeW = 1; banner3("Safe zone warning", "You'll be moved outside the safe zone in 1 minute"); log("⚠ You've been in the safe zone too long! You'll be moved out if you don't leave within 1 minute", 'k'); sfx('alert', .5); } if (safeT >= SAFE_MAX) safeKick(); }
  else { safeT = Math.max(0, safeT - dt * 2); if (safeT < SAFE_WARN - 30) safeW = 0; } }

// ───── 소소한 이벤트들 (관리자가 켜요) ─────
let evT3 = 0, evT3b = 0;
const evOut3 = () => started && !P.dead && !INTR && !inVillageSafe();
const spawnNear3 = (type, lv, d0, d1, o = {}) => { for (let k = 0; k < 12; k++) { const a = Math.random() * 6.28, d = rnd(d0, d1), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d * .8; if (blocked(x, y) || rawV(Math.floor(x / TS), Math.floor(y / TS)) === 2) continue; const n0 = mobs.length; spawnMob({ type, x, y, lv, mob: null, respawn: 9e9 }); const m = mobs[n0]; if (m) { Object.assign(m, o); if (o.nm) m.name = o.nm; fx('smoke', x, y - 8, { add: false, scale: 1.2 }); } return m; } return null; };
function updEv3(dt) { if (!started) return; evT3 -= dt; evT3b -= dt;
  if (hasEv('santa') && evT3 <= 0 && evOut3()) { evT3 = 28; if (mobs.filter(m => m.santa && !m.dead).length < 4) { for (let i = 0; i < 2; i++) spawnNear3('Eskimo', clamp(P.lv, 3, 120), 110, 170, { santa: 1, nm: "🎅 Santa Thief", elite: true }); log("🎅 A Santa thief appeared with a sack of gifts! Catch him for gift boxes!", 'k'); sfx('alert', .4); } }
  if (hasEv('chicken') && evT3b <= 0 && evOut3()) { evT3b = 20; if (mobs.filter(m => m.ckn && !m.dead).length < 10) { for (let i = 0; i < 4; i++) spawnNear3('A_chicken', 3, 50, 140, { ckn: 1 }); log("🐔 Bawk bawk! A flock of chickens rushed in", 'k'); } }
  if (hasEv('giftrain') && evT3b <= 0 && started && !P.dead && !INTR) { evT3b = 12; const a = Math.random() * 6.28, d = rnd(30, 80), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d * .7; fx('spirit2', x, y - 30, { scale: 1.2 }); later(.35, () => { burst('spark', x, y - 6, 12, { up0: 40, up1: 120 }); sfx('bonus', .35, 1.4); dropLocal(Math.random() < .5 ? 'xgift' : pick(['meal', 'honey', 'nut', 'band', 'htea']), 1, x, y); }); } }
function onKillEv3(m) { if (m.santa) { dropLocal('xgift', 2, m.x, m.y); const g = 80 + Math.round(P.lv * 4); P.gold += g; num(m.x, m.y - 26, `🎅 +${g}G`, '#ffd66b', true); fx('spirit2', m.x, m.y - 10, { scale: 1.3 }); } if (m.ckn && Math.random() < .35) dropLocal(pick(['meal', 'honey']), 1, m.x, m.y); }
const evScale3 = () => hasEv('giant') ? 1.6 : hasEv('tiny') ? .6 : 1;

// ───── 고대 유적 (퀴즈·퍼즐 던전) ─────
// 환장리 공동묘지 한가운데 입구 → 층마다 방이 이어지고, 방마다 퍼즐(석상 퀴즈·기억 오브·불 켜기·발판·색 암호)을 풀어야 다음 문이 열려요
Object.assign(OB, {
  dgate: ['RD', 0, 7, 3, 3, 2, 0, 2], dg_gate: ['DG', 7, 3, 1, 1, 1, 0, 0], dg_ped0: ['DG', 2, 3, 1, 1, 1, 0, 0], dg_ped1: ['DG', 2, 2, 1, 1, 1, 0, 0],
  dg_o0: ['DG', 3, 2, 1, 1, 1, 0, 0], dg_or: ['DG', 6, 2, 1, 1, 1, 0, 0], dg_ob: ['DG', 4, 2, 1, 1, 1, 0, 0], dg_ow: ['DG', 5, 2, 1, 1, 1, 0, 0], dg_oo: ['DG', 7, 2, 1, 1, 1, 0, 0],
  dg_pl0: ['DG', 0, 1, 1, 1, 0, 0, 0], dg_pl1: ['DG', 1, 1, 1, 1, 0, 0, 0], dg_sp1: ['DG', 4, 1, 1, 1, 0, 0, 0], dg_sp0: ['DG', 5, 1, 1, 1, 0, 0, 0],
  dg_crate: ['DG', 2, 1, 1, 1, 1, 0, 0], dg_block: ['DG', 8, 3, 1, 1, 1, 0, 0], dg_skull: ['RD', 2, 0, 1, 1, 1, 0, 0] });
for (const k of ['dg_pl0', 'dg_pl1', 'dg_sp1', 'dg_sp0']) GROUNDK.add(k);
ENTERX.add('dgate');
IT.relic = { n: "Ruin shards", ic: 'it/GemGreen', d: "Drops from solving puzzles or clearing new floors in the Ancient Ruins · trade for good stuff at the ruin entrance" }; IMGS.ic_relic = IT.relic.ic;
GET.relic = "Solve puzzles · clear new floors in the Ancient Ruins (Hwanjang graveyard)"; USE.relic = "Trade for gems, mithril, upgrades and scales at the ruin entrance";
const DGO = ['dg_or', 'dg_ob', 'dg_ow', 'dg_oo'], DGC = ["Red", "Blue", "White", "Orange"], DGCC = ['#ff6a5a', '#6ab8ff', '#f4f4ff', '#ffa94a'];
const DGW = [["Lava", "Strawberry", "Sparks", "Apple", "Blood"], ["Sea", "Sky", "Lake", "Water"], ["Snow", "Cloud", "Milk", "Salt"], ["Sunset", "Tangerine", "Pumpkin", "Carrot"]];
const DGZ = [{ n: "Mossy Corridor", fl: [11, 6], co: [16, 13], wr: 0, dec: [[11, 10], [14, 11]], mob: ['Skeleton', 'Spirit', 'Eye', 'Slime2', 'Mole'] },
  { n: "Sandy Temple", fl: [11, 0], co: [5, 13], wr: 5, dec: [[11, 4]], mob: ['Skull', 'SkeletonDemon', 'Spirit', 'Eye', 'NinjaDark'] },
  { n: "Red Brick Catacomb", fl: [0, 6], co: [16, 13], wr: 5, dec: [], mob: ['Cyclope', 'SkeletonDemon', 'NinjaDark', 'Skull', 'Spirit'] }];
const dgZone = dp => DGZ[Math.floor((dp - 1) / 10) % 3];
// 퀴즈: [난이도, 질문, 정답, 오답…]
const DGQ = [
  [1, "How many colors are usually said to be in a rainbow?", "7", "5", "6", "8"], [1, "How many days are in a non-leap year?", "365 days", "360 days", "364 days", "366 days"],
  [1, "What is the capital of South Korea?", "Seoul", "Busan", "Incheon", "Daejeon"], [1, "At how many degrees Celsius does water freeze?", "0°", "10°", "-10°", "4°"],
  [1, "How many legs does a spider have?", "8", "6", "10", "4"], [1, "How many legs does an insect have?", "6", "8", "4", "10"],
  [1, "What is the largest planet in the solar system?", "Jupiter", "Saturn", "Earth", "Neptune"], [1, "What is the closest star to Earth?", "The Sun", "Polaris", "Sirius", "Vega"],
  [1, "How many minutes are in an hour?", "60 min", "100 min", "30 min", "120 min"], [1, "Which king created Hangul (Hunminjeongeum)?", "King Sejong", "Taejo", "Jeongjo", "Gwanggaeto"],
  [1, "What is the largest ocean in the world?", "Pacific", "Atlantic", "Indian", "Arctic"], [1, '7 × 8 = ?', '56', '54', '48', '63'],
  [1, '12 × 12 = ?', '144', '124', '132', '156'], [1, "What is it called when plants make food from sunlight?", "Photosynthesis", "Respiration", "Evaporation", "Fermentation"],
  [1, "What fabric is made from silkworm thread?", "Silk", "Cotton", "Wool", "Nylon"], [1, "What is the sum of a triangle's three angles?", "180°", "90°", "270°", "360°"],
  [1, "Which sea is Dokdo in?", "East Sea", "Yellow Sea", "South Sea", "Mediterranean"], [1, "What kind of animal is a whale?", "Mammal", "Fish", "Amphibian", "Reptile"],
  [1, "What kind of animal is a bat?", "Mammal", "Bird", "Insect", "Reptile"], [1, "What kind of animal is a frog?", "Amphibian", "Reptile", "Fish", "Mammal"],
  [1, "What is the fastest land animal?", "Cheetah", "Lion", "Horse", "Ostrich"], [1, "Where do polar bears live?", "Arctic", "Antarctica", "Desert", "Rainforest"],
  [1, "What is the chemical formula for water?", 'H₂O', 'CO₂', 'O₂', 'NaCl'], [1, "Which computer part is the 「brain」 that does calculations?", 'CPU', "Monitor", "Keyboard", "Speaker"],
  [1, "Which metal sticks well to magnets?", "Iron", "Copper", "Aluminum", "Gold"], [1, "How many faces does a cube have?", "6", "4", "8", "12"],
  [1, "How many days are in a week?", "7 days", "5 days", "6 days", "10 days"], [1, "What is the unit of Korean money?", "Won", "Yen", "Yuan", "Dollar"],
  [1, "What is the name of Hwanjang Village's chief?", "Kim Hwanjang", "Park Hwanjang", "Lee Hwanjang", "Choi Hwanjang"], [1, "Which key opens the map in this game?", 'M', 'K', 'T', 'I'],
  [1, "Which key opens the build window in this game?", 'B', 'T', 'I', 'V'], [1, "Where do you smelt ore into ingots?", "Furnace", "Well", "Farm", "Stable"],
  [1, "What do you ride to cross the sea?", "Boat", "Horse", "Cart", "Sled"], [1, "When does the world boss appear?", "Night", "Morning", "When it rains", "When fishing"],
  [2, "What is the highest mountain in South Korea?", "Hallasan", "Jirisan", "Seoraksan", "Bukhansan"], [2, "What is the highest mountain in the world?", "Everest", 'K2', "Kilimanjaro", "Mont Blanc"],
  [2, "What is the largest country in the world?", "Russia", "Canada", "China", "USA"], [2, "Excluding polar regions, what is the largest desert in the world?", "Sahara", "Gobi", "Kalahari", "Atacama"],
  [2, "What are the three primary colors of light?", "Red, green, blue", "Red, yellow, blue", "Yellow, green, purple", "White, black, gray"], [2, "Which organ pumps blood through the body?", "Heart", "Liver", "Lungs", "Stomach"],
  [2, "Which organ takes in oxygen when you breathe?", "Lungs", "Heart", "Liver", "Kidney"], [2, "What is the largest internal organ in the human body?", "Liver", "Heart", "Lungs", "Stomach"],
  [2, "What is 2 to the 10th power?", '1024', '1000', '512', '2048'], [2, "Which value is closest to pi (π)?", '3.14', '2.71', '1.41', '1.73'],
  [2, "Which admiral defeated the Japanese navy with turtle ships?", "Yi Sun-sin", "Gang Gam-chan", "Eulji Mundeok", "Kim Yu-sin"], [2, "Which general defeated the Sui at the Battle of Salsu?", "Eulji Mundeok", "Yi Sun-sin", "Gang Gam-chan", "Gwon Yul"],
  [2, "Which general defeated the Khitans at the Battle of Gwiju?", "Gang Gam-chan", "Eulji Mundeok", "Yi Sun-sin", "Choe Yeong"], [2, "Who founded Goryeo?", "Wang Geon", "Yi Seong-gye", "Gung Ye", "Gyeon Hwon"],
  [2, "Who founded Joseon?", "Yi Seong-gye", "Wang Geon", "Sejong", "Jeong Do-jeon"], [2, "In what year did the March 1st Movement happen?", "1919", "1910", "1945", "1950"],
  [2, "When is Korea's Liberation Day?", "August 15", "March 1", "October 9", "June 6"], [2, "When is Hangul Day?", "October 9", "August 15", "October 3", "May 5"],
  [2, "When is National Foundation Day?", "October 3", "October 9", "March 1", "June 25"], [2, "How many planets are in the solar system?", "8", "9", "7", "10"],
  [2, "Which planet is called the 「Red Planet」?", "Mars", "Venus", "Jupiter", "Mercury"], [2, "Which planet has the most visible rings?", "Saturn", "Jupiter", "Uranus", "Mars"],
  [2, "Which planet is closest to the Sun?", "Mercury", "Venus", "Mars", "Earth"], [2, "Which material conducts electricity well?", "Copper", "Rubber", "Wood", "Glass"],
  [2, "At what temperature does water boil at 1 atm?", "100°C", "90°C", "80°C", "120°C"], [2, "Where does sound travel worst?", "Vacuum (space)", "Underwater", "Iron rod", "Air"],
  [2, "Who wrote 『The Little Prince』?", "Saint-Exupéry", "Andersen", "Tolstoy", "Shakespeare"], [2, "Which work did Shakespeare write?", "Hamlet", "Les Misérables", "Don Quixote", "The Little Prince"],
  [2, "How many keys does a standard piano have?", "88", "76", "61", "100"], [2, "How many players per team are on the field in soccer?", "11", "9", "10", "12"],
  [2, "How many players per team are on the court in basketball?", "5", "6", "7", "11"], [2, "How many rings are on the Olympic flag?", "5", "4", "6", "7"],
  [2, "What do you call writing numbers with only 0 and 1?", "Binary", "Decimal", "Octal", "Hexadecimal"], [2, "How do you write 10 in binary?", '1010', '1001', '1100', '0110'],
  [2, "How many bits are in 1 byte?", "8 bits", "4 bits", "16 bits", "10 bits"], [2, "What is the smallest prime number?", '2', '1', '3', '0'],
  [2, "What is the angle between the hands at exactly 3 o'clock?", "90°", "30°", "45°", "180°"], [2, "Where can't a bounty target hide?", "Buildings and caves", "Sea", "Forest", "Desert"],
  [2, "Which temple houses the Tripitaka Koreana?", "Haeinsa", "Bulguksa", "Songgwangsa", "Buseoksa"], [2, "Which city is Seokguram in?", "Gyeongju", "Buyeo", "Gongju", "Jeonju"],
  [3, "In what year was Hunminjeongeum proclaimed?", "1446", "1392", "1592", "1910"], [3, "What is the hottest planet in the solar system?", "Venus", "Mercury", "Mars", "Jupiter"],
  [3, "How many edges does a cube have?", "12", "6", "8", "10"], [3, "What is the element with symbol Au?", "Gold", "Silver", "Copper", "Aluminum"],
  [3, "What is the element with symbol Ag?", "Silver", "Gold", "Mercury", "Zinc"], [3, "What is the element with symbol Fe?", "Iron", "Fluorine", "Lead", "Tin"],
  [3, "What is element number 1 on the periodic table?", "Hydrogen", "Helium", "Oxygen", "Carbon"], [3, "About how many bones are in an adult body?", "206", "186", "226", "300"],
  [3, "About how fast is light?", "300,000 km/s", "30,000 km/s", "300 km/s", "3,000,000 km/s"], [3, "About how far is the Moon from Earth?", "380,000 km", "38,000 km", "3,800,000 km", "38,000,000 km"],
  [3, "Who discovered the double helix structure of DNA?", "Watson and Crick", "Newton and Leibniz", "The Curies", "Darwin and Wallace"], [3, "Who formulated the law of universal gravitation?", "Newton", "Einstein", "Galileo", "Kepler"],
  [3, "Who developed the theory of relativity?", "Einstein", "Newton", "Bohr", "Hawking"], [3, "Who wrote 『On the Origin of Species』?", "Darwin", "Mendel", "Pasteur", "Newton"],
  [3, "Who was the first explorer to reach the South Pole?", "Amundsen", "Scott", "Columbus", "Magellan"], [3, "Which Silla king completed the unification of the Three Kingdoms?", "King Munmu", "King Jinheung", "King Beopheung", "Queen Seondeok"],
  [3, "What was the highest educational institution in Joseon?", "Seonggyungwan", "Hyanggyo", "Seodang", "Seowon"], [3, "In what year did the Korean War start?", "1950", "1945", "1953", "1948"],
  [3, "What is binary 1111 in decimal?", '15', '16', '14', '11'], [3, "What is hexadecimal FF in decimal?", '255', '256', '160', '1515'],
  [3, "What comes after 1, 1, 2, 3, 5, 8?", '13', '11', '12', '16'], [3, "What is the sum of 1 through 10?", '55', '45', '50', '100'],
  [3, "What prime comes after 2, 3, 5, 7, 11?", '13', '12', '15', '17'], [3, "How many regular polyhedra are there?", "5", "4", "6", "8"],
  [3, "What is the area of a circle with radius r?", 'πr²', '2πr', 'πr', 'r²'], [3, "What is the method of searching a sorted list by halving it?", "Binary search", "Linear search", "Breadth-first search", "Depth-first search"],
  [3, "Which data structure is first in, first out?", "Queue", "Stack", "Tree", "Heap"], [3, "Which data structure is last in, first out?", "Stack", "Queue", "Graph", "Hash"],
  [3, "What is the largest island in the world?", "Greenland", "Madagascar", "Borneo", "New Guinea"], [3, "What is 212°F in Celsius?", "100°", "90°", "112°", "212°"],
  [3, "About how many m/s is the speed of sound in air?", '340m', '34m', '3400m', '34000m'], [3, "What is the most common gas in Earth's atmosphere?", "Nitrogen", "Oxygen", "Carbon dioxide", "Argon"],
  [3, "What is found only in plant cells, not animal cells?", "Chloroplast", "Nucleus", "Cell membrane", "Mitochondria"], [3, "How many ABO blood types are there?", "4", "3", "2", "8"],
];
const dgShuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dgSeen = [];
function dgPickQ(dp) { const tier = Math.min(3, 1 + Math.floor((dp - 1) / 6)), pool = DGQ.filter(q => q[0] <= tier && (q[0] === tier || Math.random() < .35) && !dgSeen.includes(q)); const q = pick(pool.length ? pool : DGQ.filter(q => q[0] <= tier)); dgSeen.push(q); if (dgSeen.length > 40) dgSeen.shift(); return q; }

// ───── 층 만들기 ─────
function dgMake(b, dp) {
  const z = dgZone(dp), seed = (Math.imul(dp, 2654435761) ^ 0x5bd1e995) | 0; let ri = 0; const R = () => hash2(seed, ri++, 913);
  const C = dp >= 11 ? 4 : 3, RW = dp >= 21 ? 4 : 3, CWd = 22, CHt = 17, W = C * CWd + 4, H = RW * CHt + 12;
  const g = new Uint8Array(W * H).fill(1), at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 1 : g[y * W + x];
  // 방은 가로·세로 모두 홀수 → 장치가 정확히 가운데 칸에 와요
  const rooms = []; for (let cy = 0; cy < RW; cy++) for (let cx = 0; cx < C; cx++) { const w = 11 + 2 * Math.floor(R() * 3), h = 9 + 2 * Math.floor(R() * 2), ox = 2 + cx * CWd, oy = 2 + cy * CHt;
    const x = ox + 2 + Math.floor(R() * (CWd - 4 - w + 1)), y = oy + 4 + Math.floor(R() * (CHt - 6 - h + 1)); rooms.push({ cx, cy, x, y, w, h, i: rooms.length, mx: x + (w - 1) / 2, my: y + (h - 1) / 2 }); }
  const cell = (cx, cy) => rooms[cy * C + cx];
  const L = Math.min(C * RW - 2, 4 + Math.floor(dp / 3)); let path = null;
  const dfs = (p, seen) => { if (p.length === L) return p; const c = p[p.length - 1], nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, bb]) => [c.cx + a, c.cy + bb]).filter(([x, y]) => x >= 0 && y >= 0 && x < C && y < RW && !seen.has(y * C + x));
    for (let i = nb.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [nb[i], nb[j]] = [nb[j], nb[i]]; }
    for (const [x, y] of nb) { seen.add(y * C + x); const r = dfs([...p, cell(x, y)], seen); if (r) return r; seen.delete(y * C + x); } return null; };
  { const s = cell(Math.floor(C / 2), RW - 1); path = dfs([s], new Set([s.i])) || [s]; }
  const onPath = new Set(path.map(r => r.i)), sides = [];
  { const maxS = Math.min(3, 1 + Math.floor(dp / 6)); const cand = path.slice(0, -1).map((r, i) => [r, i]); for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    for (const [r, pi] of cand) { if (sides.length >= maxS) break; for (const [a, bb] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const x = r.cx + a, y = r.cy + bb; if (x < 0 || y < 0 || x >= C || y >= RW) continue; const s = cell(x, y); if (onPath.has(s.i) || sides.some(q => q.r === s)) continue; sides.push({ r: s, par: r, pi }); break; } } }
  const used = [...path, ...sides.map(s => s.r)];
  for (const r of used) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) g[y * W + x] = 0;
  const link = (A, B, gate) => { const out = { cells: [], gate: [] }; if (A.cy === B.cy) { const y0 = Math.max(A.y, B.y) + 1, y1 = Math.min(A.y + A.h, B.y + B.h) - 3, yy = Math.floor((y0 + y1) / 2), [Lr, Rr] = A.x < B.x ? [A, B] : [B, A];
      for (let x = Lr.x + Lr.w; x < Rr.x; x++) for (let y = yy; y <= yy + 1; y++) { g[y * W + x] = 0; out.cells.push([x, y]); }
      const x0 = Lr.x + Lr.w, x1 = Rr.x - 1, xm = Math.floor((x0 + x1) / 2); if (gate) out.gate = [[xm, yy], [xm, yy + 1]]; out.dir = 'h'; out.mid = [xm, yy];
      const xs = A.x < B.x ? Math.floor((xm + 1 + x1) / 2) : Math.floor((x0 + xm - 1) / 2); out.spk = Math.abs(xs - xm) >= 1 ? [[xs, yy], [xs, yy + 1]] : []; }
    else { const x0 = Math.max(A.x, B.x) + 1, x1 = Math.min(A.x + A.w, B.x + B.w) - 3, xx = Math.floor((x0 + x1) / 2), [T, Bo] = A.y < B.y ? [A, B] : [B, A];
      for (let y = T.y + T.h; y < Bo.y; y++) for (let x = xx; x <= xx + 1; x++) { g[y * W + x] = 0; out.cells.push([x, y]); }
      const y0 = T.y + T.h, y1 = Bo.y - 1, ym = Math.floor((y0 + y1) / 2); if (gate) out.gate = [[xx, ym], [xx + 1, ym]]; out.dir = 'v'; out.mid = [xx, ym];
      const ys = A.y < B.y ? Math.floor((ym + 1 + y1) / 2) : Math.floor((y0 + ym - 1) / 2); out.spk = Math.abs(ys - ym) >= 1 ? [[xx, ys], [xx + 1, ys]] : []; }
    return out; };
  const links = []; for (let i = 0; i < path.length - 1; i++) links.push(link(path[i], path[i + 1], true)); for (const s of sides) link(s.par, s.r, false);
  const st = path[0], dx = st.mx - 1; for (let y = st.y + st.h; y < H; y++) for (let x = dx; x <= dx + 2; x++) g[y * W + x] = 0; // 입구 통로 3칸: 방 가운데와 딱 맞게
  const cv2 = document.createElement('canvas'); cv2.width = W * TS; cv2.height = H * TS; const gc = cv2.getContext('2d'); gc.imageSmoothingEnabled = false;
  const tile = (im, sx, sy, x, y) => im && gc.drawImage(im, sx * TS, sy * TS, TS, TS, x * TS, y * TS, TS, TS);
  const inRoom = (x, y) => used.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (at(x, y)) continue; const r = inRoom(x, y);
    if (r) { const i = x === r.x ? 0 : x === r.x + r.w - 1 ? 2 : 1, j = y === r.y ? 0 : y === r.y + r.h - 1 ? 2 : 1; tile(IMG.FLR, z.fl[0] + i, z.fl[1] + j, x, y); }
    else tile(IMG.FLR, z.co[0] + ((x + (y >> 1)) & 1), z.co[1] + (y & 1), x, y); }
  const faceRow = (x, y) => !at(x, y) ? -1 : !at(x, y + 1) ? 7 : at(x, y + 1) && !at(x, y + 2) ? 6 : at(x, y + 1) && at(x, y + 2) && !at(x, y + 3) ? 5 : -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = faceRow(x, y); if (r < 0) continue; const rr = z.wr + (r - 5), Lf = faceRow(x - 1, y) === r, Rf = faceRow(x + 1, y) === r;
    if (Lf && Rf) tile(IMG.RL, 5, rr, x, y); else if (Rf) tile(IMG.RL, 4, rr, x, y); else if (Lf) tile(IMG.RL, 6, rr, x, y); else { gc.drawImage(IMG.RL, 4 * TS, rr * TS, 8, TS, x * TS, y * TS, 8, TS); gc.drawImage(IMG.RL, 6 * TS + 8, rr * TS, 8, TS, x * TS + 8, y * TS, 8, TS); } }
  if (IMG.RD) { const y0 = (H - 1) * TS, x0 = dx * TS; gc.drawImage(IMG.RD, 5 * TS, 3 * TS, 4, TS, x0, y0, 4, TS); gc.drawImage(IMG.RD, 5 * TS + 4, 3 * TS, 8, TS, x0 + 4, y0, 40, TS); gc.drawImage(IMG.RD, 5 * TS + 12, 3 * TS, 4, TS, x0 + 44, y0, 4, TS); }
  // 깔개(무늬 단): 장치 자리를 테두리 있는 판으로 표시해요 (홀수 크기, 가운데 기준)
  const rug = (mx, my, hw, hh) => { for (let y = my - hh; y <= my + hh; y++) for (let x = mx - hw; x <= mx + hw; x++) { const i = x === mx - hw ? 0 : x === mx + hw ? 2 : 1, j = y === my - hh ? 0 : y === my + hh ? 2 : 1; tile(IMG.FLR, z.fl[0] + i, z.fl[1] + j, x, y); } };
  const fl = { b, f: 'mine', W, H, grid: null, g, objs: [], chests: [], cv: cv2, dx: dx, cave: true, dg: true, spawns: [], top: 0, dp, hole: null, mine: false, rooms: used, path, sides, links, dgi: [], puz: [], plates: [], spikes: [], crates: [], zone: z, seedR: R, rug };
  return dgFill(fl);
}
function dgFill(fl) {
  const { W, H, g, dp, path, sides, links, zone: z } = fl, R = fl.seedR, occ = new Uint8Array(W * H);
  const free = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i < 0 || j < 0 || i >= W || j >= H || g[j * W + i] || occ[j * W + i]) return false; return true; };
  const put = (k, x, y, ex) => { const d = OB[k]; if (!free(x, y, d[3], d[4])) return null; for (let j = y; j < y + d[4]; j++) for (let i = x; i < x + d[3]; i++) occ[j * W + i] = 1; const o = mkObj(k, IOX + x, y, ex); o.forced = false; fl.objs.push(o);
    for (let j = y + d[4] - d[5]; j < y + d[4]; j++) for (let i = x + d[6]; i <= x + d[7]; i++) g[j * W + i] = 2; return o; };
  const keep = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < W && y < H) occ[y * W + x] = 1; };
  const IA = (o, k, p, ex) => { const it = Object.assign({ o, k, p, ix: (o.tx + o.w / 2) * TS, iy: (o.ty + o.h) * TS + 6 }, ex || {}); fl.dgi.push(it); return it; };
  const T = { put, keep, IA, free, occ };
  for (const lk of links) for (const [x, y] of lk.cells) occ[y * W + x] = 1;
  for (const r of fl.rooms) { for (let x = r.x; x < r.x + r.w; x++) { occ[r.y * W + x] = 1; occ[(r.y + r.h - 1) * W + x] = 1; } for (let y = r.y; y < r.y + r.h; y++) { occ[y * W + r.x] = 1; occ[y * W + r.x + r.w - 1] = 1; } }
  // 봉인 수정 (통로 한가운데)
  links.forEach((lk, i) => { const gs = []; for (const [x, y] of lk.gate) { occ[y * W + x] = 0; const o = put('dg_gate', x, y); if (o) gs.push(o); } lk.gates = gs; });
  // 등불: 방 위쪽 양 모서리 (대칭)
  for (const r of fl.rooms) { put('lantern', r.x + 1, r.y + 1); put('lantern', r.x + r.w - 2, r.y + 1); }
  if (dp >= 3) for (const lk of links) { if (R() > .6 || !lk.spk.length) continue; const ph = R() * 3;
    for (const [x, y] of lk.spk) { if (lk.gate.some(([a, bb]) => a === x && bb === y)) continue; const o = mkObj('dg_sp0', IOX + x, y); o.forced = false; fl.objs.push(o); fl.spikes.push({ o, x, y, ph }); } }
  // 퍼즐 종류: 깊을수록 종류가 늘고, 같은 종류가 연달아 나오지 않게
  const pool = ['quiz', 'simon', 'plates', 'ox']; if (dp >= 2) pool.push('lights', 'push', 'slay'); if (dp >= 3) pool.push('code'); if (dp >= 4) pool.push('math'); if (dp >= 2) pool.push('pairs');
  const types = []; for (let i = 0; i < path.length - 1; i++) { let t; for (let k = 0; k < 12; k++) { t = pool[Math.floor(Math.random() * pool.length)]; if (t !== types[i - 1] && !(types.filter(x => x === t).length >= 2)) break; } types.push(t); }
  if (window.__dgForce) types.forEach((t, i) => { types[i] = window.__dgForce[i % window.__dgForce.length]; });
  if (types.length && !window.__dgForce && !types.some(t => t === 'quiz' || t === 'ox' || t === 'math')) types[Math.floor(Math.random() * types.length)] = 'quiz';
  path.slice(0, -1).forEach((r, i) => { const p = { t: types[i], r, gates: links[i].gates, done: false, i }; fl.puz.push(p); dgPuzzle(fl, p, T); });
  // 끝 방: 계단 (가운데), 양옆 등불, 아래로 돌길
  { const r = path[path.length - 1], hx = r.mx - 1, hy = r.y + Math.max(1, Math.floor((r.h - 3) / 2) - 1); for (let y = hy - 1; y < hy + 4; y++) for (let x = hx - 2; x <= hx + 4; x++) occ[y * W + x] = 0;
    fl.rug(r.mx, hy + 2 + Math.floor((r.y + r.h - 2 - hy - 2) / 2), 2, Math.floor((r.y + r.h - 2 - hy - 2) / 2));
    put('lantern', hx - 2, hy + 1); put('lantern', hx + 4, hy + 1); if (dp % 5) fl.hole = put('dgate', hx, hy, { hole: 1 }); keep(hx - 2, hy, hx + 4, r.y + r.h - 2);
    if (dp % 5 === 0) { fl.holeAt = [hx, hy]; fl.boss = { type: 'Boss', boss: true, x: (IOX + r.mx + .5) * TS, y: (hy + 5.5) * TS, lv: dgLv(dp) + 6, mob: null, respawn: 0 }; fl.spawns.push(fl.boss); fl.arena = r; } }
  // 곁방: 가운데 보물상자 + 깔개, 아래 양 모서리 나무상자
  for (const s of sides) { const r = s.r; fl.rug(r.mx, r.my, 1, 1); if (free(r.mx, r.my, 1, 1)) { const tier = dp >= 10 ? 2 : dp >= 4 ? (R() < .5 ? 2 : 1) : (R() < .4 ? 1 : 0); fl.chests.push({ x: (IOX + r.mx) * TS + 8, y: r.my * TS + 14, d: 20 + dp * 6, tier, open: 0 }); occ[r.my * W + r.mx] = 1; g[r.my * W + r.mx] = 2; }
    put('dg_crate', r.x + 1, r.y + r.h - 2); put('dg_crate', r.x + r.w - 2, r.y + r.h - 2); }
  // 단서 표지판 (색 암호용): 앞쪽 곁방이나 방 아래 가운데
  for (const p of fl.puz) { if (p.t !== 'code') continue; const cand = fl.sides.filter(s => s.pi < p.i).map(s => [s.r, s.r.y + 1]).concat(path.slice(0, p.i).map(r => [r, r.y + r.h - 3])).concat([[p.r, p.r.y + p.r.h - 3]]);
    for (const [rr, y] of cand) { const o = put('signpost', rr.mx, y); if (o) { IA(o, 'clue', p); break; } } }
  // 큰 방 아래 양 모서리 돌기둥 (대칭)
  for (const r of path) { put('dg_block', r.x + 1, r.y + r.h - 2); put('dg_block', r.x + r.w - 2, r.y + r.h - 2); }
  // 몬스터: 대화형 퍼즐 방은 조용하게, 곁방은 많이
  const types2 = z.mob, lv = dgLv(dp), elite = Math.min(.4, dp * .025);
  for (const r of fl.rooms) { if (r === path[0]) continue; const side = sides.some(s => s.r === r), pz = fl.puz.find(p => p.r === r); if (pz && (pz.t === 'quiz' || pz.t === 'ox' || pz.t === 'math' || pz.t === 'slay')) continue;
    const n = Math.min(6, side ? 2 + Math.floor(dp / 4) : Math.floor(R() * 2) + Math.floor(dp / 6));
    for (let k = 0, tries = 0; k < n && tries < 60; tries++) { const x = r.x + 2 + Math.floor(R() * (r.w - 4)), y = r.y + 2 + Math.floor(R() * (r.h - 4)); if (!free(x, y, 1, 1)) continue; fl.spawns.push({ type: types2[Math.floor(R() * types2.length)], x: (IOX + x) * TS + 8, y: y * TS + 8, lv: lv + Math.floor(R() * 3), elite: R() < elite, mob: null, respawn: 0 }); k++; } }
  const grid = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) grid[i] = g[i] ? 1 : 0; fl.grid = grid; if (fl.arena) fl.arenaGates = (links[links.length - 1].gates || []).slice(); delete fl.g; delete fl.seedR; return fl; }
const dgLv = dp => clamp(8 + dp * 4, 8, 199);
function dgPuzzle(fl, p, T) {
  const { put, keep, IA, free, occ } = T, r = p.r, cx = r.mx, cy = r.my, dp = fl.dp, hw = Math.min(4, (r.w - 5) / 2);
  if (p.t === 'quiz' || p.t === 'ox' || p.t === 'math') { // 제단: 석상 둘 + 가운데 받침대
    const sk = p.t === 'quiz' ? 'statue_eye' : p.t === 'ox' ? 'moss_statue' : 'buddha', sh = OB[sk][4]; fl.rug(cx, r.y + 3, 3, 2);
    put(sk, cx - 2, r.y + 4 - sh); put(sk, cx + 1, r.y + 4 - sh); const ped = put('dg_ped1', cx, r.y + 3); keep(cx - 3, r.y + 1, cx + 3, r.y + 6);
    p.need = p.t === 'quiz' ? Math.min(2, 1 + Math.floor(dp / 12)) : p.t === 'ox' ? Math.min(3, 2 + Math.floor(dp / 12)) : Math.min(3, 1 + Math.floor(dp / 6)); p.got = 0; p.cd = 0; if (ped) IA(ped, p.t, p); }
  else if (p.t === 'simon') { fl.rug(cx, cy, hw, 2); const ped = put('dg_ped0', cx, cy - 1); p.ped = ped; p.len = Math.min(7, 3 + Math.floor(dp / 6)); p.orbs = []; p.st = 'idle'; keep(cx - 1, cy, cx + 1, cy);
    for (let i = 0; i < 4; i++) { const o = put('dg_o0', cx - 3 + i * 2, cy + 1); if (o) { o.ci = i; p.orbs.push(o); IA(o, 'simon', p, { oi: i }); } } if (ped) IA(ped, 'simonst', p); }
  else if (p.t === 'lights') { const n = dp >= 12 && r.h >= 11 ? 4 : 3, sx = cx - (n - 1), sy = cy - (n - 1); fl.rug(cx, cy, n, n); p.n = n; p.orbs = []; p.on = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = put('dg_o0', sx + i * 2, sy + j * 2); p.orbs.push(o); p.on.push(1); if (o) IA(o, 'lights', p, { li: j * n + i }); }
    const k = Math.min(n * n - 3, 2 + Math.floor(dp / 6)), cells = dgShuf([...Array(n * n).keys()]).slice(0, k); for (const c of cells) dgLtog(p, c); if (p.on.every(v => v)) dgLtog(p, 0); dgLdraw(p); }
  else if (p.t === 'plates') { const ax = Math.min(4, (r.w - 1) / 2 - 2), ay = Math.min(2, (r.h - 1) / 2 - 2), pairs = [[[-ax, -ay], [ax, -ay]], [[-ax, ay], [ax, ay]], [[-2, 0], [2, 0]], [[0, -ay - 1], [0, ay + 1]]];
    const np = Math.min(4, 2 + Math.floor(dp / 6)); p.pl = []; p.t0 = 0; fl.rug(cx, cy, 1, 1); const core = put('dg_ped0', cx, cy); p.ped = core;
    for (const pr of pairs.slice(0, np)) for (const [ox, oy] of pr) { const x = cx + ox, y = cy + oy; if (!free(x, y, 1, 1)) continue; const o = mkObj('dg_pl0', IOX + x, y); o.forced = false; fl.objs.push(o); keep(x, y, x, y); p.pl.push({ o, x, y, on: 0 }); }
    p.T = Math.max(9, 10 + p.pl.length * 2.5 - dp * .15); fl.plates.push(p); }
  else if (p.t === 'code') { const n = dp >= 12 ? 4 : 3; fl.rug(cx, cy, n, 1); p.ans = Array.from({ length: n }, () => Math.floor(Math.random() * 4)); p.cur = Array(n).fill(-1); p.orbs = []; p.clue = p.ans.map(c => pick(DGW[c]));
    for (let i = 0; i < n; i++) { const o = put('dg_o0', cx - (n - 1) + i * 2, cy); if (o) { p.orbs.push(o); IA(o, 'code', p, { ci: i }); } } }
  else if (p.t === 'push') { // 상자 밀기: 발판 위에서 시작해 거꾸로 끌어당겨 섞으니 항상 풀 수 있어요
    const k = dp >= 9 ? 3 : 2, aw = Math.min(3, hw), x0 = cx - aw, x1 = cx + aw, y0 = cy - 2, y1 = cy + 2; fl.rug(cx, cy, aw, 2);
    const goals = k === 3 ? [[cx - 2, cy], [cx, cy], [cx + 2, cy]] : [[cx - 2, cy], [cx + 2, cy]], cr = goals.map(([x, y]) => [x, y]), inA = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, busy = (x, y, i) => cr.some(([a, b], j) => j !== i && a === x && b === y);
    for (let it = 0; it < 400; it++) { const i = Math.floor(Math.random() * k), [d0, d1] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), [x, y] = cr[i];
      if (inA(x + d0, y + d1) && inA(x + 2 * d0, y + 2 * d1) && !busy(x + d0, y + d1, i) && !busy(x + 2 * d0, y + 2 * d1, i)) cr[i] = [x + d0, y + d1]; }
    if (cr.some(([x, y]) => goals.some(([a, b]) => a === x && b === y))) { for (let i = 0; i < k; i++) { const [x, y] = goals[i]; cr[i] = [x, y + (y - 1 >= y0 ? -1 : 1) * (i % 2 ? 1 : -1)]; } }
    p.goals = goals.map(([x, y]) => { const o = mkObj('dg_pl0', IOX + x, y); o.forced = false; fl.objs.push(o); return { o, x, y }; }); p.home = cr.map(([x, y]) => [x, y]); p.crates = [];
    for (let i = 0; i < k; i++) { const [x, y] = cr[i]; occ[y * fl.W + x] = 0; const o = put('dg_crate', x, y); if (o) { o.cx = x; o.cy = y; p.crates.push(o); IA(o, 'crate', p, { crate: 1, ix: (o.tx + .5) * TS, iy: (o.ty + .5) * TS }); } }
    for (const q of p.goals) keep(q.x, q.y, q.x, q.y); const rs = put('dg_ped1', cx, r.y + 1); if (rs) IA(rs, 'reset', p); keep(x0 - 1, y0 - 1, x1 + 1, y1 + 1); p.area = [r.x + 1, r.y + 1, r.x + r.w - 2, r.y + r.h - 2]; }
  else if (p.t === 'pairs') { const cols = 4, rows = dp >= 12 && r.h >= 11 ? 3 : 2, n = cols * rows, sx = cx - 3, sy = cy - (rows - 1); fl.rug(cx, cy, 4, rows);
    const cl = dgShuf(Array.from({ length: n }, (_, i) => Math.floor(i / 2) % 4)); p.col = cl; p.open = Array(n).fill(0); p.sel = []; p.orbs = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const o = put('dg_o0', sx + i * 2, sy + j * 2), k = j * cols + i; p.orbs.push(o); if (o) IA(o, 'pairs', p, { pi: k }); } }
  else if (p.t === 'slay') { const n = Math.min(8, 3 + Math.floor(dp / 4)), types2 = fl.zone.mob, lv = dgLv(dp); fl.rug(cx, cy, 1, 1); p.ped = put('dg_ped0', cx, cy); if (p.ped) IA(p.ped, 'slay', p); p.sps = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.round(cx + Math.cos(a) * Math.min(4, hw + 1)), y = Math.round(cy + Math.sin(a) * 2.5); const sp = { type: types2[i % types2.length], x: (IOX + x) * TS + 8, y: y * TS + 8, lv: lv + 1, elite: i === 0 || Math.random() < .2, mob: null, respawn: 0 }; p.sps.push(sp); fl.spawns.push(sp); } }
}
const DGOX = [["The Sun is a star that makes its own light.", 1], ["The Moon makes its own light.", 0], ["Water freezes at 100°C.", 0], ["Whales breathe with gills.", 0], ["Bats are mammals.", 1], ["Spiders are insects.", 0],
  ["The Earth orbits the Sun.", 1], ["Sound can be heard in a vacuum.", 0], ["Botanically, a tomato is a fruit.", 1], ["Penguins are birds that can fly.", 0], ["Hallasan is on Jeju Island.", 1], ["Hangul was created under King Sejong.", 1],
  ["1 kilometer is 100 meters.", 0], ["The three angles of a triangle add up to 180°.", 1], ["The smallest prime number is 1.", 0], ["Ice floats on water.", 1], ["Plants make oxygen through photosynthesis.", 1], ["Venus is the closest planet to the Sun.", 0],
  ["The heart pumps blood through the body.", 1], ["Thunder is heard after lightning because light is faster than sound.", 1], ["Dokdo is in the Yellow Sea.", 0], ["All four sides of a square are the same length.", 1], ["Ants have 8 legs.", 0], ["Like poles of magnets attract each other.", 0],
  ["1 byte is 8 bits.", 1], ["Binary 10 is decimal 2.", 1], ["Liberation Day is October 9.", 0], ["The Sahara is a desert in Africa.", 1], ["An octopus has 10 arms.", 0], ["A circle's circumference divided by its diameter is about 3.14.", 1],
  ["The chief of Hwanjang Village is Kim Hwanjang.", 1], ["In this game, you press V to board a boat.", 1], ["The world boss only appears during the day.", 0], ["Ore is smelted into ingots in a furnace.", 1], ["Bounty targets can hide in caves.", 0], ["2 to the 5th power is 32.", 1]];
function dgMathQ(dp) { const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); let q, a;
  if (dp < 6) { const x = ri(12, 89), y = ri(11, 59); if (Math.random() < .5) { q = `${x} + ${y}`; a = x + y; } else { const m = Math.max(x, y), n = Math.min(x, y); q = `${m} − ${n}`; a = m - n; } }
  else if (dp < 12) { const x = ri(6, 19), y = ri(3, 12); if (Math.random() < .5) { q = `${x} × ${y}`; a = x * y; } else { const z = ri(10, 60); q = `${x} × ${y} − ${z}`; a = x * y - z; } }
  else { const x = ri(11, 25), y = ri(4, 15), z = ri(2, 9); const t = ri(0, 2); if (t === 0) { q = `${x} × ${y} + ${z * 7}`; a = x * y + z * 7; } else if (t === 1) { q = `${x}²`; a = x * x; } else { q = `(${x} + ${z}) × ${y}`; a = (x + z) * y; } }
  const opts = new Set([a]); while (opts.size < 4) { const d = pick([-10, -2, -1, 1, 2, 10, -9, 9, 11, -11]) * (Math.random() < .5 ? 1 : 2); if (a + d >= 0) opts.add(a + d); } return { q, a, opts: dgShuf([...opts]) }; }
function dgLtog(p, c) { const n = p.n, x = c % n, y = Math.floor(c / n); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = x + a, j = y + b; if (i < 0 || j < 0 || i >= n || j >= n) continue; p.on[j * n + i] ^= 1; } }
function dgLdraw(p) { p.orbs.forEach((o, i) => { if (!o) return; const k = p.on[i] ? 'dg_ob' : 'dg_o0'; o.key = k; o.d = OB[k]; }); }
const dgSet = (o, k) => { if (o) { o.key = k; o.d = OB[k]; } };

// ───── 들어가기 ─────
function dgEnter(dp, up) { const b = TOWN.find(o => o.key === 'dgate'); if (!b) return; if (isBty(MYID)) { toast("Bounty targets can't hide in the ruins!"); sfx('cancel', .4); return; }
  closeDlg(); if (P.ride) toggleRide(); const prev = INTR && INTR.cave ? INTR : null; if (prev) clearCave();
  const fl = dgMake(b, dp); fl.hints = 3; fl.back = prev ? prev.back : doorOf(b); fl.key = 'dg'; fl.skey = 'dg,' + dp; fl.tb = ''; INTR = fl;
  P.x = (IOX + fl.dx + 1) * TS; P.y = (fl.H - 3) * TS + 4; P.dir = 1; cam.x = P.x - VWp / 2; cam.y = P.y - VHp / 2;
  sfx('move', .4, .6); later(.15, () => sfx('impact', .25, .5)); fx('smoke', P.x, P.y - 6, { scale: .8, add: false }); if (window.__NET) window.__NET.cave('', 0);
  window.__logA && window.__logA('cave', `Ancient Ruins B${dp}`); P.st.dgmax = Math.max(P.st.dgmax || 0, dp);
  banner0(`Ancient Ruins · B${dp}`, `${fl.zone.n} · ${fl.path.length} rooms · ${fl.puz.length} puzzles${dp % 5 === 0 ? " · ⚠ Guardian's Room" : ''}`);
  later(1.2, () => hint3("Ruins guide: each room has a device. Solve the puzzle to break the seal crystal and move to the next room (F to inspect · stuck? C for a hint, 3 free per floor)")); save(); }
function dgGateMenu() { const best = P.st.dgclr || 0, opts = [], face = IMG.f_Master;
  const cps = [1]; for (let f = 6; f <= best + 1; f += 5) cps.push(f);
  for (const f of cps.slice(-3)) opts.push([f === 1 ? "Enter from B1" : `Start at the B${f} camp`, () => dgEnter(f)]);
  opts.push([`Trade ruin shards (${bag('relic')} owned)`, dgShop]); opts.push(["Close", closeDlg]);
  showDlg({ x: P.x, y: P.y, free: true }, "Ancient Ruins Entrance", face, `Underground ruins of a kingdom that fell long ago. On each floor, statue questions and ancient device puzzles block the way.
Solve them to open the sealed doors, and take the stairs in the last room to go deeper. Guardians protect every 5th floor.

My record: ${best ? `Cleared down to B${best}` : "No floors cleared yet"} · A camp appears every 5 floors so you can start from there.`, opts); }
const DGSHOP = [['gem', 3, 5, "3 gems"], ['mi', 2, 8, "2 mithril ingots"], ['dcore', 2, 12, "2 disaster cores"], ['enh', 1, 15, "Weapon upgrade +1 (max +30)"], ['scale', 1, 20, "1 boss scale"]];
function dgShop() { const have = bag('relic'), opts = DGSHOP.map(([k, n, c, t]) => [`${t} ← ${c} shards`, () => { if (bag('relic') < c) { toast(`Not enough ruin shards (${bag('relic')}/${c})`); sfx('cancel', .4); return; }
    if (k === 'enh' && P.enh >= 30) { toast("Already +30"); return; } bagTake('relic', c); if (k === 'enh') P.enh++; else bagAdd(k, n); sfx('bonus', .6); burst('spark', P.x, P.y - 14, 10, { up0: 40, up1: 110 });
    toast(`${c} ruin shards → ${t}`); window.__logA && window.__logA('craft', `${c} ruin shards → ${t}`); save(); dgShop(); }]);
  opts.push(["⚔ View ancient weapons", dgWShop]);   opts.push(["Back", dgGateMenu]); showDlg({ x: P.x, y: P.y, free: true }, "Ruin Shard Exchange", IMG.f_Master, `You have ${have} ruin shards. What will you trade for?`, opts); }

// ───── 퍼즐 조작 ─────
function dgOpen(p) { if (p.done) return; p.done = true; const r = INTR; if (!r || !r.dg) return; if (p.ped) dgSet(p.ped, 'dg_ped1');
  for (const o of p.gates || []) { const i = r.objs.indexOf(o); if (i >= 0) r.objs.splice(i, 1); r.grid[o.ty * r.W + (o.tx - IOX)] = 0; fx('smoke', (o.tx + .5) * TS, (o.ty + .7) * TS, { scale: .9, add: false }); burst('rockg', (o.tx + .5) * TS, (o.ty + .8) * TS, 4, { up0: 40, up1: 90 }); }
  sfx('accept', .6); later(.25, () => sfx('impact', .4, .5)); shake(3); for (let i = 0; i < 4; i++) later(i * .12, () => fx('pillar', P.x + rnd(-24, 24), P.y - 16 + rnd(-10, 6), { add: false }));
  const gold = Math.round((30 + r.dp * 12) * goldM()); P.gold += gold; gainExp(60 + r.dp * 25); P.st.dgpz = (P.st.dgpz || 0) + 1; const rel = Math.random() < .35 ? 1 : 0; if (rel) bagAdd('relic', 1);
  num(P.x, P.y - 30, `Seal broken! +${gold}G${rel ? " · ruin shard" : ''}`, '#ffe08a', true); toast(`Clank— the sealed door opened! +${gold}G${rel ? " · 1 ruin shard" : ''}`); window.__logA && window.__logA('cave', `Ruins floor ${r.dp} puzzle (${DGPN[p.t]})`); save(); }
const DGPN = { pairs: "Matching Pairs", quiz: "Statue Quiz", ox: "O/X Tablet", math: "Math Altar", simon: "Memory Orbs", lights: "Light Up", plates: "Pressure Plates", code: "Color Code", push: "Box Pushing", slay: "Monster Room" };
function dgWrong(p, f = .06) { sfx('cancel', .6); later(.1, () => sfx('hit2', .4, .6)); shake(2); hurtEnv(f + INTR.dp * .004); fx('rockspike', P.x, P.y - 4, { add: false }); }
function dgUse(it) { const p = it.p, r = INTR; if (!r || !r.dg) return;
  if (it.k === 'clue') { showDlg({ x: P.x, y: P.y, free: true }, "Old Sign", IMG.f_OldMan3, `You brush off the dust and see writing.

「From the left, the seal's flames shall burn with the light of ${p.clue.join(', ')}.」`, [["I'll remember", closeDlg]]); sfx('voice2', .3, .7); return; }
  if (p.done) { toast("This device is already solved"); return; }
  if (it.k === 'quiz' || it.k === 'ox' || it.k === 'math') { if (NOW < p.cd) { toast(`The altar is quiet… try again in ${Math.ceil(p.cd - NOW)}s`); return; } (it.k === 'quiz' ? dgQuiz : it.k === 'ox' ? dgOX : dgMath)(p); return; }
  if (it.k === 'slay') { const left = p.sps.filter(s => !s.killed).length; toast(`Seal stone: defeat ${left} more monsters in this room to open the door`); return; }
  if (it.k === 'reset') { p.crates.forEach((o, i) => { const [x, y] = p.home[i]; dgMoveCrate(o, x, y, true); }); toast("The boxes went back to their starting spots"); sfx('magic', .3, .7); return; }
  if (it.k === 'crate') { const ccx = (it.o.tx + .5) * TS, ccy = (it.o.ty + .5) * TS, ddx = ccx - P.x, ddy = ccy - (P.y - 6), [d0, d1] = Math.abs(ddx) > Math.abs(ddy) ? [Math.sign(ddx), 0] : [0, Math.sign(ddy)], nx = it.o.cx + d0, ny = it.o.cy + d1, a = p.area;
    if (nx < a[0] || ny < a[1] || nx > a[2] || ny > a[3] || r.grid[ny * r.W + nx] || p.crates.some(o => o.cx === nx && o.cy === ny)) { toast("You can't push it that way"); sfx('cancel', .3); return; }
    dgMoveCrate(it.o, nx, ny); sfx('impact', .3, .8); burst('rockg', ccx, ccy + 6, 3, { up0: 20, up1: 50 });
    const on = p.goals.filter(g => p.crates.some(o => o.cx === g.x && o.cy === g.y)); for (const g of p.goals) dgSet(g.o, on.includes(g) ? 'dg_pl1' : 'dg_pl0');
    if (on.length === p.goals.length) later(.3, () => dgOpen(p)); return; }
  if (it.k === 'simonst') { if (p.st === 'show') return; p.seq = Array.from({ length: p.len }, () => Math.floor(Math.random() * 4)); p.st = 'show'; p.idx = 0; dgSet(p.ped, 'dg_ped0'); toast(`Remember the order the orbs light up! (${p.len})`);
    p.seq.forEach((c, i) => { later(.8 + i * .7, () => dgFlash(p.orbs[c], c)); }); later(.8 + p.len * .7 + .2, () => { if (p.done) return; p.st = 'input'; dgSet(p.ped, 'dg_ped1'); toast("Now touch the orbs in the same order (F)"); sfx('magic', .3, 1.3); }); return; }
  if (it.k === 'simon') { if (p.st !== 'input') { toast(p.st === 'show' ? "Watch the orbs light up until the end" : "Touch the pedestal (F) first to wake the orbs"); return; } dgFlash(it.o, it.oi);
    if (p.seq[p.idx] === it.oi) { p.idx++; if (p.idx >= p.seq.length) { p.st = 'done'; later(.4, () => dgOpen(p)); } } else { p.st = 'idle'; dgSet(p.ped, 'dg_ped0'); toast("Wrong! Touch the pedestal again to start over"); dgWrong(p, .06); } return; }
  if (it.k === 'pairs') { const k = it.pi; if (p.open[k] || p.sel.includes(k) || p.sel.length >= 2) return; p.sel.push(k); dgSet(it.o, DGO[p.col[k]]); sfx('magic', .3, [.8, 1, 1.2, 1.45][p.col[k]]);
    if (p.sel.length === 2) { const [a, b] = p.sel; if (p.col[a] === p.col[b]) { p.open[a] = p.open[b] = 1; p.sel = []; burst('spark', it.ix, it.iy - 14, 5, { up0: 30, up1: 80 }); sfx('accept', .35, 1.2); if (p.open.every(v => v)) later(.4, () => dgOpen(p)); }
      else later(.7, () => { for (const q of p.sel) dgSet(p.orbs[q], 'dg_o0'); p.sel = []; sfx('cancel', .2, 1.3); }); } return; }
  if (it.k === 'lights') { dgLtog(p, it.li); dgLdraw(p); sfx('magic', .25, .9 + (p.on.filter(v => v).length / p.on.length) * .6); burst('spark', it.ix, it.iy - 14, 3, { up0: 20, up1: 60 });
    if (p.on.every(v => v)) later(.3, () => dgOpen(p)); return; }
  if (it.k === 'code') { p.cur[it.ci] = (p.cur[it.ci] + 1) % 4; dgSet(it.o, DGO[p.cur[it.ci]]); sfx('magic', .25, .8 + p.cur[it.ci] * .15); num(it.ix, it.iy - 26, DGC[p.cur[it.ci]], DGCC[p.cur[it.ci]]);
    if (p.cur.every((c, i) => c === p.ans[i])) later(.4, () => dgOpen(p)); return; } }
function dgMoveCrate(o, x, y, quiet) { const r = INTR; r.grid[o.cy * r.W + o.cx] = 0; o.cx = x; o.cy = y; o.tx = IOX + x; o.ty = y; o.y = (y + 1) * TS; r.grid[y * r.W + x] = 1; if (!quiet) o.shake = NOW + .15;
  const it = r.dgi.find(t => t.o === o); if (it) { it.ix = (o.tx + .5) * TS; it.iy = (o.ty + .5) * TS; } }
function dgOX(p) { const q = pick(DGOX), face = IMG.f_SorcererBlack, t0 = NOW;
  const ans = v => () => { closeDlg(); if (v === q[1]) { p.got++; sfx('accept', .5); burst('spark', P.x, P.y - 16, 6, { up0: 40, up1: 90 }); if (p.got >= p.need) { toast("Tablet: 「You who know the truth, pass.」"); dgOpen(p); } else { toast(`Correct! (${p.got}/${p.need})`); later(.4, () => dgOX(p)); } }
    else { p.got = 0; p.cd = NOW + 4; toast(`Wrong! 「${q[0]}」 is ${q[1] ? "O (true)" : "X (false)"}`); dgWrong(p, .1); } };
  const h = p.help > 0 && p.help--; showDlg({ x: P.x, y: P.y, free: true }, `O/X Tablet (${p.got + 1}/${p.need})`, face, q[0], [[`O  True${h && q[1] ? ' ✔' : ''}`, ans(1)], [`X  False${h && !q[1] ? ' ✔' : ''}`, ans(0)]]); sfx('voice2', .4, .7); }
function dgMath(p) { const q = dgMathQ(INTR.dp), h = p.help > 0 && p.help--; if (h) q.opts = dgShuf([q.a, pick(q.opts.filter(v => v !== q.a))]); const lim = Math.max(9, 15 - INTR.dp * .15) * (h ? 2 : 1), t0 = NOW, face = IMG.f_Master;
  const opts = q.opts.map(v => [String(v), () => { closeDlg(); const slow = NOW - t0 > lim; if (v === q.a && !slow) { p.got++; sfx('accept', .5); if (p.got >= p.need) { toast("Altar: 「Quick with numbers. Pass.」"); dgOpen(p); } else { toast(`Correct! (${p.got}/${p.need})`); later(.4, () => dgMath(p)); } }
    else { p.got = 0; p.cd = NOW + 4; toast(slow ? `Too slow! You must answer within ${Math.round(lim)}s (answer ${q.a})` : `Wrong! ${q.q} = ${q.a}`); dgWrong(p, .1); } }]);
  showDlg({ x: P.x, y: P.y, free: true }, `Math Altar (${p.got + 1}/${p.need}) · within ${Math.round(lim)}s!`, face, `${q.q} = ?`, opts); sfx('voice2', .4, .9); }
// 힌트 (C 키): 층마다 3번 무료, 그 뒤로는 유적 조각 1개
function dgHint() { const r = INTR; if (!r || !r.dg) return; const ptx = Math.floor(P.x / TS) - IOX, pty = Math.floor(P.y / TS), p = r.puz.find(q => !q.done && ptx >= q.r.x && ptx < q.r.x + q.r.w && pty >= q.r.y && pty < q.r.y + q.r.h);
  if (!p) { toast("No puzzle to hint (press C inside a puzzle room)"); return; } if (r.hints <= 0) { if (bag('relic') < 1) { toast("Free hints used up · you can get a hint for 1 ruin shard"); sfx('cancel', .3); return; } bagTake('relic', 1); toast("Used 1 ruin shard for a hint"); } else r.hints--;
  sfx('magic', .4, 1.4); const mark = (o, t, c = '#9ff0b8') => { if (!o) return; num((o.tx + .5) * TS, o.ty * TS - 4, t, c, true); burst('spark', (o.tx + .5) * TS, o.ty * TS + 4, 6, { up0: 30, up1: 80 }); }; const say = t => showDlg({ x: P.x, y: P.y, free: true }, "💡 Whisper of the Ruins", IMG.f_OldMan3, t, [["Thanks", closeDlg]]);
  if (p.t === 'quiz' || p.t === 'ox' || p.t === 'math') { p.help = (p.help || 0) + 1; say(p.t === 'quiz' ? "Two wrong choices will be removed in the next question." : p.t === 'ox' ? "The answer to the next problem gets a ✔ mark." : "Two wrong choices will be removed in the next problem, and you get more time."); }
  else if (p.t === 'simon') { if (p.st !== 'input' || !p.seq) { say("Touch the pedestal first to wake the orbs. Memorize the order they light up, then touch them in the same order."); return; } p.seq.forEach((c, i) => later(i * .6, () => mark(p.orbs[c], i + 1 + "#"))); say(`I'll show the order again (you got up to #${p.idx}). Touch them in number order.`); }
  else if (p.t === 'lights') { const n = p.n, N = n * n; let sol = null; for (let m = 0; m < (1 << N) && !sol; m++) { const on = p.on.slice(); for (let c = 0; c < N; c++) if (m >> c & 1) { const x = c % n, y = Math.floor(c / n); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = x + a, j = y + b; if (i >= 0 && j >= 0 && i < n && j < n) on[j * n + i] ^= 1; } } if (on.every(v => v)) sol = m; }
    if (sol != null) { const cs = []; for (let c = 0; c < N; c++) if (sol >> c & 1) cs.push(c); cs.forEach((c, i) => later(i * .25, () => mark(p.orbs[c], "Here"))); say(`Touch each of the ${cs.length} marked orbs once to light them all. Order doesn't matter.`); } }
  else if (p.t === 'plates') { p.T += 5; for (const q of p.pl) if (!q.on) num((IOX + q.x + .5) * TS, q.y * TS, "Step", '#ffe08a', true); say(`Unpressed plates are marked. The time limit was extended by 5s (${Math.round(p.T)}s).`); }
  else if (p.t === 'code') { const i = p.cur.findIndex((c, j) => c !== p.ans[j]); if (i >= 0) { mark(p.orbs[i], DGC[p.ans[i]], DGCC[p.ans[i]]); say(`Flame #${i + 1} is 「${DGC[p.ans[i]]}」. Words and colors: lava/strawberry=red, sea/sky=blue, snow/cloud=white, sunset/tangerine=orange.`); } }
  else if (p.t === 'pairs') { const k = p.open.findIndex((v, i) => !v && !p.sel.includes(i)); if (k >= 0) { const j = p.col.findIndex((c, i) => i !== k && !p.open[i] && c === p.col[k]); for (const q of [k, j]) if (q >= 0) { dgSet(p.orbs[q], DGO[p.col[q]]); mark(p.orbs[q], "Pair"); } later(1.6, () => { for (const q of [k, j]) if (q >= 0 && !p.open[q] && !p.sel.includes(q)) dgSet(p.orbs[q], 'dg_o0'); }); say("I'll briefly show you one pair."); } }
  else if (p.t === 'push') { const st = p.crates.map(o => [o.cx, o.cy]), goals = p.goals.map(g => g.x + ',' + g.y), A = p.area, key = c => c.map(a => a.join(',')).sort().join('|'), okc = (x, y, c) => x >= A[0] && y >= A[1] && x <= A[2] && y <= A[3] && !r.grid[y * r.W + x] || c.some(a => a[0] === x && a[1] === y) && false;
    const free2 = (x, y, c) => x >= A[0] && y >= A[1] && x <= A[2] && y <= A[3] && !c.some(a => a[0] === x && a[1] === y) && (!r.grid[y * r.W + x] || p.crates.some(o => o.cx === x && o.cy === y));
    const q = [[st, null]], seen = new Set([key(st)]); let found = null; for (let qi = 0; qi < q.length && qi < 20000 && !found; qi++) { const [c, first] = q[qi]; if (c.every(a => goals.includes(a.join(',')))) { found = first; break; }
      c.forEach(([x, y], i) => { for (const [d0, d1] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!free2(x + d0, y + d1, c) || !free2(x - d0, y - d1, c)) continue; const nc = c.map(a => a.slice()); nc[i] = [x + d0, y + d1]; const k2 = key(nc); if (seen.has(k2)) continue; seen.add(k2); q.push([nc, first || [i, d0, d1]]); } }); }
    if (found) { const [i, d0, d1] = found; mark(p.crates[i], ['→', '←', '↓', '↑'][[[1, 0], [-1, 0], [0, 1], [0, -1]].findIndex(([a, b]) => a === d0 && b === d1)]); say("Push the marked box in the arrow direction. If stuck, use the pedestal at the top to reset."); }
    else say("The boxes seem stuck. Reset them with the pedestal at the top (F) and try again."); }
  else if (p.t === 'slay') { for (const sp of p.sps) if (!sp.killed && sp.mob && !sp.mob.dead) num(sp.mob.x, sp.mob.y - 30, "Here!", '#ff7a6a', true); say(`Marked the ${p.sps.filter(x => !x.killed).length} remaining monsters.`); } }
function dgFlash(o, c) { if (!o) return; dgSet(o, DGO[c]); sfx('magic', .35, [.8, 1, 1.2, 1.45][c]); burst('spark', (o.tx + .5) * TS, o.ty * TS + 4, 4, { up0: 30, up1: 70 }); later(.45, () => { if (o.key !== 'dg_o0') dgSet(o, 'dg_o0'); }); }
function dgQuiz(p) { const q = dgPickQ(INTR.dp), h = p.help > 0 && p.help--, ans = dgShuf(h ? [q[2], pick(q.slice(3))] : q.slice(2)), face = IMG.f_SkeletonDemon || IMG.f_Skeleton;
  const opts = ans.map(a => [a, () => { closeDlg(); if (a === q[2]) { p.got++; sfx('accept', .5); burst('spark', P.x, P.y - 16, 8, { up0: 40, up1: 100 });
      if (p.got >= p.need) { toast("Statue: 「…Wise one, pass.」"); dgOpen(p); } else { toast(`Correct! The statue asks again (${p.got}/${p.need})`); later(.5, () => dgQuiz(p)); } }
    else { p.got = 0; p.cd = NOW + 4; toast(`Wrong! The answer is 「${q[2]}」 · the statue is angry`); dgWrong(p, .12); } }]);
  showDlg({ x: P.x, y: P.y, free: true }, `Guardian Statue's Question${p.need > 1 ? ` (${p.got + 1}/${p.need})` : ''}`, face, q[1], opts); sfx('voice2', .4, .6); }
// 매 프레임: 발판·가시
function dgUpd() { const r = INTR; if (!r || !r.dg) return; const ptx = Math.floor(P.x / TS) - IOX, pty = Math.floor((P.y - 2) / TS);
  if (r.arena && !r.bossDead) { const a = r.arena, inA = ptx > a.x && ptx < a.x + a.w - 1 && pty > a.y && pty < a.y + a.h - 1, s = r.boss, dead = s.mob ? s.mob.dead : s.respawn > NOW;
    if (inA && !r.locked && !dead) { r.locked = true; for (const o of r.arenaGates) { if (!r.objs.includes(o)) r.objs.push(o); r.grid[o.ty * r.W + (o.tx - IOX)] = 1; fx('smoke', (o.tx + .5) * TS, (o.ty + .7) * TS, { scale: .8, add: false }); }
      banner0("⚠ Guardian's Room", `${MT.Boss.n} awakened! Defeat it to open the door and stairs`); sfx('alert', .6); later(.2, () => sfx('impact', .5, .4)); shake(6); }
    if (dead && (r.locked || s.mob)) { r.bossDead = true; for (const o of r.arenaGates) { const i = r.objs.indexOf(o); if (i >= 0) r.objs.splice(i, 1); r.grid[o.ty * r.W + (o.tx - IOX)] = 0; fx('smoke', (o.tx + .5) * TS, (o.ty + .7) * TS, { scale: .9, add: false }); }
      const [hx, hy] = r.holeAt, o = mkObj('dgate', IOX + hx, hy, { hole: 1 }); o.forced = false; r.objs.push(o); r.hole = o; for (let y = hy + 1; y < hy + 3; y++) for (let x = hx; x < hx + 3; x++) r.grid[y * r.W + x] = 1;
      shake(8); sfx('boom', .6, .6); later(.4, () => sfx('levelup', .6)); for (let i = 0; i < 8; i++) later(i * .1, () => fx('pillar', (IOX + hx + 1.5) * TS + rnd(-30, 30), (hy + 2) * TS + rnd(-16, 16), { add: false })); fx('explosion', (IOX + hx + 1.5) * TS, (hy + 2) * TS, { add: false });
      banner0("Guardian defeated!", "The seal broke and stairs leading down appeared"); } }
  for (const p of r.puz) { if (p.t !== 'slay' || p.done) continue; let nk = 0; for (const s of p.sps) { if (!s.killed && s.mob && s.mob.dead) { s.killed = true; nk++; } if (s.killed) s.respawn = 9e9; }
    if (nk) { const left = p.sps.filter(s => !s.killed).length; num(P.x, P.y - 34, left ? `Enemies left ${left}` : "Room cleared!", '#ffe08a'); if (!left) { dgSet(p.ped, 'dg_ped1'); later(.5, () => dgOpen(p)); } }
    if (!p.told && p.sps.some(s => s.mob && !s.mob.dead)) { p.told = true; toast(`Sealed room! Defeat all ${p.sps.length} monsters to open the door`); sfx('alert', .4); } }
  for (const p of r.plates) { if (p.done) continue; let changed = false;
    for (const q of p.pl) if (!q.on && q.x === ptx && q.y === pty && !P.dead) { q.on = 1; dgSet(q.o, 'dg_pl1'); sfx('impact', .3, 1.4); changed = true; if (!p.t0) { p.t0 = NOW; p.last = -1; toast(`Plate pressed! Step on all ${p.pl.length} plates within ${Math.round(p.T)}s`); } }
    if (p.t0) { const left = Math.ceil(p.T - (NOW - p.t0)); if (left !== p.last && left >= 0) { p.last = left; num(P.x, P.y - 34, `⏱ ${left}`, left <= 3 ? '#ff7a6a' : '#ffe08a'); if (left <= 3) sfx('move', .2, 1.6); }
      if (p.pl.every(q => q.on)) { p.t0 = 0; dgOpen(p); } else if (NOW - p.t0 > p.T) { p.t0 = 0; for (const q of p.pl) { q.on = 0; dgSet(q.o, 'dg_pl0'); } toast("Time's up! The plates popped back up"); sfx('cancel', .5); } }
    if (changed && p.pl.every(q => q.on)) { p.t0 = 0; dgOpen(p); } }
  for (const s of r.spikes) { const up = ((NOW + s.ph) % 3) < 1.3; if (up !== s.up) { s.up = up; dgSet(s.o, up ? 'dg_sp1' : 'dg_sp0'); if (up && Math.hypot((IOX + s.x + .5) * TS - P.x, (s.y + .5) * TS - P.y) < 120) sfx('slash', .15, 1.6); }
    if (up && s.x === ptx && s.y === pty && !P.dead && NOW > (r.spT || 0)) { r.spT = NOW + .9; hurtEnv(.07 + r.dp * .003); num(P.x, P.y - 24, "Spikes!", '#ff7a6a'); } } }
// ───── 기존 흐름에 끼우기 ─────
{ const _eb = enterBuilding; enterBuilding = function (b) { if (b && bk(b) === 'dgate') { dgGateMenu(); return; } return _eb(b); };
  const _ec = enterCave; enterCave = function (b, dp, up) { if (b && bk(b) === 'dgate') { dgEnter(dp || 1, up); return; } return _ec(b, dp, up); };
  const _cd = caveDown; caveDown = function () { const r = INTR; if (r && r.dg) { if (r.boss && !r.bossDead) { toast("The guardian blocks the stairs! Defeat it first"); sfx('cancel', .4); return; }
      if (r.dp > (P.st.dgclr || 0)) { P.st.dgclr = r.dp; const n = 2 + Math.floor(r.dp / 5), g0 = Math.round((150 + r.dp * 60) * goldM()); bagAdd('relic', n); P.gold += g0; gainExp(200 + r.dp * 80);
        const bw = DGBOSSW[r.dp]; if (bw) { bagAdd(bw, 1); later(4.5, () => { banner0(`Legendary weapon: ${IT[bw].n}`, `Reward for first defeating the B${r.dp} guardian`); sfx('bonus', .6); }); window.__logA && window.__logA('cave', `Ruins floor ${r.dp} reward weapon ${IT[bw].n}`); }
        const dp0 = r.dp; later(2.2, () => { banner0(`First clear of B${dp0}!`, `${n} ruin shards · ${g0}G${dp0 % 5 === 0 ? ` · B${dp0 + 1} camp unlocked` : ''}`); sfx('levelup', .6); }); toast(`First clear of B${r.dp}! ${n} ruin shards · ${g0}G`); window.__logA && window.__logA('cave', `First clear of Ancient Ruins B${r.dp}`); }
      sfx('impact', .4, .5); shake(2); dgEnter(r.dp + 1); return; } return _cd(); };
  const _cu = caveUp; caveUp = function () { if (INTR && INTR.dg) { exitBuilding(); return; } return _cu(); };
  const _uc = updCave; updCave = function () { _uc(); if (INTR && INTR.dg) dgUpd(); };
  const _ni = nearestInteract; nearestInteract = function () { const n = _ni(); if (!INTR || !INTR.dg || (n && (n.exit || n.hole || n.chest || n.gd || n.player))) return n; let best = null, bd = 21;
    for (const it of INTR.dgi) { const d = Math.hypot(it.ix - P.x, it.iy - P.y); if (d < bd) { bd = d; best = it; } } if (!best) return n;
    const p = best.p, K = best.k; best.pr = K === 'clue' ? "F  read sign (order of flames)" : p.done ? "Already solved" : K === 'quiz' ? `F  Guardian statue's question (${p.need} in a row)` : K === 'ox' ? `F  O/X tablet (${p.need} in a row)` : K === 'math' ? `F  Math altar (${p.need} in a row · timed)` :
      K === 'simonst' ? "F  touch pedestal (remember the order the orbs light up)" : K === 'simon' ? "F  touch orb (in order)" : K === 'lights' ? "F  touch orb (toggles itself and its neighbors · light all)" : K === 'code' ? "F  change flame color (follow the sign's clue)" :
      K === 'crate' ? "F  push box (onto all the plates)" : K === 'reset' ? "F  reset boxes" : K === 'slay' ? "F  inspect seal stone" : K === 'pairs' ? "F  flip orb (match same-color pairs)" : ''; if (!p.done && K !== 'clue') best.pr += `   ·   C  hint (${INTR.hints > 0 ? INTR.hints + " left" : "1 ruin shard"})`; return { dgo: best }; };
  const _ia = interact; interact = function () { if (INTR && INTR.dg && !placing && !P.sail && !P.sleep) { const n = nearestInteract(); if (n && n.dgo) { dgUse(n.dgo); return; } } return _ia(); }; }
function dgDark() { const r = INTR; if (!r || !r.dg) return; if (!window.__dgc) window.__dgc = document.createElement('canvas'); const nc = window.__dgc, W = Math.ceil(VWp) + 4, H = Math.ceil(VHp) + 4; if (nc.width !== W || nc.height !== H) { nc.width = W; nc.height = H; }
  const g = nc.getContext('2d'), vis = (x, y, rr) => !(x - cam.x < -rr || y - cam.y < -rr || x - cam.x > W + rr || y - cam.y > H + rr); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = `rgba(6,5,14,${Math.min(.86, .62 + r.dp * .008)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
  const hole = (x, y, rr) => { if (!vis(x, y, rr)) return; const gx = x - cam.x + 1, gy = y - cam.y + 1, gr = g.createRadialGradient(gx, gy, rr * .25, gx, gy, rr); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(gx, gy, rr, 0, 7); g.fill(); };
  const lamps = [], glows = [];
  for (const o of r.objs) { const k = o.key, x = (o.tx + o.w / 2) * TS; if (k === 'lantern') { const fl = 1 + Math.sin(NOW * 7 + o.tx * 1.7) * .05 + Math.sin(NOW * 13 + o.ty) * .03; lamps.push([x, (o.ty + .6) * TS, 78 * fl]); }
    else if (DGO.includes(k) || k === 'dg_ped1') glows.push([x, (o.ty + .4) * TS, 40, DGCC[Math.max(0, DGO.indexOf(k))]]); else if (o.hole) lamps.push([x, (o.ty + 2) * TS, 92]); else if (k === 'dg_gate') glows.push([x, (o.ty + .5) * TS, 26, '#7fe8ff']); }
  hole(P.x, P.y - 8, 112); for (const [, o] of others) hole(o.x, o.y - 8, 64); for (const L of lamps) hole(L[0], L[1], L[2]); for (const G of glows) hole(G[0], G[1], G[2] + 8); for (const c of r.chests) if (c.open <= NOW) hole(c.x, c.y - 8, 26); for (const m of mobs) if (m.boss && !m.dead) hole(m.x, m.y - 20, 70);
  ctx.drawImage(nc, -1, -1); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const glow = (x, y, rr, col, a) => { if (!vis(x, y, rr)) return; const gx = x - cam.x, gy = y - cam.y, gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, rr); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(gx, gy, rr, 0, 7); ctx.fill(); };
  for (const L of lamps) glow(L[0], L[1], L[2] * .7, '#ff9a3a', .16); for (const G of glows) glow(G[0], G[1], G[2], G[3], .22); ctx.restore(); ctx.globalAlpha = 1; }
// 가방: 같은 물건은 한 칸으로 (썩는 음식은 신선도가 비슷할 때만)
const canStackT = (k, a, b) => !IT[k] || !IT[k].life || Math.abs(a - b) < Math.max(3 * MIN, IT[k].life * .25);
function invMerge() { if (!Array.isArray(P.inv)) return; const out = []; for (const e of P.inv) { const d = IT[e.k]; if (d && !d.deg && !e.u) { const f = out.find(o => o.k === e.k && !o.u && canStackT(e.k, o.t, e.t)); if (f) { f.t = Math.round((f.t * f.n + e.t * e.n) / (f.n + e.n)); f.n += e.n; continue; } } out.push(e); }
  if (out.length !== P.inv.length) { P.inv = out; if (!$('invw').classList.contains('hidden')) openInv(true); } }
window.__dg = () => ({ XTS: XTREES, XT: XTREE, VXY: [VX, VY], dropLocal, GI, mr: mailRecv, mp: mailPend, st: started, openShop, IOX, I: INTR, dgEnter, dgUse, dgOpen, P, TOWN, nearestInteract });
// ───── 새 무기: 대장간 4종 + 유적 전용 9종 (에셋 무기 그림을 재질 색으로 다시 칠한 것) ─────
Object.assign(IT, {
  c_rapier2: { n: "Silver Rapier", ic: 'w/RapierSilver', wp: 'RapierSilver', pow: 1.75, crit: .14, d: "A light silver blade for thrusting · crit +14%" },
  c_lance3: { n: "Knight Order Spear", ic: 'w/LanceKnight', wp: 'LanceKnight', pow: 1.9, d: "A long, sturdy knight's spear" },
  c_club2: { n: "Spiked Mace", ic: 'w/ClubSpike', wp: 'ClubSpike', pow: 1.7, hfx: 'claw', d: "A red mace studded with spikes" },
  c_axe2: { n: "Furnace Axe", ic: 'w/AxeSun', wp: 'AxeSun', pow: 2.1, hfx: 'flam', d: "An axe forged from molten sunstone · throws sparks" },
  c_r1: { n: "Jade Ancient Sword", ic: 'w/SwordJade', wp: 'SwordJade', pow: 2.4, hfx: 'mspark', relic: 1, d: "Ancient ruins weapon · a kingdom's sword carved from jade" },
  c_r2: { n: "Sand King's Sai", ic: 'w/SaiSand', wp: 'SaiSand', pow: 2.3, crit: .22, relic: 1, d: "Ancient ruins weapon · crit +22%" },
  c_r3: { n: "Guardian's Spear", ic: 'w/LanceBronze', wp: 'LanceBronze', pow: 2.6, slow: 1, relic: 1, d: "Ancient ruins weapon · slows enemies hit" },
  c_r4: { n: "Staff of Sealing", ic: 'w/WandSeal', wp: 'WandSeal', pow: 2.5, hfx: 'spirit', relic: 1, d: "Ancient ruins weapon · blue souls burst out" },
  c_r5: { n: "Wraith Whip", ic: 'w/WhipGhost', wp: 'WhipGhost', pow: 2.7, crit: .1, hfx: 'spirit2', relic: 1, d: "Ancient ruins weapon · crit +10%" },
  c_r6: { n: "Abyssal Katana", ic: 'w/KatanaAbyss', wp: 'KatanaAbyss', pow: 2.9, crit: .15, hfx: 'spirit2', relic: 1, d: "Ancient ruins weapon · the B10 guardian's blade · crit +15%" },
  c_r7: { n: "Titan's Hammer", ic: 'w/HammerTitan', wp: 'HammerTitan', pow: 3.2, hfx: 'rockspike', relic: 1, d: "Ancient ruins weapon · the ground erupts" },
  c_r8: { n: "Sun Greatsword", ic: 'w/BigSwordSun', wp: 'BigSwordSun', pow: 3.5, crit: .1, hfx: 'explosion', relic: 1, d: "Ancient ruins weapon · legend of B20 · explodes" },
  c_r9: { n: "Ancient King's Sword", ic: 'w/SwordKing', wp: 'SwordKing', pow: 3.9, crit: .12, hfx: 'pillar', relic: 1, d: "Ancient ruins weapon · only for the first to clear B30 · the strongest sword" } });
const DGWPN = ['c_rapier2', 'c_lance3', 'c_club2', 'c_axe2', 'c_r1', 'c_r2', 'c_r3', 'c_r4', 'c_r5', 'c_r6', 'c_r7', 'c_r8', 'c_r9'];
for (const k of DGWPN) { const w = IT[k].wp; IMGS['w_' + w] = 'i/w_' + w; WNAMES.add(w); IMGS['ic_' + k] = IT[k].ic; Object.assign(IT[k], { life: 720 * MIN, rot: 1440 * MIN, deg: 1 }); GET[k] = IT[k].relic ? "Only from the Ancient Ruins (ruin shard exchange · first guardian kill · golden chest)" : "Craft at a smithy (furnace & anvil)"; }
for (const w of ['SwordFire', 'SwordIce', 'KatanaThunder', 'NinjakuShadow', 'BigSwordMithril']) WNAMES.add(w);
RECIPES.push(['c_rapier2', { ag: 5, fe: 2 }, 1], ['c_lance3', { fe: 6, ag: 1, w: 3 }, 1], ['c_club2', { fe: 5, s: 6 }, 1], ['c_axe2', { fe: 5, au: 2, sunst: 3 }, 1]);
const DGWSHOP = [['c_r1', 40], ['c_r2', 45], ['c_r3', 55], ['c_r4', 60], ['c_r5', 70], ['c_r6', 90], ['c_r7', 110], ['c_r8', 150]];
const DGBOSSW = { 5: 'c_r1', 10: 'c_r6', 15: 'c_r7', 20: 'c_r8', 25: 'c_r5', 30: 'c_r9' };
function dgWShop() { const opts = DGWSHOP.map(([k, c]) => [`${IT[k].n} (attack ×${IT[k].pow}) ← ${c} shards`, () => { if (bag('relic') < c) { toast(`Not enough ruin shards (${bag('relic')}/${c})`); sfx('cancel', .4); return; }
    bagTake('relic', c); bagAdd(k, 1); sfx('levelup', .5); burst('spark', P.x, P.y - 14, 14, { up0: 50, up1: 130 }); toast(`Got the ancient weapon 「${IT[k].n}」!`); window.__logA && window.__logA('craft', `${c} ruin shards → ${IT[k].n}`); save(); dgWShop(); }]);
  opts.push(["Back", dgShop]); showDlg({ x: P.x, y: P.y, free: true }, "Ancient Weapon Exchange", IMG.f_Master, `${bag('relic')} ruin shards · Ancient weapons can only be obtained in the ruins.
「Ancient King's Sword」 is only obtained by first clearing B30.`, opts); }
{ const _oc = openChest; openChest = function (c) { _oc(c); if (INTR && INTR.dg && c.tier >= 1 && Math.random() < (c.tier === 2 ? .08 : .03)) { const k = pick(['c_r1', 'c_r2', 'c_r3', 'c_r4', 'c_r5']); dropLocal(k, 1, c.x, c.y + 2); banner0("Ancient weapon found!", `The chest contained 「${IT[k].n}」`); sfx('levelup', .5); } }; }
// 마을 상점(박씨)에서도 아주 비싸게 무기 몇 가지
SHOPW.push(['c_club2', 1, 38000], ['c_rapier2', 1, 40000], ['c_lance3', 1, 45000], ['c_axe2', 1, 70000], ['c_fire', 1, 90000], ['c_ice', 1, 90000], ['c_thunder', 1, 150000], ['c_shadow', 1, 160000], ['c_mithril', 1, 220000], ['c_r1', 1, 500000], ['c_r2', 1, 600000]);
GET.c_r1 = GET.c_r2 = "Ancient Ruins (ruin shard exchange · first guardian kill · golden chest) · very expensive at the Hwanjang shop";
// ───── 땅에 떨어진 물건: 가방에 못 넣으면 끌려오지 않고, 서로 겹치지 않게 ─────
const bagFits = (k, t = Date.now()) => !IT[k] || isRes(k) || (!IT[k].deg && P.inv.some(e => e.k === k && !e.u && canStackT(k, e.t, t))) || P.inv.length < MAXSLOT;
function giSep(dt) { const n = GI.length; for (let i = 0; i < n; i++) { const a = GI[i]; if (a.z !== 0 || NOW - a.born < .6) continue;
    for (let j = i + 1; j < n; j++) { const b = GI[j]; if (b.z !== 0 || NOW - b.born < .6) continue; const dx = b.x - a.x, dy = (b.y - a.y) * 1.4, d = Math.hypot(dx, dy); if (d >= 11) continue;
      const ux = d > .01 ? dx / d : Math.cos(i + j), uy = d > .01 ? dy / d : Math.sin(i + j), push = Math.min(11 - d, 60 * dt) / 2;
      const ax = a.x - ux * push, ay = a.y - uy * push / 1.4, bx = b.x + ux * push, by = b.y + uy * push / 1.4;
      if (!blocked(ax, ay)) { a.x = ax; a.y = ay; } if (!blocked(bx, by)) { b.x = bx; b.y = by; } } } }
function gdSpot() { for (let r = 0; r < 7; r++) for (let k = 0; k < (r ? 8 : 1); k++) { const a = k / 8 * 6.28 + r * .7, x = P.x + Math.cos(a) * r * 10, y = P.y + 5 + Math.sin(a) * r * 7; let ok = !blocked(x, y);
    if (ok) for (const [, g] of GD) if (Math.abs(g.x - x) < 12 && Math.abs(g.y - y) < 9) { ok = false; break; } if (ok) return [x, y]; } return [P.x + rnd(-6, 6), P.y + rnd(2, 8)]; }
// ───── 크리스마스 트리: 마을 근처 빈 풀밭(공터)을 찾아서 세우고, 에셋 장식으로 꾸며요 ─────
IMGS.orn_r = 'it/GemRed'; IMGS.orn_y = 'it/GemYellow'; IMGS.orn_p = 'it/GemPurple'; IMGS.orn_g = 'it/GemGreen';
let xtreeOK = false;
function xtreeFree(cx, cy) { for (let y = cy - 5; y <= cy + 2; y++) for (let x = cx - 3; x <= cx + 3; x++) { if (vAt0(x, y) !== 0 || solidAt(x, y)) return false; const c = tAt(x, y), i = li(x, y); if (c.occ[i] || c.dec[i] >= 0) return false; }
  for (const o of TOWN) if (cx + 4 > o.tx && cx - 4 < o.tx + o.w && cy + 3 > o.ty && cy - 6 < o.ty + o.h) return false;
  for (const n of NPCS) if (n.act !== 'xtree' && Math.hypot(n.x / TS - cx, n.y / TS - cy) < 5) return false;
  for (const t of XTREES) if (t.ok && Math.hypot(t.x / TS - cx, t.y / TS - cy) < 25) return false; return true; }
function xtreeFind(ox, oy, R) { for (let r = 0; r <= R; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; if (xtreeFree(ox + dx, oy + dy)) return [ox + dx, oy + dy]; } return null; }
// 마을 트리 하나 + 마을 둘레 곳곳에 트리 (모두 같은 선물 목표를 함께 채워요). 위치는 지형으로 정해져서 모두에게 같아요
function xtreePlaceAll() { const at = xtreeFind(VX + 6, VY - 4, 30); if (at) { XTREE.x = (at[0] + .5) * TS; XTREE.y = (at[1] + 1) * TS; XTREE.ok = true; }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + .3, r = k % 2 ? 110 : 65, p = xtreeFind(Math.round(VX + Math.cos(a) * r), Math.round(VY + Math.sin(a) * r * .8), 22); if (!p) continue;
    const t = { id: 'xtree' + k, n: "Christmas Tree", ch: '', x: (p[0] + .5) * TS, y: (p[1] + 1) * TS, dir: 0, act: 'xtree', ok: true }; XTREES.push(t); } }
function drawXtree(T = XTREE) {
  const im = IMG.N, x = Math.round(T.x - 48 - cam.x), y = Math.round(T.y - 70 - cam.y), sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = .45; if (IMG.shadow) ctx.drawImage(IMG.shadow, x + 12, y + 62, 72, 14); ctx.globalAlpha = 1;
  if (im) ctx.drawImage(im, 0, 32, 64, 48, x, y, 96, 72); // 전나무 세 그루가 겹친 삼각형 → 큰 트리 모양
  const orn = [['orn_r', 48, 14], ['orn_y', 38, 24], ['orn_g', 58, 26], ['orn_r', 30, 36], ['orn_y', 66, 38], ['orn_g', 46, 40], ['orn_r', 20, 48], ['orn_y', 56, 50], ['orn_g', 76, 50], ['orn_r', 36, 54], ['orn_y', 14, 58], ['orn_r', 64, 58], ['orn_g', 84, 60]];
  for (const [k, ox, oy] of orn) { const o = IMG[k]; if (o) { ctx.globalAlpha = .8 + .2 * Math.sin(NOW * 3 + ox); ctx.drawImage(o, x + ox - 4, y + oy - 4, 8, 8); ctx.globalAlpha = 1; } }
  if (IMG.orn_y) ctx.drawImage(IMG.orn_y, x + 40, y - 12, 16, 16); // 꼭대기 별
  const g = IMG.ic_xgift; if (g) for (const [gx, gy] of [[22, 70], [38, 74], [58, 74], [74, 70]]) ctx.drawImage(g, x + gx - 8, y + gy - 12, 16, 16);
  ctx.imageSmoothingEnabled = sm; }

// ───── 첫 퀘스트용 슬라임 들판 (마을 둘레 16~30칸에 고르게) ─────
const SLIME_N = 24;
function slimeRing(c, x0, y0) {
  for (let k = 0; k < SLIME_N; k++) {
    const a = (k + hash2(k, 7, 301) * .5) / SLIME_N * Math.PI * 2, rr = 18 + (k % 3) * 4 + hash2(k, 3, 302) * 2;
    let tx = Math.round(VX + Math.cos(a) * rr), ty = Math.round(VY + Math.sin(a) * rr);
    if (tx < x0 || ty < y0 || tx >= x0 + CH || ty >= y0 + CH) continue; // 이 청크 것만
    if (Math.hypot(tx - ZONES.bandit.x, ty - ZONES.bandit.y) < 18 || Math.hypot(tx - ZONES.grave.x, ty - ZONES.grave.y) < 20 || Math.hypot(tx - ZONES.bamboo.x, ty - ZONES.bamboo.y) < 20 || Math.hypot(tx - ZONES.lake.x, ty - ZONES.lake.y) < 18) continue;
    let ok = false; // 막힌 자리면 근처 빈칸 찾기
    for (let t = 0; t < 9 && !ok; t++) { const nx = tx + (t % 3) - 1, ny = ty + Math.floor(t / 3) - 1; if (nx < x0 || ny < y0 || nx >= x0 + CH || ny >= y0 + CH) continue; const kk = (ny - y0) * CH + (nx - x0); if (!c.solid[kk] && !c.occ[kk] && !c.wm[kk]) { tx = nx; ty = ny; ok = true; } }
    if (!ok || campNear(tx, ty, 10)) continue;
    const px = tx * TS + 8, py = ty * TS + 8; if (c.spawns.some(s => Math.abs(s.x - px) < 40 && Math.abs(s.y - py) < 40)) continue;
    const dv = Math.hypot(tx - VX, ty - VY), type = hash2(tx, ty, 303) < .3 ? 'Slime2' : 'Slime';
    c.spawns.push({ type, x: px, y: py, lv: Math.max(1, 1 + Math.floor((dv - 16) / 6)), mob: null, respawn: 0, elite: false, starter: true });
  }
}

// ───── 지형 구조 다양화: 굽이 오솔길 + 랜드마크 7종 (전부 에셋 타일) ─────
Object.assign(OB, { lm_cliff_g: ['RL', 8, 0, 4, 3, 3, 0, 3], lm_cliff_o: ['RL', 8, 5, 4, 3, 3, 0, 3], lm_mesa_g: ['RL', 0, 0, 4, 3, 2, 0, 3], lm_mesa_o: ['RL', 0, 5, 4, 3, 2, 0, 3],
  lm_tower: ['AB', 14, 0, 3, 5, 1, 0, 2], lm_house: ['AB', 11, 3, 3, 3, 1, 0, 2], lm_pillar: ['AB', 2, 3, 1, 3, 1, 0, 0], lm_statue: ['AB', 9, 5, 2, 2, 1, 0, 1],
  lm_ruin: ['AB', 0, 0, 4, 3, 2, 0, 3], lm_ruin2: ['AB', 4, 0, 4, 3, 2, 0, 3], lm_graves: ['AB', 8, 0, 3, 3, 1, 0, 2], lm_well: ['DS', 0, 3, 2, 2, 1, 0, 1], lm_crystal: ['TW', 18, 4, 2, 2, 1, 0, 1] });
const LMN = { canyon: "Rocky Canyon", mesa: "Stone Pillar Plateau", circle: "Ancient Stone Altar", ruins: "Abandoned Village Site", grove: "Giant Tree Rest", tower: "Abandoned Watchtower", meadow: "Wildflower hill" };
const LMT = [['canyon', 'circle', 'ruins', 'grove', 'tower', 'meadow', 'mesa'], ['grove', 'ruins', 'circle', 'tower', 'grove'], ['meadow', 'grove', 'circle', 'meadow'], ['ruins', 'circle', 'ruins'], ['canyon', 'mesa', 'ruins', 'tower', 'mesa'], ['canyon', 'mesa', 'circle', 'tower'], null];
const LMR = { canyon: 14, mesa: 11, circle: 7, ruins: 10, grove: 10, tower: 7, meadow: 9 };
function siteCell(sx, sy) { const m = siteCell.m || (siteCell.m = new Map()), key = sx * 100003 + sy; if (m.has(key)) return m.get(key);
  let s = null; const S = 70;
  if (hash2(sx, sy, 701) < .5) { const x = (Math.floor((sx * S + 14 + hash2(sx, sy, 702) * (S - 28)) / 32) * 32) + 16, y = (Math.floor((sy * S + 14 + hash2(sx, sy, 703) * (S - 28)) / 32) * 32) + 16;
    const far = x < -30000 || inCore(x, y) || Math.hypot(x - VX, y - VY) < 75 || seaD(x, y) > -16 || isleAt(x, y) || fbm((x - OX) * .09 + 40, (y - OY) * .09, 21) > .3 || fbm(x * .03, y * .03, 88) > .28;
    let wet = 0; if (!far) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, px = x + Math.cos(a) * (k % 2 ? 10 : 15), py = y + Math.sin(a) * (k % 2 ? 10 : 15); if (fbm((px - OX) * .09 + 40, (py - OY) * .09, 21) > .42 || fbm(px * .03, py * .03, 88) > .37 || seaD(px, py) > -2) wet++; }
    if (!far && wet <= 1) { const L = LMT[biomeAt(x, y)]; if (L) { const t = L[Math.floor(hash2(sx * 7 + 3, sy * 13 + 1, 917) * L.length) % L.length]; s = { id: sx + '_' + sy, t, x, y, R: LMR[t], b: biomeAt(x, y), h: hash2(sx, sy, 705) }; } } }
  m.set(key, s); return s; }
function siteAt(x, y, pad = 0) { const S = 70, cx = Math.floor(x / S), cy = Math.floor(y / S);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const s = siteCell(cx + i, cy + j); if (s && Math.abs(x - s.x) <= s.R + pad && Math.abs(y - s.y) <= s.R + pad && (s.t === 'canyon' || Math.hypot(x - s.x, y - s.y) <= s.R + pad)) return s; }
  return null; }
// 땅 모양 (꼭짓점 단위: 0 풀 1 흙, -1 이면 원래대로)
function siteV(s, x, y) { const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy);
  switch (s.t) {
    case 'canyon': return Math.abs(dy) <= 2 ? 1 : 0;
    case 'circle': return d < 1.6 || Math.abs(d - 3.4) < .8 ? 1 : 0;
    case 'ruins': return fbm(x * .3, y * .3, 707) > .05 ? 1 : 0;
    case 'tower': return Math.abs(dx) <= 3 && Math.abs(dy) <= 3 ? 1 : 0;
    case 'mesa': return s.b === 4 && fbm(x * .2, y * .2, 708) > 0 ? 1 : 0;
    default: return 0; } }
function trailV(x, y) { if (x < -30000 || inCore(x, y) || Math.hypot(x - VX, y - VY) < 30) return false; const n = fbm(x * .017, y * .017, 711); return Math.abs(n) < .022 && fbm(x * .006, y * .006, 712) > -.15; }
// 물건 놓기
function siteChunk(c) { const x0 = c.cx * CH, y0 = c.cy * CH, S = 70, seen = new Set();
  for (let yy = y0 - 16; yy <= y0 + CH + 16; yy += 16) for (let xx = x0 - 16; xx <= x0 + CH + 16; xx += 16) { const s0 = siteCell(Math.floor(xx / S), Math.floor(yy / S)); if (s0 && !seen.has(s0.id)) { seen.add(s0.id); siteObjs(c, s0, x0, y0); } } }
function siteObjs(c, s, x0, y0) { if (s.x + s.R + 6 < x0 || s.x - s.R - 6 > x0 + CH || s.y + s.R + 6 < y0 || s.y - s.R - 6 > y0 + CH) return;
  const P_ = (k, tx, ty) => lmPlace(c, k, Math.round(tx), Math.round(ty)), fl = s.h < .5 ? 1 : -1, ch = (tx, ty, tier) => { if (tx < x0 || ty < y0 || tx >= x0 + CH || ty >= y0 + CH) return; const k = (ty - y0) * CH + (tx - x0); if (c.solid[k] || c.occ[k]) return; c.chests.push({ x: tx * TS + 8, y: ty * TS + 14, d: clamp(Math.round(Math.hypot(tx - VX, ty - VY) / 3), 12, 90), tier, open: 0, lm: 1 }); };
  if (s.t === 'canyon') { const k = s.b === 4 ? 'lm_cliff_o' : 'lm_cliff_g'; for (let u = -12; u < 12; u += 4) { P_(k, s.x + u, s.y - 6); P_(k, s.x + u, s.y + 3); } ch(s.x, s.y, s.h < .4 ? 1 : 0); }
  else if (s.t === 'mesa') { const ks = s.b === 5 ? ['sn_rock', 'rock_grey', 'rocks_grey', 'sn_rock', 'boulder', 'lm_crystal'] : ['rock_brown', 'rocks_brown', 'boulder', 'rock_brown', 'rocks_brown'], n = 5 + Math.floor(hash2(s.x, s.y, 708) * 4); /* 네모 벽 반복 대신 크기 다른 바위 무더기 */ for (let i = 0; i < n; i++) { const a = hash2(s.x + i, s.y, 707) * 6.283, r = 2 + hash2(s.x + i, s.y, 709) * 6; P_(ks[Math.floor(hash2(s.x, s.y + i, 706) * ks.length)], s.x + Math.cos(a) * r - 1, s.y + Math.sin(a) * r * .8 - 1); } }
  else if (s.t === 'circle') { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P_('lm_pillar', s.x + Math.cos(a) * 5.4, s.y + Math.sin(a) * 5.4 - 2); } P_(s.b === 5 || s.b === 4 ? 'lm_crystal' : 'lm_statue', s.x - 1, s.y - 1); }
  else if (s.t === 'ruins') { P_('lm_ruin', s.x - 7 * fl - 2, s.y - 6); P_('lm_ruin2', s.x + 3 * fl - 2, s.y - 7); P_('lm_house', s.x + 4 * fl - 1, s.y + 1); P_('lm_graves', s.x - 5 * fl - 1, s.y + 2); P_('lm_well', s.x - 1 * fl, s.y + 5); P_('stump', s.x + 7 * fl, s.y - 2); P_('rock_grey', s.x - 8 * fl, s.y - 1); ch(s.x, s.y - 1, s.h < .3 ? 1 : 0); }
  else if (s.t === 'grove') { const T = BTREE[s.b] ? BTREE[s.b][1] : ['big_round', 'big_light', 'big_light2']; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + s.h; P_(T[i % T.length], s.x + Math.cos(a) * 8 - 2, s.y + Math.sin(a) * 7.5 - 2); } P_('lm_statue', s.x - 1, s.y - 1); }
  else if (s.t === 'tower') { P_('lm_tower', s.x - 1, s.y - 4); P_('rocks_brown', s.x + 4 * fl - 1, s.y - 1); P_('stump', s.x - 5 * fl, s.y + 2); P_('stump2', s.x + 3 * fl, s.y + 4); ch(s.x + 2 * fl, s.y + 2, 1); }
  else if (s.t === 'meadow') { for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + s.h * 2; P_(s.b === 2 ? 'tree_pink' : 'tree_light', s.x + Math.cos(a) * 9 - 1, s.y + Math.sin(a) * 8 - 1); } } }
// 랜드마크용 놓기: 흙 위에도 놓을 수 있게 (물·다른 물건·막힌 칸만 피함)
function lmPlace(c, key, tx, ty) { const d = OB[key], w = d[3], h = d[4], x0 = c.cx * CH, y0 = c.cy * CH;
  if (tx < x0 || ty < y0 || tx + w > x0 + CH || ty + h > y0 + CH) return null;
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) { const i = (y - y0) * CH + (x - x0); if (c.occ[i] || c.wm[i] || c.solid[i]) return null; }
  const o = { key, d, tx, ty, w, h, y: (ty + h) * TS, nat: true, lm: 1 }; c.objs.push(o); markNat(c, o, 1); return o; }
const FLOWERS = [7, 8, 10, 12, 17];
function siteDecor(tx, ty) { const s = siteAt(tx, ty); if (!s || (s.t !== 'meadow' && s.t !== 'grove')) return -2; const h = hash2(tx, ty, 713); return h < (s.t === 'meadow' ? .28 : .14) ? FLOWERS[Math.floor(hash2(tx, ty, 714) * FLOWERS.length)] : -1; }
// 처음 찾으면 알림 + 경험치
setInterval(() => { if (!started || INTR || !P || !P.st) return; const s = siteAt(Math.floor(P.x / TS), Math.floor(P.y / TS)); if (!s) return; const L = P.st.lm || (P.st.lm = []); if (L.includes(s.id)) return; L.push(s.id); if (L.length > 300) L.shift();
  const e = 40 + Math.round(Math.hypot(s.x - VX, s.y - VY) / 4); gainExp(e); toast(`New place discovered! 「${LMN[s.t]}」 · EXP +${e}`); }, 800);
window.__dbgLM = () => ({ siteCell, siteAt, VX, VY, TS, openBM, bagAdd, useItem3, eqD, mer: () => MERN });

// ───── 암상인 전용 무기 · 물약 ─────
Object.assign(IT, {
  c_bm1: { n: "Viper Trident", ic: 'w/ForkVenom', wp: 'ForkVenom', pow: 2.7, psn: 1, hfx: 'claw', bm: 1, d: "Black market only · stabs spread poison for 3s of damage" },
  c_bm2: { n: "Blood Skull Club", ic: 'w/BoneBlood', wp: 'BoneBlood', pow: 2.8, ls: .06, hfx: 'spirit2', bm: 1, d: "Black market only · heals 6% of damage dealt" },
  c_bm3: { n: "Forbidden Grimoire", ic: 'w/BookAbyss', wp: 'BookAbyss', pow: 3.0, chain: .45, hfx: 'spirit', bm: 1, d: "Black market only · lightning chains to nearby enemies (45%)" },
  c_bm4: { n: "Midnight Sword", ic: 'w/SwordMidnight', wp: 'SwordMidnight', pow: 3.1, crit: .18, hfx: 'spirit2', bm: 1, d: "Black market only · crit +18%" },
  c_bm5: { n: "Storm Lance", ic: 'w/LanceStorm', wp: 'LanceStorm', pow: 3.2, chain: .35, slow: 1, hfx: 'thunder', bm: 1, d: "Black market only · chain lightning and slows enemies hit" },
  c_bm6: { n: "Golden Greed Hammer", ic: 'w/HammerGold', wp: 'HammerGold', pow: 3.4, ls: .03, hfx: 'explosion', bm: 1, d: "Black market only · explosive blow · heals 3% of damage" },
  p_iron: { n: "Iron Potion", ic: 'i/PotIron', use: "Drink", d: "Damage taken -30% for 3 min · black market only" },
  p_vamp: { n: "Lifesteal Potion", ic: 'i/PotVamp', use: "Drink", d: "Heal 8% of damage dealt for 3 min · black market only" },
  p_hawk: { n: "Hawk Eye Potion", ic: 'i/PotHawk', use: "Drink", d: "Crit +15% for 3 min · black market only" },
  p_wise: { n: "Wisdom Potion", ic: 'i/PotWise', use: "Drink", d: "EXP +50% for 10 min · black market only" },
  p_regen: { n: "Regen Potion", ic: 'i/PotRegen', use: "Drink", d: "Heal 2% HP every second for 2 min · black market only" },
  p_giant: { n: "Giant Potion", ic: 'i/PotGiant', use: "Drink", d: "Fully restores HP and mana + 5s invincibility · black market only" } });
const BMWPN = ['c_bm1', 'c_bm2', 'c_bm3', 'c_bm4', 'c_bm5', 'c_bm6'], BMPOT = { p_iron: 180, p_vamp: 180, p_hawk: 180, p_wise: 600, p_regen: 120, p_giant: 0 };
for (const k of BMWPN) { const w = IT[k].wp; IMGS['w_' + w] = 'i/w_' + w; WNAMES.add(w); IMGS['ic_' + k] = IT[k].ic; Object.assign(IT[k], { life: 720 * MIN, rot: 1440 * MIN, deg: 1 }); GET[k] = "Only sold by the black market"; USE[k] = "Weapon (equipped)"; }
for (const k in BMPOT) { IMGS['ic_' + k] = IT[k].ic; GET[k] = "Only sold by the black market"; USE[k] = "Drink"; }
const BMW = [['c_bm1', 1, { G: 180000, dcore: 2, gem: 4 }], ['c_bm2', 1, { G: 220000, dcore: 3, honey: 6 }], ['c_bm3', 1, { G: 300000, vcrystal: 8, gem: 6 }], ['c_bm4', 1, { G: 320000, dcore: 4, ag: 6 }], ['c_bm5', 1, { G: 380000, sunst: 8, frost: 8 }], ['c_bm6', 1, { G: 450000, au: 12, dcore: 5 }]];
const BMP = [['p_iron', 2, { G: 3000, frost: 1 }], ['p_vamp', 2, { G: 4000, honey: 2 }], ['p_hawk', 2, { G: 3500, sunst: 1 }], ['p_wise', 1, { G: 6000, vcrystal: 2 }], ['p_regen', 2, { G: 3000, herb: 3 }], ['p_giant', 1, { G: 5000, gem: 1 }]];
// 물약 마시기
{ const _u = useItem3; useItem3 = function (k) { if (!(k in BMPOT)) return _u(k); if (!bag(k)) return; bagTake(k, 1);
  if (k === 'p_giant') { P.hp = P.mhp; P.mp = P.mmp; P.ifr = NOW + 5; fx('pillar', P.x, P.y - 8, { scale: 1.2 }); } else P.buff[k] = NOW + BMPOT[k];
  fx('aura', P.x, P.y - 8, { follow: P, loop: 1 }); fx('boost', P.x, P.y - 8, { scale: 1.2 }); sfx('heal', .5, 1.2); toast(`${IT[k].n}! ${IT[k].d.split(' · ')[0]}`); save(); }; }
// 무기·물약 효과
{ const _h = hitFx3; let inChain = false; hitFx3 = function (m, d, crit) { _h(m, d, crit); if (inChain || !m) return; const w = eqD() || {};
  const heal = (w.ls || 0) + ((P.buff.p_vamp || 0) > NOW ? .08 : 0); if (heal && !P.dead) P.hp = Math.min(P.mhp, P.hp + d * heal);
  if (w.psn) for (let i = 1; i <= 3; i++) setTimeout(() => { if (!m.dead) { inChain = true; damageMob(m, d * .12, false); inChain = false; fx('claw', m.x, m.y - 8, { scale: .6 }); } }, i * 1000);
  if (w.chain) { let best = null, bd = 80; for (const o of mobs) { if (o === m || o.dead || o.wb) continue; const dd = Math.hypot(o.x - m.x, o.y - m.y); if (dd < bd) { bd = dd; best = o; } } if (best) { inChain = true; damageMob(best, d * w.chain, false); inChain = false; fx('thunder', best.x, best.y - 10, { fps: 20 }); } } }; }
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp) { return _hp((P.buff.p_iron || 0) > NOW ? d * .7 : d, pvp); }; }
{ const _ge = gainExp; gainExp = function (v) { return _ge((P.buff.p_wise || 0) > NOW ? v * 1.5 : v); }; }
setInterval(() => { if (started && !P.dead && (P.buff.p_regen || 0) > NOW) P.hp = Math.min(P.mhp, P.hp + P.mhp * .02); }, 1000);

// ───── 무기 내구도: 쓰면 닳아요 (적을 때릴 때마다 수명이 조금씩 줄어요) ─────
{ let lastW = 0; const wear = () => { if (!P.eq) return; const t = performance.now(); if (t - lastW < 150) return; lastW = t;
  const e = P.inv.find(x => x.u === P.eq); if (!e) return; const it = IT[e.k]; if (!it || !it.deg || !it.life) return;
  e.t -= (it.life + (it.rot || 0)) / 1500; };
  const _pd = playerDmg; playerDmg = function () { const r = _pd.apply(this, arguments); try { wear(); } catch (er) {} return r; }; }

// ───── 모바일 (터치 조작 · 화면 배치) ─────
function isTouch() { return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); }
const MOBL = isTouch(); if (MOBL) document.documentElement.classList.add('mob');
function mkey(code, key) { const o = { code, key, bubbles: true, cancelable: true }; dispatchEvent(new KeyboardEvent('keydown', o)); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', o)), 70); }
const MKEY = { i: ['KeyI', 'i'], m: ['KeyM', 'm'], b: ['KeyB', 'b'], t: ['KeyT', 't'], k: ['KeyK', 'k'], y: ['KeyY', 'y'], n: ['KeyN', 'n'], u: ['KeyU', 'u'], o: ['KeyO', 'o'], x: ['KeyX', 'x'], l: ['KeyL', 'l'], c: ['KeyC', 'c'],
  v: ['KeyV', 'v'], h: ['KeyH', 'h'], g: ['KeyG', 'g'], f: ['KeyF', 'f'], q: ['KeyQ', 'q'], e: ['KeyE', 'e'], r: ['KeyR', 'r'], j: ['KeyJ', 'j'], ' ': ['Space', ' '], '1': ['Digit1', '1'], '2': ['Digit2', '2'], esc: ['Escape', 'Escape'], enter: ['Enter', 'Enter'] };
function mpress(k) { if (/^e\d$/.test(k)) { mkey('Digit' + '34567890'[+k[1]], '34567890'[+k[1]]); return; } const c = MKEY[k]; if (c) mkey(c[0], c[1]); }
function mobInit() {
  document.body.appendChild($('mmenu'));
  { const C = $('chat'), L0 = $('log'); document.body.appendChild(C);
    const x = document.createElement('button'); x.type = 'button'; x.className = 'wx cx'; x.textContent = '✕'; x.setAttribute('aria-label', "Close chat log"); C.prepend(x);
    const open = () => { if (C.classList.contains('big')) return; C.classList.add('big'); L0.scrollTop = L0.scrollHeight; };
    window.__chatOpen = open;
    L0.addEventListener('click', () => { if (!C.classList.contains('big')) open(); });
    x.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); C.classList.remove('big'); if (chatting) $('cin').blur(); });
    $('jzone').addEventListener('pointerdown', () => { if (!chatting) C.classList.remove('big'); }, true); }
  const T = $('touch'), J = $('joy'), K = J.querySelector('i'), Z_ = $('jzone'); let jid = null, cx = 0, cy = 0;
  const jm = e => { let x = (e.clientX - cx) / 60, y = (e.clientY - cy) / 60; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; K.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
  const jend = e => { if (e && e.pointerId !== jid) return; jid = null; joy.on = false; joy.x = joy.y = 0; K.style.transform = ''; J.classList.remove('on'); };
  Z_.addEventListener('pointerdown', e => { if (jid !== null) return; e.preventDefault(); jid = e.pointerId; Z_.setPointerCapture(e.pointerId); cx = e.clientX; cy = e.clientY; J.style.left = (cx - 60) + 'px'; J.style.top = (cy - 60) + 'px'; J.style.bottom = 'auto'; J.classList.add('on'); joy.on = true; jm(e); });
  Z_.addEventListener('pointermove', e => { if (e.pointerId === jid) jm(e); }); Z_.addEventListener('pointerup', jend); Z_.addEventListener('pointercancel', jend);
  addEventListener('blur', () => jend()); document.addEventListener('visibilitychange', () => jend());
  // 행동 버튼: 누르는 즉시 (키보드와 똑같이 동작)
  document.querySelectorAll('#touch [data-c]').forEach(b => {
    const hold = b.dataset.c === 'j'; let rep = null;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const c = b.dataset.c;
      if (c === 'menu') { $('mmenu').classList.toggle('hidden'); return; }
      if (c === 'place') { if (placing) interact(); return; } if (c === 'cancel') { if (placing) { placing = null; toast("Cancel build"); } return; }
      mpress(c); b.classList.add('dn'); if (hold) { clearInterval(rep); rep = setInterval(() => mpress('j'), 260); } });
    const up = () => { b.classList.remove('dn'); clearInterval(rep); rep = null; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); b.addEventListener('contextmenu', e => e.preventDefault()); });
  // 채팅은 키보드가 떠야 하니 click 으로
  $('mchat').addEventListener('click', e => { e.preventDefault(); if (!started || chatting) return; window.__chatOpen && window.__chatOpen(); const L1 = $('log'); L1.scrollTop = L1.scrollHeight; mkey('Enter', 'Enter'); });
  // 메뉴 시트
  $('mmenu').querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); $('mmenu').classList.add('hidden'); if (b.dataset.m !== 'close') mpress(b.dataset.m); }));
  // 아래 스킬바도 터치로
  $('bar').addEventListener('pointerdown', e => { const s = e.target.closest('.sk'); if (!s) return; e.preventDefault(); const k = s.dataset.k; if (k === 'php') mpress('1'); else if (k === 'pmp') mpress('2'); else if (k === 'atk') mpress('j'); else if (k) mpress(k); });
  // 창마다 닫기 버튼
  for (const id of WINS) { const w = $(id); if (!w || w.querySelector('.wx')) continue; const x = document.createElement('button'); x.type = 'button'; x.className = 'wx'; x.textContent = '✕'; x.setAttribute('aria-label', "Close");
    x.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); w.classList.add('hidden'); }); const h2 = w.querySelector('h2'); (h2 || w).appendChild(x); }
  // 상황 따라 버튼 바꾸기 + 채팅창 위치
  const ch = $('chat'), lc = $('lcol'), fb = T.querySelector('[data-c="f"]'), pl = $('mplace'), hb = $('mhint'), LG = $('log');
  setInterval(() => { if (!started) return; T.classList.toggle('placing', !!placing); hb.classList.toggle('hidden', !(INTR && INTR.dg));
    const n = nearestInteract && !placing ? nearestInteract() : null; fb.classList.toggle('glow', !!n);
    if (ch.classList.contains('big')) { ch.style.top = '48px'; ch.style.bottom = 'auto'; LG.style.maxHeight = Math.max(80, innerHeight - (chatting ? 150 : 100)) + 'px'; }
    else { const r = lc.getBoundingClientRect(), top = Math.round(r.bottom + 4); ch.style.top = top + 'px'; ch.style.bottom = 'auto';
    const jt = innerHeight - 30 - 120 - 8, big = innerWidth >= 900 && innerHeight >= 600; LG.style.maxHeight = Math.max(24, Math.min(big ? 120 : 62, jt - top)) + 'px'; }
    T.classList.toggle('busy', !!(dlgOpen || anyWin())); }, 200);
  // 지도: 두 손가락으로 확대/축소
  { const c = $('wmapc'), pts = new Map(); let d0 = 0;
    const dist = () => { const a = [...pts.values()]; return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); };
    c.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) d0 = dist(); }, true);
    c.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size < 2) return; e.stopImmediatePropagation(); const d = dist(); if (d0 && Math.abs(Math.log(d / d0)) > .22) { const a = [...pts.values()]; c.dispatchEvent(new WheelEvent('wheel', { deltaY: d > d0 ? -1 : 1, clientX: (a[0][0] + a[1][0]) / 2, clientY: (a[0][1] + a[1][1]) / 2, cancelable: true })); d0 = d; } }, true);
    const pe = e => { pts.delete(e.pointerId); d0 = 0; }; c.addEventListener('pointerup', pe, true); c.addEventListener('pointercancel', pe, true); }
}
setInterval(() => document.body.classList.toggle('dlgon', !!dlgOpen), 150);
if (MOBL) {
  mobInit();
  // 시작 버튼 누르면 전체 화면 + 가로 고정(되는 기기만)
  const fs = () => { try { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {} };
  $('startBtn').addEventListener('click', fs, true);
  $('rotgo').addEventListener('click', () => { document.documentElement.classList.add('rotok'); fs(); });
  $('cin').setAttribute('enterkeyhint', 'send');
  document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
}

// ───── 함정: 직접 깔 수 있고(B 건설 → 함정), 대륙 곳곳에 저절로 숨어 있기도 해요 ─────
// 내 함정 = 몬스터·우리 땅에 쳐들어온 사람을 공격 · 남의 함정 = 그 부족 땅이나 침략 중에 나를 공격 · 자연 함정 = 모두를 공격
var TRAPK = {
  tr_spike: { n: "Spike Trap", w: 2, h: 2, r: 13, cd: 2.2, pd: .11, md: .16, d: "Spikes shoot up from the floor when stepped on (every 2s)" },
  tr_mine: { n: "Landmine", w: 2, h: 2, r: 12, cd: 25, pd: .32, md: .45, aoe: 38, fuse: .45, d: "Step on the dirt mound and boom after 0.5s! Blasts everything around · rearms after 25s" },
  tr_fire: { n: "Fire Trap", w: 2, h: 2, r: 15, cd: 3.2, pd: .045, md: .07, tick: 5, d: "Flames burst from the holes, burning for 1 second" },
  tr_ice: { n: "Ice Spikes", w: 2, h: 2, r: 13, cd: 3, pd: .08, md: .12, slow: 2.5, d: "Ice spikes shoot up and slow you a lot for 2.5s" },
  tr_bolt: { n: "Lightning Pillar", sx: 4, sy: 2, r: 30, cd: 4.2, pd: .16, md: .22, d: "Lightning strikes from the sky when someone gets close" },
  tr_arrow: { n: "Rising Spears", w: 2, h: 2, r: 13, cd: 2, pd: .12, md: .18, d: "Spears shoot up from the ground all at once" },
  tr_sand: { n: "Quicksand", sand: 1, w: 2, h: 2, r: 15, cd: .5, pd: .015, md: .02, slow: .8, d: "Fall in and you slow way down and get slowly sucked under" },
  tr_belt: { n: "Conveyor Belt", img: 'tr_beltimg', r: 9, cont: 1, d: "Pushes anything on it to the right · perfect for sending enemies into other traps" },
  tr_blade: { n: "Rising Saw", w: 2, h: 2, r: 14, cd: 1.2, pd: .08, md: .12, d: "A saw blade rises from the ground, slashing and knocking back" },
  tr_cannon: { n: "Rolling Boulder", r: 150, cd: 3.5, pd: .2, md: .3, shoot: 'cannon', d: "Rolls a huge boulder at approaching enemies" },
  tr_shuri: { n: "Shuriken Launcher", sx: 4, sy: 3, r: 70, cd: 2.2, pd: .06, md: .1, shoot: 'cross', d: "Throws shuriken in all directions when someone approaches" },
  tr_geyser: { n: "Geyser", sx: 0, sy: 2, r: 10, cd: 2.5, pd: .05, md: .08, d: "A water pillar bursts up and launches you far" },
  tr_thorn: { n: "Vine Hand", w: 2, h: 2, r: 13, cd: 3, pd: .035, md: .06, d: "A vine hand bursts from the ground, grabs you for 1s and keeps poisoning" },
  tr_smoke: { n: "Cursed Book", w: 2, h: 2, r: 14, cd: 6, pd: 0, md: 0, d: "Get close and the book opens, spraying ink so you can't see for 4s · monsters lose their way" },
  tr_pit: { n: "Collapsing Floor", w: 2, h: 2, r: 12, cd: 3, pd: .14, md: .2, d: "The floor caves in, you get hurt and spend over a second climbing out" },
  tr_plate: { n: "Pressure Plate", sx: 0, sy: 1, ux: 1, uy: 1, r: 8, cd: 1.5, pd: 0, md: 0, d: "Sets off all traps within 5 tiles at once · for chain traps" },
  tr_bear: { n: "Bear Trap", w: 2, h: 2, r: 11, cd: 6, pd: .1, md: .16, root: 2, d: "Snap! You can't move for 2 seconds" },
};
IMGS.tr_beltimg = 't/Belt';
for (const k of ['tr_belt', 'tr_blade', 'tr_cannon', 'tr_shuri', 'tr_geyser', 'tr_thorn', 'tr_smoke', 'tr_pit', 'tr_plate', 'tr_bear']) OB[k] = ['DG', 5, 1, 1, 1, 0, 0, 0];
for (const k in TRAPK) if (TRAPK[k].w === 2) OB[k] = ['DG', 5, 1, 2, 2, 0, 0, 0];
Object.assign(OB, { tr_spike: ['DG', 5, 1, 1, 1, 0, 0, 0], tr_mine: ['DG', 5, 1, 1, 1, 0, 0, 0], tr_fire: ['DG', 6, 2, 1, 1, 0, 0, 0], tr_ice: ['DG', 5, 2, 1, 1, 0, 0, 0], tr_bolt: ['DG', 4, 2, 1, 1, 0, 0, 0], tr_arrow: ['DG', 3, 3, 1, 1, 0, 0, 0], tr_sand: ['DG', 5, 1, 2, 2, 0, 0, 0] });
IMGS.tr_sand = 't/QuickSand'; IMGS.tr_bomb = 'it/Bomb';
// 함정은 만들 수 없고 상점(바가지 박씨)에서만 사요 → 산 개수는 B 건설의 「배치」로 깔아요
const TRAP_PRICE = { tr_plate: 400, tr_spike: 800, tr_pit: 900, tr_smoke: 1000, tr_belt: 1200, tr_mine: 1500, tr_thorn: 1800, tr_bear: 2000, tr_arrow: 2500, tr_sand: 2500, tr_ice: 3000, tr_fire: 3000, tr_blade: 4000, tr_cannon: 5000, tr_bolt: 6000 };
for (const k in TRAP_PRICE) BUILD.push({ k, n: TRAPK[k].n, w: 0, s: 0, f: 'trap', lv: 0, trap: 1, d: TRAPK[k].d });

const TRAP_MAX = 24;
{ const _cp = canPlace; canPlace = function (k, tx, ty) { if (TRAPK[k] && !P.tribe) return "You can place traps after founding a tribe (first building)"; if (TRAPK[k] && P.builds.filter(b => TRAPK[b.k]).length >= TRAP_MAX) return `You can place up to ${TRAP_MAX} traps`; return _cp(k, tx, ty); }; }

// 그리기: 내 함정은 또렷하게, 남의 함정·지뢰는 거의 안 보이게 (발동하면 잠깐 드러남)
{ const _d = drawObj; drawObj = function (o, alpha = 1) { const T = TRAPK[o.key]; if (!T) return _d(o, alpha);
  const shown = o.trT > NOW, mine = o.mine && !o.nat, a = alpha * (mine || shown ? 1 : o.nat ? (o.key === 'tr_mine' ? .32 : .62) : (o.key === 'tr_sand' ? .7 : .26));
  drawTrap(o, T, a); }; }
// 함정 그림: Puny Dungeon(CC0) 함정 타일 + Ninja Adventure
IMGS.tr_puny = 't/Puny'; IMGS.tr_stspike = 't/StSpike'; IMGS.tr_stice = 't/StIce'; IMGS.tr_stfire = 't/StFire'; IMGS.tr_stbear = 't/StBear'; IMGS.tr_hz = 't/Hazards'; IMGS.tr_ripple = 't/Ripple'; FXD.boulder = [16, 16, 8]; IMGS.fx_boulder = 'fx/boulder';
let TG = ctx; // 지금 그리는 곳 (화면 또는 아이콘)
const PU = (cx, cy, X, Y, w = 16, h = 16, dx = 0, dy = 0) => { const im = IMG.tr_puny; if (im) TG.drawImage(im, 256 + cx * 16, cy, w, h, X + dx, Y + dy, w, h); };
const NOZ = (X, Y) => PU(0, 16, X, Y);
// 32칸 애니메이션: im, 프레임 수, 발동 진행(0~0.8초) → 프레임
const SPR = (im, f, X, Y, fw = 32, fh = 32, sy = 0, dy = 0) => { if (im) TG.drawImage(im, f * fw, sy, fw, fh, X, Y + dy, fw, fh); };
const AF = (on, el, n, idle = 0) => on ? Math.min(n - 1, Math.floor(el / .8 * n)) : idle;
const HZ = { book: [0, 19], hand: [1, 16], mound: [2, 15], spear: [3, 13], saw: [4, 11], fall: [5, 10] };
const HZD = (row, on, el, X, Y, idle = 0) => { const [r, n] = HZ[row]; SPR(IMG.tr_hz, AF(on, el, n, idle), X, Y, 32, 32, r * 32); };
function drawTrap(o, T, a, X, Y) { if (X === undefined) { X = Math.round(o.tx * TS - cam.x); Y = Math.round(o.ty * TS - cam.y); } const g = TG, k = o.key, on = o.trT > NOW, el = on ? Math.max(0, .8 - (o.trT - NOW)) : 0; g.globalAlpha = a;
  if (T.sand) { const im = IMG.tr_sand; if (im) g.drawImage(im, (Math.floor(NOW * 8 + (o.tx | 0)) % 8) * 32, 0, 32, 32, X, Y, 32, 32); }
  else if (k === 'tr_belt') { const im = IMG.tr_beltimg; if (im) g.drawImage(im, (Math.floor(NOW * 10) % 2) * 16, 0, 16, 16, X, Y, 16, 16); }
  else if (k === 'tr_spike') SPR(IMG.tr_stspike, AF(on, el, 14), X, Y);
  else if (k === 'tr_ice') SPR(IMG.tr_stice, AF(on, el, 14), X, Y);
  else if (k === 'tr_fire') SPR(IMG.tr_stfire, AF(on, el, 14), X, Y, 32, 41, 0, -9);
  else if (k === 'tr_bear') SPR(IMG.tr_stbear, on ? Math.min(3, 1 + Math.floor(el * 10)) : 0, X, Y);
  else if (k === 'tr_pit') HZD('fall', on, el, X, Y);
  else if (k === 'tr_blade') HZD('saw', on, el, X, Y);
  else if (k === 'tr_arrow') HZD('spear', on, el, X, Y);
  else if (k === 'tr_thorn') HZD('hand', on, el, X, Y);
  else if (k === 'tr_smoke') HZD('book', on, el, X, Y);
  else if (k === 'tr_mine') { if (o.fuse > NOW || o.rearm > NOW) HZD('mound', true, o.fuse > NOW ? .3 + (Math.floor(NOW * 14) % 2) * .05 : 0, X, Y); else HZD('mound', false, 0, X, Y, 2); }
  else if (k === 'tr_plate') { const im = IMG.DG; if (im) TG.drawImage(im, on ? 16 : 0, 16, 16, 16, X, Y + 1, 16, 15); }
  else if (k === 'tr_bolt') { const ry = 176; PU(on ? Math.min(9, 4 + Math.floor(el * 10)) : Math.floor(NOW * 4 + (o.tx | 0)) % 4, ry, X, Y); }
  else if (k === 'tr_shuri') { NOZ(X, Y); PU(Math.floor(NOW * (on ? 20 : 2)) % 3, 96, X, Y, 16, 16, 0, -5); }
  else if (k === 'tr_cannon') { if (!on) PU(Math.floor(NOW * 2) % 2 ? 0 : 1, 208, X, Y, 16, 16, 0, -2); }
  else if (k === 'tr_arrow') { sfx('slash2', .35, .8); apply(1, T.r + 2); }
  else if (k === 'tr_blade') { sfx('slash2', .3, 1.5); if (hitsMe && inR(P.x, P.y, T.r)) { trapHurtMe(t, T); const a = Math.atan2(P.y - y, P.x - x); for (let i = 0; i < 4; i++) later(i * .04, () => moveEnt(P, Math.cos(a) * 6, Math.sin(a) * 6)); } if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.passive && inR(m.x, m.y, T.r)) trapHurtMob(m, T); }
  else if (k === 'tr_bear') { sfx('impact2', .5, 1.6); shake(1.5); if (hitsMe && inR(P.x, P.y, T.r + 2)) { trapHurtMe(t, T); P.moveLock = NOW + T.root; trapHold("Caught in a bear trap! Mash keys to break free"); } if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.passive && inR(m.x, m.y, T.r + 2)) { trapHurtMob(m, T); m.slow = NOW + T.root; } }
  else if (k === 'tr_geyser') { const im = IMG.tr_ripple; if (im) { g.save(); g.beginPath(); g.ellipse(X + 8, Y + 9, 7, 5.5, 0, 0, 6.29); g.clip(); g.drawImage(im, (Math.floor(NOW * 6 + (o.tx | 0)) % 4) * 16, 0, 16, 16, X, Y, 16, 16); g.restore(); } }
  g.globalAlpha = 1; }
// 상점·건설 창 아이콘
function trapIcon(k) { const T = TRAPK[k], c = document.createElement('canvas'), w = (T.w || 1) * 16, h = (T.h || 1) * 16; c.width = c.height = Math.max(24, w, h); const icoOn = { tr_spike: .4, tr_ice: .4, tr_fire: .45, tr_arrow: .45, tr_blade: .4, tr_thorn: .35, tr_smoke: .45, tr_pit: .5 }[k]; /* 위로 솟는 부분(화살·수리검)까지 안 잘리게 아래쪽 맞춤 */ const g = c.getContext('2d'); g.imageSmoothingEnabled = false; const old = TG; TG = g; try { const X = (c.width - w) / 2, Y = c.height - h - (h < 24 ? 1 : 0); drawTrap({ key: k, tx: 0, ty: 0, trT: icoOn ? NOW + .8 - icoOn : 0 }, T, 1, X, Y); } finally { TG = old; } c.className = 'rico'; c.style.imageRendering = 'pixelated'; return c; }
{ const _pv = previewCanvas; previewCanvas = function (k) { return TRAPK[k] ? trapIcon(k) : _pv(k); }; }
{ const _cb = craftB; craftB = function (b) { if (TRAPK[b.k]) { toast("Traps can only be bought at the Rip-off Shop (Mr. Park)"); return; } return _cb(b); }; }
{ const _ob = openBuild; openBuild = function () { for (const b of BUILD) if (b.trap) b.hide = !kitN(b.k); _ob();
  for (const row of $('buildl').querySelectorAll('.row')) { const t = row.querySelector('div'); if (!t) continue; const nm = t.firstChild && t.firstChild.textContent; const tb = BUILD.find(b => b.trap && b.n === nm); if (!tb) continue; const btns = row.querySelectorAll('button'); if (btns.length > 1) btns[0].remove(); const sm = t.querySelector('small'); if (sm) sm.textContent = `Bought trap · ${tb.d}`; } }; }
// 바가지 상점에 함정 칸
{ const _os = openShop; openShop = function () { _os(); const box = $('shop'), fr = box.querySelector('.opts2'); const sub = document.createElement('b'); sub.className = 'sub'; sub.textContent = "Traps (place bought traps with 「Place」 in B Build · tribe required)"; box.insertBefore(sub, fr);
  for (const k in TRAP_PRICE) { const cost = TRAP_PRICE[k], row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = `${TRAPK[k].n}${kitN(k) ? ` (own ${kitN(k)})` : ''}`; const sm = document.createElement('small'); sm.textContent = TRAPK[k].d; t.appendChild(sm);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = cost.toLocaleString() + 'G';
    b.addEventListener('click', () => { if (P.gold < cost) { toast("Not enough gold. Mr. Park laughs at you."); sfx('cancel', .3); return; } P.gold -= cost; P.kit[k] = kitN(k) + 1; sfx('coin', .4); toast(`Bought ${TRAPK[k].n}! B Build → 「Place」 to set it`); save(); openShop(); });
    row.append(trapIcon(k), t, b); box.insertBefore(row, fr); } }; }
// 함정은 바닥이라 위에 선 사람보다 먼저 그려요 + 부족 크기(건물 수)에는 안 셈
{ const _mk = mkBuild; mkBuild = function (k, tx, ty) { const b = _mk(k, tx, ty); if (TRAPK[k]) b.y = ty * TS - 2; return b; }; }

// ── 자연 함정: 땅이 만들어질 때 같이 숨겨요 (마을에서 멀수록, 유적·협곡·망루 주변에 많이)
function trapPlace(c, key, tx, ty) { const T = TRAPK[key], w = T.w || 1, h = T.h || 1, x0 = c.cx * CH, y0 = c.cy * CH;
  if (tx < x0 || ty < y0 || tx + w > x0 + CH || ty + h > y0 + CH) return;
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) { const i = (y - y0) * CH + (x - x0); if (c.occ[i] || c.wm[i] || c.solid[i]) return; }
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) c.occ[(y - y0) * CH + (x - x0)] = 1;
  const o = { key, d: OB[key], tx, ty, w, h, y: ty * TS - 2, nat: true, trap: 1 }; c.objs.push(o); (c.traps || (c.traps = [])).push(o); }
function trapChunk(c) { const x0 = c.cx * CH, y0 = c.cy * CH, mx = x0 + CH / 2, my = y0 + CH / 2;
  if (x0 < -30000 || inCore(mx, my) || Math.hypot(mx - VX, my - VY) < 80 || seaD(mx, my) > -6) return;
  const pool = b => b === 4 ? ['tr_sand', 'tr_spike', 'tr_sand', 'tr_arrow', 'tr_mine', 'tr_pit', 'tr_cannon'] : b === 5 ? ['tr_ice', 'tr_spike', 'tr_ice', 'tr_mine', 'tr_pit', 'tr_bear'] : b === 3 ? ['tr_mine', 'tr_fire', 'tr_thorn', 'tr_thorn', 'tr_smoke', 'tr_bolt'] : b === 1 || b === 2 ? ['tr_thorn', 'tr_spike', 'tr_pit', 'tr_arrow', 'tr_bear', 'tr_smoke'] : ['tr_spike', 'tr_mine', 'tr_arrow', 'tr_fire', 'tr_bolt', 'tr_pit', 'tr_bear', 'tr_blade'];
  const far = Math.hypot(mx - VX, my - VY), chance = Math.min(.42, .14 + far / 3000);
  if (hash2(c.cx, c.cy, 941) < chance) { const n = 1 + Math.floor(hash2(c.cx, c.cy, 942) * 4), b = biomeAt(mx, my), L = pool(b), bx = x0 + 4 + Math.floor(hash2(c.cx, c.cy, 943) * (CH - 10)), by = y0 + 4 + Math.floor(hash2(c.cx, c.cy, 944) * (CH - 10));
    for (let i = 0; i < n; i++) trapPlace(c, L[Math.floor(hash2(c.cx + i, c.cy, 945) * L.length)], bx + Math.floor(hash2(c.cx, c.cy + i, 946) * 7) - 3, by + Math.floor(hash2(c.cx + i, c.cy + i, 947) * 7) - 3); }
  // 유적·협곡·망루 같은 장소 둘레에도 몇 개
  for (let yy = y0; yy < y0 + CH; yy += 16) for (let xx = x0; xx < x0 + CH; xx += 16) { const s = siteAt(xx, yy, 6); if (!s || !['ruins', 'canyon', 'tower', 'circle'].includes(s.t)) continue;
    for (let i = 0; i < 4; i++) { const a = hash2(s.x + i, s.y, 951) * Math.PI * 2, r = s.R + 1 + hash2(s.x, s.y + i, 952) * 3, k = ['tr_spike', 'tr_mine', 'tr_arrow', 'tr_spike'][i]; trapPlace(c, s.b === 4 && i === 3 ? 'tr_sand' : k, Math.round(s.x + Math.cos(a) * r), Math.round(s.y + Math.sin(a) * r)); } }
}
{ const _sc = siteChunk; siteChunk = function (c) { _sc(c); try { trapChunk(c); } catch (e) {} }; }

// ── 발동
const TRAPHIT = new Map(); // 같은 함정에 연속으로 맞지 않게 (대상별)
function trapList() { const out = []; if (INTR) return out;
  for (const b of P.builds) if (TRAPK[b.k]) out.push([b, 'me']);
  for (const [id, w] of WB) for (const b of w.list) if (TRAPK[b.k]) out.push([b, id, w]);
  const cx = Math.floor(P.x / TS / CH), cy = Math.floor(P.y / TS / CH);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = TCH.get(K2(cx + i, cy + j)); if (c && c.traps) for (const t of c.traps) if (!terrAt(t.tx, t.ty)) out.push([t, 'nat']); }
  return out; }
function trapCanHitMe(id, w) { if (P.dead || NOW < P.ifr || INTR) return false; if (id === 'nat') return !inSafe(P.x, P.y); if (id === 'me') return false;
  if (!RU('pvp', 1) || hasEv('peace') || PAL.has(id) || (w && w.tb && w.tb === P.tribe) || inSafe(P.x, P.y) || P.lv < 5) return false;
  const tt = terrAt(Math.floor(P.x / TS), Math.floor(P.y / TS)); return (w && w.tb && tt === w.tb) || (INV && w && INV.T.id === w.tb) || isBty(MYID); }
const trCtr = (t, T) => [(t.tx + (T.w || 1) / 2) * TS, (t.ty + (T.h || 1) / 2) * TS + 2];
function trapHurtMe(t, T, mult = 1) { const d = Math.round(P.mhp * T.pd * mult); if (d <= 0) return; hurtPlayer(d); if (T.slow) { P.trSlow = NOW + (T.sand ? .6 : T.slow); P.trSlowK = T.sand ? .35 : .45; } }
function trapHurtMob(m, T, mult = 1) { const cap = m.boss || m.wb ? .03 : 1, d = Math.max(6, Math.round(m.mhp * Math.min(cap, T.md * mult))); damageMob(m, d, false, m.x, m.y - 10); if (T.slow) m.slow = NOW + (T.sand ? .7 : T.slow); }
function trapFire(t, owner, w, T) { const [x, y] = trCtr(t, T), k = t.key; t.trT = NOW + .8;
  const hitsMe = trapCanHitMe(owner, w), hitMobs = owner === 'me' || owner === 'nat';
  const inR = (ex, ey, r) => Math.hypot(ex - x, ey - y) < r;
  const apply = (mult, r) => { if (hitsMe && inR(P.x, P.y, r)) trapHurtMe(t, T, mult); if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.passive && inR(m.x, m.y, r)) trapHurtMob(m, T, mult); };
  if (k === 'tr_spike') { sfx('slash2', .3, 1.3); apply(1, T.r + 2); }
  else if (k === 'tr_mine') { t.fuse = NOW + T.fuse; sfx('alert', .25, 1.8); later(T.fuse, () => { t.rearm = NOW + T.cd; fx('explosion', x, y - 8, { scale: 1.15 }); fx('smoke', x, y - 10, { add: false, alpha: .7, scale: 1.4 }); burst('spark', x, y - 6, 16, { up0: 60, up1: 160 }); sfx('boom', .45); if (Math.hypot(P.x - x, P.y - y) < 160) shake(5); apply(1, T.aoe); }); }
  else if (k === 'tr_fire') { sfx('fire', .35); for (let i = 0; i < T.tick; i++) later(i * .2, () => apply(1, T.r)); }
  else if (k === 'tr_ice') { sfx('magic', .35, 1.6); apply(1, T.r + 2); }
  else if (k === 'tr_bolt') { const tg = hitsMe && inR(P.x, P.y, T.r) ? P : hitMobs ? mobs.find(m => !m.dead && !m.t.passive && inR(m.x, m.y, T.r)) : null; const tx_ = tg ? tg.x : x, ty_ = tg ? tg.y : y; fx('thunder', tx_, ty_ - 14, { scale: 1.6, fps: 18 }); sfx('storm', .4, 1.4); shake(3);
    if (tg === P) trapHurtMe(t, T); else if (tg) trapHurtMob(tg, T); }
  else if (k === 'tr_geyser') { fx('pillar', x, y - 18, { scale: 1.1, fps: 16 }); fx('water', x, y - 6, { scale: .8 }); sfx('splash', .4); const fling = (e, isMe) => { const a = Math.atan2(e.y - y, e.x - x) || rnd(0, 6.28); for (let i = 0; i < 6; i++) later(i * .04, () => moveEnt(e, Math.cos(a) * 14, Math.sin(a) * 14)); if (isMe) { trapHurtMe(t, T); P.moveLock = NOW + .3; } else trapHurtMob(e, T); };
    if (hitsMe && inR(P.x, P.y, T.r + 2)) fling(P, true); if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.passive && inR(m.x, m.y, T.r + 2)) fling(m, false); }
  else if (k === 'tr_thorn') { sfx('slash', .3, .7); const tick = e => { for (let i = 1; i <= 3; i++) later(i * .7, () => { if (e === P) { if (!P.dead) { hurtPlayer(Math.max(1, Math.round(P.mhp * T.pd))); burst('grass', P.x, P.y - 6, 3, { up0: 20, up1: 50 }); } } else if (!e.dead) trapHurtMob(e, T); }); };
    if (hitsMe && inR(P.x, P.y, T.r + 2)) { P.moveLock = NOW + 1; trapHold("Grabbed by a vine hand! Mash keys to shake it off"); trapHurtMe(t, T); tick(P); } if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.passive && inR(m.x, m.y, T.r + 2)) { m.slow = NOW + 1.5; trapHurtMob(m, T); tick(m); } }
  else if (k === 'tr_smoke') { later(.35, () => { for (let i = 0; i < 5; i++) fx('smoke', x + rnd(-12, 12), y - 8 - rnd(0, 14), { add: false, alpha: .9, scale: rnd(1.1, 1.6) }); }); sfx('whoosh', .4, .7);
    if (hitsMe && inR(P.x, P.y, 26)) fogOn(4); if (hitMobs) for (const m of mobs) if (!m.dead && inR(m.x, m.y, 40)) { m.slow = NOW + 3; m.tgt = null; m.aggro = 0; } }
  else if (k === 'tr_pit') { later(.3, () => fx('smoke', x, y - 4, { add: false, alpha: .6, scale: 1 })); sfx('impact2', .45, .7); if (hitsMe && inR(P.x, P.y, T.r + 2)) { trapHurtMe(t, T); P.moveLock = NOW + 1.2; trapHold("The floor caved in! Mash keys to climb out"); } if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.fly && inR(m.x, m.y, T.r + 2)) { trapHurtMob(m, T); m.slow = NOW + 1.5; } }
  else if (k === 'tr_plate') { sfx('accept', .35, .8); let n = 0; for (const [u, ow, uw] of trapList()) { if (u === t || ow !== owner || TRAPK[u.key].cont || u.key === 'tr_plate') continue; const [ux, uy] = trCtr(u, TRAPK[u.key]); if (Math.hypot(ux - x, uy - y) > 80) continue; u.cd = 0; u.rearm = 0; u.fuse = 0; later(.08 * n++, () => { u.cd = NOW + TRAPK[u.key].cd; if (TRAPK[u.key].shoot) trapShoot(u, ow, uw, TRAPK[u.key], true); else trapFire(u, ow, uw, TRAPK[u.key]); }); } }
  else if (k === 'tr_sand') { if (hitsMe && inR(P.x, P.y, T.r)) trapHurtMe(t, T); if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.fly && inR(m.x, m.y, T.r)) trapHurtMob(m, T); }
}
function trapShoot(t, owner, w, T, force) { const [x, y] = trCtr(t, T), hitsMe = trapCanHitMe(owner, w), hitMobs = owner === 'me' || owner === 'nat';
  if (T.shoot === 'cross') { let near = force || (hitsMe && Math.hypot(P.x - x, P.y - y) < T.r) || (hitMobs && mobs.some(m => !m.dead && !m.t.passive && Math.hypot(m.x - x, m.y - y) < T.r && (owner === 'nat' || hostile(m))));
    if (!near) return; t.cd = NOW + T.cd; t.trT = NOW + .3; sfx('launch', .2, 1.3);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + (Math.floor(NOW / T.cd) % 2 ? Math.PI / 4 : 0); if (hitsMe) projs.push({ name: 'bigshu', x, y: y - 6, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, t: 0, life: .9, mult: 0, o: { spin: 14 }, remote: true, hit: new Set(), rot: a, enemy: true, dmg: P.mhp * T.pd, c: { remote: true } });
      else if (hitMobs) projs.push({ name: 'bigshu', x, y: y - 6, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, t: 0, life: .8, mult: .8 * (1 + myLv() * .06), o: { safe: true, spin: 14 }, remote: false, hit: new Set(), rot: a, enemy: false, c: PC }); else projs.push({ name: 'bigshu', x, y: y - 6, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, t: 0, life: .9, mult: 0, o: { spin: 14 }, remote: true, hit: new Set(), rot: a, enemy: false, c: { remote: true } }); } return; }
  const pn = T.shoot === 'cannon' ? 'boulder' : 'arrow', sp = T.shoot === 'cannon' ? .6 : 1;
  let tg = null, bd = T.r; if (hitsMe) { const d = Math.hypot(P.x - x, P.y - y); if (d < bd) { bd = d; tg = P; } }
  if (hitMobs) for (const m of mobs) { if (!hostile(m) && owner === 'me') continue; if (m.dead || m.t.passive) continue; const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; tg = m; } }
  if (!tg) return; t.cd = NOW + T.cd; t.trT = NOW + .3; const a = Math.atan2(tg.y - 7 - (y - 4), tg.x - x);
  if (tg === P) projs.push({ name: pn, x, y: y - 4, vx: Math.cos(a) * 170 * sp, vy: Math.sin(a) * 170 * sp, t: 0, life: 1.3, mult: 0, o: {}, remote: true, hit: new Set(), rot: a, enemy: true, dmg: P.mhp * T.pd, c: { remote: true } });
  else projs.push({ name: pn, x, y: y - 4, vx: Math.cos(a) * 230 * sp, vy: Math.sin(a) * 230 * sp, t: 0, life: 1.1, mult: (T.shoot === 'cannon' ? 2.4 : .9) * (1 + myLv() * .06), o: { safe: true }, remote: false, hit: new Set(), rot: a, enemy: false, c: PC });
  if (T.shoot === 'cannon') { fx('dust', x, y - 4, { scale: 1 }); sfx('impact2', .4, .6); shake(1.5); } else sfx('launch', .12, 1.6); }
setInterval(() => { if (!started || !P) return; let L; try { L = trapList(); } catch (e) { return; }
  for (const [t, owner, w] of L) { const T = TRAPK[t.key]; if (!T) continue; const [x, y] = trCtr(t, T); if (Math.abs(x - P.x) > 420 || Math.abs(y - P.y) > 320) continue;
    if (T.cont) { trapCont(t, owner, w, T, x, y); continue; }
    if (NOW < (t.cd || 0) || NOW < (t.rearm || 0) || NOW < (t.fuse || 0)) continue;
    if (T.shoot) { trapShoot(t, owner, w, T); continue; }
    const r = T.r, hitsMe = trapCanHitMe(owner, w), hitMobs = owner === 'me' || owner === 'nat';
    let go = hitsMe && Math.hypot(P.x - x, P.y - y) < r;
    if (!go && hitMobs) go = mobs.some(m => !m.dead && !m.t.passive && !(T.sand && m.t.fly) && Math.hypot(m.x - x, m.y - y) < r && (owner === 'nat' || hostile(m)));
    // 다른 사람이 밟은 것도 화면에선 보여요 (맞는 건 그 사람 화면에서 처리)
    if (!go) for (const [, o] of others) if (!o.dead && Math.hypot(o.x - x, o.y - y) < r && (owner === 'nat' || owner === 'me' || o.tb !== P.tribe)) { t.cd = NOW + T.cd; t.trT = NOW + .8; if (t.key === 'tr_mine') { t.fuse = NOW + T.fuse; later(T.fuse, () => { t.rearm = NOW + T.cd; fx('explosion', x, y - 8, { scale: 1.15 }); sfx('boom', .3); }); } else if (t.key === 'tr_bolt') fx('thunder', o.x, o.y - 14, { scale: 1.6 }); break; }
    if (!go) continue; t.cd = NOW + T.cd; trapFire(t, owner, w, T); } }, 80);
// 계속 움직이는 함정 (벨트·칼날)
function trapCont(t, owner, w, T, x, y) { const hitsMe = trapCanHitMe(owner, w) || (t.key === 'tr_belt' && (owner === 'me' || owner === 'nat' || (w && w.tb === P.tribe)) && !P.dead && !INTR), hitMobs = owner === 'me' || owner === 'nat';
  const inBox = e => Math.abs(e.x - x) < 9 && Math.abs(e.y - (y + 2)) < 9;
  if (t.key === 'tr_belt') { if (hitsMe && inBox(P) && !P.ride?.fly) moveEnt(P, 7, 0); for (const m of mobs) if (!m.dead && !m.t.fly && inBox(m)) moveEnt(m, 7, 0); return; }
  if (t.key === 'tr_blade') { if (NOW < (t.cd || 0)) return; let hit = false;
    if (hitsMe && Math.hypot(P.x - x, P.y - y) < T.r) { trapHurtMe(t, T); const a = Math.atan2(P.y - y, P.x - x); moveEnt(P, Math.cos(a) * 10, Math.sin(a) * 10); hit = true; }
    if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.passive && Math.hypot(m.x - x, m.y - y) < T.r && (owner === 'nat' || hostile(m))) { trapHurtMob(m, T); hit = true; }
    if (hit) { t.cd = NOW + T.cd; fx('cut', x, y - 6, { scale: .8 }); sfx('slash2', .25, 1.5); } } }
// 연막: 화면을 연기로 가려요
function fogOn(sec) { let d = $('trfog'); if (!d) { d = document.createElement('div'); d.id = 'trfog'; d.setAttribute('style', 'position:fixed;inset:0;pointer-events:none;z-index:9;opacity:0;transition:opacity .4s;background:url(assets/fx/fog.png) center/cover,radial-gradient(circle at 50% 50%,rgba(200,200,200,.35),rgba(120,120,130,.92));image-rendering:pixelated'); document.body.appendChild(d); }
  d.style.opacity = '1'; clearTimeout(fogOn.t); fogOn.t = setTimeout(() => { d.style.opacity = '0'; }, sec * 1000); toast("Smoke! You can't see"); }
// 묶이는 함정(곰덫·덩굴 손·무너지는 바닥)은 이동·공격 키를 연타하면 빨리 빠져나와요 (폰은 조이스틱·버튼 연타)
function trapHold(msg) { P.trapHold = true; toast(msg); }
window.addEventListener('keydown', e => { if (!P || !P.trapHold || e.repeat) return; if (!(NOW < P.moveLock)) { P.trapHold = false; return; }
  const k = (e.key || '').toLowerCase(); if (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'j'].includes(k)) return;
  P.moveLock -= .22; fx('dust', P.x, P.y - 2, { scale: .6 }); sfx('impact', .15, 1.8);
  if (P.moveLock <= NOW) { P.moveLock = 0; P.trapHold = false; toast("Escaped!"); sfx('jump', .3); } });
window.__dbgTrap = () => ({ now: () => NOW, hostile, trapList, TRAPK, trapChunk, mk: (k, tx, ty) => { const b = mkBuild(k, tx, ty); P.builds.push(b); rebuildSets(); return b; } });
try { for (const k in TRAPK) GROUNDK.add(k); } catch (e) {}

// ───── 떠돌이 기마단: 말 탄 떠돌이 부족이 대륙을 휘젓고 다녀요 ─────
// 빙빙 돌다가 들이받고, 창을 던지고, 금화를 훔쳐 달아나요 · 쫓아가서 잡으면 훔친 금화를 더 얹어 돌려받아요
MT.HR_Ninja = { n: "Wanderer Rider", s: 'hr', ch: 'NinjaRed', mount: 'horse', spd: 84, r: 7, h: 36, hpM: 2.6 };
MT.HR_Gray = { n: "Wanderer Lancer", s: 'hr', ch: 'NinjaGray', mount: 'horseb', spd: 92, r: 7, h: 36, hpM: 2.4, spear: 1 };
MT.HR_Cave = { n: "Wanderer Club Rider", s: 'hr', ch: 'Caveman', mount: 'donkey', spd: 74, r: 7, h: 34, hpM: 3.6 };
MT.HR_Chief = { n: "Wanderer Rider Chief", s: 'hr', ch: 'Samurai', mount: 'horseb', spd: 88, r: 8, h: 38, hpM: 6.5, spear: 1 };
var HRB = null, hrNext = 0, hrChk = 0;
const HR_SAY = ["Hyah!", "Neigh!", "Gimme gold!", "Ha ha ha!", "Out of the way!"];
function hrOk() { return started && !INTR && !INV && !raid && !P.dead && P.lv >= 3 && !hasEv('peace') && !inSafe(P.x, P.y); }
function hrSpawn() {
  const lv = Math.max(4, P.lv + 2), n = Math.min(6, 3 + Math.floor(P.lv / 20) + (nightK() > .5 ? 1 : 0)), a = rnd(0, 6.28), list = [], types = ['HR_Ninja', 'HR_Gray', 'HR_Cave'];
  for (let i = 0; i < n; i++) { let x = 0, y = 0, ok = false;
    for (let k = 0; k < 16 && !ok; k++) { const aa = a + rnd(-.45, .45), r = rnd(250, 320); x = P.x + Math.cos(aa) * r; y = P.y + Math.sin(aa) * r; ok = !blocked(x, y) && !blocked(x, y - 6) && !inSafe(x, y); }
    if (!ok) continue;
    const m = spawnMob({ type: i === 0 && n >= 4 ? 'HR_Chief' : types[i % 3], x, y, lv, mob: null, respawn: 9e9, raider: true });
    m.name = m.t.n; m.aggro = true; m.hr = { st: 'in', ang: rnd(0, 6.28), cw: Math.random() < .5 ? 1 : -1, act: NOW + rnd(2, 4), loot: 0, say: NOW + rnd(1, 4) }; list.push(m); }
  if (!list.length) { hrNext = NOW + 30; return; }
  HRB = { mobs: list, until: NOW + 110, n: list.length, killed: 0 };
  banner("Wanderer Riders!", "A mounted wanderer tribe is coming for your gold"); sfx('alert', .6); shake(2);
  log("🐎 Wanderer riders appeared! Chase down anyone who runs off with your gold", 'k'); }
function hrSay(m, t, c = '#ffd36b') { num(m.x, m.y - m.h - 8, t, c); }
// 말은 풀숲·나무 사이로 달려요 (건물·성벽·물만 막혀요)
function hrBlk(x, y) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); return BO.has(K2(tx, ty)) || WALLS.has(K2(tx, ty)) || isWaterT(tx, ty); }
function hrMove(m, dx, dy) { const ok = (x, y) => !hrBlk(x - 4, y) && !hrBlk(x + 4, y) && !hrBlk(x, y - 4); let mv = false; if (dx && ok(m.x + dx, m.y)) { m.x += dx; mv = true; } if (dy && ok(m.x, m.y + dy)) { m.y += dy; mv = true; } return mv; }
function hrFace(m, vx, vy) { m.svx = (m.svx || 0) * .85 + vx * .15; m.svy = (m.svy || 0) * .85 + vy * .15; const ax = Math.abs(m.svx), ay = Math.abs(m.svy), cur = m.dir | 0;
  const nd = cur === 2 || cur === 3 ? (ay > ax * 1.6 ? (m.svy < 0 ? 1 : 0) : (m.svx < 0 ? 2 : 3)) : (ax > ay * 1.6 ? (m.svx < 0 ? 2 : 3) : (m.svy < 0 ? 1 : 0));
  if (nd === cur) { m.dc = null; return; } if (m.dc !== nd) { m.dc = nd; m.dct = NOW; } else if (NOW - m.dct > .22) { m.dir = nd; m.dc = null; } } /* 방향이 휙휙 안 바뀌게 */
function hrGo(m, vx, vy, s, dt) { const h = m.hr, l = Math.hypot(vx, vy) || 1, mx = vx / l * s * dt, my = vy / l * s * dt;
  let ok = hrMove(m, mx, my); if (!ok) { ok = hrMove(m, -my * h.cw, mx * h.cw); if (!ok) h.cw *= -1; } /* 막히면 옆으로 비켜 달려요 */
  if (ok) { m.moving = true; m.walk = (m.walk || 0) + dt; hrFace(m, vx / l, vy / l); if (Math.random() < dt * 5) fx('smoke', m.x - vx / l * 6, m.y, { add: false, alpha: .35, scale: .5 }); } }
function hrStep(m, dt) { const h = m.hr, dx = P.x - m.x, dy = P.y - m.y, d = Math.hypot(dx, dy) || 1, sp0 = m.t.spd * (m.slow > NOW ? .45 : 1);
  m.sp.x = m.x; m.sp.y = m.y; if (NOW < m.stun) return;
  if (NOW > (h.chk || 0)) { if (h.px != null && Math.hypot(m.x - h.px, m.y - h.py) < 8 && h.st !== 'charge') { h.wa = rnd(0, 6.28); h.wt = NOW + .9; h.cw *= -1; } h.px = m.x; h.py = m.y; h.chk = NOW + 1; } /* 나무에 막혀 멈추면 잠깐 다른 길로 */
  if (NOW < (h.wt || 0)) { hrGo(m, Math.cos(h.wa), Math.sin(h.wa), sp0, dt); return; }
  if (h.st !== 'flee' && h.st !== 'leave' && (P.dead || inSafe(P.x, P.y) || INTR || NOW > HRB.until)) { h.st = 'leave'; if (Math.random() < .5) hrSay(m, "Next time!"); }
  if (h.st === 'leave' || h.st === 'flee') { hrGo(m, -dx, -dy, h.st === 'leave' ? sp0 * 1.1 : Math.min(sp0 * .78, 66), dt);
    if (h.st === 'flee' && NOW > h.say) { h.say = NOW + rnd(1.6, 2.6); hrSay(m, pick(["Mad yet?", "Nyah~", "Catch me!", "My gold now!"])); }
    if (h.st === 'leave' && !h.lt) h.lt = NOW + 12;
    if (d > (h.st === 'flee' ? 380 : 340) || (h.st === 'leave' && NOW > h.lt)) { const i = mobs.indexOf(m); if (i >= 0) mobs.splice(i, 1); m.sp.mob = null; m.gone = true; fx('smoke', m.x, m.y - 6, { add: false });
      if (h.loot) { toast(`The rider got away with ${h.loot}G…`); log(`💸 A wanderer rider vanished with ${h.loot}G`, 'k'); } }
    return; }
  if (NOW > h.say) { h.say = NOW + rnd(3, 6); if (d < 220) hrSay(m, pick(HR_SAY)); }
  if (h.st === 'in') { hrGo(m, dx, dy, sp0, dt); if (d < 140) h.st = 'ring'; return; }
  if (h.st === 'ring') { h.ang += h.cw * dt * .95; const R = 92 + (m.t.spear ? 30 : 0), tx = P.x + Math.cos(h.ang) * R, ty = P.y + Math.sin(h.ang) * R * .8;
    hrGo(m, tx - m.x, ty - m.y, sp0, dt);
    if (NOW > h.act && d < 200 && !P.dead) {
      if (m.t.spear && d < 170 && Math.random() < .6) { h.act = NOW + rnd(2.2, 4); const a = Math.atan2(dy, dx), dmg = (6 + m.lv * 4.2) * 1.25;
        projs.push({ name: 'arrow', x: m.x, y: m.y - 14, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, t: 0, life: 1.3, mult: 0, o: {}, remote: true, hit: new Set(), rot: a, enemy: true, dmg, c: { remote: true } }); sfx('launch', .25); hrSay(m, "Take this!"); }
      else { h.st = 'charge'; h.cx = dx / d; h.cy = dy / d; h.until = NOW + (d + 80) / (sp0 * 1.9); h.hit = false; hrSay(m, "Hyah!"); sfx('whoosh', .35); } }
    return; }
  if (h.st === 'charge') { hrGo(m, h.cx, h.cy, sp0 * 1.9, dt);
    if (!h.hit && !P.dead && d < m.r + 16) { h.hit = true; const dmg = (6 + m.lv * 4.2) * 1.8 * (m.t === MT.HR_Chief ? 1.5 : 1) * (1 + .25 * nightK());
      const got = hurtPlayer(dmg); fx('claw', P.x, P.y - 8, { fps: 20 }); shake(2.5); sfx('impact2', .45);
      for (let k = 0; k < 4; k++) moveEnt(P, h.cx * 4, h.cy * 4); /* 말에 치여 밀려나요 */
      const nf = HRB.mobs.some(o => o.hr && o.hr.st === 'flee');
      if (got !== 0 && !nf && P.gold > 30 && Math.random() < .5) { const s = Math.max(5, Math.min(Math.round(P.gold * .06), 60 + m.lv * 15)); P.gold -= s; h.loot = s; h.st = 'flee'; h.say = NOW + .6;
        num(P.x, P.y - 26, `-${s}G stolen!`, '#ffcf40', true); sfx('coin', .5); log(`💰 A wanderer rider stole ${s}G! Catch them to get it back with extra`, 'k'); return; } }
    if (NOW > h.until) { h.st = 'ring'; h.ang = Math.atan2(m.y - P.y, m.x - P.x); h.act = NOW + rnd(2.5, 5); } } }
{ const _u = updMobs; updMobs = function (dt) {
    if (HRB) for (const m of HRB.mobs) if (!m.dead && !m.gone) { m.atk = Math.max(m.atk || 0, NOW + .2); m.aggro = true; m.sp.x = m.x; m.sp.y = m.y; } /* 기본 몬스터 머리는 끄고 아래에서 직접 몰아요 */
    _u(dt);
    if (NOW > hrChk) { hrChk = NOW + 1; if (!hrNext) hrNext = NOW + rnd(45, 90);
      if (!HRB && NOW > hrNext) { if (hrOk()) hrSpawn(); else hrNext = NOW + 20; } }
    if (!HRB) return;
    for (const m of HRB.mobs) if (!m.dead && !m.gone && mobs.includes(m)) hrStep(m, dt);
    if (HRB.mobs.every(m => m.dead || m.gone || !mobs.includes(m))) {
      if (HRB.killed >= HRB.n) { const g = 150 + P.lv * 40; P.gold += g; gainExp(60 + P.lv * 12); banner("Riders Routed!", `You defeated the whole band · +${g}G`); sfx('bonus', .55); save(); }
      HRB = null; hrNext = NOW + rnd(150, 260) * (nightK() > .5 ? .6 : 1); } }; }
{ const _k = killMob; killMob = function (m) { _k(m); if (!m.hr) return; if (HRB && HRB.mobs.includes(m)) HRB.killed++;
    if (m.hr.loot) { const g = Math.round(m.hr.loot * 1.5); P.gold += g; num(m.x, m.y - m.h - 16, `+${g}G recovered!`, '#ffcf40', true); log(`💰 You got your gold back! (+${g}G)`, 'k'); m.hr.loot = 0; }
    if (Math.random() < .3) { const w = spawnMob({ type: 'A_' + m.t.mount, x: m.x, y: m.y, lv: Math.max(1, m.lv - 2), mob: null, respawn: 9e9 }); w.name = "Riderless " + AN[m.t.mount].n; toast(`A riderless ${AN[m.t.mount].n} was left behind · Try taming it?`); } }; }
{ const _dm = drawMob; drawMob = function (m) { if (m.t.s !== 'hr') return _dm(m);
    const al = m.dead ? Math.max(0, 1 - (NOW - m.deadAt) / .6) : 1, dir = m.dir | 0;
    if (dir === 2) m.lhf = -1; else if (dir === 3) m.lhf = 1; /* 위아래로 갈 땐 마지막 옆 방향 그대로 */
    drawRider({ x: m.x, y: m.y, dir }, m.t.mount, m.t.ch, m.moving, m.walk || 0, m.lhf || 1, m.flash > NOW, al);
    if (m.hr && m.hr.loot && !m.dead && IMG.coin) { const b = Math.round(Math.sin(NOW * 6) * 2); ctx.drawImage(IMG.coin, Math.round(m.x - 7 - cam.x), Math.round(m.y - m.h - 18 + b - cam.y), 14, 14); } }; }
window.__dbgHR = () => ({ HRB, spawn: () => { hrNext = 0; HRB = null; hrSpawn(); } });
window.__pl = () => ({ P, QT, mobs, hostile, q: questDef(), NOW, others });

// ───── 막히면 버벅대지 말고 그 자리에 서서 노려보기 (기지 벽 앞 덜덜 떨림 고침) ─────
function mobChase(m, dx, dy, d, spd, dt) {
  if (NOW < (m.stk || 0)) { m.dir = dirOf(dx, dy); return; }
  const x0 = m.x, y0 = m.y; moveEnt(m, dx / d * spd * dt, dy / d * spd * dt);
  const mx = m.x - x0, my = m.y - y0; if (mx || my) m.moving = true;
  m.pgA = (m.pgA || 0) + (mx * dx + my * dy) / d; m.pgW = (m.pgW || 0) + dt;
  if (m.pgW > .7) { if (m.pgA < spd * m.pgW * .3) { m.stk = NOW + rnd(1.6, 2.6); m.moving = false; } m.pgA = 0; m.pgW = 0; } }
// ───── 처음 하는 사람: 초반 몬스터가 덜 아프게 (Lv.1 절반 → Lv.6 그대로) ─────
{ const _h0 = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { if (!pvp && P.lv <= 6) d *= .4 + P.lv * .1; return _h0(d, pvp); }; }
// ───── 퀘스트: 다 하면 촌장한테 돌아가지 않아도 바로 보상 + 다음 퀘스트 자동 시작 ─────
function qAccept(q) { P.qs = 1; P.qc = 0; if (q.goal.k === 'st') P.qb = q.goal.abs ? 0 : (P.st[q.goal.s] || 0); if (questDone(q.goal.k)) P.qs = 2; qtT = 0;
  setTimeout(() => { const t = questTarget(); banner("Next quest · " + q.t, t && t.how ? (t.n ? "Follow the arrow · " : '') + t.how : ''); }, 2600); }
setInterval(() => { if (!started || P.dead || P.q >= QUESTS.length) return; const q = questDef(); if (!q) return;
  if (P.qs === 2) { const r = q.rew, ex = r.exp || Math.round(need(P.lv) * .25), g = r.gold || P.lv * 30; gainExp(ex); P.gold += g;
    log(`Quest reward: ${ex} EXP, ${g}G`, 'sys'); if (q.d) log("Chief Kim: " + q.d.split('\n')[0], 'sys'); banner("Quest complete!", `${q.t} · +${ex} EXP · +${g}G`); sfx('bonus', .55);
    if (q.id && !P.qdone.includes(q.id)) P.qdone.push(q.id); window.__logA && window.__logA('quest', q.t); P.q++; questSkip(); P.qs = 0; P.qc = 0;
    if (P.q < QUESTS.length) qAccept(questDef()); save(); }
  else if (P.qs === 0 && P.q > 0) { qAccept(q); save(); } }, 700);
{ const _dp = dropPack; dropPack = function () { if (P.lv <= 5) { log("🛡 Beginner protection: up to Lv.5 you keep your bag items when you fall", 'sys'); return; } return _dp(); }; }

// ───── 어디 갈까? (P): 내 레벨에 맞는 사냥터 · 재료 얻는 곳 · 화살표 길 안내 ─────
var GT = null;
const HUNTZ = [
  { n: "Hwanjang Fields", m: "Soft slimes · Mushrooms", a: 1, b: 4, x: VX - 14, y: VY - 10 },
  { n: "Bamboo Forest", m: "Bamboo sprites · Snakes · Raccoon thieves", a: 5, b: 9, x: ZONES.bamboo.x - 9, y: ZONES.bamboo.y },
  { n: "Seasick Lake", m: "Lizards · Moles · Owls", a: 8, b: 11, x: ZONES.lake.x, y: ZONES.lake.y - 12 },
  { n: "Red Flavor Bandits", m: "Bandit ninjas · Bandit clubbers", a: 10, b: 14, x: ZONES.bandit.x, y: ZONES.bandit.y + 8 },
  { n: "Kim Bones Graveyard", m: "Skeletons · Ghosts · Eyes (Demon King Lv.30)", a: 17, b: 22, x: ZONES.grave.x + 8, y: ZONES.grave.y }];
const REGN = { honey: 1, nut: 2, vcrystal: 3, sunst: 4, frost: 5, sherb: 6 };
function wildPt(lv) { const D = Math.max(20, (lv - 6) * 6); for (let y = 0; y > -4000; y -= 2) { const x = Math.round(hwX(y)); if (Math.hypot(x - VX, y - VY) >= D) return [x, y]; } return [VX, VY - D]; }
function mineLv() { return clamp(Math.round(6 + Math.hypot(PUBMINE[0] + OX - VX, PUBMINE[1] + OY - VY) / 6), 4, 199); }
function bioPt(bi) { const tx = Math.round(P.x / TS), ty = Math.round(P.y / TS); let best = null, bd = 1e9;
  for (let r = 6; r < 420 && !best; r += 6) for (let k = 0, n = Math.ceil(r * .9); k < n; k++) { const a = k / n * 6.283, x = Math.round(tx + Math.cos(a) * r), y = Math.round(ty + Math.sin(a) * r);
    if (biomeAt(x, y) === bi && !solidAt(x, y)) { const d = Math.hypot(x - tx, y - ty); if (d < bd) { bd = d; best = [x, y]; } } }
  return best; }
function goTo(tx, ty, n, how) { GT = { x: tx * TS + 8, y: ty * TS + 8, n, how: how || '' }; qtT = 0; $('wherew').classList.add('hidden'); banner("Guide · " + n, "Follow the arrow"); sfx('accept', .4); }
function goNPC(id, how) { const c = NPCS.find(e => e.id === id); if (c) { GT = { x: c.x, y: c.y, n: c.n, how: how || '' }; qtT = 0; $('wherew').classList.add('hidden'); banner("Guide · " + c.n, "Follow the arrow"); sfx('accept', .4); } }
function wherePlace(k) { if (k.startsWith('o_') || k === 's' || k === 'gem') return ["Hwanjang Old Mine", () => goTo(PUBMINE[0] + OX + 1, PUBMINE[1] + OY + 3, "Hwanjang Old Mine", "Press F at the entrance")];
  if (['cu', 'fe', 'ag', 'au', 'mi'].includes(k)) return ["Blacksmith", () => goNPC('smith', "Talk with F to smelt")];
  if (k === 'water' || k === 'fish') return ["Seasick Lake", () => goTo(ZONES.lake.x, ZONES.lake.y - 12, "Seasick Lake", "Press F at the water")];
  if (k === 'seed' || k === 'grain') return ["Grandma Potato", () => goNPC('farmer', "Talk with F")];
  if (k === 'herb' || k === 'grass') return ["Hwanjang Fields", () => goTo(VX - 14, VY - 10, "Hwanjang Fields", "Press F in the bushes")];
  if (REGN[k]) return [BN[REGN[k]], () => { const p = bioPt(REGN[k]); if (p) goTo(p[0], p[1], BN[REGN[k]], `Find ${(IT[k] || {}).n || k}`); else toast("None nearby · Try going farther"); }];
  return null; }
function whereRow(L, title, sub, btn, fn, star) { const d = document.createElement('div'); d.className = 'note'; d.style.cssText = 'display:flex;align-items:center;gap:8px;text-align:left' + (star ? ';background:#ffd36b55' : '');
  const t = document.createElement('div'); t.style.flex = '1'; const b = document.createElement('b'); b.textContent = (star ? '★ ' : '') + title; t.appendChild(b); t.appendChild(document.createElement('br')); t.appendChild(document.createTextNode(sub)); d.appendChild(t);
  if (fn) { const k = document.createElement('button'); k.className = 'btn'; k.style.cssText = 'flex:0 0 auto;padding:0 10px'; k.textContent = btn; k.addEventListener('click', fn); d.appendChild(k); } L.appendChild(d); }
function openWhere() { const L = $('wherel'); L.textContent = ''; const lv = P.lv, h = t => { const e = document.createElement('h3'); e.textContent = t; L.appendChild(e); };
  if (GT) whereRow(L, "Guiding to: " + GT.n, "Turn off to get the quest arrow back", "Stop guide", () => { GT = null; qtT = 0; openWhere(); });
  h(`⚔ Hunting grounds (you: Lv.${lv})`);
  for (const z of HUNTZ) { const ok = lv >= z.a - 1 && lv <= z.b + 3; whereRow(L, `${z.n} · Lv.${z.a}~${z.b}`, z.m + (lv < z.a - 2 ? " · Too dangerous yet" : lv > z.b + 6 ? " · Too weak (little EXP)" : ''), "Guide", () => goTo(Math.round(z.x), Math.round(z.y), z.n, z.m), ok); }
  { const ml = mineLv(), fl = Math.max(1, Math.floor((lv - ml) / 4) + 1); whereRow(L, `Hwanjang Mine · from Lv.${ml}, +4 per floor`, `Floor B${fl} fits your level · deeper = better ore`, "Guide", () => goTo(PUBMINE[0] + OX + 1, PUBMINE[1] + OY + 3, "Hwanjang Old Mine", `About floor B${fl} fits you`), lv >= ml - 1); }
  { const p = wildPt(Math.max(lv, 15)); whereRow(L, `Endless north · stronger the farther you go`, `Follow the road north · guides you to a Lv.${Math.max(lv, 15)} area`, "Guide", () => goTo(p[0], p[1], `Endless land Lv.${Math.max(lv, 15)}`, "Monsters here match your level"), lv >= 20); }
  h("🪵 Where to get materials");
  const keys = [...Object.keys(GET).filter(k => !DGWPN.includes(k)), ...Object.keys(REGN)];
  for (const k of keys) { if (!IT[k] && k !== 'g') continue; const pl = wherePlace(k), tx = GET[k] || (REGN[k] ? `Gather in ${BN[REGN[k]]} lands · guides you to the nearest ${BN[REGN[k]]}` : '');
    whereRow(L, (IT[k] || {}).n || "Gold", tx, pl ? '→ ' + pl[0] : '', pl && pl[1]); }
  $('wherew').classList.remove('hidden'); }
{ const w = document.createElement('div'); w.id = 'wherew'; w.className = 'win pn hidden'; w.innerHTML = "<h2><img src=\"assets/ach/Scroll.png\" alt=\"\">Where to go?</h2><div id=\"wherel\" style=\"overflow:auto;width:100%\"></div>"; document.body.appendChild(w);
  WINS.push('wherew');
  const st = document.createElement('style'); st.textContent = '#wherel h3{margin:8px 0 6px;font-size:16px;color:#7a2a10}#wherel .note{padding:6px 10px;margin:4px 0;background:#0000000d;font-size:13px;line-height:1.5;color:#3a2412}#wherel .note b{color:#9a2a10}#qwhere{display:block;margin-top:4px;font-size:12px;color:#9a2a10;text-decoration:underline;cursor:pointer}'; document.head.appendChild(st);
  const q = $('quest'); if (q) { const a = document.createElement('button'); a.id = 'qwhere'; a.textContent = "📍 Find hunting spots & materials (P)"; a.addEventListener('click', e => { e.stopPropagation(); toggleWin('wherew', openWhere); }); q.appendChild(a); }
  window.addEventListener('keydown', e => { if (!started || e.repeat || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; if (e.key === 'p' || e.key === 'P') toggleWin('wherew', openWhere); }); }
{ const _g = updQuestGuide; updQuestGuide = function () { _g(); if (!GT) return; if (Math.hypot(GT.x - P.x, GT.y - P.y) < 48) { toast("Arrived! " + GT.n); GT = null; qtT = 0; return; } QT = { ...GT }; const h = $('qh'); if (h) { const t = `→ ${GT.n} ${far(GT.x, GT.y)} · ${GT.how}`; if (h.textContent !== t) h.textContent = t; } }; }

// ───── 하늘을 나는 펫: 용·황금 용·정령·박쥐·부엉이·나비 (나무·물 위로 날아다녀요) ─────
Object.assign(AN, {
  dragon: { n: "Baby Dragon", ms: 'Dragon', food: ['meat', 'rawmeat'], spd: 60, hp: 4, tame: 6, atk: 2.2, fly: 1, ride: 2.4, big: 1.6, weak: 1, meat: 2 },
  dragony: { n: "Golden Dragon", ms: 'DragonYellow', food: ['meat', 'rawmeat'], spd: 64, hp: 5, tame: 8, atk: 2.6, fly: 1, ride: 2.7, big: 1.8, weak: 1, meat: 2 },
  spirit: { n: "Forest Spirit", ms: 'Spirit', food: ['herb', 'grain'], spd: 56, hp: 1.6, tame: 4, atk: 1.5, fly: 1, neu: 1, meat: 0 },
  bat: { n: "Bat", ms: 'Bat', food: ['rawmeat', 'meat'], spd: 62, hp: .9, tame: 2, atk: .9, fly: 1, neu: 1, meat: 1 },
  bat2: { n: "Vampire Bat", ms: 'Bat2', food: ['rawmeat', 'meat'], spd: 64, hp: 1.1, tame: 3, atk: 1.2, fly: 1, neu: 1, meat: 1 },
  owl: { n: "Owl", ms: 'Owl', food: ['rawmeat', 'fish'], spd: 54, hp: 1.1, tame: 3, atk: 1, fly: 1, neu: 1, meat: 1 },
  butterfly: { n: "Butterfly", ms: 'Butterfly', food: ['herb', 'seed'], spd: 44, hp: .4, tame: 1, pass: 1, fly: 1, meat: 0 } });
const FLYK = ['dragon', 'dragony', 'spirit', 'bat', 'bat2', 'owl', 'butterfly'];
for (const k of FLYK) { const a = AN[k]; a.im = a.ms; IMGS['m_' + a.ms] = 'm/' + a.ms; IMGS['anf_' + k] = 'm/' + a.ms + '_f';
  MT['A_' + k] = { n: (a.pass ? '' : "Wild ") + a.n, s: 'a', sp: k, spd: a.spd, r: 6, h: 13, hpM: a.hp, passive: !!a.pass, neutral: !!a.neu, fly: true, swim: false, aqua: false }; }
// 들판에서 가끔: 나비(마을 근처) · 부엉이·박쥐(숲) · 정령(먼 곳) · 아기 용(아주 먼 곳, 때려서 약하게 만든 뒤 고기로 길들이기)
{ const _as = animalSpawn; animalSpawn = function (tx, ty, r1, inCoreZ, dv, m, B) { const t = _as(tx, ty, r1, inCoreZ, dv, m, B), h = hash2(tx, ty, 777);
    if (inCoreZ) return h < .08 ? 'A_butterfly' : t;
    if (dv > 420 && h < .012) return 'A_dragony';
    if (dv > 320 && h < .02) return 'A_dragon';
    if (dv > 180 && h < .05) return 'A_spirit';
    if (m > .05) return h < .06 ? 'A_owl' : h < .1 ? 'A_bat' : t;
    if (B < -.28) return h < .06 ? 'A_bat2' : t;
    return h < .04 ? 'A_butterfly' : t; }; }
// 박씨 상점: 알을 사면 바로 부화해서 따라와요
const EGG = { dragony: 60000, dragon: 25000, spirit: 9000, owl: 3000, butterfly: 800 };
{ const _os = openShop; openShop = function () { _os(); if (!Object.keys(EGG).length) return; const box = $('shop'), fr = box.querySelector('.opts2'); const sub = document.createElement('b'); sub.className = 'sub'; sub.textContent = "Pet eggs (hatch right away)"; box.insertBefore(sub, fr);
  for (const k in EGG) { const a = AN[k], cost = EGG[k], row = document.createElement('div'); row.className = 'row'; const ic = document.createElement('img'); ic.src = 'assets/' + (a.face || 'm/' + a.ms + '_f') + '.png'; ic.style.cssText = 'width:28px;height:28px;image-rendering:pixelated';
    const t = document.createElement('div'); t.textContent = a.n + " Egg"; const sm = document.createElement('small'); sm.textContent = (a.ride ? (a.fly ? "Rideable in the sky · " : "Rideable · ") : '') + (a.fly ? '' : "Ground · ") + (a.atk ? "Fights with you" : "Just cute") + " · Food: " + a.food.map(f => IT[f].n).join('·'); t.appendChild(sm);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = cost.toLocaleString() + 'G';
    b.addEventListener('click', () => { if (P.pets.length >= MAXPET) { toast(`You can take up to ${MAXPET} animals with you (release one to make room)`); return; } if (P.gold < cost) { toast("Not enough gold. Mr. Park laughs at you."); sfx('cancel', .3); return; }
      P.gold -= cost; P.pets.push({ u: ++uidSeq, sp: k, x: P.x - 10, y: P.y + 4, hun: 100, thr: 100, zero: 0, stay: 0, dir: 0, walk: 0, moving: false, hf: 1, cd: 0, atk: 0, nm: a.n });
      burst('spark', P.x, P.y - 12, 14); fx('circle', P.x, P.y - 8, { scale: 1.4 }); sfx('bonus', .5); banner(`${a.n} hatched!`, a.ride ? "Get close and press V to ride and fly" : "It flies along with you"); save(); openShop(); });
    row.append(ic, t, b); box.insertBefore(row, fr); } }; }
window.__fly = () => ({ openShop, AN, drawRider, ctx, cam, IMG });
// ───── 타는 모습 다시: 동물은 조금 크게, 사람은 다리를 숨기고 등 위에 앉게 · 앞을 볼 땐 사람이 머리 뒤에 ─────
const RIDE_K = { horse: 1.35, horseb: 1.4, donkey: 1.25, boar: 1.3, lion: 1.3, cow: 1.3, croc: 1.2 };
drawRider = function (e, sp, ch, moving, walk, hf, flash, alpha) { const a = AN[sp]; if (!a) return; const im = IMG['c_' + ch], ms = !!a.ms, fly = !!a.fly, dir = e.dir | 0;
  const k = ms ? 1 : (RIDE_K[sp] || 1.3), bob = moving ? Math.round(Math.abs(Math.sin(walk * Math.PI * (ms ? 7 : 10))) * 1.5) : fly ? Math.round(Math.sin(NOW * 6) + 1) * .5 | 0 : 0;
  const s = ms ? 16 * (a.big || (fly ? 1.1 : 1.3)) : 0, lift = fly ? 12 : 0, mH = ms ? s : (sp === 'lion' && dir === 0 ? 23 : 16) * k, mTop = e.y - lift - mH;
  const sc = f => { if (k === 1) return f(); const X = e.x - cam.x, Y = e.y - cam.y; ctx.save(); ctx.translate(X, Y); ctx.scale(k, k); ctx.translate(-X, -Y); f(); ctx.restore(); };
  const mount = () => sc(() => { /* 위로 갈 때 정면 그림을 잘라 쓰면 벌레처럼 보여서 옆모습으로 */
    drawAnimalAt(sp, e.x, e.y, ms ? dir : (dir === 0 ? 0 : a.side ? 2 : dir), moving, walk, hf, flash, alpha, true); });
  const rider = (y, cut, ox) => { if (!im) return; const side = dir === 2 || dir === 3 || (dir === 1 && !ms && !!a.side), x = e.x - 8 + (ox != null ? ox : -(side ? hf * (ms ? s * (fly ? .2 : .14) : 2) : 0)); /* 옆을 볼 땐 머리 말고 등 쪽에 앉아요 */ ctx.globalAlpha = alpha; const cd = dir === 1 && !ms && a.side ? (hf < 0 ? 2 : 3) : dir; /* 위로 갈 땐 말이 옆모습이니 사람도 같은 옆을 봐요 */ ctx.drawImage(im, cd * 16, 0, 16, cut, Math.round(x - cam.x), Math.round(y - bob - cam.y), 16, cut); ctx.globalAlpha = 1; };
  if (dir === 0) { rider(mTop + (ms ? (fly ? s * .38 : 3) : 2 * k) - 13, 13); mount(); } // 앞을 볼 때: 사람이 동물 머리 뒤에 앉아요
  else if (ms && !fly && a.wide && dir !== 1) { const sc = a.big || 1.3; mount(); rider(e.y - 9.6 * sc - 12, 13, -hf * 3.2 * sc); } /* 티라노 옆: 등 위 (머리 뒤)에 앉고 다리는 몸통에 가려요 */
  else if (ms) { mount(); rider(mTop + s * (fly ? .3 : .28) - 12, fly ? 11 : 13); }
  else { const bk = { horse: 3, horseb: 3, donkey: 3, lion: 1, cow: 2, boar: 1 }[sp] ?? 2; rider(e.y - (16 - bk) * k - 11, 16); mount(); } }; /* 엉덩이가 등 높이에 오게 */ /* 사람을 먼저 다 그리고 말을 위에 → 다리는 말 몸통에 자연스럽게 가려요 (잘린 줄 없음) */
AN.eagle.big = 1.6; AN.croc.big = 1.5;
// ───── 진짜 큰 용: 보스 용 그림(머리·날개·몸통 마디·꼬리)을 이어 붙여, 몸이 뱀처럼 따라오고 날개를 퍼덕여요 ─────
const DRG = { dragon: 'Green', dragony: 'Blue' };
for (const k in DRG) { for (const f of ['Head', 'Side', 'Wing', 'Body1', 'Body2', 'BodyEnd']) IMGS['dr' + DRG[k] + f] = 'dr/' + DRG[k] + f; IMGS['anf_' + k] = 'dr/' + DRG[k] + '_f'; AN[k].seg = 1; AN[k].face = 'dr/' + DRG[k] + '_f'; }
AN.dragon.n = "Green Dragon"; AN.dragon.dsc = .5; AN.dragony.n = "Blue Dragon"; AN.dragony.dsc = .58; MT.A_dragon.n = "Wild Green Dragon"; MT.A_dragony.n = "Wild Blue Dragon";
const DTR = [];
function dTrail(x, y) { let best = null, bd = 40; for (const t of DTR) { if (t.f === NOW) continue; const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; best = t; } }
  if (!best) { best = { x, y, pts: [], f: 0 }; for (let i = 90; i > 0; i -= 3) best.pts.push([x, y - i]); best.pts.push([x, y]); DTR.push(best); }
  best.f = NOW; best.x = x; best.y = y; best.seen = NOW; const p = best.pts, l = p[p.length - 1]; if (Math.hypot(l[0] - x, l[1] - y) > 1.5) { p.push([x, y]); if (p.length > 160) p.shift(); }
  if (Math.random() < .01) for (let i = DTR.length - 1; i >= 0; i--) if (NOW - DTR[i].seen > 2) DTR.splice(i, 1);
  return best; }
function drawDragon(sp, x, y, alpha, rider) { const a = AN[sp], c = DRG[sp], S = a.dsc, tr = dTrail(x, y), lift = 18, z = S / .5;
  const segs = ['Body1', 'Body2', 'Body1', 'Body2', 'BodyEnd'], gaps = [11, 20, 28, 36, 45].map(v => v * z), pos = [[x, y]];
  let acc = 0, px = x, py = y, gi = 0; for (let i = tr.pts.length - 2; i >= 0 && gi < gaps.length; i--) { const q = tr.pts[i], d = Math.hypot(q[0] - px, q[1] - py); if (d < .01) continue;
    while (gi < gaps.length && acc + d >= gaps[gi]) { const t = (gaps[gi] - acc) / d; pos.push([px + (q[0] - px) * t, py + (q[1] - py) * t]); gi++; } acc += d; px = q[0]; py = q[1]; }
  while (pos.length < 6) { const l = pos[pos.length - 1]; pos.push([l[0], l[1] - 9 * z]); }
  const bob = i => Math.sin(NOW * 4 - i * .9) * 2 * z, im = n => IMG['dr' + c + n], items = [];
  ctx.globalAlpha = alpha * .3; for (let i = 0; i < pos.length; i++) { const w = (i ? 16 : 22) * z; ctx.drawImage(IMG.shadow, Math.round(pos[i][0] - w / 2 - cam.x), Math.round(pos[i][1] - 3 - cam.y), Math.round(w), Math.round(6 * z)); } ctx.globalAlpha = alpha;
  const blit = (m, cx, cy, rot, flip) => { if (!m) return; const w = m.width * S, h = m.height * S; ctx.save(); ctx.translate(Math.round(cx - cam.x), Math.round(cy - cam.y)); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1); ctx.drawImage(m, -w / 2, -h / 2, w, h); ctx.restore(); };
  for (let i = 1; i < pos.length; i++) { const [sx, sy] = pos[i], cy = sy - lift - bob(i), n = segs[i - 1];
    items.push([sy, () => { if (n === 'BodyEnd') { const [qx, qy] = pos[i - 1]; blit(im(n), sx, cy, Math.atan2(sy - qy, sx - qx) - Math.PI / 2); } else blit(im(n), sx, cy); }]);
    if (i === 1) { items.push([sy - .2, () => { const W = im('Wing'); if (!W) return; const f = Math.sin(NOW * 7) * .35, ww = W.width * S, wh = W.height * S;
        for (const s of [-1, 1]) { ctx.save(); ctx.translate(Math.round(sx + s * 5 * z - cam.x), Math.round(cy - 4 * z - cam.y)); ctx.scale(s, 1); ctx.rotate(-f - .15); ctx.drawImage(W, -2 * z, -wh + 6 * z, ww, wh); ctx.restore(); } }]);
      if (rider) { const vx = x - sx, vy = y - sy, ax = Math.abs(vx), ay = Math.abs(vy), cur = tr.rd == null ? 0 : tr.rd; /* 사람은 용이 가는 쪽을 봐요 (휙휙 안 바뀌게) */
        const nd = ax + ay < 2 * z ? cur : cur === 2 || cur === 3 ? (ay > ax * 1.4 ? (vy < 0 ? 1 : 0) : (vx < 0 ? 2 : 3)) : (ax > ay * 1.4 ? (vx < 0 ? 2 : 3) : (vy < 0 ? 1 : 0));
        if (nd !== cur) { if (tr.rdc !== nd) { tr.rdc = nd; tr.rdt = NOW; } else if (NOW - tr.rdt > .2) { tr.rd = nd; tr.rdc = null; } } else tr.rdc = null;
        items.push([y - sy > 6 * z ? sy + .1 : y + .4, () => rider(sx, cy - 7 * z, tr.rd == null ? 0 : tr.rd)]); } } }
  items.push([y + .3, () => { const H = im('Head'), hx = x, hy = y - lift - bob(0) - 4 * z; if (!H) return;
    if (y - pos[1][1] < -4 * z) { const w = H.width * S, h = H.height * S, B = im('Body1'); ctx.drawImage(H, 0, 0, H.width, Math.round(H.height * .42), Math.round(hx - w / 2 - cam.x), Math.round(hy - h / 2 - cam.y), w, h * .42); /* 멀어질 땐 뒤통수: 뿔만 보이고 얼굴 대신 등 비늘 */
      if (B) { const bw = B.width * S * 1.35, bh = B.height * S * 1.35; ctx.drawImage(B, Math.round(hx - bw / 2 - cam.x), Math.round(hy - bh / 2 + 3 * z - cam.y), bw, bh); } }
    else { const vx = x - pos[1][0], vy = y - pos[1][1]; let want = Math.hypot(vx, vy) > 2 * z ? Math.atan2(vy, vx) - Math.PI / 2 : (tr.hr || 0); /* 머리가 날아가는 쪽을 봐요 (얼굴이 아래쪽인 그림을 돌려서) */
      const SD = im('Side'), side = Math.abs(vx) > Math.abs(vy) * .7 && Math.hypot(vx, vy) > 2 * z;
      if (side && SD) { tr.hs = vx < 0 ? -1 : 1; } else if (Math.hypot(vx, vy) > 2 * z) tr.hs = 0;
      if (tr.hs && SD) { const t = clamp(vy / (Math.abs(vx) + .01), -1, 1) * .25; blit(SD, hx + tr.hs * 6 * z, hy + 2 * z, tr.hs > 0 ? t : -t, tr.hs < 0); return; } /* 옆으로 날 땐 옆모습 머리 */
      while (want > Math.PI) want -= 6.283; while (want < -Math.PI) want += 6.283; want = clamp(want, -1.75, 1.75); tr.hr = (tr.hr || 0) + (want - (tr.hr || 0)) * .15; blit(H, hx, hy, tr.hr); } }]); /* 옆으로 날 땐 머리를 그쪽으로 기울여요 */
  items.sort((p, q) => p[0] - q[0]); for (const it of items) it[1](); ctx.globalAlpha = 1; }
{ const _da = drawAnimalAt; drawAnimalAt = function (sp, x, y, dir, moving, walk, hf, flash, alpha = 1, rider) { const a = AN[sp]; if (a && a.seg) { drawDragon(sp, x, y, alpha, null); return { fw: 30, fh: 30, X: x - 15, Y: y - 44 }; } return _da(sp, x, y, dir, moving, walk, hf, flash, alpha, rider); }; }
{ const _dr = drawRider; drawRider = function (e, sp, ch, moving, walk, hf, flash, alpha) { const a = AN[sp]; if (!a || !a.seg) return _dr(e, sp, ch, moving, walk, hf, flash, alpha);
    const im = IMG['c_' + ch]; drawDragon(sp, e.x, e.y, alpha, (rx, ry, dir) => { if (!im) return; ctx.globalAlpha = alpha; ctx.drawImage(im, dir * 16, 0, 16, 11, Math.round(rx - 8 - cam.x), Math.round(ry - 11 - cam.y), 16, 11); }); }; }

// 하늘을 나는 건 땅 위 동물·사람보다 위에 그려요 (큰 용은 나무·지붕보다도 위)
function flyZ(k, e) { let sp = null; if (k === 5 || k === 4) sp = e === P ? (P.ride ? P.ride.sp : null) : e.rd; else if (k === 10 || k === 11) sp = e.sp; else if (k === 3 && e.t && e.t.s === 'a') sp = e.t.sp;
  const a = sp && AN[sp]; return !a || !a.fly ? 0 : (a.seg || a.big >= 2) ? 1e5 : 24; }
// 펫끼리 겹치지 않게 살짝 밀어내기 (나는 것끼리, 걷는 것끼리 따로 · 큰 용은 넓게)
{ const _up = updPets; updPets = function (dt) { _up(dt); if (INTR && !INTR.cave) return; const L = P.pets.filter(p => p !== P.ride), rr = p => AN[p.sp] && AN[p.sp].seg ? 22 : 8, k = Math.min(1, dt * 8);
    for (let i = 0; i < L.length; i++) { const a = L[i], fa = !!(AN[a.sp] || {}).fly;
      for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (fa !== !!(AN[b.sp] || {}).fly) continue; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); const r = rr(a) + rr(b); if (d >= r) continue;
        if (d < .01) { dx = rnd(-1, 1); dy = rnd(-1, 1); d = Math.hypot(dx, dy) || 1; } const push = (r - d) * .5 * k; moveEnt(a, -dx / d * push, -dy / d * push); moveEnt(b, dx / d * push, dy / d * push); }
      if (!fa) { const dx = a.x - P.x, dy = a.y - P.y, d = Math.hypot(dx, dy); if (d < 10 && d > .01) moveEnt(a, dx / d * (10 - d) * k, dy / d * (10 - d) * k); } } }; }

// 나는 펫은 땅 길을 따라오지 않고 내 뒤쪽 하늘을 부드럽게 따라와요 (용수철처럼 · 줄지어 옆으로 벌려서)
{ const _up2 = updPets; updPets = function (dt) { const fl = P.pets.filter(p => p !== P.ride && !p.stay && AN[p.sp] && AN[p.sp].fly), keep = fl.map(p => [p.x, p.y]); _up2(dt); if (INTR && !INTR.cave) return;
    let fi = 0; fl.forEach((p, i) => { const a = AN[p.sp];
      if (a.atk && mobs.some(m => !m.dead && hostile(m) && Math.hypot(m.x - p.x, m.y - p.y) < 120 && Math.hypot(m.x - P.x, m.y - P.y) < 180)) return; /* 싸울 땐 원래대로 */
      p.x = keep[i][0]; p.y = keep[i][1]; fi++;
      const f = DV[P.dir] || [0, 1], side = (fi % 2 ? 1 : -1) * Math.ceil(fi / 2) * (a.seg ? 30 : 16) - (fi % 2 ? 0 : 0), back = a.seg ? 40 : 22, w = a.seg ? 3.2 : 4.2;
      const tx = P.x - f[0] * back - f[1] * side, ty = P.y - f[1] * back + f[0] * side;
      if (Math.hypot(tx - p.x, ty - p.y) > 300) { p.x = tx; p.y = ty; p.fvx = p.fvy = 0; }
      p.fvx = (p.fvx || 0) + ((tx - p.x) * w * w - 2 * w * (p.fvx || 0)) * dt; p.fvy = (p.fvy || 0) + ((ty - p.y) * w * w - 2 * w * (p.fvy || 0)) * dt;
      const sp = Math.hypot(p.fvx, p.fvy), mx = 260; if (sp > mx) { p.fvx *= mx / sp; p.fvy *= mx / sp; }
      p.x += p.fvx * dt; p.y += p.fvy * dt; p.vx = p.fvx; p.vy = p.fvy; p.moving = sp > 8; if (p.moving) p.walk += dt; }); }; }

// 독수리 그림은 다리 달린 모습이라 땅에서 걷게
AN.eagle.fly = 0; AN.eagle.big = 1.3; MT.A_eagle.fly = false;
// 캐릭터에 붙는 효과(아우라·원)는 탈것에 올라탄 높이만큼 올려서 몸 한가운데에
function rideLift(e) { const sp = e === P ? (P.ride ? P.ride.sp : null) : e.rd, a = sp && AN[sp]; if (!a) return 0; return a.seg ? 30 : a.fly ? 22 : 9; }
{ const _fx = fx; fx = function (name, x, y, o = {}) { const tg = o.follow || (Math.abs(x - P.x) < 3 && y <= P.y + 2 && y >= P.y - 30 ? P : null); if (tg && (tg === P || tg.rd)) y -= rideLift(tg); return _fx(name, x, y, o); }; }
AN.owl.fly = 0; MT.A_owl.fly = false; // 부엉이도 다리가 있어서 땅에서 걸어요

// 물 위의 동물은 헤엄치는 모습: 몸 아래는 물에 잠기고, 위아래로 둥실, 물결 고리
{ const _da2 = drawAnimalAt; drawAnimalAt = function (sp, x, y, dir, moving, walk, hf, flash, alpha = 1, rider) { const a = AN[sp];
    if (!a || a.fly || a.aqua || a.seg || INTR || !onWater(x, y)) return _da2(sp, x, y, dir, moving, walk, hf, flash, alpha, rider);
    const nat = !!a.swim, bob = Math.round(Math.sin(NOW * (nat ? 2 : 4) + x * .03) * (nat ? .6 : 1)), sink = nat ? 5 : 2, wl = Math.round(y - 3 - cam.y); // 악어처럼 원래 헤엄치는 동물은 물에 낮게 잠겨 미끄러지듯, 튜브 고리 없이
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, ctx.canvas.width, wl + bob); ctx.clip(); const r = _da2(sp, x, y + sink + bob, dir, moving, walk, hf, flash, alpha, rider); ctx.restore();
    const sw = !nat && (IMG.swimL || IMG.swim); if (sw) { const k = Math.max(1, ((r && r.fw) || 16) / 18), fr = Math.floor(NOW * (moving ? 7 : 3)) % 4; ctx.globalAlpha = alpha; ctx.drawImage(sw, (dir | 0) * 32, fr * 32, 32, 32, Math.round(x - 16 * k - cam.x), Math.round(wl + bob - 21 * k), 32 * k, 32 * k); ctx.globalAlpha = 1; }
    if (moving && Math.random() < .1) burst('drop', x + rnd(-6, 6), y, 1, { up0: 10, up1: 40 }); return r; }; }

// 이름·체력바가 탄 사람·나는 몸에 가리지 않게 머리 위로
for (const k of FLYK) if (MT['A_' + k]) MT['A_' + k].h = AN[k].seg ? 48 : AN[k].fly ? 28 : 14;

// 상식적으로 못 타는 것은 못 타게 (독수리) · 티라노는 탈 수 있게
delete AN.eagle.ride;
AN.trex = { n: "T-Rex", ms: 'TRex', food: ['meat', 'rawmeat'], spd: 58, hp: 4.5, tame: 6, atk: 2.4, ride: 2.3, weak: 1, big: 1.6, meat: 3 };
AN.trexg = { n: "Grey T-Rex", ms: 'TRexGrey', food: ['meat', 'rawmeat'], spd: 60, hp: 5, tame: 7, atk: 2.6, ride: 2.4, weak: 1, big: 1.7, meat: 3 };
for (const k of ['trex', 'trexg']) { const a = AN[k]; a.im = a.ms; IMGS['m_' + a.ms] = 'm/' + a.ms; IMGS['anf_' + k] = 'm/' + a.ms + '_f';
  MT['A_' + k] = { n: "Wild " + a.n, s: 'a', sp: k, spd: a.spd, r: 8, h: 30, hpM: a.hp, passive: false, neutral: false, fly: false, swim: false, aqua: false }; }
EGG.trex = 20000; EGG.trexg = 35000;
{ const _as2 = animalSpawn; animalSpawn = function (tx, ty, r1, inCoreZ, dv, m, B) { const t = _as2(tx, ty, r1, inCoreZ, dv, m, B); if (inCoreZ || dv < 160) return t; const h = hash2(tx, ty, 778); return h < .025 ? 'A_trex' : h < .035 && dv > 260 ? 'A_trexg' : t; }; }

// 썩어서 무너진 단계(3)로 넘어가는 순간 길막 정보도 바로 다시 계산
{ let last = -1; setInterval(() => { if (!started) return; let n = 0; for (const b of P.builds) if (b.k && rotStage(b) >= 3) n++; for (const [, w] of WB) for (const b of w.list) if (b.k && rotStage(b) >= 3) n++; if (n !== last) { if (last >= 0) rebuildSets(); last = n; } }, 3000); }

// 티라노 옆모습: 원래 그림은 16칸에 주둥이·꼬리가 잘려 있어서, 양끝을 이어 붙인 넓은 그림(24칸)으로 그려요
AN.trex.wide = 'TRex_side'; AN.trexg.wide = 'TRexGrey_side'; IMGS.m_TRex_side = 'm/TRex_side'; IMGS.m_TRexGrey_side = 'm/TRexGrey_side';
{ const _da3 = drawAnimalAt; drawAnimalAt = function (sp, x, y, dir, moving, walk, hf, flash, alpha = 1, rider) { const a = AN[sp], im = a && a.wide && IMG['m_' + a.wide];
    if (!im || (dir !== 2 && dir !== 3)) return _da3(sp, x, y, dir, moving, walk, hf, flash, alpha, rider);
    const sc = a.big || 1.3, w = 24 * sc, h = 16 * sc, fr = moving ? Math.floor(walk * 7) % 4 : 0, X = Math.round(x - w / 2 - cam.x), Y = Math.round(y - h + 1 - cam.y);
    ctx.globalAlpha = alpha * .55; ctx.drawImage(IMG.shadow, Math.round(x - 8 * sc - cam.x), Math.round(y - 4 * sc - cam.y), 16 * sc, 7 * sc); ctx.globalAlpha = alpha;
    ctx.drawImage(im, (dir === 2 ? 0 : 1) * 24, fr * 16, 24, 16, X, Y, w, h);
    if (flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .7; ctx.drawImage(im, (dir === 2 ? 0 : 1) * 24, fr * 16, 24, 16, X, Y, w, h); ctx.globalCompositeOperation = 'source-over'; } ctx.globalAlpha = 1; return { fw: w, fh: h, X: x - w / 2, Y: y - h }; }; }

// 펫 알 판매 없앰 → 모든 펫은 야생에서 길들여야 해요
for (const k of Object.keys(EGG)) delete EGG[k];

// ───── 관리자 테스트 계정: 채팅창에 「/admin 관리자키」 → 무적 · 모든 펫 · 무한 자원 · 다른 사람에게 안 보이고 주고받기·공개 기록 막힘 ─────
// 켜고 끄는 건 서버가 Render 의 ADMIN_KEY 로 확인해요 (키는 코드에 없어요)
P.admin = false;
function adminBtn(L, t, f) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.style.cssText = 'flex:1 1 30%;min-width:150px'; b.textContent = t; b.addEventListener('click', () => { f(); sfx('accept', .3); }); L.appendChild(b); }
function openAdmin() { if (!P.admin) return; const L = $('adml'); L.textContent = '';
  adminBtn(L, "💰 Gold +1M", () => { P.gold += 1000000; save(); toast("Gold +1,000,000"); });
  adminBtn(L, "🪨 All materials 999", () => { for (const k of RESK) P.res[k] = 999; save(); toast("All materials set to 999"); });
  adminBtn(L, "⭐ Level +10", () => { for (let i = 0; i < 10 && P.lv < 200; i++) gainExp(need(P.lv) * 2); save(); });
  adminBtn(L, "🐉 Get every pet", () => { const have = new Set(P.pets.map(p => p.sp)); for (const k in AN) { const a = AN[k]; if (a.notame || have.has(k)) continue;
      P.pets.push({ u: ++uidSeq, sp: k, x: P.x + rnd(-20, 20), y: P.y + rnd(-10, 14), hun: 100, thr: 100, zero: 0, stay: 0, dir: 0, walk: 0, moving: false, hf: 1, cd: 0, atk: 0, nm: a.n }); } save(); toast(`${P.pets.length} pets`); });
  adminBtn(L, "🧹 Keep only 3 pets", () => { if (P.ride && !P.pets.slice(0, 3).includes(P.ride)) P.ride = null; P.pets.length = Math.min(3, P.pets.length); save(); });
  adminBtn(L, "⏭ Skip one quest", () => { if (P.qs === 1) P.qs = 2; else { P.qs = 1; P.qc = 0; } });
  adminBtn(L, "🐎 Summon riders", () => { hrNext = 0; HRB = null; hrSpawn(); });
  adminBtn(L, "⚔ Summon a base raid", () => { raidNext = NOW; });
  adminBtn(L, "🔴 Turn off test account", () => { window.__NET && window.__NET.raw({ t: 'admin', s: 'off' }); $('admw').classList.add('hidden'); });
  $('admw').classList.remove('hidden'); }
{ const w = document.createElement('div'); w.id = 'admw'; w.className = 'win pn hidden'; w.innerHTML = '<h2><img src="assets/ach/Scroll.png" alt="">관리자 테스트 도구</h2><small>무적 · 배고픔 없음 · 다른 사람에게 안 보여요 · 채팅·거래·바닥에 버리기·건물/부족 공개 기록은 막혀요</small><div id="adml" style="display:flex;flex-wrap:wrap;gap:6px;width:100%;overflow:auto"></div>'; document.body.appendChild(w); WINS.push('admw'); }
window.__onAdmin = (on, err) => { if (err) { toast(err); sfx('cancel', .4); }
  const was = P.admin; P.admin = on; if (on && !was) { banner("Admin test account", "Invincible · hidden from others · open tools with /admin in chat"); log("🛠 Admin test account is on · trading and public records are blocked for this account", 'sys'); }
  if (!on && was) { toast("Admin test account off"); $('admw').classList.add('hidden'); } };
if (window.__adminPend) { window.__onAdmin(...window.__adminPend); window.__adminPend = null; }
{ const _sc = sendChat; sendChat = function (t) { const s = (t || '').trim(); if (/^\/admin\b/i.test(s)) { const k = s.slice(6).trim(); if (!k) { if (P.admin) openAdmin(); else toast("Turn it on with 「/admin key」"); } else if (window.__NET) window.__NET.raw({ t: 'admin', s: k }); return; } return _sc(t); }; }
// 무적 · 생존 수치 가득
{ const _h0 = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { if (P.admin) return 0; return _h0(d, pvp); }; }
setInterval(() => { if (!P.admin || !started) return; P.hp = P.mhp; P.hun = 100; P.thr = 100; P.slp = 100; if (P.tmp < 35 || P.tmp > 38.5) P.tmp = 36.5; for (const p of P.pets) { p.hun = 100; p.thr = 100; } }, 500);
// 다른 사람에게 닿는 공개 기록 막기 (바닥에 버린 물건 · 내 건물 · 부족 문서)
{ const _ds = dropShared; dropShared = function (k, n, t) { if (P.admin) { const [x, y] = gdSpot(); return dropLocal(k, n, x, y, t); } return _ds(k, n, t); }; }
{ const _sp = savePB; savePB = function () { if (P.admin) return; return _sp(); }; }
{ const _st = saveTribeDoc; saveTribeDoc = function (t) { if (P.admin) return Promise.resolve(); return _st(t); }; }

// ───── 산업 시대: 숯가마 → 용광로 → 기계 공작대 → 증기 기관 · 증기 제재소 ─────
/* 그림: Pixel Crawler Free Pack (Anokolisa) · Tiny Factory (Kenney, CC0) */
// 새 재료 (자원 칸에 들어가요)
Object.assign(IT, {
  coal: { n: "Coal", ic: 'ind/i_coal', res: 1, d: "Made by baking logs in a Charcoal Kiln · fuel for the Blast Furnace and Steam Sawmill" },
  steel: { n: "Steel Ingot", ic: 'ind/i_steel', res: 1, d: "Made in a Blast Furnace from 2 iron ingots + 1 coal · a very hard metal" },
  gear: { n: "Gear", ic: 'ind/i_gear', res: 1, d: "Machine Workshop: 1 iron ingot → 2 gears" },
  pipe: { n: "Copper Pipe", ic: 'ind/i_pipe', res: 1, d: "Machine Workshop: 1 copper ingot → 2 copper pipes" },
  part: { n: "Machine Part", ic: 'ind/i_part', res: 1, d: "Machine Workshop: 2 gears + 1 copper pipe + 1 plank" },
  engine: { n: "Steam Engine", ic: 'ind/i_engine', res: 1, d: "Machine Workshop: 2 steel + 2 machine parts + 2 copper pipes · fit one to a quarry, mine, lumber mill or herb garden to double its work" },
});
const INDI = ['coal', 'steel', 'gear', 'pipe', 'part', 'engine'];
for (const k of INDI) { IMGS['ic_' + k] = IT[k].ic; RESK.push(k); P.res[k] = P.res[k] || 0; RESL.push([k, IT[k].n, null]); ORN[k] = IT[k].n; }
Object.assign(GET, { coal: "Put 3 logs in a Charcoal Kiln (B Build) to get 2 coal", steel: "Blast Furnace: 2 iron ingots + 1 coal", gear: "Machine Workshop: 1 iron ingot", pipe: "Machine Workshop: 1 copper ingot", part: "Machine Workshop: 2 gears + 1 copper pipe + 1 plank", engine: "Machine Workshop: 2 steel + 2 machine parts + 2 copper pipes" });
Object.assign(USE, { coal: "Fuel for the Blast Furnace and Steam Sawmill · steel", steel: "Steam engines · Steam Sawmill · metal workbench", gear: "Machine parts · conveyor belts · Steam Sawmill", pipe: "Machine parts · steam engines · piping", part: "Steam Engine", engine: "Doubles quarries, mines, lumber mills and herb gardens · sells high at the Trade Post" });
setTimeout(() => { for (const k of INDI) if (!TRK.includes(k)) TRK.push(k); if (!TSPEC.smith.includes('steel')) TSPEC.smith.push('steel'); }, 0); // TRK는 이 파일 뒤에서 만들어져요
// 그림: [이름, 칸 폭, 칸 높이, 충돌 행, 충돌 시작 열, 충돌 끝 열, 프레임 수, fps]
const INDG = { char: [3, 4, 2, 0, 2, 4, 6], blast: [3, 4, 2, 0, 2, 4, 6], smill: [7, 5, 2, 1, 5, 30, 12], mach: [6, 6, 3, 0, 5, 35, 10],
  belt: [3, 1, 0, 0, 0], beltv: [1, 3, 0, 0, 0], pipe: [4, 1, 1, 0, 3], crates: [1, 2, 1, 0, 0], hazard: [3, 1, 1, 0, 2], panel: [3, 1, 1, 0, 2], coalpile: [3, 2, 1, 0, 2], coalcart: [1, 2, 1, 0, 0], mbench: [5, 4, 2, 0, 4] };
const IANIM = {};
for (const n in INDG) { const [w, h, fr, c0, c1, nf, fps] = INDG[n], k = 'ind_' + n; IMGS['IC_' + n] = 'ind/' + n; OB[k] = ['IC_' + n, 0, 0, w, h, fr, c0, c1]; if (nf) { ANIM[k] = [w * TS, h * TS, nf, fps]; IANIM[k] = { run: ANIM[k], idle: [w * TS, h * TS, 1, 0] }; } }
IMGS.IC_engx = 'ind/engx';
// 기계마다 어떤 작업대를 여는지
const INDF = { ichar: 'char', iblast: 'blast', ismill: 'smill', imach: 'mach' };
Object.assign(STNK, {
  char: { n: "Charcoal Kiln", t: 6, fuel: 0, ic: 'ind/i_coal', r: [[{ w: 3 }, 'coal', 2]] },
  blast: { n: "Blast Furnace", t: 3, fuel: 1, coal: 1, ic: 'ind/i_steel', r: [[{ o_cu: 2 }, 'cu', 1], [{ o_fe: 2 }, 'fe', 1], [{ o_ag: 2 }, 'ag', 1], [{ o_au: 2 }, 'au', 1], [{ o_mi: 2 }, 'mi', 1], [{ fe: 2, coal: 1 }, 'steel', 1]] },
  smill: { n: "Steam Sawmill", t: .8, fuel: 1, coal: 1, ic: 'icon/ToolAxe', r: [[{ w: 2 }, 'pl', 2]] },
  mach: { n: "Machine Workshop", t: 4, fuel: 0, ic: 'ind/i_gear', r: [[{ fe: 1 }, 'gear', 2], [{ cu: 1 }, 'pipe', 2], [{ gear: 2, pipe: 1, pl: 1 }, 'part', 1], [{ steel: 2, part: 2, pipe: 2 }, 'engine', 1]] },
});
const IND_T0 = { blast: STNK.blast.t, smill: STNK.smill.t };
const INDB = [
  { k: 'ind_char', n: "Charcoal Kiln", w: 20, s: 30, f: 'ichar', lv: 2, d: "Industry · F: 3 logs → 2 coal. Load it up and it keeps baking while you're away" },
  { k: 'ind_blast', o: { fe: 4, coal: 10 }, n: "Blast Furnace", w: 10, s: 60, g: 200, f: 'iblast', lv: 3, d: "Industry · F: burns coal to melt 2 ore → 1 ingot automatically · 2 iron ingots + 1 coal → steel (twice as fast in a Smithing Village)" },
  { k: 'ind_mach', o: { fe: 6, cu: 4 }, n: "Machine Workshop", w: 30, s: 20, g: 200, f: 'imach', lv: 3, d: "Industry · F: make gears, copper pipes, machine parts and steam engines, and fit steam engines to nearby quarries, mines and lumber mills" },
  { k: 'ind_smill', o: { steel: 3, gear: 6, pipe: 4, pl: 20 }, n: "Steam Sawmill", w: 40, s: 20, g: 500, f: 'ismill', lv: 4, d: "Industry · F: a big coal-powered saw — 2 logs → 2 planks (twice hand sawing and very fast · 4× in a Logging Village)" },
  { k: 'ind_belt', o: { fe: 1, gear: 1 }, n: "Conveyor Belt", w: 0, s: 0, lv: 3, d: "Industrial decor · a horizontal belt for the factory floor (you can walk over it)" },
  { k: 'ind_beltv', o: { fe: 1, gear: 1 }, n: "Conveyor Belt (vertical)", w: 0, s: 0, lv: 3, d: "Industrial decor · a vertical belt" },
  { k: 'ind_pipe', o: { pipe: 3 }, n: "Copper Piping", w: 0, s: 2, lv: 3, d: "Industrial decor · piping with a valve" },
  { k: 'ind_panel', o: { fe: 2, gear: 2, pipe: 1 }, n: "Control Panel", w: 0, s: 4, lv: 3, d: "Industrial decor · three machines with blinking buttons" },
  { k: 'ind_mbench', o: { fe: 3, steel: 1 }, n: "Metal Workbench", w: 6, s: 0, lv: 3, d: "Industrial decor · an iron workbench covered in tools" },
  { k: 'ind_hazard', o: { fe: 1 }, n: "Factory Hazard Barrier", w: 2, s: 0, lv: 2, d: "Industrial decor · yellow and black hazard stripes" },
  { k: 'ind_crates', n: "Cargo Crates", w: 6, s: 0, lv: 2, d: "Industrial decor · neatly stacked crates" },
  { k: 'ind_coalpile', o: { coal: 6 }, n: "Coal Pile", w: 0, s: 0, lv: 2, d: "Industrial decor · a pile of jet-black coal" },
  { k: 'ind_coalcart', o: { coal: 3 }, n: "Coal Cart", w: 6, s: 0, lv: 2, d: "Industrial decor · a cart full of coal" }];
// 기계 넷은 대장간·야외 화로 바로 뒤에, 장식은 맨 끝에
{ const i = BUILD.findIndex(b => b.k === 'smelter'); BUILD.splice(i < 0 ? BUILD.length : i + 1, 0, ...INDB.slice(0, 4)); BUILD.push(...INDB.slice(4)); }
Object.assign(USEN, { ichar: "Charcoal Kiln (logs → coal)", iblast: "Blast Furnace (ore → ingots · steel)", ismill: "Steam Sawmill (logs → planks)", imach: "Machine Workshop (parts · steam engines)" });
P.st.coal = P.st.steel = P.st.gear = P.st.part = P.st.engine = P.st.engup = P.st.indEra = 0;
for (const k of ['ind_char', 'ind_blast', 'ind_mach', 'ind_smill']) P.st['b_' + k] = 0;
const indKey = b => 'i' + pkey(b), engKey = b => 'e' + pkey(b), engOn = b => !!(b && b.mine && P.prod[engKey(b)]);
const ENGF = { quarry: 1, mine: 1, lumber: 1, herb: 1 };
// 기계 열기
{ const _ub = useBuild; useBuild = function (b) { const f = (bdef(b.k) || {}).f; if (INDF[f]) { openStn(INDF[f], indKey(b), { b, n: bName(b) }); return; } return _ub(b); }; }
// 대장간 마을은 용광로가, 벌목 마을은 증기 제재소가 더 빨라요
{ const _tk = stnTick; stnTick = function (kind, s, free) { const v = myVT(); STNK.blast.t = IND_T0.blast / (v === 'smith' ? 2 : 1); STNK.smill.t = IND_T0.smill; return _tk(kind, s, free); }; }
{ const _mu = stnMul; stnMul = function (kind, k) { if (kind === 'smill') return myVT() === 'wood' ? 2 : 1; if (kind === 'blast' || kind === 'char' || kind === 'mach') return 1; return _mu(kind, k); }; }
// 완성품을 가져가면 퀘스트 숫자가 올라가요
{ const _ta = stnTake; stnTake = function () { const s = stnO && P.stn[stnO.key], o = s && s.o; _ta(); if (o && P.st[o[0]] != null && INDI.includes(o[0])) { P.st[o[0]] += o[1]; questTick(); } }; }
// 연료가 석탄인 기계: 땔감 칸을 석탄 칸으로
{ const _ds = drawStn; drawStn = function (force) { _ds(force); if (!stnO) return; const S = STNK[stnO.kind]; const F = $('stnfs');
  if (S && S.coal && !stnO.free && F && !(F.firstChild && F.firstChild.dataset.coal)) { const s = stnGet(stnO.key); F.textContent = ''; const b = slotEl('assets/ind/i_coal.png', s.fw || '', "Fuel (coal) · click to add 5 · 1 coal runs 5 batches", () => { const n = Math.min(5, P.res.coal || 0); if (!n) { toast("No coal · bake logs in a Charcoal Kiln"); sfx('cancel', .3); return; } P.res.coal -= n; s.fw += n; sfx('fire', .4); drawStn(true); save(); }); b.dataset.coal = 1; F.appendChild(b);
    const g = $('stng'); if (g) g.textContent = g.textContent.replace("No fuel!", "No coal! Put coal in the slot below"); }
  if (stnO.kind === 'mach') { const X = $('stnx'); if (X && !X.firstChild) indEngBtns(X); } }; }
function indNearB(fs, r) { return P.builds.filter(b => fs[(bdef(b.k) || {}).f] && Math.hypot((b.tx + b.w / 2) * TS - P.x, (b.ty + b.h) * TS - P.y) < r * TS); }
function indEngBtns(X) { const L = indNearB(ENGF, 14); const btn = (t, fn, off) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; if (off) b.style.opacity = .6; b.addEventListener('click', fn); X.appendChild(b); };
  if (!L.length) { const d = document.createElement('div'); d.className = 'stnh2'; d.textContent = "If there's a quarry, mine, lumber mill or herb garden nearby (14 tiles), you can fit a steam engine here · it works twice as fast and stores twice as much"; X.appendChild(d); return; }
  for (const b of L.slice(0, 6)) { if (engOn(b)) { btn(`✓ ${bName(b)} · steam engine running (2×)`, () => toast("A steam engine is already fitted"), 1); continue; }
    btn(`Fit a steam engine to ${bName(b)} (1 steam engine)`, () => { if (!bag('engine')) { toast("No steam engine · 2 steel + 2 machine parts + 2 copper pipes"); sfx('cancel', .3); return; } bagTake('engine', 1); P.prod[engKey(b)] = 1; P.st.engup++; questTick(); sfx('levelup', .45); banner3("Steam engine fitted!", `${bName(b)} now works twice as hard`); fx('smoke', (b.tx + b.w - .5) * TS, (b.ty + b.h - 1) * TS, { scale: 1.2, alpha: .6 }); save(); X.textContent = ''; indEngBtns(X); }, !bag('engine')); } }
// 증기 기관 달린 건물: 2배 빨리, 2배 많이
{ const _pr = prodReady; prodReady = function (b) { if (!engOn(b)) return _pr(b); const d = PRODF[(bdef(b.k) || {}).f]; if (!d) return 0; const k = pkey(b); if (!P.prod[k]) P.prod[k] = Date.now(); return Math.min(d[1] * 2, Math.floor((Date.now() - P.prod[k]) / 1000 / (d[0] / 2))); }; }
// 기계가 일할 때만 움직여요 (멈추면 첫 장면) · 연기·불꽃
const indRunC = new Map();
function indRun(o) { if (!o.mine) return true; const c = indRunC.get(o); if (c && NOW - c.t < .5) return c.v; const f = (bdef(o.k) || {}).f, kind = INDF[f], s = kind && P.stn[indKey(o)]; let v = false;
  if (s) { const r = stnMatch(kind, s), S = STNK[kind]; v = !!(r && (!s.o || s.o[0] === r[1]) && (!S.fuel || s.f > 0 || s.fw > 0)); } indRunC.set(o, { t: NOW, v }); return v; }
{ const _do = drawObj; drawObj = function (o, alpha = 1) { const A = IANIM[o.key]; if (A && !indRun(o)) { ANIM[o.key] = A.idle; try { _do(o, alpha); } finally { ANIM[o.key] = A.run; } } else _do(o, alpha);
  if (o.k && alpha === 1 && ENGF[(bdef(o.k) || {}).f] && engOn(o) && IMG.IC_engx) ctx.drawImage(IMG.IC_engx, Math.round((o.tx + o.w) * TS - 13 - cam.x), Math.round((o.ty + o.h) * TS - 15 - cam.y)); }; }
const INDFX = { ind_char: [[1.5, 1.2]], ind_blast: [[.5, .3], [1.5, .1], [2.5, .3]] };
setInterval(() => { if (!started || INTR || document.hidden) return; for (const b of P.builds) { const vis = Math.abs((b.tx + b.w / 2) * TS - P.x) < 420 && Math.abs((b.ty + b.h / 2) * TS - P.y) < 300; if (!vis) continue;
    if (IANIM[b.k] && indRun(b)) { if (INDFX[b.k]) for (const [x, y] of INDFX[b.k]) { if (Math.random() < .35) fx('smoke', (b.tx + x) * TS + rnd(-2, 2), (b.ty + y) * TS, { add: false, alpha: .6, scale: .75 }); }
      else if (b.k === 'ind_smill' && Math.random() < .5) burst('wood', (b.tx + 4.6) * TS, (b.ty + 3.2) * TS, 1); else if (b.k === 'ind_mach' && Math.random() < .5) burst('spark', (b.tx + 3.2) * TS, (b.ty + 2.6) * TS, 2, { up0: 8, up1: 24, z0: 0 }); }
    else if (engOn(b) && Math.random() < .3) fx('smoke', (b.tx + b.w) * TS - 7, (b.ty + b.h) * TS - 18, { add: false, alpha: .4, scale: .45 }); } }, 280);
// 자리를 비워도 기계는 계속 돌아가요 (가방엔 「가져가기」를 눌러야 들어와요)
setInterval(() => { if (!started) return; let n = 0; for (const b of P.builds) { const kind = INDF[(bdef(b.k) || {}).f]; if (!kind) continue; const key = indKey(b), s = P.stn[key]; if (!s || (stnO && stnO.key === key)) continue; n += stnTick(kind, s, false); } if (n) save(); }, 4000);
// 프롬프트에 완성품 개수
{ let lastNI = null; const _ni = nearestInteract; nearestInteract = function () { const r = _ni(); lastNI = r; return r; };
  for (const f in INDF) Object.defineProperty(USEN, f, { configurable: true, get() { const b = lastNI && lastNI.build, s = b && P.stn[indKey(b)], base = { ichar: "Charcoal Kiln (logs → coal)", iblast: "Blast Furnace (ore → ingots · steel)", ismill: "Steam Sawmill (logs → planks)", imach: "Machine Workshop (parts · steam engines)" }[f];
    return s && s.o ? `${base} · ${s.o[1]} ${outN(s.o[0])} ready!` : s && s.s.some(e => e) ? `${base} · working…` : base; } }); }
// 산업 시대 개막 알림
setInterval(() => { if (!started || P.st.indEra) return; if (P.st.b_ind_char || P.builds.some(b => /^ind_(char|blast|mach|smill)$/.test(b.k))) { P.st.indEra = 1; sfx('levelup', .55); banner3("⚙ The Industrial Age begins!", "Coal → Blast Furnace → Machine Workshop → Steam Engine. Build a village where machines do the work"); save(); } }, 2000);
// 산업 시대 퀘스트 (원래 퀘스트를 다 끝낸 뒤 이어져요)
const IQ = [
  { id: 'i_char', t: "Spark of Industry", goal: { k: 'st', s: 'b_ind_char', n: 1, abs: 1, t: "Build a Charcoal Kiln (B Build)" }, rew: { exp: 900, gold: 300 }, a: "Your village has grown quite a bit! Time to open the Industrial Age, when machines do the work you used to do by hand.\nFirst build a Charcoal Kiln from B Build. You can build it once your tribe reaches the Village stage (12 buildings).", p: "B Build → Charcoal Kiln! Your tribe needs to be at the Village stage.", d: "Ooh, that chimney looks the part. This is just the beginning." },
  { id: 'i_coal', t: "Jet-Black Coal", goal: { k: 'st', s: 'coal', n: 10, t: "Collect coal from the Charcoal Kiln" }, rew: { exp: 1000, gold: 350 }, a: "Press F at the Charcoal Kiln and load it with logs. 3 logs bake into 2 coal.\nIt keeps baking even while you're away. When it's done, click the right slot to take it. 10 coal!", p: "Load logs into the Charcoal Kiln (F) and take the coal when it's baked. 10 coal!", d: "Your hands are pitch black! That coal will run the Blast Furnace." },
  { id: 'i_blast', t: "Light the Blast Furnace", goal: { k: 'st', s: 'b_ind_blast', n: 1, abs: 1, t: "Build a Blast Furnace (B Build)" }, rew: { exp: 1300, gold: 450 }, a: "Now it's time to build a Blast Furnace. You'll need 4 iron ingots and 10 coal, and your tribe must be a Large Village (25 buildings).\nFeed the Blast Furnace coal and it melts ore into ingots all by itself.", p: "B Build → Blast Furnace! 4 iron ingots + 10 coal.", d: "Wow, look at those flames! The old blacksmith would weep." },
  { id: 'i_steel', t: "Age of Steel", goal: { k: 'st', s: 'steel', n: 3, t: "Collect steel from the Blast Furnace" }, rew: { exp: 1600, gold: 550 }, a: "Put 2 iron ingots and 1 coal in the Blast Furnace together to make a Steel Ingot.\nYou also have to put coal in the fuel slot below or the fire goes out. 3 steel!", p: "Blast Furnace: 2 iron ingots + 1 coal → steel. Coal in the fuel slot too! 3 steel.", d: "That bluish shine! Now that's real steel." },
  { id: 'i_mach', t: "Machine Workshop", goal: { k: 'st', s: 'b_ind_mach', n: 1, abs: 1, t: "Build a Machine Workshop (B Build)" }, rew: { exp: 1600, gold: 550 }, a: "Now build a Machine Workshop to make machines. It takes 6 iron ingots + 4 copper ingots.\nAt the workshop you can make gears, copper pipes and machine parts.", p: "B Build → Machine Workshop! 6 iron + 4 copper.", d: "Click-clack, look at the sparks fly! Now you can make anything." },
  { id: 'i_engine', t: "Chug-Chug Steam Engine", goal: { k: 'st', s: 'engine', n: 1, t: "Collect a steam engine from the Machine Workshop" }, rew: { exp: 2400, gold: 800, hp: 3 }, a: "At the workshop, turn iron ingots into gears and copper ingots into copper pipes,\nthen 2 gears + 1 copper pipe + 1 plank → machine part, and 2 steel + 2 machine parts + 2 copper pipes → Steam Engine!", p: "Gears → machine parts → steam engine, in that order! Click a recipe and the materials load themselves.", d: "A steam engine at last! Fit one and it does the work of ten." },
  { id: 'i_engup', t: "A Village Run by Machines", goal: { k: 'st', s: 'engup', n: 1, t: "Fit a steam engine to a quarry, mine, lumber mill or herb garden" }, rew: { exp: 2400, gold: 800 }, a: "If there's a quarry, mine, lumber mill or herb garden within 14 tiles of the Machine Workshop, you can press 'Fit a steam engine' in the workshop window.\nIt works twice as fast and stores twice as much!", p: "Machine Workshop window → 'Fit a steam engine'! There must be a quarry, mine, lumber mill or herb garden nearby.", d: "Puffs of smoke from the chimney! Your village is an industrial village now." },
  { id: 'i_smill', t: "Steam Sawmill", goal: { k: 'st', s: 'b_ind_smill', n: 1, abs: 1, t: "Build a Steam Sawmill (B Build)" }, rew: { exp: 3000, gold: 1200, mp: 3 }, a: "Last of all, build a Steam Sawmill. Your tribe must be a Town (45 buildings).\nIt takes 3 steel · 6 gears · 4 copper pipes · 20 planks, but it cuts 2 logs into 2 planks in a flash.", p: "B Build → Steam Sawmill! 3 steel · 6 gears · 4 copper pipes · 20 planks.", d: "Bang, bang! No more worrying about planks. You're the greatest factory boss on the continent!" }];
QUESTS.push(...IQ);
// 퀘스트 화살표: 내 기계로
{ const IQF = { coal: 'ichar', steel: 'iblast', engine: 'imach', engup: 'imach' }; const _qt = questTarget; questTarget = function () { const q = questDef(), g = q.goal; if (g.k === 'st' && IQF[g.s] && !INTR) { const L = P.builds.filter(b => (bdef(b.k) || {}).f === IQF[g.s]); if (L.length) { L.sort((a, b) => Math.hypot(a.tx * TS - P.x, a.ty * TS - P.y) - Math.hypot(b.tx * TS - P.x, b.ty * TS - P.y)); const b = L[0]; return { x: (b.tx + b.w / 2) * TS, y: (b.ty + b.h) * TS, n: bName(b), how: q.p }; } return { x: 0, y: 0, n: null, how: q.p }; }
  if (g.k === 'st' && /^b_ind_/.test(g.s)) return { x: 0, y: 0, n: null, how: q.p }; return _qt(); }; }

// ───── 확장 저장(P.ext) · 현상금 표시 · 꾸미기 상점(모자·장신구) · 풍차 ─────
/* 그림: Ninja Adventure (CC0) · Kenney Tiny Factory (CC0) · Pixel Crawler Free Pack (Anokolisa) */
if (!P.ext || typeof P.ext !== 'object') P.ext = {};
const xSC = (x, y) => window.__SC(x, y), xT = (...a) => window.__TXT(...a);
const EXT = () => (P.ext && typeof P.ext === 'object') ? P.ext : (P.ext = {});
const EXTSH = [], EXTLH = [];
window.__EXTS = () => { const e = EXT(); for (const f of EXTSH) try { f(e); } catch (x) { console.error(x); } return e; };
window.__EXTL = () => { EXT(); for (const f of EXTLH) try { f(P.ext); } catch (x) { console.error(x); } };
// 내 머리 위 추가 정보(모자·팀) — 다른 사람에게 보내요
const X2 = {}; window.__TMX = () => { const o = {}; let any = 0; for (const k in X2) { const v = X2[k](); if (v != null) { o[k] = v; any = 1; } } return any ? o : null; };
{ const _hr = handleReq; handleReq = function (o, s) { o.x2 = s && s.x2 && typeof s.x2 === 'object' ? s.x2 : null; return _hr(o, s); }; }
// 작은 창 만들기 (기존 창과 같은 모양)
function xWin(id, title, ic) { let w = $(id); if (w) return w; w = document.createElement('div'); w.id = id; w.className = 'win pn hidden xwin';
  const h = document.createElement('h2'); const im = document.createElement('img'); im.src = 'assets/' + ic + '.png'; im.alt = ''; const sp = document.createElement('span'); sp.textContent = title; h.append(im, sp);
  const x = document.createElement('button'); x.type = 'button'; x.className = 'xclose'; x.textContent = '✕'; x.addEventListener('click', () => w.classList.add('hidden')); h.appendChild(x);
  const b = document.createElement('div'); b.className = 'xbody'; w.append(h, b); document.body.appendChild(w); WINS.push(id); return w; }
const xBody = id => $(id).querySelector('.xbody');
function xBtn(p, t, fn, cls) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = t; b.addEventListener('click', fn); p.appendChild(b); return b; }
function xEl(p, tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; p.appendChild(e); return e; }
{ const st = document.createElement('style'); st.textContent = `body #rcol #hbtn{grid-template-columns:repeat(5,1fr)!important}body #rcol #hbtn .btn{padding:0 1px!important;letter-spacing:-.3px}html[lang=en] body #rcol #hbtn .btn{font-size:9px!important}.xwin h2{display:flex;align-items:center;gap:6px}.xwin h2 img{width:20px;height:20px;image-rendering:pixelated}.xwin h2 span{flex:1}.xclose{background:none;border:0;font:inherit;font-size:18px;color:#5a3418;cursor:pointer;padding:0 4px}
.xbody{overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:2px}.xrow{display:flex;align-items:center;gap:8px;background:#0000000f;border-radius:6px;padding:5px 7px}.xrow img{width:28px;height:28px;image-rendering:pixelated;flex:0 0 28px}.xrow .xt{flex:1;min-width:0;text-align:left;font-size:12px;line-height:1.35}.xrow .xt b{font-size:13px}.xrow .btn{flex:0 0 auto;min-width:74px}
.xrow.on{background:#ffd66b55;box-shadow:inset 0 0 0 2px #e8a23a}.xtabs{display:flex;gap:6px}.xtabs .btn.sel{filter:brightness(1.25) saturate(1.3)}.xsub{font-size:12px;opacity:.85;text-align:left}.xgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
#tmhud{position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:20;background:#1d1208dd;color:#fff;border:2px solid #e8a23a;border-radius:8px;padding:4px 12px;font-size:14px;font-weight:bold;pointer-events:none;text-shadow:1px 1px 0 #000;white-space:nowrap}
#tmhud .a{color:#7ec8ff}#tmhud .b{color:#ff8a7a}#tmhud.hidden{display:none}`; document.head.appendChild(st); }
// HUD 버튼(PC) · 메뉴 버튼(모바일)
function xHud(key, label, fn) { const hb = $('hbtn'); if (hb) { const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.dataset.xo = key; if (key) { const bb = document.createElement('b'); bb.textContent = key.toUpperCase(); b.append(bb); } b.append(label); b.addEventListener('click', () => { if (started) fn(); }); hb.appendChild(b); }
  const mm = document.querySelector('#mmenu .mmg'); if (mm) { const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.textContent = label; b.addEventListener('click', e => { e.preventDefault(); $('mmenu').classList.add('hidden'); if (started) fn(); }); mm.insertBefore(b, mm.firstChild); } }
const XKEYS = {}; addEventListener('keydown', e => { if (!started || chatting || (e.target && e.target.tagName === 'INPUT')) return; const k = keyOf(e); if (XKEYS[k] && !dlgOpen) { XKEYS[k](); e.preventDefault(); } });

// ── 현상금: 잡으면 얼마인지 머리 위에 ──
const btyG = m => Math.round((2.5 + m.lv * 1.9) * (m.elite ? 3 : 1) * (m.boss ? 30 : 1) * (m.chief ? 5 : 1) * goldM());
window.__BTY = (m, x, y) => { if (m.t && m.t.s === 'a') return; if (!(m.boss || m.chief || m.elite || m.wb)) return; const t = m.wb ? "Bounty · world boss big reward" : `Bounty ${btyG(m).toLocaleString()}G`; const p = (NOW * 2) % 2 < 1 ? '#ffe066' : '#ffc23a'; xT(t, x, y - 16 * DPR, p, 4); };
{ const _km = killMob; killMob = function (m) { const g0 = P.gold; _km(m); const d = P.gold - g0; if (d <= 0) return;
  if (m.boss || m.chief || m.elite) { num(m.x, m.y - m.h - 22, `+${d.toLocaleString()}G`, '#ffd66b', true); for (let i = 0; i < (m.boss ? 18 : 8); i++) coins.push({ x: m.x, y: m.y - 4, vx: rnd(-90, 90), vy: rnd(-160, -60), z: 0, t: 0 }); later(.15, () => sfx('coin', .55, 1.2)); if (m.boss) { banner0("💰 Bounty claimed!", `${m.name} · +${d.toLocaleString()}G`); shake(5); later(.3, () => sfx('bonus', .6)); } }
  if (X_ACC() === 'vamp' && !P.dead) { const h = Math.round(P.mhp * .1); P.hp = Math.min(P.mhp, P.hp + h); num(P.x, P.y - 26, '+' + h, '#7dff8a'); } }; }

// ── 꾸미기 상점: 모자 하나 + 장신구 하나 ──
const HATS = {
  miner: { n: "Miner Helmet", ic: 'ach/Mine', g: 1500, d: "Rocks and ore break 2x faster" },
  lumber: { n: "Lumberjack Cap", ic: 'ach/Harvest', g: 1500, d: "Trees fall 2x faster" },
  thief: { n: "Thief Hood", ic: 'ach/Mist', g: 3000, d: "Move speed +12%" },
  samurai: { n: "Samurai Helmet", ic: 'ach/Cut', g: 4500, d: "Attack +18%" },
  tank: { n: "Tank Helmet", ic: 'ach/Helmet', g: 4500, d: "Damage taken -22% · move -6%" },
  crown: { n: "Golden Crown", ic: 'ach/Upgrade', g: 14000, d: "EXP +30% · sparkles on your head" },
};
const ACCS = {
  turtle: { n: "Turtle Shell", ic: 'ach/Guard', g: 5000, d: "Damage taken -38% · move -20% (slow but tough)" },
  monkey: { n: "Monkey Tail", ic: 'ach/Sing', g: 5000, d: "Move +25% · attack -15% (fast but weak)" },
  vamp: { n: "Vampire Fang", ic: 'ach/Necromancy', g: 8000, d: "Heal 10% HP every time you defeat an enemy" },
  luck: { n: "Lucky Charm", ic: 'ach/LuckUpgrade', g: 6000, d: "Gold from monsters +25%" },
  thorn: { n: "Thorn Bracelet", ic: 'ach/Counter', g: 7000, d: "Reflects 60% of damage taken from monsters" },
  berserk: { n: "Berserker Necklace", ic: 'ach/AttackUpgrade', g: 9000, d: "Attack +32% · damage taken +20%" },
};
for (const k in HATS) IMGS['xh_' + k] = HATS[k].ic; for (const k in ACCS) IMGS['xa_' + k] = ACCS[k].ic;
const X_HAT = () => { const h = EXT().hat; return HATS[h] ? h : null; }, X_ACC = () => { const a = EXT().acc; return ACCS[a] ? a : null; };
const xOwn = k => (EXT().own || []).includes(k);
function xRecalc() { const h = X_HAT(), a = X_ACC(); let sp = 1, dm = 1, df = 1, ex = 1, gd = 1;
  if (h === 'thief') sp *= 1.12; if (h === 'samurai') dm *= 1.18; if (h === 'tank') { df *= .78; sp *= .94; } if (h === 'crown') ex *= 1.3;
  if (a === 'turtle') { df *= .62; sp *= .8; } if (a === 'monkey') { sp *= 1.25; dm *= .85; } if (a === 'luck') gd *= 1.25; if (a === 'berserk') { dm *= 1.32; df *= 1.2; }
  window.__HSP = sp; window.__HDM = dm; window.__HDF = df; window.__HEX = ex; window.__HGD = gd; }
EXTLH.push(xRecalc); xRecalc();
{ const _pd = playerDmg; playerDmg = function (mult) { const r = _pd(mult); if (Array.isArray(r)) r[0] *= (window.__HDM || 1) * (window.__RDM || 1); return r; }; }
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { d *= window.__HDF || 1; const h0 = P.hp; const r = _hp(d, pvp);
  if (!pvp && X_ACC() === 'thorn' && P.hp < h0) { const got = h0 - P.hp; let best = null, bd = 60; for (const m of mobs) { if (m.dead || m.wb) continue; const dd = Math.hypot(m.x - P.x, m.y - P.y); if (dd < bd) { bd = dd; best = m; } } if (best) { damageMob(best, Math.max(1, got * .6), false, P.x, P.y, 0); burst('spark', best.x, best.y - 8, 4); } } return r; }; }
{ const _ho = hitObj; hitObj = function (c, o, ox, oy) { const h = X_HAT(); if (h && NOW >= (o.hcd || 0) && CHOP[o.key]) { const [res, hp] = CHOP[o.key]; if ((h === 'miner' && res !== 'w') || (h === 'lumber' && res === 'w')) o.hp = (o.hp ?? hp) - 1; } return _ho(c, o, ox, oy); }; }
X2.h = () => { const h = X_HAT(), a = X_ACC(); return h || a ? [h || 0, a || 0] : null; };
function xDrawHat(h, a, x, y) { const s = Math.max(1, Math.round(Z / 2)) * 10; let i = 0; const n = (h ? 1 : 0) + (a ? 1 : 0); for (const [im, crown] of [[h && IMG['xh_' + h], h === 'crown'], [a && IMG['xa_' + a], 0]]) { if (!im) continue; const xx = Math.round(x - n * s / 2 - (n - 1) * 1 + i * (s + 2)), yy = Math.round(y - s); ctx.globalAlpha = .5; ctx.fillStyle = '#000'; ctx.fillRect(xx - 2, yy - 2, s + 4, s + 4); ctx.globalAlpha = 1; ctx.drawImage(im, xx, yy, s, s); if (crown && (NOW * 3) % 3 < .35) { ctx.globalAlpha = .6; ctx.fillStyle = '#fff6b0'; ctx.fillRect(xx + s * .2, yy - 2, s * .6, 2); } ctx.globalAlpha = 1; i++; } }
window.__OHS = () => { const h = X_HAT(), a = X_ACC(); if ((h || a) && !P.dead && !INTR) { const [x, y] = xSC(P.x, P.y - (P.ride ? 30 : 22)); xDrawHat(h, a, x, y - 14 * DPR); } };
window.__OHD = (o, x, y) => { const v = o.x2 && Array.isArray(o.x2.h) ? o.x2.h : null; if (!v) return; const h = HATS[v[0]] ? v[0] : null, a = ACCS[v[1]] ? v[1] : null; if (h || a) xDrawHat(h, a, x, y - 14 * DPR); };
let xShopTab = 'hat';
function openHats() { const w = xWin('hatw', "Style Shop · Hats & Accessories", 'ach/Helmet'); WINS.forEach(id => id !== 'hatw' && $(id).classList.add('hidden')); w.classList.remove('hidden'); drawHats(); }
function drawHats() { const B = xBody('hatw'); B.textContent = ''; const E = EXT(); E.own = E.own || [];
  xEl(B, 'div', 'xsub', "Wear one hat + one accessory at the same time. Buy once, keep forever · others see it above your head too");
  const tb = xEl(B, 'div', 'xtabs'); xBtn(tb, "🎩 Hats", () => { xShopTab = 'hat'; drawHats(); }, xShopTab === 'hat' ? 'sel' : ''); xBtn(tb, "💍 Accessories", () => { xShopTab = 'acc'; drawHats(); }, xShopTab === 'acc' ? 'sel' : '');
  xEl(B, 'div', 'xsub', `Gold: ${P.gold.toLocaleString()}G`);
  const L = xShopTab === 'hat' ? HATS : ACCS, slot = xShopTab === 'hat' ? 'hat' : 'acc';
  for (const k in L) { const d = L[k], on = E[slot] === k, own = xOwn(k); const r = xEl(B, 'div', 'xrow' + (on ? ' on' : '')); const im = document.createElement('img'); im.src = 'assets/' + d.ic + '.png'; r.appendChild(im);
    const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', d.n); xEl(t, 'div', '', d.d);
    if (on) xBtn(r, "Take off", () => { E[slot] = null; xRecalc(); save(); drawHats(); sfx('move', .3); });
    else if (own) xBtn(r, "Wear", () => { E[slot] = k; xRecalc(); save(); drawHats(); sfx('accept', .4); fx('boost', P.x, P.y - 10); });
    else xBtn(r, d.g.toLocaleString() + 'G', () => { if (P.gold < d.g) { toast("Not enough gold"); sfx('cancel', .3); return; } P.gold -= d.g; E.own.push(k); E[slot] = k; xRecalc(); save(); window.__logA && window.__logA('merchant', `Style ${d.n} ← ${d.g}G`);
      sfx('bonus', .6); later(.1, () => sfx('coin', .5)); fx('pillar', P.x, P.y - 16, { add: false }); burst('spark', P.x, P.y - 14, 22, { up0: 60, up1: 160 }); banner0(`✨ Got ${d.n}!`, d.d); shake(2); drawHats(); }); } }
xHud('p', "Style", () => { if ($('hatw') && !$('hatw').classList.contains('hidden')) $('hatw').classList.add('hidden'); else openHats(); }); XKEYS.p = () => { if ($('hatw') && !$('hatw').classList.contains('hidden')) $('hatw').classList.add('hidden'); else if (!anyWin()) openHats(); };

// ── 공장 건물 공용 ──
const FACI = 'fac/';
function facOB(k, img, w, h, colR, c0, c1, frames, fps, fw, fh) { IMGS['FAC_' + img] = FACI + img; OB[k] = ['FAC_' + img, 0, 0, w, h, colR, c0, c1]; if (frames) ANIM[k] = [fw || w * TS, fh || h * TS, frames, fps]; }
// ── 풍차: 접속해 있는 동안 바람으로 골드와 경험치 ──
facOB('fmill', 'mill', 4, 5, 1, 1, 2, 4, 6, 64, 80);
BUILD.push({ k: 'fmill', o: { pl: 30, s: 20, fe: 4 }, n: "Windmill", w: 10, s: 0, g: 600, f: 'fmill', lv: 2, d: "Automatic · while you're online it earns 3G + EXP every 10 seconds (up to 3 windmills) · F: see total earned" });
USEN.fmill = "Windmill (gold from wind)";
P.st.mill = 0;
{ const _ub = useBuild; useBuild = function (b) { if ((bdef(b.k) || {}).f === 'fmill') { const n = Math.min(3, P.builds.filter(x => x.k === 'fmill').length); toast(`${n} windmills spinning · ${n * 3}G every 10s · earned ${(EXT().millG || 0).toLocaleString()}G so far`); fx('smoke', (b.tx + 2) * TS, (b.ty + 1) * TS, { add: false, alpha: .4 }); return; } return _ub(b); }; }
setInterval(() => { if (!started || P.dead || document.hidden) return; const L = P.builds.filter(b => b.k === 'fmill').slice(0, 3); if (!L.length) return; const g = L.length * 3; P.gold += g; gainExp(Math.max(1, Math.round(need(P.lv) * .0015)) * L.length); const E = EXT(); E.millG = (E.millG || 0) + g; P.st.mill += g;
  for (const b of L) { const cx = (b.tx + 2) * TS, cy = b.ty * TS + 18; if (Math.abs(cx - P.x) < 260 && Math.abs(cy - P.y) < 200 && !INTR) num(cx, cy, '+3G', '#ffd66b'); } }, 10000);

// ───── 공장 자동화: 컨베이어 벨트 · 분배기 · 분류기 · 수집 상자 · 출하 상자 · 증기 보일러 · 증기관 · 자동 드릴 · 자동 벌목기 · 증류기 · 병입기 ─────
const FDX = [0, 1, 0, -1], FDY = [-1, 0, 1, 0], FDN = ['u', 'r', 'd', 'l'], FDA = ['↑', '→', '↓', '←'];
for (let i = 0; i < 4; i++) facOB('fb_' + FDN[i], 'belt_' + FDN[i], 1, 1, 0, 0, 0, 2, 6, 16, 16);
facOB('fsplit', 'split', 1, 1, 0, 0, 0); facOB('fsort', 'sorter', 1, 1, 0, 0, 0); facOB('fchest', 'chest', 1, 1, 1, 0, 0); facOB('fsell', 'sellbox', 1, 1, 1, 0, 0);
facOB('fpipe', 'pipes', 1, 1, 0, 0, 0); facOB('fboiler', 'boiler', 3, 4, 2, 0, 2, 4, 6, 48, 64);
facOB('fdrill', 'drill', 2, 2, 1, 0, 1, 4, 8, 32, 32); facOB('flogger', 'logger', 2, 2, 1, 0, 1, 4, 8, 32, 32);
facOB('fstill', 'still', 5, 5, 2, 0, 4, 5, 8, 80, 80); facOB('fbottle', 'bottler', 3, 3, 1, 0, 2, 8, 10, 48, 48);
const FBELT = new Set(['fb_u', 'fb_r', 'fb_d', 'fb_l']), FFLAT = new Set([...FBELT, 'fsplit', 'fsort', 'fpipe']);
window.__PAINTK = new Set([...FBELT, 'fpipe']); window.__FLATK = FFLAT; for (const k of FFLAT) GROUNDK.add(k);
const FSTEAM = { fdrill: 1, flogger: 1, fstill: 1, fbottle: 1 }, FMACH = { fstill: 'still', fbottle: 'bottle' };
// 새 물건: 정수 · 물약 넷
Object.assign(IT, {
  ess: { n: "Herb Essence", ic: 'fac/i_ess', d: "Still: 3 herbs + 1 water → 2 essence · turned into potions at the Bottler" },
  p_skin: { n: "Steel Skin Potion", ic: 'fac/i_pskin', use: "Drink", d: "Damage taken -40% for 3 minutes" },
  p_giant: { n: "Giant Potion", ic: 'fac/i_pgiant', use: "Drink", d: "Attack +40% for 3 minutes · you grow bigger" },
  p_invis: { n: "Invisibility Potion", ic: 'fac/i_pinvis', use: "Drink", d: "Invincible for 8 seconds · chasing monsters lose you" },
  p_heal2: { n: "Grand Healing Potion", ic: 'fac/i_pheal', use: "Drink", d: "Fully restores HP and keeps healing for 30 seconds" } });
const FPOT = ['ess', 'p_skin', 'p_giant', 'p_invis', 'p_heal2'];
for (const k of FPOT) IMGS['ic_' + k] = IT[k].ic;
Object.assign(GET, { ess: "Still: 3 herbs + 1 water", p_skin: "Bottler: 1 essence + 1 steel ingot", p_giant: "Bottler: 1 essence + 2 meat", p_invis: "Bottler: 2 essence + 1 void crystal", p_heal2: "Bottler: 1 essence + 1 honey → 2 bottles" });
Object.assign(USE, { ess: "Bottler ingredient", p_skin: "Drink · sell at the trade post", p_giant: "Drink · sell at the trade post", p_invis: "Drink · sell at the trade post", p_heal2: "Drink · sell at the trade post" });
setTimeout(() => { for (const k of FPOT) if (!TRK.includes(k)) TRK.push(k); for (const k of FPOT.slice(1)) if (!TSPEC.brew.includes(k)) TSPEC.brew.push(k); }, 0);
Object.assign(STNK, {
  still: { n: "Still", t: 10, fuel: 0, ic: 'fac/i_ess', r: [[{ herb: 3, water: 1 }, 'ess', 2]] },
  bottle: { n: "Bottler", t: 6, fuel: 0, ic: 'fac/i_pheal', r: [[{ ess: 1, steel: 1 }, 'p_skin', 1], [{ ess: 1, meat: 2 }, 'p_giant', 1], [{ ess: 2, vcrystal: 1 }, 'p_invis', 1], [{ ess: 1, honey: 1 }, 'p_heal2', 2]] } });
{ const _ui = useItem3; useItem3 = function (k) { if (!FPOT.includes(k) || k === 'ess' || !bag(k)) return _ui(k); bagTake(k, 1);
  if (k === 'p_skin' || k === 'p_giant') { P.buff[k] = NOW + 180; fx('aura', P.x, P.y - 8, { follow: P, loop: 1 }); }
  if (k === 'p_invis') { P.ifr = NOW + 8; P.buff.p_invis = NOW + 8; for (const m of mobs) if (m.aggro) { m.aggro = false; m.tgt = null; } }
  if (k === 'p_heal2') { P.hp = P.mhp; P.buff.p_heal2 = NOW + 30; num(P.x, P.y - 26, 'MAX', '#7dff8a', true); }
  fx('boost', P.x, P.y - 8, { scale: 1.4 }); burst('spark', P.x, P.y - 12, 16, { up0: 40, up1: 120 }); sfx('heal', .55, 1.1); banner0(`🧪 ${IT[k].n}!`, IT[k].d); save(); }; }
{ const _pd = playerDmg; playerDmg = function (mult) { const r = _pd(mult); if (Array.isArray(r) && P.buff.p_giant > NOW) r[0] *= 1.4; return r; }; }
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { if (P.buff.p_skin > NOW) d *= .6; return _hp(d, pvp); }; }
setInterval(() => { if (started && !P.dead && P.buff.p_heal2 > NOW && P.hp < P.mhp) P.hp = Math.min(P.mhp, P.hp + P.mhp * .02); if (started && P.buff.p_invis > NOW) for (const m of mobs) if (m.aggro) m.aggro = false; }, 500);
// 건설 목록
const FACB = [
  { k: 'fb_r', o: { fe: 1 }, n: "Conveyor Belt →", w: 0, s: 0, lv: 3, d: "Factory · hold and drag to lay a long line. Carries items toward the arrow (machine → belt → machine/box)" },
  { k: 'fb_l', o: { fe: 1 }, n: "Conveyor Belt ←", w: 0, s: 0, lv: 3, d: "Factory · belt moving left" },
  { k: 'fb_u', o: { fe: 1 }, n: "Conveyor Belt ↑", w: 0, s: 0, lv: 3, d: "Factory · belt moving up" },
  { k: 'fb_d', o: { fe: 1 }, n: "Conveyor Belt ↓", w: 0, s: 0, lv: 3, d: "Factory · belt moving down" },
  { k: 'fsplit', o: { fe: 2, gear: 2 }, n: "Splitter", w: 0, s: 0, lv: 3, d: "Factory · splits incoming items between the front, left and right belts" },
  { k: 'fsort', o: { fe: 2, gear: 2, part: 1 }, n: "Sorter", w: 0, s: 0, lv: 3, d: "Factory · sends only the item you pick (F) forward, everything else to the sides" },
  { k: 'fchest', o: { pl: 6, fe: 2 }, n: "Collector Box", w: 0, s: 0, lv: 3, d: "Factory · stores items arriving on belts (up to 500) · F: put in bag" },
  { k: 'fsell', o: { pl: 10, steel: 2 }, n: "Shipping Box", w: 0, s: 0, lv: 3, d: "Factory · F sells everything that arrived on belts to the trade post in one go (no trip to the market)" },
  { k: 'fpipe', o: { pipe: 1 }, n: "Steam Pipe", w: 0, s: 0, lv: 3, d: "Factory · hold and drag to lay; pieces connect automatically. Carries steam from the boiler to machines" },
  { k: 'fboiler', o: { steel: 4, pipe: 4, s: 30 }, n: "Steam Boiler", w: 10, s: 20, g: 400, f: 'fboiler', lv: 3, d: "Factory · build near water (within 5 tiles). Burning coal powers 4 machines connected by steam pipes" },
  { k: 'fdrill', o: { steel: 3, gear: 4, part: 2 }, n: "Auto Drill", w: 0, s: 0, g: 500, f: 'fdrill', lv: 3, d: "Factory · needs steam · digs stone/ore every 12s and pushes it onto a neighbouring belt (max 4)" },
  { k: 'flogger', o: { steel: 2, gear: 4, part: 1, pl: 10 }, n: "Auto Logger", w: 0, s: 0, g: 400, f: 'flogger', lv: 3, d: "Factory · needs steam · makes a log every 12s onto a neighbouring belt (max 4)" },
  { k: 'fstill', o: { steel: 3, pipe: 6, cu: 6 }, n: "Still", w: 10, s: 0, g: 600, f: 'fstill', lv: 4, d: "Potion factory · needs steam · 3 herbs + 1 water → 2 herb essence" },
  { k: 'fbottle', o: { steel: 4, pipe: 4, part: 2, pl: 10 }, n: "Bottler", w: 10, s: 0, g: 800, f: 'fbottle', lv: 4, d: "Potion factory · needs steam · turns essence into Steel Skin, Giant, Invisibility and Grand Healing potions" }];
BUILD.push(...FACB);
Object.assign(USEN, { fboiler: "Steam Boiler", fdrill: "Auto Drill", flogger: "Auto Logger", fstill: "Still (essence)", fbottle: "Bottler (potions)", fchest: "Collector Box", fsell: "Shipping Box", fsort: "Sorter (F: pick)" });
for (const b of FACB) { if (!b.f) b.f = b.k === 'fchest' ? 'fchest' : b.k === 'fsell' ? 'fsell' : b.k === 'fsort' ? 'fsort' : undefined; P.st['b_' + b.k] = 0; if (!b.f) delete b.f; }
P.st.fsold = P.st.fitems = P.st.potion = 0;
// 내 건물 칸 지도
const FT = new Map(); let FMACHS = [];
const fkey = b => b.k + '@' + pkey(b);
function facMap() { FT.clear(); FMACHS = []; for (const b of P.builds) { const d = OB[b.k]; if (!d) continue; for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) FT.set(K2(b.tx + x, b.ty + y), b); if (!FFLAT.has(b.k) && (FSTEAM[b.k] || INDF[(bdef(b.k) || {}).f] || b.k === 'fboiler')) FMACHS.push(b); } }
{ const _rs = rebuildSets; rebuildSets = function () { const r = _rs.apply(this, arguments); try { facMap(); facClean(); } catch (e) { console.error(e); } return r; }; }
const FX = () => { const E = EXT(); E.ch = E.ch || {}; E.sb = E.sb || {}; E.mb = E.mb || {}; E.bo = E.bo || {}; E.srt = E.srt || {}; E.fi = E.fi || []; return E; };
const bagOf = (o, k, n) => { o[k] = (o[k] || 0) + n; };
const sumOf = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
// 벨트 위 물건
let FI = []; const OCC = new Map();
EXTLH.push(E => { FI = []; OCC.clear(); for (const a of (E.fi || [])) if (Array.isArray(a) && IT[a[0]]) { const it = { k: a[0], tx: a[1] | 0, ty: a[2] | 0, d: a[3] & 3, p: .5 }; FI.push(it); OCC.set(K2(it.tx, it.ty), it); } });
EXTSH.push(E => { FX(); E.fi = FI.slice(0, 400).map(i => [i.k, i.tx, i.ty, i.d]); const all = {}; for (const i of FI) bagOf(all, i.k, 1); for (const g of ['ch', 'sb', 'mb']) for (const key in E[g]) for (const k in E[g][key]) bagOf(all, k, E[g][key][k] | 0); for (const key in E.bo) bagOf(all, 'coal', E.bo[key].c | 0); E.it = Object.entries(all).filter(e => e[1] > 0).map(e => [e[0], e[1]]); });
// 철거·썩음으로 사라진 건물의 물건은 바닥에 떨어뜨려요
function facClean() { const E = FX(), live = new Set(P.builds.map(fkey)); let ch = 0;
  for (const g of ['ch', 'sb', 'mb']) for (const key in E[g]) if (!live.has(key)) { const [, xy] = key.split('@'), [x, y] = xy.split(',').map(Number); for (const k in E[g][key]) if (E[g][key][k] > 0) dropLocal(k, E[g][key][k], (x + .5) * TS, (y + .5) * TS); delete E[g][key]; ch = 1; }
  for (const key in E.bo) if (!live.has(key)) { const [, xy] = key.split('@'), [x, y] = xy.split(',').map(Number); if (E.bo[key].c > 0) dropLocal('coal', E.bo[key].c, (x + 1) * TS, (y + 3) * TS); delete E.bo[key]; ch = 1; }
  for (let i = FI.length - 1; i >= 0; i--) { const it = FI[i], b = FT.get(K2(it.tx, it.ty)); if (!b || !(FBELT.has(b.k) || b.k === 'fsplit' || b.k === 'fsort')) { dropLocal(it.k, 1, (it.tx + .5) * TS, (it.ty + .5) * TS); OCC.delete(K2(it.tx, it.ty)); FI.splice(i, 1); ch = 1; } }
  if (ch) save(); }
// 증기: 보일러 → 증기관 → 기계
let POW = new Set(), BOIL = new Map(); // fkey → {lit, water, use}
const facNearWater = b => { for (let x = b.tx - 5; x < b.tx + b.w + 5; x++) for (let y = b.ty - 5; y < b.ty + b.h + 5; y++) if (isWaterT(x, y)) return true; return false; };
function perim(b) { const o = []; for (let x = b.tx; x < b.tx + b.w; x++) { o.push([x, b.ty - 1, 0]); o.push([x, b.ty + b.h, 2]); } for (let y = b.ty; y < b.ty + b.h; y++) { o.push([b.tx - 1, y, 3]); o.push([b.tx + b.w, y, 1]); } return o; }
function facPower() { const E = FX(); POW = new Set(); const seen = new Set(); const boils = P.builds.filter(b => b.k === 'fboiler'); BOIL = new Map();
  for (const b of boils) { const key = fkey(b), st = E.bo[key] || (E.bo[key] = { c: 0, t: 0 }); if (b._w == null || NOW > (b._wt || 0)) { b._w = facNearWater(b); b._wt = NOW + 10; } BOIL.set(key, { lit: b._w && st.c > 0, water: b._w, use: 0, b }); }
  for (const b of boils) { const bi = BOIL.get(fkey(b)); if (seen.has(fkey(b))) continue; // 이어진 보일러들 + 관을 한 덩어리로
    const net = new Set(), q = [], group = [b]; seen.add(fkey(b)); const push = (x, y) => { const k = K2(x, y); if (net.has(k)) return; const t = FT.get(k); if (!t) return; if (t.k === 'fpipe') { net.add(k); q.push([x, y]); } else if (t.k === 'fboiler' && !seen.has(fkey(t))) { seen.add(fkey(t)); group.push(t); for (const [px, py] of perim(t)) push(px, py); } };
    for (const [x, y] of perim(b)) push(x, y); while (q.length) { const [x, y] = q.pop(); for (let d = 0; d < 4; d++) push(x + FDX[d], y + FDY[d]); }
    let cap = 0; for (const g of group) if (BOIL.get(fkey(g)).lit) cap += 4; const gs = new Set(group.map(fkey));
    const cons = P.builds.filter(m => FSTEAM[m.k] && perim(m).some(([x, y]) => { const k = K2(x, y), t = FT.get(k); return net.has(k) || (t && gs.has(fkey(t))); }));
    cons.sort((a, c) => Math.hypot(a.tx - b.tx, a.ty - b.ty) - Math.hypot(c.tx - b.tx, c.ty - b.ty));
    let i = 0; for (const m of cons) { if (i >= cap) { m._nocap = 1; continue; } m._nocap = 0; POW.add(fkey(m)); i++; }
    const lit = group.filter(g => BOIL.get(fkey(g)).lit); for (let j = 0; j < i; j++) { const g = lit[Math.floor(j / 4)]; if (g) BOIL.get(fkey(g)).use++; } b._net = net; } }
const powered = b => POW.has(fkey(b));
// 증기 없으면 증류기·병입기 멈춤
{ const _tk = stnTick; stnTick = function (kind, s, free) { if (kind === 'still' || kind === 'bottle') { const key = s.__bk; if (key && !POW.has(key)) { s.p = 0; return 0; } } return _tk(kind, s, free); }; }
// 기계 열기
{ const _ub = useBuild; useBuild = function (b) { const f = (bdef(b.k) || {}).f;
  if (FMACH[b.k]) { const s = stnGet('x' + pkey(b)); Object.defineProperty(s, '__bk', { value: fkey(b), enumerable: false, configurable: true, writable: true }); openStn(FMACH[b.k], 'x' + pkey(b), { b }); if (!powered(b)) later(.05, () => toast("No steam! Connect it to a coal-burning boiler with steam pipes")); return; }
  if (b.k === 'fboiler') { openBoiler(b); return; } if (b.k === 'fchest' || b.k === 'fsell') { openBox(b); return; } if (b.k === 'fdrill' || b.k === 'flogger') { openDrill(b); return; } if (b.k === 'fsort') { openSorter(b); return; }
  return _ub(b); }; }
// 기계 → 벨트 넣고 빼기
function machStn(b) { const f = (bdef(b.k) || {}).f; if (INDF[f]) return [INDF[f], 'i' + pkey(b)]; if (FMACH[b.k]) return [FMACH[b.k], 'x' + pkey(b)]; return null; }
function machIn(b, k) { const E = FX();
  if (b.k === 'fboiler') { if (k !== 'coal') return false; const st = E.bo[fkey(b)] || (E.bo[fkey(b)] = { c: 0, t: 0 }); if (st.c >= 99) return false; st.c++; return true; }
  if (b.k === 'fchest' || b.k === 'fsell') { const g = b.k === 'fchest' ? 'ch' : 'sb', o = E[g][fkey(b)] || (E[g][fkey(b)] = {}); if (sumOf(o) >= 500) return false; bagOf(o, k, 1); return true; }
  const ms = machStn(b); if (!ms) return false; const [kind, key] = ms, S = STNK[kind], s = stnGet(key);
  if (S.coal && k === 'coal' && (s.fw || 0) < 20) { s.fw = (s.fw || 0) + 1; return true; }
  if (!S.r.some(([c]) => c[k])) return false; const e = s.s.find(e => e && e[0] === k); if (e) { if (e[1] >= 60) return false; e[1]++; return true; } const i = s.s.findIndex(e => !e); if (i < 0) return false; s.s[i] = [k, 1]; return true; }
function machOutK(b) { const E = FX(); if (b.k === 'fdrill' || b.k === 'flogger') { const o = E.mb[fkey(b)]; if (!o) return null; for (const k in o) if (o[k] > 0) return k; return null; } const ms = machStn(b); if (!ms) return null; const s = P.stn[ms[1]]; return s && s.o && s.o[1] > 0 && s.o[0][0] !== '@' && IT[s.o[0]] ? s.o[0] : null; }
function machOutTake(b, k) { const E = FX(); if (b.k === 'fdrill' || b.k === 'flogger') { const o = E.mb[fkey(b)]; o[k]--; if (o[k] <= 0) delete o[k]; return; } const s = P.stn[machStn(b)[1]]; s.o[1]--; if (s.o[1] <= 0) s.o = null; P.st.fitems++; }
const beltDir = b => FBELT.has(b.k) ? FDN.indexOf(b.k.slice(3)) : -1;
function spawnOut(b) { const k = machOutK(b); if (!k) return false; for (const [x, y] of perim(b)) { const t = FT.get(K2(x, y)); if (!t || !FBELT.has(t.k)) continue; const d = beltDir(t); const nx = x + FDX[d], ny = y + FDY[d]; if (nx >= b.tx && nx < b.tx + b.w && ny >= b.ty && ny < b.ty + b.h) continue; if (OCC.has(K2(x, y))) continue; const it = { k, tx: x, ty: y, d, p: 0 }; FI.push(it); OCC.set(K2(x, y), it); machOutTake(b, k); return true; } return false; }
// 분배기·분류기: 나갈 방향 고르기
function routeDir(t, it, din) { const opts = [din, (din + 3) % 4, (din + 1) % 4].filter(d => { const n = FT.get(K2(t.tx + FDX[d], t.ty + FDY[d])); if (!n) return false; if (FBELT.has(n.k)) return beltDir(n) !== (d + 2) % 4; return n.k === 'fchest' || n.k === 'fsell' || n.k === 'fsplit' || n.k === 'fsort' || !!machStn(n) || n.k === 'fboiler'; });
  if (!opts.length) return din; if (t.k === 'fsort') { const f = FX().srt[fkey(t)]; if (f) { if (it.k === f) return opts.includes(din) ? din : opts[0]; const side = opts.filter(d => d !== din); return side.length ? side[(t._rr = ((t._rr || 0) + 1)) % side.length] : opts[0]; } }
  return opts[(t._rr = ((t._rr || 0) + 1)) % opts.length]; }
const FSPD = 2.2; let facDirty = 0, lastF = performance.now();
function facStep() { const now = performance.now(), dt = Math.min(.25, (now - lastF) / 1000); lastF = now; if (!started) return;
  for (let i = FI.length - 1; i >= 0; i--) { const it = FI[i]; if (it.p < 1) { it.p = Math.min(1, it.p + dt * FSPD); continue; }
    const nx = it.tx + FDX[it.d], ny = it.ty + FDY[it.d], nk = K2(nx, ny), n = FT.get(nk); if (!n) continue;
    if (FBELT.has(n.k) || n.k === 'fsplit' || n.k === 'fsort') { if (OCC.has(nk)) continue; let nd = FBELT.has(n.k) ? beltDir(n) : routeDir(n, it, it.d); if (FBELT.has(n.k) && nd === (it.d + 2) % 4) continue; OCC.delete(K2(it.tx, it.ty)); it.tx = nx; it.ty = ny; it.d = nd; it.p = 0; OCC.set(nk, it); continue; }
    if (machIn(n, it.k)) { OCC.delete(K2(it.tx, it.ty)); FI.splice(i, 1); facDirty = 1; if (Math.abs((nx + .5) * TS - P.x) < 300 && Math.abs((ny + .5) * TS - P.y) < 220 && Math.random() < .3) burst('spark', (nx + .5) * TS, (ny + .5) * TS, 2, { up0: 6, up1: 20, z0: 0 }); } } }
setInterval(facStep, 40);
// 기계 일하기: 0.5초마다 꺼내기 · 4초마다 증기 기계 돌리기
let facT = 0;
setInterval(() => { if (!started) return; facT++; try { for (const b of FMACHS) if (machOutK(b)) spawnOut(b); } catch (e) { console.error(e); } if (facT % 2) return; try { facPower(); } catch (e) { console.error(e); } }, 500);
const DRILLT = 12, FMAXD = 4;
setInterval(() => { if (!started) return; const E = FX(); let ch = 0, nd = 0, nl = 0;
  for (const b of P.builds) { if (b.k !== 'fdrill' && b.k !== 'flogger') continue; if (b.k === 'fdrill' ? ++nd > FMAXD : ++nl > FMAXD) { b._over = 1; continue; } b._over = 0; if (!powered(b)) continue; b._t = (b._t || 0) + 1; if (b._t < DRILLT / 2) continue; b._t = 0;
    const o = E.mb[fkey(b)] || (E.mb[fkey(b)] = {}); if (sumOf(o) >= 30) continue; let k = 'w'; if (b.k === 'fdrill') { const r = Math.random(); k = r < .55 ? 's' : r < .73 ? 'o_cu' : r < .91 ? 'o_fe' : r < .97 ? 'o_ag' : 'o_au'; } bagOf(o, k, 1); ch = 1;
    const cx = (b.tx + 1) * TS, cy = (b.ty + 1) * TS; if (Math.abs(cx - P.x) < 300 && Math.abs(cy - P.y) < 220 && !INTR) { burst(b.k === 'fdrill' ? 'rock' : 'wood', cx, cy + 6, 3); num(cx, cy - 10, `+1 ${IT[k].n}`, '#d8f0ff'); } }
  // 보일러 석탄
  for (const [key, bi] of BOIL) { if (!bi.lit || !bi.use) continue; const st = E.bo[key]; st.t = (st.t || 0) + 6; if (st.t >= 40) { st.t = 0; st.c = Math.max(0, st.c - 1); ch = 1; } }
  // 증류기·병입기
  for (const b of P.builds) { if (!FMACH[b.k]) continue; const key = 'x' + pkey(b), s = P.stn[key]; if (!s || (stnO && stnO.key === key)) continue; Object.defineProperty(s, '__bk', { value: fkey(b), enumerable: false, configurable: true, writable: true }); const n = stnTick(FMACH[b.k], s, false); if (n) { ch = 1; if (FMACH[b.k] === 'bottle') P.st.potion += n; } }
  if (ch || facDirty) { facDirty = 0; save(); } }, 6000);
// 그림: 증기관은 이웃에 맞춰 이어지게 · 기계는 증기 있을 때만 움직이게 · 벨트 위 물건
const pipeMask = b => { let m = 0; for (let d = 0; d < 4; d++) { const t = FT.get(K2(b.tx + FDX[d], b.ty + FDY[d])); if (t && t !== b && (t.k === 'fpipe' || t.k === 'fboiler' || FSTEAM[t.k])) m |= 1 << d; } return m; };
const facIdle = o => { if (!o.mine) return false; if (FSTEAM[o.key]) return !powered(o); if (o.key === 'fboiler') { const bi = BOIL.get(fkey(o)); return !(bi && bi.lit); } return false; };
{ const _do = drawObj; drawObj = function (o, alpha = 1) {
  if (o.key === 'fpipe') { const im = IMG.FAC_pipes; if (!im) return; const m = o.mine ? pipeMask(o) : 2; if (alpha !== 1) ctx.globalAlpha = alpha; ctx.drawImage(im, m * 16, 0, 16, 16, Math.round(o.tx * TS - cam.x), Math.round(o.ty * TS - cam.y), 16, 16); ctx.globalAlpha = 1; return; }
  const an = ANIM[o.key]; if (an && OB[o.key] && OB[o.key][0].startsWith('FAC_') && facIdle(o)) { const keep = an[3]; an[3] = 0; try { _do(o, alpha); } finally { an[3] = keep; } } else _do(o, alpha);
  if (alpha === 1 && o.mine && o.key === 'fsort') { const f = FX().srt[fkey(o)]; if (f && IMG['ic_' + f]) ctx.drawImage(IMG['ic_' + f], Math.round(o.tx * TS + 3 - cam.x), Math.round(o.ty * TS + 3 - cam.y), 10, 10); }
  if (alpha === 1 && o.mine && (FSTEAM[o.key] || o.key === 'fboiler') && (o._over || o._nocap || (FSTEAM[o.key] && !powered(o))) && Math.floor(NOW * 2) % 2) { ctx.globalAlpha = .9; ctx.fillStyle = '#ff5a3a'; ctx.fillRect(Math.round((o.tx + o.w / 2) * TS - 3 - cam.x), Math.round(o.ty * TS - 8 - cam.y), 6, 6); ctx.globalAlpha = 1; } }; }
{ const _fd = drawFarmDemo; drawFarmDemo = function () { const r = _fd(); const out = Array.isArray(r) ? r : []; const vx0 = cam.x - 20, vx1 = cam.x + VWp + 20, vy0 = cam.y - 20, vy1 = cam.y + VHp + 20;
  for (const it of FI) { const x = (it.tx + .5 + FDX[it.d] * (it.p - .5)) * TS, y = (it.ty + .5 + FDY[it.d] * (it.p - .5)) * TS; if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue; out.push([-1e9 + y + 1e6, 12, { k: it.k, x, y: y + 4, z: -4 }]); } return out; }; }
// 증기 효과
setInterval(() => { if (!started || INTR || document.hidden) return; for (const [, bi] of BOIL) { const b = bi.b; if (!bi.lit || Math.abs((b.tx + 1.5) * TS - P.x) > 400 || Math.abs((b.ty + 2) * TS - P.y) > 300) continue; if (Math.random() < .6) fx('smoke', (b.tx + 1.5) * TS + rnd(-3, 3), b.ty * TS + 6, { add: false, alpha: .55, scale: .8 });
    if (b._net && b._net.size && Math.random() < .5) { const a = [...b._net]; const k = a[Math.floor(Math.random() * a.length)], x = Math.floor(k / 65536) - 32768, y = k % 65536 - 32768; if (!isNaN(x)) fx('smoke', (x + .5) * TS, (y + .3) * TS, { add: false, alpha: .3, scale: .35 }); } }
  for (const b of P.builds) if ((b.k === 'fdrill' || b.k === 'flogger') && powered(b) && Math.random() < .25 && Math.abs(b.tx * TS - P.x) < 360 && Math.abs(b.ty * TS - P.y) < 260) burst(b.k === 'fdrill' ? 'rockg' : 'wood', (b.tx + 1) * TS, (b.ty + 2) * TS - 2, 1); }, 300);
// ── 창: 보일러 ──
function facWin(title, ic) { const w = xWin('facw', title, ic); WINS.forEach(id => id !== 'facw' && $(id).classList.add('hidden')); w.classList.remove('hidden'); w.querySelector('h2 span').textContent = title; w.querySelector('h2 img').src = 'assets/' + ic + '.png'; return xBody('facw'); }
let facOpen = null; setInterval(() => { if (facOpen && $('facw') && !$('facw').classList.contains('hidden')) facOpen(); else facOpen = null; }, 1000);
function openBoiler(b) { const draw = () => { const B = facWin("Steam Boiler", 'fac/i_p_tank'); B.textContent = ''; const E = FX(), st = E.bo[fkey(b)] || (E.bo[fkey(b)] = { c: 0, t: 0 }), bi = BOIL.get(fkey(b)) || {}, water = b._w ?? facNearWater(b);
    xEl(B, 'div', 'xsub', water ? (st.c > 0 ? `🔥 Burning · sending steam (running ${bi.use || 0}/4 machines)` : "Out of coal, the fire went out") : "💧 Not near water (within 5 tiles), so no steam! Build it next to a river or lake");
    const r = xEl(B, 'div', 'xrow'); const im = document.createElement('img'); im.src = 'assets/ind/i_coal.png'; r.appendChild(im); const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', `Coal ${st.c} / 99`); xEl(t, 'div', '', "Burns 1 coal every 40s while machines run · coal carried in on belts goes in too");
    const add = n => { n = Math.min(n, P.res.coal || 0, 99 - st.c); if (n <= 0) { toast(P.res.coal ? "The boiler is full" : "No coal · bake some at the Charcoal Kiln"); return; } P.res.coal -= n; st.c += n; sfx('fire', .4); fx('smoke', (b.tx + 1.5) * TS, b.ty * TS + 6, { add: false }); save(); draw(); };
    const o = xEl(B, 'div', 'opts2'); xBtn(o, "Add 10 coal", () => add(10)); xBtn(o, "Add all coal", () => add(99));
    xEl(B, 'div', 'xsub', "Connect steam pipes from the boiler to the Auto Drill, Auto Logger, Still and Bottler. Machines touching the boiler directly also work. One boiler = 4 machines."); };
  facOpen = draw; draw(); }
// ── 창: 수집 상자 · 출하 상자 ──
function openBox(b) { const sell = b.k === 'fsell'; const draw = () => { const B = facWin(sell ? "Shipping Box" : "Collector Box", sell ? 'ach/Money' : 'it/chest'); B.textContent = ''; const E = FX(), g = sell ? 'sb' : 'ch', o = E[g][fkey(b)] || (E[g][fkey(b)] = {});
    const ks = Object.keys(o).filter(k => o[k] > 0); xEl(B, 'div', 'xsub', ks.length ? `Items inside ${sumOf(o)} / 500` : "Empty · put it at the end of a belt and items pile up");
    const gr = xEl(B, 'div', 'xgrid'); for (const k of ks) { const r = xEl(gr, 'div', 'xrow'); const im = document.createElement('img'); im.src = 'assets/' + IT[k].ic + '.png'; r.appendChild(im); const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', IT[k].n); xEl(t, 'div', '', `× ${o[k]}${sell && TRK.includes(k) ? ` · about ${Math.round((tpOf(k)[0] || 0) * o[k]).toLocaleString()}G` : sell ? " · the trade post doesn't buy this" : ''}`); }
    const op = xEl(B, 'div', 'opts2');
    xBtn(op, "Put everything in bag", () => { let n = 0; for (const k of ks) { if (bagAdd(k, o[k])) { n += o[k]; delete o[k]; } } if (n) { num(P.x, P.y - 26, `+${n}`, '#ffe08a', true); sfx('coin', .4, 1.2); } save(); draw(); });
    if (sell) xBtn(op, "💰 Sell all to trade post", async () => { const L = ks.filter(k => TRK.includes(k)); if (!L.length) { toast("Nothing here the trade post buys"); return; } let tot = 0;
      for (const k of L) { const n = o[k]; delete o[k]; bagAdd(k, n); const got = bagTake(k, n); save(); const r = await mkReq({ t: 'mk_tsell', k, n: got.n, s: myVT() }); if (!r || !r.ok) { bagAdd(k, got.n, got.t); toast((r && r.m) || "Couldn't sell"); continue; } P.gold += r.g; tot += r.g; P.st.sold = (P.st.sold || 0) + r.g; P.st.fsold += r.g; MK.tp = r.tp || MK.tp; }
      if (tot) { num(P.x, P.y - 28, `+${tot.toLocaleString()}G`, '#ffd66b', true); for (let i = 0; i < 10; i++) coins.push({ x: (b.tx + .5) * TS, y: (b.ty + .5) * TS, vx: rnd(-60, 60), vy: rnd(-120, -50), z: 0, t: 0 }); sfx('coin', .6); later(.2, () => sfx('bonus', .5)); banner0("💰 Shipped!", `Sold factory goods for ${tot.toLocaleString()}G`); questTick(); }
      save(); draw(); }); };
  if (sell && !(MK.tp && Object.keys(MK.tp).length)) mkReq({ t: 'mk_open' }).then(r => { if (r && r.tp) MK.tp = r.tp; if (facOpen === draw) draw(); }).catch(() => {});
  facOpen = draw; draw(); }
// ── 창: 드릴·벌목기 ──
function openDrill(b) { const draw = () => { const dr = b.k === 'fdrill'; const B = facWin(dr ? "Auto Drill" : "Auto Logger", dr ? 'icon/Rock' : 'icon/ToolAxe'); B.textContent = ''; const E = FX(), o = E.mb[fkey(b)] || (E.mb[fkey(b)] = {});
    xEl(B, 'div', 'xsub', b._over ? (dr ? "⚠ Only 4 Auto Drills can run" : "⚠ Only 4 Auto Loggers can run") : powered(b) ? `⚙ Running on steam · one every ${DRILLT}s · add a belt pointing away and it ships items automatically` : "⚠ No steam · connect a coal-burning boiler with steam pipes");
    const ks = Object.keys(o).filter(k => o[k] > 0); const gr = xEl(B, 'div', 'xgrid'); for (const k of ks) { const r = xEl(gr, 'div', 'xrow'); const im = document.createElement('img'); im.src = 'assets/' + IT[k].ic + '.png'; r.appendChild(im); const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', IT[k].n); xEl(t, 'div', '', `× ${o[k]}`); }
    if (!ks.length) xEl(B, 'div', 'xsub', "Nothing stored (holds up to 30)");
    const op = xEl(B, 'div', 'opts2'); xBtn(op, "Put in bag", () => { let n = 0; for (const k of ks) if (bagAdd(k, o[k])) { n += o[k]; delete o[k]; } if (n) { num(P.x, P.y - 26, `+${n}`, '#ffe08a', true); sfx('coin', .4, 1.2); } save(); draw(); }); };
  facOpen = draw; draw(); }
// ── 창: 분류기 ──
function openSorter(b) { const B = facWin("Sorter · pick the item to send forward", 'ach/Permutation'); B.textContent = ''; const E = FX(), cur = E.srt[fkey(b)];
  xEl(B, 'div', 'xsub', `Now: ${cur ? IT[cur].n + " only goes forward, the rest to the sides" : "Nothing picked (splits like a Splitter)"}`); const gr = xEl(B, 'div', 'xgrid');
  const L = [...new Set(['s', 'w', 'o_cu', 'o_fe', 'o_ag', 'o_au', 'cu', 'fe', 'ag', 'au', 'coal', 'steel', 'gear', 'pipe', 'part', 'pl', 'ess', 'p_skin', 'p_giant', 'p_invis', 'p_heal2'])].filter(k => IT[k]);
  for (const k of [null, ...L]) { const r = xEl(gr, 'div', 'xrow' + (cur === k ? ' on' : '')); if (k) { const im = document.createElement('img'); im.src = 'assets/' + IT[k].ic + '.png'; r.appendChild(im); } const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', k ? IT[k].n : "Don't pick"); r.style.cursor = 'pointer'; r.addEventListener('click', () => { if (k) E.srt[fkey(b)] = k; else delete E.srt[fkey(b)]; sfx('accept', .3); save(); openSorter(b); }); } }
// 공장 퀘스트 (산업 시대 다음)
QUESTS.push(
  { id: 'f_boiler', t: "The Power of Steam", goal: { k: 'st', s: 'b_fboiler', n: 1, abs: 1, t: "Build a Steam Boiler (near water)" }, rew: { exp: 3200, gold: 900 }, a: "Time to build a real factory! Put a 「Steam Boiler」 next to a river or lake.\nBurn coal and the steam runs 4 machines connected with steam pipes.", p: "B Build → Steam Boiler (within 5 tiles of water). 4 steel · 4 copper pipe · 30 stone" },
  { id: 'f_drill', t: "The Drill That Digs Alone", goal: { k: 'st', s: 'b_fdrill', n: 1, abs: 1, t: "Build an Auto Drill and connect steam pipes" }, rew: { exp: 3500, gold: 1000 }, a: "Build an 「Auto Drill」 and connect it to the boiler with steam pipes. It digs stone and ore by itself every 12 seconds.\nLay a conveyor belt pointing away next to it and it ships things out on its own.", p: "B Build → Auto Drill · connect to the boiler with steam pipes (drag to lay)" },
  { id: 'f_items', t: "Rolling Conveyors", goal: { k: 'st', s: 'fitems', n: 20, t: "20 items pushed onto belts by machines" }, rew: { exp: 4000, gold: 1200 }, a: "Now link machines with belts. Lay a belt pointing away next to a furnace or workshop and finished goods ride out by themselves.\nPut a 「Collector Box」 at the end and they pile up neatly. 20 of them!", p: "Belt pointing away from a workstation (furnace, workshop…) → Collector Box" },
  { id: 'f_potion', t: "Potion Factory", goal: { k: 'st', s: 'potion', n: 5, t: "Make 5 potions with the Bottler" }, rew: { exp: 5000, gold: 1600 }, a: "Distill essence from 3 herbs + 1 water at the Still, then bottle Steel Skin, Giant, Invisibility and Grand Healing potions.\nPotions sell high at the trade post. 5 bottles!", p: "Still (3 herbs + 1 water) → Bottler (essence + ingredient) · both need steam" },
  { id: 'f_sell', t: "Factory Boss", goal: { k: 'st', s: 'fsold', n: 3000, t: "Earn 3,000G with Shipping Boxes" }, rew: { exp: 6000, gold: 2000, hp: 3 }, a: "Put a 「Shipping Box」 at the end of a belt and one F sells it all to the trade post. No trip to the market!\nEarn 3,000G with your factory.", p: "Collect goods in a Shipping Box, then F → Sell all to trade post" });

// ───── 조립대: 부품 만들기 · 로봇 조립 · 나만의 무기 조립 ─────
facOB('fasm', 'asm', 5, 5, 2, 0, 4, 12, 10, 80, 80);
BUILD.push({ k: 'fasm', o: { steel: 6, part: 4, gear: 6 }, n: "Assembly Bench", w: 20, s: 0, g: 1500, f: 'fasm', lv: 4, d: "Factory · F: make robot and weapon parts, then assemble your own robots and weapons" });
USEN.fasm = "Assembly Bench (robots · weapons)"; P.st.b_fasm = 0; P.st.robot = 0; P.st.cweap = 0;
// 로봇 부품 (재료 칸)
const RP = {
  rp_frame: { n: "Robot Body", ic: 'fac/i_p_frame', c: { steel: 3, part: 1 }, d: "1 for every robot" },
  rp_leg: { n: "Robot Legs", ic: 'fac/i_p_leg', c: { gear: 4, steel: 1 }, d: "1 for every robot" },
  rp_head: { n: "Combat Brain", ic: 'fac/i_p_head', c: { part: 2, gem: 1 }, d: "Head: finds and fights monsters around you" },
  rp_head2: { n: "Collector Brain", ic: 'fac/i_p_head2', c: { part: 2, au: 1 }, d: "Head: picks up dropped items and brings them to you" },
  rp_drill: { n: "Drill Arm", ic: 'fac/i_p_drill', c: { steel: 2, gear: 3 }, d: "Arm: rapid repeated stabs" },
  rp_saw: { n: "Spinning Saw Arm", ic: 'fac/i_p_saw', c: { steel: 2, gear: 2, fe: 2 }, d: "Arm: slices every enemy around at once" },
  rp_cannon: { n: "Steam Cannon Arm", ic: 'fac/i_p_cannon', c: { steel: 3, pipe: 3, coal: 4 }, d: "Arm: fires shells from afar, boom! splash damage" },
  rp_claw: { n: "Magnet Claw Arm", ic: 'fac/i_p_arm', c: { fe: 4, cu: 3, gear: 1 }, d: "Arm: grabs tight! pulls nearby items in" },
  rp_core: { n: "Steam Core", ic: 'fac/i_p_core', c: { engine: 1, pipe: 2 }, d: "Optional: each adds +40% robot power (max 3)" } };
for (const k in RP) { IT[k] = { n: RP[k].n, ic: RP[k].ic, res: 1, d: RP[k].d + " · made at the Assembly Bench" }; IMGS['ic_' + k] = RP[k].ic; RESK.push(k); RESL.push([k, RP[k].n, null]); ORN[k] = RP[k].n; P.res[k] = P.res[k] || 0; GET[k] = "Assembly Bench → Make parts: " + Object.entries(RP[k].c).map(([a, b]) => `${(IT[a] || {}).n || a} ${b}`).join(' + '); USE[k] = "Robot assembly at the Assembly Bench"; }
const RARM = { rp_drill: { n: "Drill", cd: .55, m: 1.25, r: 16 }, rp_saw: { n: "Saw", cd: 1.0, m: 1.1, r: 30, aoe: 1 }, rp_cannon: { n: "Cannon", cd: 1.7, m: 2.4, r: 150, gun: 1 }, rp_claw: { n: "Claw", cd: .9, m: 1.0, r: 18, mag: 1 } };
const RHEAD = { rp_head: { n: "Combat", ch: 'RobotGreen' }, rp_head2: { n: "Collector", ch: 'RobotGrey' } };
for (const c of ['RobotGreen', 'RobotGrey', 'RobotCamouflage']) { IMGS['c_' + c] = 'c/' + c; IMGS['f_' + c] = 'c/' + c + '_f'; }
IMGS.ic__rball = 'it/CanonBall';
// 나만의 무기
const CWB = { blade: { n: "Sword", c: { steel: 3 }, pow: 1.6 }, axe: { n: "Axe", c: { steel: 2, pl: 4 }, pow: 1.7, chop: 2 }, hammer: { n: "Hammer", c: { steel: 4 }, pow: 2.05 }, lance: { n: "Lance", c: { steel: 2, w: 4 }, pow: 1.5, crit: .12 }, gun: { n: "Steam Gun", c: { steel: 3, pipe: 3, part: 1 }, pow: 3.0, gun: 1 } };
const CWG = { wood: { n: "Wooden Grip", c: { pl: 2 } }, steel: { n: "Steel Grip", c: { steel: 1 }, pow: .2 }, gold: { n: "Golden Grip", c: { au: 2 }, pow: .1, crit: .06 }, mith: { n: "Mithril Grip", c: { mi: 2 }, pow: .35 } };
const CWC = { none: { n: "Plain Iron", c: {} }, fire: { n: "Fire Core", c: { sunst: 1 }, pow: .3 }, ice: { n: "Ice Core", c: { frost: 3 }, pow: .25 }, bolt: { n: "Thunder Core", c: { vcrystal: 1 }, pow: .2, crit: .1 }, eng: { n: "Steam Engine", c: { engine: 1 }, pow: .6 } };
const CWS = { blade: { none: 'Sword', fire: 'SwordFire', ice: 'SwordIce', bolt: 'KatanaThunder', eng: 'BigSwordMithril' }, axe: { none: 'Axe', fire: 'AxeSun', ice: 'Axe', bolt: 'Axe', eng: 'AxeTool' }, hammer: { none: 'Hammer', fire: 'HammerGold', ice: 'Hammer', bolt: 'Hammer', eng: 'HammerTitan' }, lance: { none: 'Lance', fire: 'LanceBronze', ice: 'LanceKnight', bolt: 'LanceStorm', eng: 'Lance2' },
  gun: { none: 'Rifle', fire: 'Shotgun', ice: 'Sniper', bolt: 'Smg', eng: 'Auto' } };
for (const b in CWS) for (const c in CWS[b]) { const w = CWS[b][c]; if (!GUNS.has(w)) { IMGS['w_' + w] = 'i/w_' + w; WNAMES.add(w); } }
function cwDef(sp) { const B = CWB[sp.b], G = CWG[sp.g], C = CWC[sp.c]; if (!B || !G || !C) return null; const w = CWS[sp.b][sp.c]; const pow = +(B.pow + (G.pow || 0) + (C.pow || 0)).toFixed(2), crit = (B.crit || 0) + (G.crit || 0) + (C.crit || 0);
  const d = { n: String(sp.n || `${C.n === "Plain Iron" ? '' : C.n.replace(" Core", '').replace("Steam Engine", "Steam") + ' '}${B.n}`).slice(0, 14), wp: w, pow, cw: 1, life: 30 * 1440 * MIN, rot: 7 * 1440 * MIN, deg: 1 };
  if (crit) d.crit = +crit.toFixed(2); if (B.chop) d.chop = B.chop;
  if (B.gun) { Object.assign(d, { gun: 'bullet', proj: 'bullet', bang: 1, spd: 360, cd: .75, ic: 'it/Rifle' }); if (sp.c === 'fire') Object.assign(d, { pow: +(pow * .45).toFixed(2), pellets: 5, spread: .13, cost: 2, range: .3, cd: 1.2 }); if (sp.c === 'bolt') Object.assign(d, { pow: +(pow * .5).toFixed(2), cd: .17, ic: 'it/Smg' }); if (sp.c === 'ice') Object.assign(d, { pow: +(pow * 1.5).toFixed(2), cd: 1.5, spd: 500, pierce: 1 }); if (sp.c === 'eng') Object.assign(d, { pow: +(pow * 1.2).toFixed(2), cd: 1.0, pierce: 1 }); }
  else d.ic = 'w/' + w;
  d.d = `Hand-built weapon · ${B.n} + ${G.n} + ${C.n} · power ${d.pow}${d.crit ? ` · crit +${Math.round(d.crit * 100)}%` : ''}${d.chop ? " · 2x wood" : ''}${d.pellets ? " · spread shot" : ''}${d.pierce ? " · piercing" : ''}`; return d; }
function cwReg(sp) { const d = cwDef(sp); if (!d) return null; const k = 'cw_' + sp.id; IT[k] = d; if (!IMG['ic_' + k]) { const im = new Image(); im.src = 'assets/' + d.ic + '.png'; IMG['ic_' + k] = im; } IMGS['ic_' + k] = d.ic; USE[k] = "Weapon (equipped)"; GET[k] = "A weapon you built at the Assembly Bench"; return k; }
EXTLH.push(E => { for (const sp of (E.cw || [])) cwReg(sp); });
// 로봇들
const RB = []; let rbSeq = 0;
function rbSync() { const E = EXT(); const on = (E.rb || []).filter(r => r.on).slice(0, 3); for (let i = RB.length - 1; i >= 0; i--) if (!on.includes(RB[i].rec)) RB.splice(i, 1);
  for (const r of on) if (!RB.some(x => x.rec === r)) { const h = RHEAD[r.h] || RHEAD.rp_head; RB.push({ rec: r, ch: r.ch || h.ch, name: r.n, x: P.x + rnd(-10, 10), y: P.y + rnd(4, 10), dir: 0, walk: 0, moving: false, atk: 0, atkLen: .3, until: 1e12, cd: 0, slot: 0, tg: null }); RB.forEach((a, i) => a.slot = i); } }
EXTLH.push(() => setTimeout(rbSync, 0));
const RBALL = [];
function rbPow(r) { return (1 + (r.core || 0) * .4) * (6 + P.lv * 3.6); }
function rbUpd(dt) { if (!started) return; for (const a of RB) { const r = a.rec, arm = RARM[r.a] || RARM.rp_drill, head = r.h; a.moving = false;
    if (P.dead || INTR) { a.x = P.x; a.y = P.y + 6; continue; }
    let tg = null, bd = head === 'rp_head' ? 150 : 60; for (const m of mobs) { if (!hostile(m) || m.wb) continue; const d = Math.hypot(m.x - a.x, m.y - a.y); if (d < bd && Math.hypot(m.x - P.x, m.y - P.y) < 220) { bd = d; tg = m; } }
    let goal = null; if (head === 'rp_head2' || arm.mag) { let gb = head === 'rp_head2' ? 170 : 90, gi = null; for (const g of GI) { if (g.z < -2 || NOW - (g.born || 0) < .3) continue; const d = Math.hypot(g.x - a.x, g.y - a.y); if (d < gb && Math.hypot(g.x - P.x, g.y - P.y) > 14) { gb = d; gi = g; } } if (gi && (!tg || head === 'rp_head2')) { goal = gi; tg = head === 'rp_head2' ? null : tg; } }
    if (NOW < a.atk) continue;
    if (tg && !(head === 'rp_head2' && goal)) { a.dir = dirOf(tg.x - a.x, tg.y - a.y); const reach = arm.r + (tg.r || 6);
      if (bd > reach) { a.moving = moveEnt(a, (tg.x - a.x) / bd * 74 * dt, (tg.y - a.y) / bd * 74 * dt); }
      else if (NOW > a.cd) { a.cd = NOW + arm.cd; a.atk = NOW + .3; const dmg = rbPow(r) * arm.m * rnd(.9, 1.1), m0 = tg;
        if (arm.gun) { RBALL.push({ x: a.x, y: a.y - 10, tx: m0.x, ty: m0.y - 6, t: 0, d: Math.hypot(m0.x - a.x, m0.y - a.y), dmg, m: m0 }); sfx('boom2', .25, 1.4); fx('smoke', a.x, a.y - 10, { add: false, alpha: .5, scale: .5 }); }
        else later(.12, () => { if (arm.aoe) { fx('bigspin', a.x, a.y - 8, { fps: 20, scale: .8 }); for (const m of mobs) if (hostile(m) && !m.wb && Math.hypot(m.x - a.x, m.y - a.y) < arm.r + 8) damageMob(m, Math.round(dmg), false, a.x, a.y, 1); sfx('slash2', .3, 1.3); }
          else if (!m0.dead) { fx(arm.mag ? 'claw' : 'cut', m0.x, m0.y - 8, { fps: 24 }); damageMob(m0, Math.round(dmg), Math.random() < .12, a.x, a.y, 1); burst('spark', m0.x, m0.y - 8, 4); sfx('hit', .25, 1.5); } }); } }
    else if (goal) { const d = Math.hypot(goal.x - a.x, goal.y - a.y); a.dir = dirOf(goal.x - a.x, goal.y - a.y); if (d > 8) a.moving = moveEnt(a, (goal.x - a.x) / d * 90 * dt, (goal.y - a.y) / d * 90 * dt); else { goal.x = P.x; goal.y = P.y; goal.vx = goal.vy = 0; burst('spark', a.x, a.y - 8, 3); a.atk = NOW + .25; if (arm.mag) fx('claw', a.x, a.y - 6); } }
    else { const ang = [2.6, .55, 1.57][a.slot % 3], tx = P.x + Math.cos(ang) * 34, ty = P.y + 6 + Math.sin(ang) * 16, d = Math.hypot(tx - a.x, ty - a.y);
      if (d > 240) { a.x = P.x; a.y = P.y; } else if (d > 10) { a.dir = dirOf(tx - a.x, ty - a.y); a.moving = moveEnt(a, (tx - a.x) / d * (d > 60 ? 110 : 75) * dt, (ty - a.y) / d * (d > 60 ? 110 : 75) * dt); } }
    if (arm.mag) for (const g of GI) { const d = Math.hypot(g.x - a.x, g.y - a.y); if (d < 70 && d > 4 && g.z >= -2) { g.x += (P.x - g.x) * Math.min(1, dt * 2); g.y += (P.y - g.y) * Math.min(1, dt * 2); } }
    if (a.moving) a.walk += dt; }
  for (let i = RBALL.length - 1; i >= 0; i--) { const b = RBALL[i]; b.t += dt * 260 / Math.max(20, b.d); if (b.t >= 1) { RBALL.splice(i, 1); fx('explosion', b.tx, b.ty, { scale: .8 }); sfx('boom', .25, 1.3); shake(1); for (const m of mobs) if (hostile(m) && !m.wb && Math.hypot(m.x - b.tx, m.y - b.ty) < 26) damageMob(m, Math.round(m === b.m ? b.dmg : b.dmg * .5), false, b.x, b.y, 1); } } }
let rbLast = performance.now();
{ const _fd = drawFarmDemo; drawFarmDemo = function () { const now = performance.now(), dt = Math.min(.1, (now - rbLast) / 1000); rbLast = now; try { rbUpd(dt); } catch (e) { console.error(e); } const r = _fd(); const out = Array.isArray(r) ? r : [];
  for (const a of RB) out.push([a.y, 6, a]); for (const b of RBALL) { const x = b.x + (b.tx - b.x) * b.t, y = b.y + (b.ty - b.y) * b.t - Math.sin(b.t * Math.PI) * Math.min(40, b.d * .3); out.push([y + 20, 12, { k: '_rball', x, y, z: 0 }]); } return out; }; }
{ const _oh = window.__OHS; window.__OHS = () => { if (_oh) _oh(); if (INTR) return; for (const a of RB) { const [x, y] = xSC(a.x, a.y - 20); xT(`🤖 ${a.name}`, x, y, '#8ff0ff'); } }; }
// 로봇은 다른 사람 화면에도 보여요 (이름·모양·위치만)
X2.rb = () => RB.length && !INTR ? RB.map(a => [a.ch, Math.round(a.x), Math.round(a.y), a.dir, a.moving ? 1 : 0, String(a.name).slice(0, 12)]) : null;
const ORB = new Map();
{ const _fd = drawFarmDemo; drawFarmDemo = function () { const r = _fd(); const out = Array.isArray(r) ? r : []; for (const [, o] of others) { const L = o.x2 && Array.isArray(o.x2.rb) ? o.x2.rb.slice(0, 3) : null; if (!L) continue; o.rbe = o.rbe || []; o.rbe.length = L.length;
    L.forEach((v, i) => { if (!Array.isArray(v) || !/^Robot(Green|Grey|Camouflage)$/.test(v[0])) return; const e = o.rbe[i] || (o.rbe[i] = { x: v[1], y: v[2], walk: 0, until: 1e12, atk: 0 }); e.ch = v[0]; e.x += (v[1] - e.x) * .25; e.y += (v[2] - e.y) * .25; e.dir = v[3] | 0; e.moving = !!v[4]; if (e.moving) e.walk += .016; e.name = censor(String(v[5] || '')); out.push([e.y, 6, e]); }); } return out; }; }
{ const _od = window.__OHD; window.__OHD = (o, x, y) => { if (_od) _od(o, x, y); for (const e of (o.rbe || [])) if (e && e.ch) { const [ex, ey] = xSC(e.x, e.y - 20); xT(`🤖 ${e.name}`, ex, ey, '#8ff0ff'); } }; }
// ── 조립대 창 ──
let asmTab = 'robot', asmSel = { a: 'rp_drill', h: 'rp_head', core: 0, ch: 'RobotGreen', n: '' }, cwSel = { b: 'blade', g: 'steel', c: 'none', n: '' };
const asmCost = c => Object.entries(c).map(([k, n]) => `${(IT[k] || {}).n || k} ${n}`).join(' + ') || "Free";
const asmCanPay = c => Object.entries(c).every(([k, n]) => bag(k) >= n), pay = c => { for (const [k, n] of Object.entries(c)) bagTake(k, n); };
const lackTxt = c => Object.entries(c).filter(([k, n]) => bag(k) < n).map(([k, n]) => `${n - bag(k)} ${(IT[k] || {}).n || k}`).join(', ');
function celebrate(title, sub) { sfx('levelup', .6); later(.15, () => sfx('boom', .45)); later(.35, () => sfx('bonus', .6)); fx('pillar', P.x, P.y - 18, { add: false, scale: 1.4 }); later(.1, () => fx('explosion', P.x, P.y - 10, { scale: 1.3 })); burst('spark', P.x, P.y - 14, 40, { up0: 90, up1: 240 }); shake(6); P.cheer = NOW + 1.6; banner0(title, sub); log(`★ ${title} — ${sub}`, 'sys'); }
function openAsm() { const w = xWin('asmw', "Assembly Bench", 'ach/Repair'); WINS.forEach(id => id !== 'asmw' && $(id).classList.add('hidden')); w.classList.remove('hidden'); drawAsm(); }
function itemRow(p, k, sub, btn, fn, on) { const r = xEl(p, 'div', 'xrow' + (on ? ' on' : '')); const im = document.createElement('img'); im.src = 'assets/' + (IT[k] ? IT[k].ic : k) + '.png'; r.appendChild(im); const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', IT[k] ? IT[k].n : ''); if (sub) xEl(t, 'div', '', sub); if (btn) xBtn(r, btn, fn); return r; }
function pickRow(p, label, opts, cur, set) { const r = xEl(p, 'div', 'xtabs'); r.style.flexWrap = 'wrap'; xEl(r, 'b', '', label).style.cssText = 'font-size:12px;align-self:center;min-width:52px'; for (const [k, t] of opts) xBtn(r, t, () => { set(k); drawAsm(); }, cur === k ? 'sel' : ''); }
function drawAsm() { const B = xBody('asmw'); B.textContent = ''; const E = EXT(); E.rb = E.rb || []; E.cw = E.cw || [];
  const tb = xEl(B, 'div', 'xtabs'); for (const [k, t] of [['robot', "🤖 Build robots"], ['weap', "⚔ Build weapon"], ['part', "🔩 Make parts"], ['mine', `📋 My robots ${E.rb.length}`]]) xBtn(tb, t, () => { asmTab = k; drawAsm(); }, asmTab === k ? 'sel' : '');
  if (asmTab === 'part') { xEl(B, 'div', 'xsub', "Parts go into the materials slots. One robot = body + legs + brain (head) + arm (+ 0–3 steam cores)");
    for (const k in RP) itemRow(B, k, `${RP[k].d} · ${asmCost(RP[k].c)} · owned ${bag(k)}`, "Craft", () => { if (!asmCanPay(RP[k].c)) { toast("Missing: " + lackTxt(RP[k].c)); sfx('cancel', .3); return; } pay(RP[k].c); bagAdd(k, 1); sfx('impact', .4, 1.4); burst('spark', P.x, P.y - 12, 8); num(P.x, P.y - 26, `${RP[k].n} +1`, '#ffe08a', true); save(); drawAsm(); }); return; }
  if (asmTab === 'robot') { const s = asmSel; xEl(B, 'div', 'xsub', "Pick parts and assemble your own robot. Up to 3 follow you (store up to 6)");
    pickRow(B, "Brain", Object.entries(RHEAD).map(([k, v]) => [k, `${v.n} (${bag(k)})`]), s.h, v => s.h = v);
    pickRow(B, "Arm", Object.entries(RARM).map(([k, v]) => [k, `${v.n} (${bag(k)})`]), s.a, v => s.a = v);
    pickRow(B, "Core", [0, 1, 2, 3].map(n => [n, n ? `×${n}` : "None"]), s.core, v => s.core = v);
    pickRow(B, "Color", [['RobotGreen', "Green"], ['RobotGrey', "Grey"], ['RobotCamouflage', "Camo"]], s.ch, v => s.ch = v);
    const need = { rp_frame: 1, rp_leg: 1, [s.h]: 1, [s.a]: 1 }; if (s.core) need.rp_core = s.core;
    const pv = xEl(B, 'div', 'xrow'); const fc = document.createElement('img'); fc.src = `assets/c/${s.ch}_f.png`; fc.style.cssText = 'width:48px;height:48px;flex:0 0 48px'; pv.appendChild(fc); const t = xEl(pv, 'div', 'xt'); xEl(t, 'b', '', `${RHEAD[s.h].n} robot · ${RARM[s.a].n} arm`); xEl(t, 'div', '', `${RP[s.h].d.replace("Head: ", '')} · ${RP[s.a].d.replace("Arm: ", '')} · power ${Math.round(rbPow({ core: s.core }) * RARM[s.a].m)}`); xEl(t, 'div', '', `Needs: ${asmCost(need)}`);
    const nm = document.createElement('input'); nm.maxLength = 10; nm.placeholder = "Robot name (e.g. Tin Can)"; nm.value = s.n; nm.style.cssText = 'width:100%;font:inherit;padding:4px 6px'; nm.addEventListener('keydown', e => e.stopPropagation()); nm.addEventListener('input', () => s.n = nm.value); B.appendChild(nm);
    const op = xEl(B, 'div', 'opts2'); xBtn(op, "🤖 Assemble!", () => { if (E.rb.length >= 6) { toast("You can store up to 6 robots · disassemble one in My robots"); return; } if (!asmCanPay(need)) { toast("Not enough parts: " + lackTxt(need) + " · from the Make parts tab"); sfx('cancel', .3); return; }
      pay(need); const n = censor((s.n || '').trim().slice(0, 10)) || pick(["Tin Can", "Bolt", "Nut", "Choo-Choo", "Iron Lump", "Clunky", "Beep-Boop"]); const r = { id: Date.now().toString(36) + (rbSeq++), n, h: s.h, a: s.a, core: s.core, ch: s.ch, on: E.rb.filter(x => x.on).length < 3 ? 1 : 0 }; E.rb.push(r); P.st.robot++; s.n = ''; rbSync(); save(); questTick();
      $('asmw').classList.add('hidden'); celebrate(`🤖 ${n} is born!`, `${RHEAD[s.h].n} brain · ${RARM[s.a].n} arm${s.core ? ` · core ×${s.core}` : ''} — ${r.on ? "follows you from now on" : "send it out from the My robots tab"}`); }); return; }
  if (asmTab === 'mine') { if (!E.rb.length) xEl(B, 'div', 'xsub', "No robots yet. Build one in the Build robot tab");
    for (const r of E.rb) { const row = xEl(B, 'div', 'xrow' + (r.on ? ' on' : '')); const im = document.createElement('img'); im.src = `assets/c/${r.ch}_f.png`; row.appendChild(im); const t = xEl(row, 'div', 'xt'); xEl(t, 'b', '', `🤖 ${r.n}`); xEl(t, 'div', '', `${(RHEAD[r.h] || {}).n || ''} · ${(RARM[r.a] || {}).n || ''}${r.core ? ` · core ×${r.core}` : ''} · power ${Math.round(rbPow(r) * (RARM[r.a] || RARM.rp_drill).m)}`);
      xBtn(row, r.on ? "Rest" : "Deploy!", () => { if (!r.on && E.rb.filter(x => x.on).length >= 3) { toast("Up to 3 robots can follow you"); return; } r.on = r.on ? 0 : 1; rbSync(); save(); drawAsm(); sfx(r.on ? 'accept' : 'move', .4); if (r.on) fx('smoke', P.x, P.y - 6, { add: false }); });
      xBtn(row, "Disassemble", () => { if (!confirm(`Disassemble ${r.n}? Body, legs, brain and arm come back (the cores are lost)`)) return; E.rb.splice(E.rb.indexOf(r), 1); for (const k of ['rp_frame', 'rp_leg', r.h, r.a]) if (IT[k]) bagAdd(k, 1); rbSync(); save(); drawAsm(); fx('explosion', P.x, P.y - 10, { scale: .7 }); sfx('boom2', .4); }); } return; }
  // 무기 조립
  const s = cwSel; xEl(B, 'div', 'xsub', "Pick a body + grip + core to make a one-of-a-kind weapon. You can name it too");
  pickRow(B, "Body", Object.entries(CWB).map(([k, v]) => [k, v.n]), s.b, v => s.b = v); pickRow(B, "Grip", Object.entries(CWG).map(([k, v]) => [k, v.n]), s.g, v => s.g = v); pickRow(B, "Nucleus", Object.entries(CWC).map(([k, v]) => [k, v.n]), s.c, v => s.c = v);
  const d = cwDef({ ...s, n: s.n || null }), need = {}; for (const c of [CWB[s.b].c, CWG[s.g].c, CWC[s.c].c]) for (const k in c) need[k] = (need[k] || 0) + c[k];
  const pv = xEl(B, 'div', 'xrow'); const im = document.createElement('img'); im.src = 'assets/' + d.ic + '.png'; im.style.cssText = 'width:40px;height:40px;flex:0 0 40px'; pv.appendChild(im); const t = xEl(pv, 'div', 'xt'); xEl(t, 'b', '', d.n); xEl(t, 'div', '', d.d); xEl(t, 'div', '', `Needs: ${asmCost(need)}`);
  const nm = document.createElement('input'); nm.maxLength = 12; nm.placeholder = "Weapon name (blank = automatic)"; nm.value = s.n; nm.style.cssText = 'width:100%;font:inherit;padding:4px 6px'; nm.addEventListener('keydown', e => e.stopPropagation()); nm.addEventListener('input', () => s.n = nm.value); B.appendChild(nm);
  const op = xEl(B, 'div', 'opts2'); xBtn(op, "⚔ Assemble!", () => { if (E.cw.length >= 30) E.cw.shift(); if (!asmCanPay(need)) { toast("Missing: " + lackTxt(need)); sfx('cancel', .3); return; } if (P.inv.length >= MAXSLOT) { toast("Your bag is full"); return; }
    pay(need); const sp = { id: Date.now().toString(36) + (rbSeq++), b: s.b, g: s.g, c: s.c, n: censor((s.n || '').trim().slice(0, 12)) || null }; E.cw.push(sp); const k = cwReg(sp); bagAdd(k, 1); P.st.cweap++; s.n = ''; save(); questTick();
    $('asmw').classList.add('hidden'); celebrate(`⚔ ${IT[k].n} complete!`, IT[k].d + " — equip it from your bag (I)"); }); }
{ const _ub = useBuild; useBuild = function (b) { if (b.k === 'fasm') { openAsm(); return; } return _ub(b); }; }
QUESTS.push(
  { id: 'f_asm', t: "Assembly Bench", goal: { k: 'st', s: 'b_fasm', n: 1, abs: 1, t: "Build an Assembly Bench (B Build)" }, rew: { exp: 5000, gold: 1500 }, a: "Now machines can make 「robots」 and 「your own weapons」!\nBuild an Assembly Bench to make parts and assemble them. 6 steel · 4 machine parts · 6 gears.", p: "B Build → Assembly Bench (tribe at Town stage)" },
  { id: 'f_robot', t: "My First Robot", goal: { k: 'st', s: 'robot', n: 1, t: "Assemble a robot at the Assembly Bench" }, rew: { exp: 7000, gold: 2500, hp: 3 }, a: "Make a body, legs, brain and arm in the bench's 「Make parts」, then put them together in 「Build robot」.\nA combat brain fights, a collector brain brings back dropped items. Give it a name!", p: "Assembly Bench → Make parts → Build robot" },
  { id: 'f_cweap', t: "A One-of-a-Kind Weapon", goal: { k: 'st', s: 'cweap', n: 1, t: "Assemble a weapon at the Assembly Bench" }, rew: { exp: 7000, gold: 2500, mp: 3 }, a: "Pick a body, grip and core to make your own weapon. Put in a steam engine core and it's incredibly strong!", p: "Assembly Bench → Build weapon" });

// ───── 팀 대결: 근처 모험가들을 A팀·B팀으로 나눠 초대 → 모두 수락하면 팀장이 시작 ─────
let TM = null, TJ = null, TMOUT = null, tmSeq = 0; const TMDONE = new Set(), TMASK = new Set();
const TMLEN = 180000;
// 내가 낀 대결(내가 팀장이면 내 것, 아니면 팀장의 것)
function tmCur() { if (TM) return { ...TM, lead: MYID }; if (!TJ || !TJ.ok) return null; const o = otherById(TJ.lead); const t = o && o.x2 && o.x2.tm; if (!t || t.id !== TJ.id) return null; return { ...t, lead: TJ.lead }; }
const tmSide = (t, id) => (t.A || []).includes(id) ? 'A' : (t.B || []).includes(id) ? 'B' : null;
function tmJoined(t, id) { if (id === t.lead) return true; if (id === MYID) return !!(TJ && TJ.ok && TJ.id === t.id); const o = otherById(id); return !!(o && o.x2 && o.x2.tj && o.x2.tj.id === t.id && o.x2.tj.ok); }
function tmOut(t, id) { if (id === MYID) return TMOUT === t.id; const o = otherById(id); if (!o) return true; return !!(o.x2 && o.x2.to === t.id) || o.dead; }
function tmAlive(t, side) { return (t[side] || []).filter(id => tmJoined(t, id) && !tmOut(t, id)).length; }
X2.tm = () => TM ? { id: TM.id, A: TM.A, B: TM.B, st: TM.st, until: TM.until, win: TM.win || null, sa: TM.sa, sb: TM.sb } : null;
X2.tj = () => TJ ? { id: TJ.id, ok: TJ.ok ? 1 : 0 } : null;
X2.to = () => TMOUT;
// 대결 중 공격 규칙
{ const _pw = pvpWhy; pvpWhy = function (o) { const t = tmCur(); if (t && t.st === 'live' && o && !o.dead) { const me = tmSide(t, MYID), it = tmSide(t, o.id); if (me && it && tmJoined(t, o.id)) { if (tmOut(t, MYID)) return "You're out — you can only watch"; if (tmOut(t, o.id)) return "That player is already out"; return me === it ? "Same team" : ''; } } return _pw(o); }; }
// 대결 중 체력이 바닥나면 죽지 않고 「탈락」
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { const t = tmCur(); if (!(t && t.st === 'live' && tmSide(t, MYID) && !tmOut(t, MYID))) return _hp(d, pvp);
  const sv = P.duel, svl = P.lost, svt = P.lostT; P.duel = { id: '__tm', key: '__tm', until: 1e12 }; const _bn = banner, _lg = log, Q = []; banner = (...a) => Q.push([_bn, a]); log = (...a) => Q.push([_lg, a]); try { _hp(d, pvp); } finally { banner = _bn; log = _lg; if (P.lost !== '__tm') for (const [f, a] of Q) f(...a); const died = P.lost === '__tm'; if (P.duel && P.duel.id === '__tm') P.duel = sv; else if (died) P.duel = sv; if (died) { P.lost = svl; P.lostT = svt; TMOUT = t.id; P.hp = Math.round(P.mhp * .5); P.ifr = NOW + 3; banner0("💀 Out!", "Cheer on your team! (you can't attack until the match ends)"); sfx('cancel', .5); log("You were knocked out of the team battle", 'k'); fx('smoke', P.x, P.y - 8, { add: false, scale: 1.4 }); } } }; }
// 초대 받기 · 결과 받기
{ const _hr = handleReq; handleReq = function (o, s) { const r = _hr(o, s); const t = o.x2 && o.x2.tm; if (t && typeof t.id === 'string') {
    if ((t.A || []).concat(t.B || []).includes(MYID) && t.st === 'wait' && !TMASK.has(t.id) && !TM && !(TJ && TJ.ok) && !dlgOpen) { TMASK.add(t.id); const side = tmSide(t, MYID); sfx('alert', .5);
      showDlg({ x: P.x, y: P.y, free: true }, `${o.tb} adventurer`, IMG['f_' + (JOBS[o.job] || JOBS.none).ch], `Team battle invite! You're on ${side === 'A' ? "🔵 Team A" : "🔴 Team B"} · Team A ${t.A.length} vs Team B ${t.B.length}
If your HP runs out you don't die, you're just out. Knock out the whole other team to win! (3 min)`, [
        ["Accept", () => { TJ = { id: t.id, lead: o.id, ok: 1 }; TMOUT = null; closeDlg(); toast("Accepted! The battle starts as soon as the leader starts it"); sfx('accept', .4); }], ["Decline", () => { TJ = { id: t.id, lead: o.id, ok: 0, exp: NOW + 20 }; closeDlg(); }]]); }
    if (TJ && TJ.ok && TJ.id === t.id && TJ.lead === o.id) { if (t.st === 'live' && TJ.st !== 'live') { TJ.st = 'live'; tmStartFx(t); } if (t.st === 'end' && !TMDONE.has(t.id)) { TMDONE.add(t.id); tmEndFx(t); } if (t.st === 'cancel' && !TMDONE.has(t.id)) { TMDONE.add(t.id); toast("The leader cancelled the battle"); TJ = null; TMOUT = null; } } }
  if (TJ && TJ.ok && TJ.lead === o.id && !t && TJ.st === 'live') { if (!TMDONE.has(TJ.id)) toast("The leader ended the battle"); TJ = null; TMOUT = null; }
  return r; }; }
{ const _dr = dropOther; dropOther = function (id) { const o = others.get(id); const r = _dr(id); if (o && TJ && TJ.lead === o.id) { if (TJ.ok) toast("The leader left, so the team battle ended"); TJ = null; TMOUT = null; } return r; }; }
function tmStartFx(t) { const me = tmSide(t, MYID); P.hp = P.mhp; P.ifr = NOW + 2; TMOUT = null; sfx('alert', .6); later(.2, () => sfx('boom', .4)); shake(4); fx('pillar', P.x, P.y - 18, { add: false }); banner0("⚔ Team battle start!", `You're on ${me === 'A' ? "🔵 Team A" : "🔴 Team B"} · knock out the whole other team to win!`); log("Team battle started (3 min)", 'k'); }
function tmEndFx(t) { const me = tmSide(t, MYID); TMOUT = null; if (!me) return; if (t.win === 'D') { banner0("🤝 Draw!", "You were both amazing · +100G"); P.gold += 100; sfx('bonus', .4); }
  else if (t.win === me) { const g = 300 + P.lv * 6; P.gold += g; gainExp(Math.round(need(P.lv) * .06)); P.st.tmwin = (P.st.tmwin || 0) + 1; banner0("🏆 Team victory!!", `${me === 'A' ? "🔵 Team A" : "🔴 Team B"} wins · +${g}G`); sfx('bonus', .6); later(.25, () => sfx('levelup', .5)); P.cheer = NOW + 2; fx('pillar', P.x, P.y - 18, { add: false, scale: 1.3 }); burst('spark', P.x, P.y - 14, 36, { up0: 80, up1: 220 }); shake(4); for (let i = 0; i < 14; i++) coins.push({ x: P.x, y: P.y - 4, vx: rnd(-80, 80), vy: rnd(-150, -60), z: 0, t: 0 }); }
  else { P.gold += 50; banner0("Team defeat…", "Next time we win! · +50G for joining"); sfx('cancel', .5); } P.hp = P.mhp; save(); }
P.st.tmwin = 0;
// 팀장: 진행 관리
setInterval(() => { if (!started) return; if (TJ && !TJ.ok && TJ.exp && NOW > TJ.exp) TJ = null; if (!TM) return; const t = { ...TM, lead: MYID };
  if (TM.st === 'live') { const a = tmAlive(t, 'A'), b = tmAlive(t, 'B'); if (!a || !b || Date.now() > TM.until) { TM.st = 'end'; TM.win = a === b ? 'D' : a > b ? 'A' : 'B'; TM.sa = a; TM.sb = b; TM.endT = NOW; if (!TMDONE.has(TM.id)) { TMDONE.add(TM.id); tmEndFx({ ...TM }); } } }
  else if (TM.st === 'end' || TM.st === 'cancel') { if (NOW - (TM.endT || NOW) > 15) TM = null; }
  if (TM && TM.st === 'wait') { for (const s of ['A', 'B']) TM[s] = TM[s].filter(id => id === MYID || (otherById(id) && !(otherById(id).x2 && otherById(id).x2.tj && otherById(id).x2.tj.id === TM.id && !otherById(id).x2.tj.ok))); if ($('teamw') && !$('teamw').classList.contains('hidden')) drawTeam(); } }, 500);
// 점수판
{ const h = document.createElement('div'); h.id = 'tmhud'; h.className = 'hidden'; document.body.appendChild(h); }
setInterval(() => { const el = $('tmhud'); if (!el) return; const t = started && tmCur(); if (!t || !(t.st === 'live' || t.st === 'end')) { el.classList.add('hidden'); return; } el.classList.remove('hidden'); el.textContent = '';
  const a = t.st === 'end' && t.sa != null ? t.sa : tmAlive(t, 'A'), b = t.st === 'end' && t.sb != null ? t.sb : tmAlive(t, 'B'), L = Math.max(0, Math.ceil((t.until - Date.now()) / 1000)); const me = tmSide(t, MYID);
  const sa = document.createElement('span'); sa.className = 'a'; sa.textContent = `🔵 Team A ${a}`; const sb = document.createElement('span'); sb.className = 'b'; sb.textContent = `${b} Team B 🔴`;
  el.append(sa, ` : `, sb, t.st === 'end' ? ` · ${t.win === 'D' ? "Draw" : (t.win === 'A' ? "Team A" : "Team B") + " wins!"}` : ` · ${Math.floor(L / 60)}:${String(L % 60).padStart(2, '0')}${me && tmOut(t, MYID) ? " · out" : ''}`); }, 250);
// 머리 위 [우리 팀]·[상대 팀]
window.__TML = (o, x, y) => { const t = tmCur(); if (!t || t.st === 'cancel') return false; const me = tmSide(t, MYID), it = tmSide(t, o.id); if (!me || !it || !tmJoined(t, o.id)) return false; const out = tmOut(t, o.id); xT(out ? "[Out]" : me === it ? "[Our team]" : "[Enemy team]", x, y, out ? '#aaa' : me === it ? '#7ec8ff' : '#ff6a5a'); return true; };
// ── 팀 짜기 창 ──
function openTeam() { const w = xWin('teamw', "Team Battle", 'ach/Punch'); WINS.forEach(id => id !== 'teamw' && $(id).classList.add('hidden')); w.classList.remove('hidden'); drawTeam(); }
let tmDraft = null;
function drawTeam() { const B = xBody('teamw'); B.textContent = ''; if (!room) { xEl(B, 'div', 'xsub', "No live connection"); return; }
  const cur = tmCur();
  if (cur && !TM) { xEl(B, 'div', 'xsub', `You're in a team battle (${cur.st === 'wait' ? "waiting for the leader to start" : cur.st === 'live' ? "in progress!" : "finished"})`); const op = xEl(B, 'div', 'opts2'); xBtn(op, "Leave the battle", () => { TJ = null; TMOUT = null; drawTeam(); }); return; }
  if (TM && TM.st !== 'wait') { xEl(B, 'div', 'xsub', TM.st === 'live' ? "⚔ Battle in progress! Check the scoreboard at the top" : "The battle is over"); const op = xEl(B, 'div', 'opts2'); if (TM.st === 'live') xBtn(op, "Cancel battle", () => { TM.st = 'cancel'; TM.endT = NOW; TMOUT = null; drawTeam(); }); return; }
  const D = TM || tmDraft || (tmDraft = { A: [MYID], B: [] });
  xEl(B, 'div', 'xsub', "Put nearby adventurers on Team A or Team B and press 「Send invites」. When everyone accepts, 「Start battle!」 · if your HP runs out you're out instead of dying; knock out the whole other team to win (3 min) · every winner gets gold and EXP");
  const L = [...others.values()].filter(o => !o.dead).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)).slice(0, 20);
  const st = id => { if (id === MYID) return "Leader (me)"; if (!TM) return ''; const o = otherById(id), j = o && o.x2 && o.x2.tj; return j && j.id === TM.id ? (j.ok ? "✓ accepted" : "✗ declined") : "… waiting for reply"; };
  const me = xEl(B, 'div', 'xrow on'); const t0 = xEl(me, 'div', 'xt'); xEl(t0, 'b', '', `Me (${tribeName()}) · Lv.${P.lv}`); xEl(t0, 'div', '', `${D.A.includes(MYID) ? "🔵 Team A" : "🔴 Team B"} · leader`); xBtn(me, "Switch team", () => { const s = D.A.includes(MYID) ? 'A' : 'B', o2 = s === 'A' ? 'B' : 'A'; D[s] = D[s].filter(x => x !== MYID); D[o2].push(MYID); drawTeam(); });
  if (!L.length) xEl(B, 'div', 'xsub', "No other adventurers nearby. Gather close to the people you want to play with");
  for (const o of L) { const r = xEl(B, 'div', 'xrow' + (D.A.includes(o.id) || D.B.includes(o.id) ? ' on' : '')); const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', `${o.tb} adventurer · Lv.${o.lv}`); const sd = D.A.includes(o.id) ? "🔵 Team A" : D.B.includes(o.id) ? "🔴 Team B" : "not in"; xEl(t, 'div', '', `${sd} ${st(o.id)} · ${far(o.x, o.y)}`);
    const set = s => { D.A = D.A.filter(x => x !== o.id); D.B = D.B.filter(x => x !== o.id); if (s) D[s].push(o.id); if (TM) TMASKR(o.id); drawTeam(); };
    xBtn(r, "Team A", () => set('A'), D.A.includes(o.id) ? 'sel' : ''); xBtn(r, "Team B", () => set('B'), D.B.includes(o.id) ? 'sel' : ''); xBtn(r, "Remove", () => set(null)); }
  const op = xEl(B, 'div', 'opts2');
  if (!TM) xBtn(op, "📨 Send invites", () => { if (D.A.length + D.B.length < 2 || !D.A.length || !D.B.length) { toast("Put at least one person on each of Team A and Team B"); return; } if (P.duel) { toast("Not during a duel"); return; } TM = { id: MYID.slice(0, 6) + (Date.now() % 1e7).toString(36) + (tmSeq++), A: [...D.A], B: [...D.B], st: 'wait', until: 0 }; TMOUT = null; tmDraft = null; sfx('accept', .4); toast("Invites sent! They turn into ✓ when accepted"); drawTeam(); });
  else { const ok = [...TM.A, ...TM.B].filter(id => id !== MYID && tmJoined({ ...TM, lead: MYID }, id)).length, all = TM.A.length + TM.B.length - 1;
    xBtn(op, `⚔ Start battle! (${ok}/${all} accepted)`, () => { const t = { ...TM, lead: MYID }; for (const s of ['A', 'B']) TM[s] = TM[s].filter(id => id === MYID || tmJoined(t, id)); if (!TM.A.length || !TM.B.length) { toast("Both teams need someone who accepted"); return; } TM.st = 'live'; TM.until = Date.now() + TMLEN; $('teamw').classList.add('hidden'); tmStartFx(TM); });
    xBtn(op, "Cancel", () => { TM.st = 'cancel'; TM.endT = NOW; drawTeam(); }); } }
function TMASKR() { /* 팀을 바꾸면 그 사람에게 다시 묻지 않아요 (이미 받은 초대 그대로) */ }
xHud('', "Teams", () => { if ($('teamw') && !$('teamw').classList.contains('hidden')) $('teamw').classList.add('hidden'); else openTeam(); });
window.__x = () => ({ mobs, hp0: (d, p) => hurtPlayer0(d, p), others, pvpWhy, otherById, isWaterT, FT, FI, OCC, POW, BOIL, facPower, facMap, RB, rbSync, openAsm, openHats, openTeam, openBoiler, openBox, TM: () => TM, TJ: () => TJ, tmCur, EXT, powered, fkey });


// ───── 시작 ─────
async function main() {
  await loadImages(p => { $('lbar').style.width = (p * 100).toFixed(0) + '%'; $('ltxt').textContent = `Loading… ${(p * 100).toFixed(0)}%`; }); applySet();
  try { await document.fonts.load('11px Galmuri11'); } catch (e) {}
  $('ltxt').textContent = "Drawing the continent…"; await new Promise(r => setTimeout(r, 20));
  const sv = loadSave(); if (sv && sv.tribes && typeof sv.tribes === 'object') SAVED_T = sv.tribes;
  buildOBX(); genCore(); buildChestImgs();
  $('load').classList.add('hidden'); $('title').classList.remove('hidden');
  if (sv) { $('nick').value = sv.name || ''; $('startBtn').textContent = `Continue (Lv.${sv.lv})`; }
  $('nick').addEventListener('keydown', e => { if (e.key === 'Enter') tryStart(); }); $('startBtn').addEventListener('click', tryStart); renderSet($('tset'));
  window.__onOnline = (n, who) => { const c = $('tcnt'), L = $('twho'); if (!L) return; c.textContent = n > 0 ? `${n} players` : ''; L.textContent = '';
    if (!(n > 0)) { const d = document.createElement('div'); d.className = 'none'; d.textContent = window.NSRPG_ARTIFACT ? "This is the single-player version" : "Not connected to the server"; L.appendChild(d); return; }
    for (const [tb, k, nm] of (who || window.__WHO || [])) { const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = (tb === "Wanderer" || tb === "떠돌이") ? "Wandering adventurer" : /부족$/.test(String(tb)) ? String(tb).slice(0, 16) : `${String(tb).slice(0, 16)} Tribe`; b.textContent = `${k} players`; d.append(a, b); L.appendChild(d); for (const s of (Array.isArray(nm) ? nm : [])) { const e = document.createElement('div'); e.style.cssText = 'display:block;font-size:12px;padding:1px 0 1px 14px;text-align:left;opacity:.9;border:0'; e.textContent = '· ' + String(s).slice(0, 16); L.appendChild(e); } } }; /* 부족(팀) 밑에 들어와 있는 사람 닉네임을 한 줄씩 */
  if (typeof window.__ONLINE === 'number') window.__onOnline(window.__ONLINE); else if (window.NSRPG_ARTIFACT) window.__onOnline(0); $('ruleBtn').addEventListener('click', ruleNext); $('rulesBtn').addEventListener('click', () => showRules(null)); $('kickBtn').addEventListener('click', () => location.reload());
  requestAnimationFrame(t => { last = t; loop(t); }); initRoom(); initDB().then(initDrops); window.__ready = true; }
let VTSEL = '';
function vtPicker(sv) { const L = $('vtl'); if (!L) return; const nm = ($('nick').value || '').trim().slice(0, 10), fixed = sv && sv.name === nm && VT[sv.vt] ? sv.vt : ''; if (fixed) VTSEL = fixed; else if (VTSEL && sv && sv.name === nm && VT[sv.vt]) VTSEL = sv.vt; L.textContent = '';
  for (const id in VT) { const v = VT[id], b = document.createElement('button'); b.type = 'button'; b.className = 'vt' + (VTSEL === id ? ' on' : '') + (fixed && fixed !== id ? ' off' : ''); const bd = BUILD.find(x => x.k === v.bk); try { if (bd) b.appendChild(previewCanvas(bkey(bd))); } catch (e) {} const nb = document.createElement('b'); nb.textContent = v.n; const pi = document.createElement('i'); pi.textContent = v.p; b.append(nb, pi);
    b.addEventListener('click', () => { if (fixed) { toast("You can change your village in the Market (K) 「Our Village」 tab"); return; } VTSEL = id; $('gatemsg').classList.add('hidden'); vtPicker(sv); }); L.appendChild(b); }
  $('vtd').textContent = VTSEL ? VT[VTSEL].d + (fixed ? " (continuing village)" : '') : "Each village is good at one thing. Special buildings can only be built by that village."; }
let SHD0 = null; const SHDX = document.createElement('canvas'); SHDX.width = SHDX.height = 1;
function applySet() { try { localStorage.setItem(SETK, JSON.stringify(SET)); } catch (e) {} bgm.volume = SET.bgm / 100; if (!SHD0 && IMG.shadow && IMG.shadow !== SHDX) SHD0 = IMG.shadow; if (SHD0) IMG.shadow = SET.shadow ? SHD0 : SHDX; resize(); }
function openSet() { $('setw').classList.remove('hidden'); renderSet($('setl')); }
function renderSet(L) { if (!L) return; L.textContent = '';
  const row = (t, el) => { const r = document.createElement('div'); r.className = 'srow'; const sp = document.createElement('span'); sp.className = 'sl'; sp.textContent = t; const c = document.createElement('div'); c.className = 'sc'; c.appendChild(el); r.append(sp, c); L.appendChild(r); };
  const slider = k => { const w = document.createElement('div'); w.className = 'sr'; const i = document.createElement('input'); i.type = 'range'; i.min = 0; i.max = 100; i.value = SET[k]; const v = document.createElement('b'); v.textContent = SET[k]; const paint = () => i.style.setProperty('--p', i.value + '%'); paint();
    i.addEventListener('input', () => { SET[k] = +i.value; v.textContent = i.value; paint(); applySet(); }); i.addEventListener('change', () => { if (k === 'sfx') sfx('coin', .5); }); w.append(i, v); return w; };
  const tog = k => { const b = document.createElement('button'); b.type = 'button'; const draw = () => { b.className = 'tg' + (SET[k] ? ' on' : ''); b.textContent = SET[k] ? "On" : "Off"; }; draw();
    b.addEventListener('click', () => { SET[k] = SET[k] ? 0 : 1; draw(); applySet(); sfx('move', .25); }); return b; };
  const dd = (k, opts) => { const w = document.createElement('div'); w.className = 'dd'; const b = document.createElement('button'); b.type = 'button'; b.className = 'ddb'; const lb = document.createElement('span'), ar = document.createElement('i'); ar.textContent = '▾'; b.append(lb, ar);
    const list = document.createElement('div'); list.className = 'ddl hidden'; const draw = () => { lb.textContent = (opts.find(o => o[0] === SET[k]) || opts[0])[1]; list.querySelectorAll('div').forEach(o => o.classList.toggle('on', +o.dataset.v === SET[k])); };
    opts.forEach(([v, t]) => { const o = document.createElement('div'); o.dataset.v = v; o.textContent = t; o.addEventListener('click', e => { e.stopPropagation(); SET[k] = v; list.classList.add('hidden'); w.classList.remove('open'); draw(); applySet(); sfx('move', .25); }); list.appendChild(o); });
    b.addEventListener('click', e => { e.stopPropagation(); const open = list.classList.contains('hidden'); document.querySelectorAll('.dd .ddl').forEach(x => x.classList.add('hidden')); document.querySelectorAll('.dd.open').forEach(x => x.classList.remove('open')); if (open) { list.classList.remove('hidden'); w.classList.add('open'); } });
    w.append(b, list); draw(); return w; };
  row("Music", slider('bgm')); row("Sound effects", slider('sfx')); row("Shadows", tog('shadow')); row("Night lighting", tog('night'));
  row("Screen size", dd('zoom', [[0, "Small"], [1, "Normal"], [2, "Large"]])); row("Quality", dd('hq', [[1, "Sharp"], [0, "Light"]])); row("Damage numbers", tog('nums')); }
document.addEventListener('click', () => { document.querySelectorAll('.dd .ddl').forEach(x => x.classList.add('hidden')); document.querySelectorAll('.dd.open').forEach(x => x.classList.remove('open')); });
const MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches);
function start() { if (started || kicked) return; const sv = loadSave(); const nm = (sv && typeof sv.name === 'string' && sv.name.trim()) || ($('nick').value || '').trim().slice(0, 10) || "Hwanjanger" + Math.floor(Math.random() * 900 + 100);
  if (sv) { Object.assign(P, { lv: sv.lv, exp: sv.exp, gold: sv.gold, enh: sv.enh || 0, pots: sv.pots || P.pots, q: sv.q || 0, qs: sv.qs || 0, qc: sv.qc || 0, kills: sv.kills || 0, col: (sv.col | 0) % NBAN, conq: sv.conq | 0, wins: sv.wins | 0 });
    if (sv.res) for (const k in P.res) P.res[k] = sv.res[k] | 0; if (sv.wt) for (const k in P.wt) P.wt[k] = clamp(sv.wt[k] | 0, k === 'none' ? 0 : 1, 4); if (Array.isArray(sv.pal)) sv.pal.forEach(id => PAL.add(String(id)));
    if (sv.qv === 2) { P.qb = +sv.qb || 0; if (Array.isArray(sv.qdone)) P.qdone = sv.qdone.filter(x => typeof x === 'string').slice(0, 80); if (typeof sv.qid === 'string' && sv.qid && (QUESTS[P.q] || {}).id !== sv.qid) { const i = QUESTS.findIndex(q => q.id === sv.qid); if (i >= 0) P.q = i; } }
    else { const oi = clamp(sv.q | 0, 0, OLDQ.length); P.qdone = OLDQ.slice(0, oi).map(q => q.id); P.q = 0; questSkip(); if (!(oi < OLDQ.length && QUESTS[P.q] === OLDQ[oi])) { P.qs = 0; P.qc = 0; } }
    if (sv.ach && typeof sv.ach === 'object') P.ach = { ...sv.ach }; if (sv.lstore && typeof sv.lstore === 'object') P.lstore = sv.lstore; P.ext = sv.ext && typeof sv.ext === 'object' ? sv.ext : {}; if (window.__EXTL) window.__EXTL(); P.seenRaid = +sv.seenRaid || 0; if (sv.st && typeof sv.st === 'object') for (const k in P.st) P.st[k] = +sv.st[k] || 0;
    if (typeof sv.tribe === 'string') P.tribe = sv.tribe; if (sv.tribeInfo && sv.tribeInfo.id) { P.tribeInfo = parseTribe(String(sv.tribeInfo.id), sv.tribeInfo); if (!TRB.has(P.tribeInfo.id)) TRB.set(P.tribeInfo.id, P.tribeInfo); }
    if (sv.kit && typeof sv.kit === 'object') for (const k in sv.kit) if (bdef(k)) P.kit[k] = Math.max(0, sv.kit[k] | 0); P.clr = Math.max(0, sv.clr | 0); if (Array.isArray(sv.cut)) for (const e of sv.cut) { const [k, t] = Array.isArray(e) ? [e[0], e[1] * 60000] : [e, Date.now()]; if (typeof k === 'string' && Date.now() - t < REGROW_MS) CUT.set(k, t); } if (typeof sv.hun === 'number') P.hun = clamp(sv.hun, 0, 100); if (typeof sv.thr === 'number') P.thr = clamp(sv.thr, 0, 100); loadSurv(sv); if (sv.bag && typeof sv.bag === 'object' && !sv.inv) for (const k of ['grain', 'meal', 'water', 'herb']) bagAdd(k, Math.max(0, sv.bag[k] | 0), Date.now(), true);
    window.__OFF = sv.sat > 0 ? clamp(Date.now() - sv.sat, 0, 3e10) : 0;
    if (Array.isArray(sv.inv)) for (const e of sv.inv) if (Array.isArray(e) && IT[e[0]] && !isRes(e[0])) { const it = { k: e[0], n: clamp(e[1] | 0, 1, 9999), t: (+e[2] || Date.now()) + (IT[e[0]].life ? window.__OFF : 0) }; if (IT[e[0]].deg) { it.n = 1; it.u = +e[3] || ++uidSeq; } if (itQ(it) > 0) P.inv.push(it); }
    P.eq = P.inv.some(e => e.u === sv.eq) ? sv.eq : 0; uidSeq = Math.max(uidSeq, ...P.inv.map(e => e.u || 0)); P.farmGift = +sv.farmGift || 0;
    if (Array.isArray(sv.pets)) for (const a of sv.pets.slice(0, MAXPET)) if (Array.isArray(a) && AN[a[0]]) P.pets.push({ u: ++uidSeq, sp: a[0], x: 0, y: 0, hun: clamp(+a[1] || 0, 0, 100), thr: clamp(+a[2] || 0, 0, 100), zero: 0, stay: a[3] ? 1 : 0, dir: 0, walk: 0, moving: false, hf: 1, cd: 0, atk: 0, nm: AN[a[0]].n, tune: parseTune(a[4]) });
    if (sv.prod && typeof sv.prod === 'object') for (const k in sv.prod) P.prod[k] = +sv.prod[k] || 0;
    if (sv.crop && typeof sv.crop === 'object') for (const k in sv.crop) { const c = sv.crop[k]; if (typeof c === 'number') P.crop[k] = c; else if (c && typeof c === 'object') P.crop[k] = { g: +c.g || 0, lu: +c.lu || Date.now(), w: +c.w || 0 }; }
    if (Array.isArray(sv.builds)) for (const e of sv.builds) { if (!Array.isArray(e) || !OB[e[0]] || !bdef(e[0])) continue; const b = mkBuild(e[0], e[1] | 0, e[2] | 0); const dc = parseDec(e[3]); if (dc) b.dec = dc; b.born = bornOf(e[4], b.tx, b.ty); P.builds.push(b); } }
  else { SAVED_T = {}; for (const [, T] of campCache) if (T) { T.st = 'neutral'; T.rel = 20; } bagAdd('meal', 3); bagAdd('water', 3); bagAdd('seed', 4); }
  P.name = nm; if (Array.isArray(window.__LOSTB_PEND)) { LOSTB_Q.push(...window.__LOSTB_PEND.filter(e => Array.isArray(e)).map(e => [String(e[0]), e[1] | 0, e[2] | 0])); window.__LOSTB_PEND = null; } if (LOSTB_Q.length) { const q = LOSTB_Q; LOSTB_Q = []; setTimeout(() => applyLost(q, true), 0); } { let mig = 0; for (const b of P.builds) if (b.k === 'fire1' && b.fu == null) { b.fu = Date.now() + 3 * FUEL_PER; mig = 1; } if (mig) setTimeout(savePB, 3000); } rotTick(); rebuildSets(); setHome(); if (P.builds.length && !P.tribe) { const b = P.builds[0]; foundTribe(b.tx, b.ty + b.h - 1, true); rebuildSets(); }
  setJob(sv && sv.name === nm && JOBS[sv.job] ? sv.job : 'none', false); P.hp = P.mhp; P.mp = P.mmp;
  if (P.home) { P.x = P.home.x; P.y = P.home.y; } for (const p of P.pets) { p.x = P.x + rnd(-16, 16); p.y = P.y + rnd(4, 14); }
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); if (MOBL) $('touch').classList.remove('hidden');
  started = true; lastAct = NOW; initAudio(); music('village'); save(); savePB(); if (myT() && myT().leader === MYID) saveTribeDoc(myT()); updOnline(); cam.x = P.x - VWp / 2; cam.y = P.y - VHp / 2;
  log("Welcome to Nameless Survival RPG! Talk to Chief Kim Hwanjang (F)", 'sys'); log("B build · T tribe · I bag · V ride · Y achievements · attack trees/rocks for materials · 3–0 emotes", 'sys'); log("New: 「Hwanjang Old Mine」 tunnels northwest of Hwanjang Village · Grandma's demo farm to the east · tame wild animals (hold food and press F)", 'sys');
  banner(P.home ? tribeName() + " Base" : "Hwanjang Village", P.home ? "Welcome back, Chieftain" : "An adventure that starts with bare fists"); }
setInterval(() => { if (started) save(); }, 15000);

// ═════ 생존 확장: 체온 · 피로 · 배탈 · 출혈 · 집 저장고(얼음/풀) · 생존 수첩 · 첫 경험 안내 ═════
const parseTune = t => t && typeof t === 'object' ? { e: clamp(t.e | 0, 0, 5), d: clamp(t.d | 0, 0, 3), t: TRAILS[t.t] ? t.t : 'dust', dt: TRAILS[t.dt] ? t.dt : 'dust', own: ['dust', ...(Array.isArray(t.own) ? t.own : []).filter(k => TRAILS[k] && k !== 'dust')] } : null;
function loadSurv(sv) { if (sv.boat && typeof sv.boat.hp === 'number') P.boat = { hp: Math.max(1, sv.boat.hp) }; if (sv.stn && typeof sv.stn === 'object') for (const k in sv.stn) { const s = sv.stn[k], ok = e => Array.isArray(e) && (IT[e[0]] || /^@(hp|mp)$/.test(e[0])) ? [e[0], clamp(e[1] | 0, 1, 9999)] : null; if (s && Array.isArray(s.s) && k.length < 40 && (s.o || s.fw || s.s.some(e => e))) P.stn[k] = { s: [0, 1, 2].map(i => ok(s.s[i])), f: clamp(+s.f || 0, 0, 5), fw: clamp(s.fw | 0, 0, 999), o: ok(s.o), p: +s.p || 0 }; } const n = (v, d) => typeof v === 'number' && isFinite(v) ? v : d; if (VT[sv.vt]) P.vt = sv.vt; P.flagCarry = sv.flagCarry ? 1 : 0; P.flagDone = sv.flagDone ? 1 : 0; if (sv.pack && typeof sv.pack.id === 'string' && typeof sv.pack.x === 'number' && typeof sv.pack.y === 'number' && Date.now() - (+sv.pack.at || 0) < PACK_TTL) P.pack = { id: sv.pack.id, x: sv.pack.x, y: sv.pack.y, in: sv.pack.in ? 1 : 0, at: +sv.pack.at }; if (sv.daily && typeof sv.daily === 'object' && Array.isArray(sv.daily.q)) P.daily = sv.daily; if (sv.streak && typeof sv.streak === 'object') P.streak = { n: n(sv.streak.n, 0) | 0, d: String(sv.streak.d || '') }; if (sv.dex && typeof sv.dex === 'object') { P.dex = {}; for (const k in sv.dex) if (typeof k === 'string' && k.length < 40) P.dex[k] = 1; P.st.dex = Object.keys(P.dex).length; } P.dexM = n(sv.dexM, 0) | 0; P.tmp = clamp(n(sv.tmp, 80), 0, 100); P.slp = clamp(n(sv.slp, 100), 0, 100); P.sick = clamp(n(sv.sick, 0), 0, 600); P.bleed = clamp(n(sv.bleed, 0), 0, 600);
  P.hints = sv.hints && typeof sv.hints === 'object' ? sv.hints : {}; P.stash = {};
  if (sv.stash && typeof sv.stash === 'object') for (const key in sv.stash) { window.__OFF = sv.sat > 0 ? clamp(Date.now() - sv.sat, 0, 3e10) : 0; const x = sv.stash[key]; if (!x || !Array.isArray(x.it) || !/^-?\d+,-?\d+$/.test(key)) continue;
    P.stash[key] = { it: x.it.filter(e => Array.isArray(e) && IT[e[0]] && !isRes(e[0])).slice(0, STASH_MAX + 100).map(e => [e[0], clamp(e[1] | 0, 1, 9999), (+e[2] || Date.now()) + (window.__OFF || 0)]), at: (+x.at || Date.now()) + (window.__OFF || 0), ice: +x.ice ? +x.ice + (window.__OFF || 0) : 0, grass: +x.grass ? +x.grass + (window.__OFF || 0) : 0, cap: clamp(x.cap | 0, 0, 40) }; } }
// 체온: 모닥불 100 · 건물 안 88 · 바깥 72 · 갱도는 깊을수록 추움 (따뜻한 밥/고기를 먹으면 잠깐 덜 추워요)
function tempTarget() { if (nearFire()) return 100; let t = INTR ? (INTR.cave ? Math.max(4, 62 - INTR.dp * 5) : 88) : 72 - 40 * nightK(); if (NOW < (P.warmT || 0)) t += 30; return clamp(t + temp3(), 0, 100); }
const survSpd = () => (P.tmp < 35 ? .85 : 1) * (P.slp < 25 ? .9 : 1) * (P.sick > 0 ? .9 : 1);
const survRegen = () => P.sick > 0 || P.bleed > 0 ? 0 : (P.slp < 25 ? .5 : 1) * (P.tmp < 35 ? .5 : 1) * (P.hun >= 70 && P.thr >= 70 ? 1.6 : P.hun < 25 || P.thr < 25 ? .4 : 1);
function getSick(sec) { const was = P.sick > 0; P.sick = Math.max(P.sick, sec); num(P.x, P.y - 22, "Upset stomach!", '#c0e060'); sfx('cancel', .35, .7); if (!was) hint('sick'); }
function startBleed() { const was = P.bleed > 0; P.bleed = Math.max(P.bleed, 20); num(P.x, P.y - 30, "Bleeding!", '#ff4040'); if (!was) { toast("You're bleeding! Stop it with a bandage (bag → make from 3 fodder)"); hint('bleed'); } }
function craftBand() { if (bag('grass') < 3) { toast("You need 3 fodder · cut bushes to get it"); sfx('cancel', .3); return; } bagTake('grass', 3); bagAdd('band', 1); P.st.band++; questTick(); sfx('move', .4, 1.4); toast("Made 1 bandage"); save(); }
function sleepBed(house) { if (NOW < (P.slpCd || 0)) { toast(`Not sleepy yet (${Math.ceil(P.slpCd - NOW)}s)`); return; } P.slpCd = NOW + 30;
  const before = P.slp; P.slp = house ? 100 : Math.min(100, P.slp + 60); if (house) { const bo = INTR && INTR.objs.filter(o => o.key === 'i_bed').sort((a, b) => Math.hypot(a.tx * TS - P.x, a.ty * TS - P.y) - Math.hypot(b.tx * TS - P.x, b.ty * TS - P.y))[0]; if (bo) layDown(1, bo.tx * TS, bo.ty * TS); else P.moveLock = NOW + 1.5; P.st.nap++; later(3.2, () => { P.hp = P.mhp; P.mp = P.mmp; num(P.x, P.y - 22, "Slept well!", '#7dff8a'); fx('aura', P.x, P.y - 8, { follow: P, loop: .8 }); sfx('heal', .5); }); toast("Slept well in your bed · fatigue fully restored + HP restored"); }
  if (before < 50) log(`Fatigue ${Math.round(before)} → ${Math.round(P.slp)}`, 'k'); save(); }
let survT = 0, nodT = 0;
// 밤에 빛나는 것들: 모닥불·화로·등불·횃불 (2초마다 다시 찾아요)
let LIGHTS = [], lightT = 0; const LIGHTK = { fire1: 64, fire2: 64, spit: 50, smelter: 50, kiln: 44, lantern: 46, oven: 40, tow_fire: 56, tow_crystal: 50 };
function updLights() { if (NOW < lightT) return; lightT = NOW + 2; LIGHTS = []; FIRES = []; const add = o => { const k = o.key || o.k, r = LIGHTK[k]; if (!r) return; if (k === 'fire1') { if (!fireLit(o)) return; FIRES.push([(o.tx + 1) * TS, (o.ty + 1) * TS]); } LIGHTS.push([(o.tx + o.w / 2) * TS, (o.ty + o.h - 1) * TS, r]); };
  for (const b of P.builds) add(b); for (const [, w] of WB) for (const b of w.list) add(b); const cx = Math.floor(P.x / TS / CH), cy = Math.floor(P.y / TS / CH); for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) { const c = TCH.get(K2(x, y)); if (c) for (const o of c.objs) add(o); } }
function updSurv(dt) { updLights(); if (nightK() > .5 && !INTR) hint('night'); if (P.dead) return; const tg = tempTarget(), d = tg - P.tmp; P.tmp = clamp(P.tmp + (d > 0 ? Math.min(d, (nearFire() ? 6 : 1.5) * dt) : Math.max(d, -.5 * dt)), 0, 100);
  if (!INV) P.slp = Math.max(0, P.slp - dt / 36); // 약 1시간이면 졸려요
  if (P.sick > 0) { P.sick = Math.max(0, P.sick - dt); P.thr = Math.max(0, P.thr - dt / 14); if (P.hp > P.mhp * .15) P.hp -= P.mhp * .0025 * dt; if (P.sick <= 0) toast("Your stomach feels better"); }
  if (P.bleed > 0) { P.bleed = Math.max(0, P.bleed - dt); if (P.hp > 1) P.hp = Math.max(1, P.hp - P.mhp * .004 * dt);  if (P.bleed <= 0) toast("The bleeding stopped"); }
  if (P.tmp < 15 && !nearFire() && P.hp > P.mhp * .1) P.hp -= P.mhp * .003 * dt;
  if (P.slp <= 0 && NOW > nodT && P.moving) { nodT = NOW + 25; P.moveLock = NOW + 1; num(P.x, P.y - 24, "Zzz…", '#c8c8ff'); toast("You were so sleepy you nodded off! Sleep in a sleeping bag or bed"); }
  if (NOW > survT) { survT = NOW + 1; if (P.tmp < 40) { hint('cold'); hint('warm'); } if (nearFire()) hint('fire'); if (mobs.some(m => !m.dead && (m.type === 'A_croc' || m.type === 'A_eagle') && Math.hypot(m.x - P.x, m.y - P.y) < 160)) hint('croc'); if (P.slp < 30) hint('sleep'); if (P.hun < 40) hint('hunger');
    for (const e of P.inv) { const it = IT[e.k]; if (!it.life) continue; if (Date.now() - e.t > it.life) { hint(it.deg ? 'rust' : it.ammo ? 'ammo' : 'spoil'); } else if (it.deg) hint('weapon'); else if (it.food) { hint('fresh'); hint('mixed'); } }
    if (P.inv.length >= MAXSLOT - 2) hint('bagfull'); if (P.pets.length) hint('pet'); if (P.tribe) { hint('tribe'); hint('spec'); } if (inMarket()) hint('market'); }
  // 체온·피로 막대 + 상태
  const T = $('tpb'), S = $('slb'); if (T) { T.firstChild.style.width = P.tmp + '%'; T.firstChild.style.background = P.tmp < 15 ? '#6ab0ff' : P.tmp < 35 ? '#9fd0ff' : '#e8705a'; T.lastChild.textContent = `Body temp ${(34 + P.tmp * .035).toFixed(1)}°`; }
  if (S) { S.firstChild.style.width = P.slp + '%'; S.lastChild.textContent = `Fatigue ${Math.ceil(P.slp)}`; }
}

// ───── 집 저장고: 내가 지은 텐트·집 안의 상자·항아리·자루·술통 ─────
const STASHK = new Set(['i_chest', 'i_cab', 'i_drawer', 'i_pot', 'i_jar', 'i_barrel', 'i_sack', 'i_crate', 'i_shelf', 'i_shelf2']), STASH_MAX = 30;
const stashCap = s => STASH_MAX + (s.cap || 0) + (INTR && INTR.f === 'store' ? 50 : 0); const ICE_MIN = 15, GRASS_MIN = 8, ICE_CAP = 180, GRASS_CAP = 120, M_ICE = .15, M_GRASS = .4, M_BASE = .5;
const canStash = o => !!(o && INTR && !INTR.cave && INTR.mine && P.builds.includes(INTR.b) && STASHK.has(o.key));
function stashOf(key) { return P.stash[key] || (P.stash[key] = { it: [], at: Date.now(), ice: 0, grass: 0 }); }
// 저장고 안에서 흐른 시간만큼 「덜 늙게」: 얼음 ×0.15 → 풀 ×0.4 → 그냥 그늘 ×0.5
function stashTick(s) { const now = Date.now(), from = Math.min(now, s.at || now); s.at = now; if (now <= from) return;
  const pts = [from, now, clamp(s.ice, from, now), clamp(s.grass, from, now)].sort((a, b) => a - b); let eff = 0;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (b <= a) continue; const m = (a + b) / 2 < s.ice ? M_ICE : (a + b) / 2 < s.grass ? M_GRASS : M_BASE; eff += (b - a) * m; }
  const saved = (now - from) - eff; for (const e of s.it) e[2] = Math.min(now, e[2] + saved);
  const gone = []; s.it = s.it.filter(e => { if (itQ({ k: e[0], t: e[2] }) > 0) return true; gone.push(e); return false; }); for (const e of gone) log(`${e[1]} ${IT[e[0]].n} in storage spoiled and were thrown away`, 'k'); }
function stashPut(s, e) { if (isRes(e.k)) { toast("Put minerals, wood and stone in the tribe storehouse"); return; } if (e.k === 'ice') { P.inv.splice(P.inv.indexOf(e), 1); stashTick(s); s.ice = Math.min(Date.now() + ICE_CAP * MIN, Math.max(Date.now(), s.ice) + ICE_MIN * MIN * e.n); sfx('magic', .3, 1.8); toast(`Chilled with ${e.n} ice! Food barely spoils`); return; } const same = s.it.find(x => x[0] === e.k && Math.abs(x[2] - e.t) < 3 * MIN && !IT[e.k].deg);
  if (e.k === 'g_crate') { P.inv.splice(P.inv.indexOf(e), 1); s.cap = Math.min(40, (s.cap || 0) + 5 * e.n); toast(`The wooden crate expanded storage (${stashCap(s)} slots)`); sfx('impact', .3, 1.4); return; }
  if (!same && s.it.length >= stashCap(s)) { toast(`Storage holds up to ${stashCap(s)} slots`); return; } P.inv.splice(P.inv.indexOf(e), 1); if (P.eq && e.u === P.eq) { P.eq = 0; buildBar(); }
  if (same) { same[2] = Math.round((same[2] * same[1] + e.t * e.n) / (same[1] + e.n)); same[1] += e.n; } else s.it.push([e.k, e.n, e.t]); if (IT[e.k].food) { P.st.stash += e.n; questTick(); } sfx('move', .3, 1.2); }
function openStash() { const r = INTR; if (!r) return; const s = stashOf(r.key); stashTick(s); invClean(); hint('stash'); hint('grass'); hint('stack');
  const now = Date.now(), list = $('stl'), bagl = $('stb'), det = $('std'); list.textContent = ''; bagl.textContent = ''; det.textContent = '';
  const iceL = Math.max(0, s.ice - now), grL = Math.max(0, s.grass - now), m = iceL ? M_ICE : grL ? M_GRASS : M_BASE;
  $('stg').textContent = `${s.it.length}/${stashCap(s)} slots · current spoil speed ×${m} (bag is ×1)` + (iceL ? ` · ice ${fmtMin(iceL)} left` : '') + (grL ? ` · grass cover ${fmtMin(grL)} left` : '') + " · tap a slot to take out";
  const slot = (k, n, t, fn, title) => { const d = IT[k], b = document.createElement('button'); b.type = 'button'; b.className = 'islot'; b.title = title; b.append(icoImg('assets/' + d.ic + '.png', ''));
    const sp = document.createElement('span'); sp.className = 'n'; sp.textContent = n > 1 ? n : ''; b.appendChild(sp);
    if (d.life) { const q = itQ({ k, t }), fr = document.createElement('span'); fr.className = 'fr'; const i = document.createElement('i'), age = now - t; i.style.width = (age < d.life ? 100 : q * 100) + '%'; i.style.background = age < d.life ? '#7dd34a' : q > .5 ? '#e8c23a' : '#e8483a'; fr.appendChild(i); b.appendChild(fr); }
    b.addEventListener('click', fn); return b; };
  for (const e of s.it) list.appendChild(slot(e[0], e[1], e[2], () => { if (!bagAdd(e[0], e[1], e[2])) toast("Your bag was full, so some items dropped on the ground"); s.it.splice(s.it.indexOf(e), 1); sfx('coin', .25, 1.4); save(); openStash(); }, `${IT[e[0]].n} ×${e[1]} · ${freshTxt({ k: e[0], t: e[2] })} · tap to take out`));
  if (!s.it.length) { const d = document.createElement('div'); d.textContent = "Empty · tap items in your bag below to put in"; list.appendChild(d); }
  for (const e of [...P.inv].sort((a, b) => (IT[b.k].food ? 1 : 0) - (IT[a.k].food ? 1 : 0) || a.k.localeCompare(b.k))) bagl.appendChild(slot(e.k, e.n, e.t, () => { stashPut(s, e); save(); openStash(); }, `${IT[e.k].n} ×${e.n} · tap to put in storage`));
  const row = document.createElement('div'); row.className = 'row'; const btn = (l, fn, off) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (off ? ' off' : ''); b.textContent = l; b.disabled = !!off; b.addEventListener('click', fn); row.appendChild(b); };
  btn(`Add ice (+${ICE_MIN} min · own ${bag('ice')})`, () => { bagTake('ice', 1); stashTick(s); s.ice = Math.min(Date.now() + ICE_CAP * MIN, Math.max(Date.now(), s.ice) + ICE_MIN * MIN); sfx('magic', .3, 1.8); toast(`Chilled with ice! Food barely spoils for ${ICE_MIN} min`); save(); openStash(); }, !bag('ice'));
  btn(`Cover with grass (+${GRASS_MIN} min · fodder ${bag('grass')})`, () => { bagTake('grass', 1); stashTick(s); s.grass = Math.min(Date.now() + GRASS_CAP * MIN, Math.max(Date.now(), s.grass) + GRASS_MIN * MIN); sfx('move', .3, 1.6); toast(`Covered with grass! Stays cool for ${GRASS_MIN} min`); save(); openStash(); }, !bag('grass'));
  btn("Put in all food", () => { for (const e of [...P.inv]) if (IT[e.k].food) stashPut(s, e); save(); openStash(); }, !P.inv.some(e => IT[e.k].food));
  det.appendChild(row); $('stashw').classList.remove('hidden'); }

// ───── 생존 수첩 (N) + 처음 겪을 때 한 번씩 뜨는 안내 ─────
const NOTES = [
  ["Expiration", [
    ['fresh', "Food spoils", "Under each bag slot, a green bar means fresh, yellow means spoiling, red means about to vanish. Time passes even when the game is off!"],
    ['spoil', "Eating spoiled food", "Spoiling food gives less fullness and hydration, and the more spoiled, the higher the chance of an upset stomach (50% when half spoiled)."],
    ['spoiled', "Fully spoiled food vanishes", "When the bar runs out, it's automatically thrown out of your bag. Put food you want to keep in house storage."],
    ['mixed', "Same foods stack", "The same food obtained around the same time stacks in one slot, and freshness is averaged. The oldest gets eaten first."],
    ['cookfresh', "Cooking makes it new", "2 grain → rice, raw meat → grilled meat. Newly made food has full freshness. Cook rice before the grain spoils."],
    ['weapon', "Weapons rust too", "Swords and guns are new for 30 minutes, then rust, losing up to 60% attack, and eventually break."],
    ['rust', "Rusty weapons", "If the attack × number drops, it's rusting. Putting it in storage slows rusting too."],
    ['ammo', "Arrows and bullets decay too", "Arrows bend and bullets' gunpowder gets damp, then they vanish. Make only as many as you need."]]],
  ["Storage", [
    ['stash', "House storage", "Inside a tent or house you built, press F on a chest, jar, sack or barrel for storage! Things spoil half as fast inside."],
    ['ice', "Ice", "Adding ice makes things spoil at ×0.15 for 15 min. Ice in your bag starts melting into water after 6 min. It comes from boulders from tunnel floor B2."],
    ['grass', "Grass cover", "Covering with fodder gives ×0.4 for 8 min. A cheap, easy option when you have no ice. Cut bushes to get fodder."],
    ['stack', "Ice and grass stack", "Adding more adds time (ice up to 3 hours, grass up to 2 hours). Storage time keeps running even when the game is off."],
    ['tribestore', "Vs. tribe storehouse", "The tribe storehouse is for wood, stone, minerals and gold; house storage is for food, weapons and ammo. Only you can open your house storage."]]],
  ["Body condition", [
    ['hunger', "Hunger and hydration", "Fullness runs out in about 33 min and hydration in about 23 min. At 0, you keep losing HP. H to eat, G to drink."],
    ['rwater', "Draw water", "Press F next to the sea, a lake or a well to get drinkable water. Drink with G."],
    ['sick', "Upset stomach", "Eating raw meat, spoiled food or river water gives you an upset stomach. While upset, you lose HP, get thirsty faster and stop healing. Eating herbs cures it right away."],
    ['bleed', "Bleeding", "Strong hits (8%+ of HP) can make you bleed. For 20s you lose HP and stop healing. A bandage (3 fodder) stops it right away."],
    ['cold', "Body temperature", "Outside is fine, but tunnels get colder the deeper you go. When cold you're slower and heal half as fast; when frozen you lose HP. A campfire warms you up fastest."],
    ['warm', "Warm food", "Eating rice or grilled meat warms you up and reduces cold for 2.5 min. Bring some when going deep into tunnels."],
    ['sleep', "Fatigue", "After about an hour of play you get sleepy. When sleepy you're slower and heal half as fast; when exhausted you nod off while walking. Sleeping bag gives fatigue +60, a house bed fully restores!"],
    ['fire', "Campfire", "It needs firewood (wood) to burn. 3 min per piece, up to 60 min. While burning: HP regen 5x, mana 3x, warmth, light at night, farms within 8 tiles grow 1.6x faster, no monster spawns. When it's out, raiders come to your base more often and in bigger numbers. Boil river water, cook rice and grill meat here too."]]],
  ["Tunnels", [
    ['cave', "Tunnels go down forever", "Press F at the big cave entrance inside a tunnel to go down one floor. Walk out the stairs at the bottom to go up one floor."],
    ['deep', "The deeper the better", "Every 3 floors brings better ore (copper→iron→silver→gold→mithril), but monster levels and elites increase, with a boss every 10 floors. And it gets colder!"],
    ['oreshare', "Veins are shared", "People on the same floor share veins. When someone mines one, it vanishes for everyone and regrows after 10 minutes."]]],
  ["Village economy", [
    ['spec', "Village specialty", "The chieftain picks one of smithing, woodwork, cooking or jewelry in the Market window (K) → 「Our Village Specialty」. Making the specialty at a workshop inside village land gives 2x from the same materials!"],
    ['workshop', "Workshop", "Specialties can only be made inside your village land (K → Workshop). Smithing needs iron ingots, woodwork needs wood, cooking needs meat and rice, jewelry needs gold, silver and gems."],
    ['market', "Market", "Press K near Hwanjang square, or in your village with a shop or stall, to open the market. Outside a market you can only view prices."],
    ['npcprice', "Prices move", "If everyone sells the same item to merchants, its price drops, then rises again over time. One server manages prices for all players together."],
    ['hot', "Today's hot category", "Each day one category is hot and merchants buy it for 1.5x. Splitting specialties with other villages lets everyone get rich by trading."],
    ['plmarket', "Player market", "List your items at the price you want and other players buy them. They sell even when you're offline, and the gold arrives next login. Unsold items are returned after 24 hours."],
    ['goodsuse', "Specialties are useful too", "Pickaxe (mining power +1), hoe (harvest +2) and sickle (herbs +1) work just by being in your bag! Wooden crates expand storage, and skewers and lunchboxes are filling food."],
    ['trade', "Division of labor", "Smithing villages buy crates from woodwork villages, and woodwork villages buy pickaxes from smithing villages. Splitting the work is much faster than doing it all yourself."]]],
  ["Bag & people", [
    ['bagfull', "Bag slots", "Your bag has 40 slots (materials don't take slots). When full, picked-up items drop on the ground."],
    ['drop', "Dropped items", "Anyone can pick up items dropped on the ground, and they vanish after 40 minutes. To give something to a friend, drop it next to them."],
    ['pet', "Animals eat and drink too", "Tamed animals get hungry and thirsty too. Hungry animals slow down. Keep fodder, grain and raw meat handy."],
    ['pvp', "Fighting other players", "In the wild you can hit other players. Hwanjang square and building interiors are safe zones; allies, a level gap of 10+ and beginners under Lv.5 can't be attacked. When the target confirms the hit you see red numbers (yellow for crits); misses show 「Dodge」."],
    ['tribeup', "Growing your tribe", "Tribe stages (Site→Camp→Village→Large Village→Town→City→Kingdom→Empire) rise with the number of buildings all members built. Each stage unlocks new buildings. Check how many are left to the next stage in the T window under 「How to grow your tribe」."],
    ['night', "Night has come", "A day is 20 minutes (12 min day · 4 min night). Nights are dark and cold — it's bright and warm near campfires, furnaces and lamps. Monsters are stronger and more numerous at night, so stay near your base. It gets bright again in the morning."],
    ['croc', "Crocodiles & eagles", "Crocodiles live by and in lakes and rivers (many in Seasick Lake southeast of Hwanjang Village). They're fierce, so hit them first to get HP under 35%, then feed fish or raw meat 3 times to tame. Ride (V) to travel on water. Eagles fly over forests and dark lands. 3 fish or raw meat makes them your friend."],
    ['farm', "Farming steps", "① F on Grandma Potato (seeds, water, farm plots) ② B → Farm Plot → 「Place」 ③ F at the farm = plant ④ F again = water ⑤ about 2 min later F = harvest. Without water it's 4x slower."],
    ['tribe', "Tribe", "Resources in the tribe storehouse can be looted in raids. After being looted, a 4-minute shield appears."]]],
];
const NOTEMAP = {}; for (const [, l] of NOTES) for (const [id, t, d] of l) NOTEMAP[id] = [t, d];
let tipQ = [], tipT = 0;
function hint(id) { if (!started || !P.hints || P.hints[id] || !NOTEMAP[id]) return; P.hints[id] = 1; tipQ.push(id); if (!tipT) showTip(); }
function showTip() { const w = $('tipw'); if (tipQ.length && w && (anyWin() || !$('dlg').classList.contains('hidden'))) { w.classList.add('hidden'); clearTimeout(tipT); tipT = setTimeout(showTip, 1500); return; } const id = tipQ.shift(); if (!id || !w) { tipT = 0; if (w) w.classList.add('hidden'); return; } const [t, d] = NOTEMAP[id];
  $('tipt').textContent = "Survival tip · " + t; $('tipd').textContent = d; w.classList.remove('hidden'); sfx('bonus', .25, 1.4); log(`[Survival tip] ${t}: ${d}`, 'k');
  clearTimeout(tipT); tipT = setTimeout(showTip, 11000); }
$('tipw').addEventListener('click', () => { clearTimeout(tipT); showTip(); });
function openNote() { tipQ = []; clearTimeout(tipT); tipT = 0; $('tipw').classList.add('hidden'); const box = $('notel'); box.textContent = ''; const seen = Object.keys(P.hints || {}).filter(k => NOTEMAP[k]).length, all = Object.keys(NOTEMAP).length;
  $('noteg').textContent = `Tips learned ${seen}/${all} · you'll be told automatically when something new happens · open this window anytime with N`;
  for (const [sec, l] of NOTES) { const h = document.createElement('h3'); h.textContent = sec; box.appendChild(h);
    for (const [id, t, d] of l) { const r = document.createElement('div'); r.className = 'note' + (P.hints[id] ? '' : ' new'); const b = document.createElement('b'); b.textContent = (P.hints[id] ? '' : "[New] ") + t; const p = document.createElement('div'); p.textContent = d; r.append(b, p); box.appendChild(r); } }
  for (const [, l] of NOTES) for (const [id] of l) P.hints[id] = 1; save(); $('notew').classList.remove('hidden'); }

// ═════ 마을 경제: 특산(제철·목조·요리·세공) → 공방에서 만들기 → 시장(상인 시세·사람 장터) ═════
const SPECS = { smith: { n: "Smithing", ic: 'icon/Anvil', d: "Makes tools from iron ingots" }, wood: { n: "Woodwork", ic: 'icon/Branch', d: "Makes furniture and tools from wood" }, cook: { n: "Cooking", ic: 'ach/Cook', d: "Makes hearty food from meat and rice" }, jewel: { n: "Jewelry", ic: 'icon/GemRed', d: "Makes crafts from gold, silver and gems" } };
const GOODS = [['g_hoe', { fe: 2, w: 1 }], ['g_pick', { fe: 3, w: 1 }], ['g_sickle', { fe: 1, w: 1 }], ['g_hammer', { fe: 2, cu: 1, w: 1 }],
  ['g_crate', { w: 6 }], ['g_can', { w: 4, cu: 1 }], ['g_shovel', { w: 5, s: 1 }], ['g_chest', { w: 10, fe: 1 }],
  ['g_yaki', { rawmeat: 2, grain: 1 }], ['g_bento', { meal: 2, water: 1 }], ['g_cup', { au: 2, ag: 1 }], ['g_jbox', { gem: 2, ag: 2, w: 2 }]];
const villT = () => { const t = myT(); if (!t || INTR && INTR.cave) return null; if (INTR) return INTR.mine ? t : null; return Math.hypot(P.x / TS - t.cx, P.y / TS - t.cy) <= TER(t.id) ? t : null; };
function tribeHasF(fs) { for (const b of P.builds) if (fs.includes((bdef(b.k) || {}).f)) return true; for (const [, w] of WB) if (w.tb === P.tribe && P.tribe) for (const b of w.list) if (fs.includes((bdef(b.k) || {}).f)) return true; return false; }
const inMarket = () => !INTR && (Math.hypot(P.x / TS - VX, P.y / TS - VY) < 30 || (!!villT() && tribeHasF(['shop', 'stall'])));
let MK = { pr: {}, hot: '', list: [], at: 0, tp: {} }, mkTab = 'trade';
const TRK = ['w', 's', 'o_cu', 'o_fe', 'o_ag', 'o_au', 'o_mi', 'cu', 'fe', 'ag', 'au', 'mi', 'gem', 'grain', 'herb', 'water', 'meal', 'meat', 'cfish', 'ration', 'btea', 'htea', 'sikhye'];
const TSPEC = { mine: ['s', 'o_cu', 'o_fe', 'o_ag', 'o_au', 'o_mi', 'gem'], wood: ['w'], smith: ['cu', 'fe', 'ag', 'au', 'mi'], brew: ['btea', 'htea', 'sikhye'], cook: ['meal', 'meat', 'cfish', 'ration'], farm: ['grain', 'herb'] };
const tpOf = k => (MK.tp && MK.tp[k]) || [0, 0], vtOfItem = k => Object.keys(TSPEC).find(v => TSPEC[v].includes(k)) || '';
async function tradeSell(k, n) { if (!inMarket()) { toast("You can only sell at a market (Hwanjang square · your village with a shop/stall)"); return; } n = Math.min(n, bag(k)); if (n <= 0) { toast("Not in your bag"); return; }
  const got = bagTake(k, n); save(); const r = await mkReq({ t: 'mk_tsell', k, n: got.n, s: myVT() }); if (!r.ok) { bagAdd(k, got.n, got.t); toast(r.m || "Couldn't sell"); save(); openMarket(); return; }
  P.gold += r.g; P.st.sold = (P.st.sold || 0) + r.g; questTick(); MK.tp = r.tp || MK.tp; sfx('coin', .5); num(P.x, P.y - 24, `+${r.g}G`, '#ffd66b', true); toast(`Sold ${got.n} ${IT[k].n} to the trade post for ${r.g}G`); save(); openMarket(); }
function tradeCost(k, n) { const b = tpOf(k)[1], base = b / 1.8; let f = 1, t = 0; for (let i = 0; i < n; i++) { t += Math.max(1, Math.ceil(base * f * 1.8 - 1e-9)); f = Math.min(3, f * 1.006); } return Math.max(t, b * n); }
async function tradeBuy(k, n) { if (!inMarket()) { toast("You can only buy at a market (Hwanjang square · your village with a shop/stall)"); return; } if (!isRes(k) && P.inv.length >= MAXSLOT && !P.inv.some(e => e.k === k)) { toast("Your bag is full"); return; }
  const pay = Math.ceil(tradeCost(k, n) * 1.01); if (P.gold < pay) { toast(`Not enough gold (${pay.toLocaleString()}G needed)`); sfx('cancel', .3); return; }
  P.gold -= pay; save(); const r = await mkReq({ t: 'mk_tbuy', k, n, pr: pay }); MK.tp = r.tp || MK.tp; if (!r.ok) { P.gold += pay; toast(r.m || "Couldn't buy"); save(); openMarket(); return; }
  P.gold += r.back || 0; bagAdd(k, n); sfx('coin', .5, 1.2); num(P.x, P.y - 24, `${IT[k].n} +${n}`, '#ffe08a'); toast(`Bought ${n} ${IT[k].n} for ${(pay - (r.back || 0)).toLocaleString()}G`); save(); openMarket(); }
function goodsCost(c) { for (const k in c) if (bag(k) < c[k]) return false; return true; }
function makeGood(k, c, times) { const t = villT(); if (!t) { toast("Specialties can only be made inside your village land"); sfx('cancel', .3); return; } let made = 0;
  for (let i = 0; i < times && goodsCost(c); i++) { for (const x in c) bagTake(x, c[x]); const n = (VT[myVT()] || {}).sp === IT[k].good ? 2 : 1; bagAdd(k, n); made += n; }
  if (!made) { toast("Not enough materials"); sfx('cancel', .3); return; } P.st.goods = (P.st.goods || 0) + made; questTick(); sfx('impact', .4, 1.3); fx('circle', P.x, P.y - 8, { scale: .8 }); num(P.x, P.y - 24, `${IT[k].n} +${made}`, '#ffe08a');
  toast(`Made ${made} ${IT[k].n}!${(VT[myVT()] || {}).sp === IT[k].good ? " (2x because it's your village specialty)" : ''}`); hint('workshop'); hint('goodsuse'); save(); openMarket('craft'); }
async function mkReq(o) { const N = window.__NET; if (!N || !N.req) return { ok: false, m: "Not connected to the server" }; return N.req(o); }
async function mkRefresh() { const r = await mkReq({ t: 'mk_open' }); if (r.ok) { MK = { pr: r.pr || {}, hot: r.hot || '', list: r.list || [], at: Date.now(), tp: r.tp || {} }; } return r.ok; }
function mkPrice(k) { return Math.max(1, Math.round(MK.pr[k] || 0)); }
async function sellNPC(k, n) { if (!inMarket()) { toast("You can only sell at a market (Hwanjang square · your village with a shop/stall)"); return; } n = Math.min(n, bag(k)); if (n <= 0) return;
  const got = bagTake(k, n); save(); const r = await mkReq({ t: 'mk_sell', k, n: got.n }); if (!r.ok) { bagAdd(k, got.n, got.t); toast(r.m || "Couldn't sell"); save(); openMarket(); return; }
  P.gold += r.g; P.st.sold = (P.st.sold || 0) + r.g; questTick(); sfx('coin', .5); num(P.x, P.y - 24, `+${r.g}G`, '#ffd66b', true); toast(`Sold ${got.n} ${IT[k].n} for ${r.g}G`); MK.pr = r.pr || MK.pr; hint('npcprice'); hint('hot'); save(); openMarket(); }
async function listItem(e, n, price) { if (!inMarket()) { toast("You can only list at a market"); return; } n = Math.min(n, e.n); if (n <= 0 || !(price > 0)) return; const t = e.t;
  e.n -= n; if (!e.n) P.inv.splice(P.inv.indexOf(e), 1); if (P.eq && e.u === P.eq && !e.n) { P.eq = 0; buildBar(); } save();
  const r = await mkReq({ t: 'mk_list', k: e.k, n, tt: t, pr: Math.round(price) }); if (!r.ok) { bagAdd(e.k, n, t); toast(r.m || "Couldn't list"); save(); } else { toast(`Listed ${n} ${IT[e.k].n} on the market for ${Math.round(price)}G`); hint('plmarket'); MK.list = r.list || MK.list; }
  openMarket('pl'); }
async function buyItem(l) { if (!inMarket()) { toast("You can only buy at a market"); return; } if (P.gold < l.p) { toast("Not enough gold"); sfx('cancel', .3); return; } if (!IT[l.k].res && P.inv.length >= MAXSLOT) { toast("Your bag is full"); return; }
  P.gold -= l.p; save(); const r = await mkReq({ t: 'mk_buy', id: l.id }); if (!r.ok) { P.gold += l.p; toast(r.m || "Already sold"); save(); await mkRefresh(); openMarket('pl'); return; }
  bagAdd(l.k, l.n, l.t); sfx('coin', .5, 1.2); toast(`Bought ${l.n} ${IT[l.k].n} for ${l.p}G`); save(); MK.list = r.list || MK.list; openMarket('pl'); }
async function cancelItem(l) { const r = await mkReq({ t: 'mk_cancel', id: l.id }); if (!r.ok) { toast(r.m || "Couldn't cancel"); return; } bagAdd(l.k, l.n, l.t); toast("Removed from the market"); save(); MK.list = r.list || MK.list; openMarket('pl'); }
function mkPaid(m) { if (m.g) { P.gold += m.g; num(P.x, P.y - 30, `+${m.g}G`, '#ffd66b', true); sfx('coin', .5); } for (const [k, n, t] of m.it || []) { if (IT[k]) bagAdd(k, n, t); else if (RESK.includes(k)) P.res[k] = (P.res[k] || 0) + (n | 0); } if (m.m) log(m.m, 'k'); if (m.g) toast(m.m && /보스/.test(m.m) ? `${m.m} +${m.g}G` : `Market sale proceeds +${m.g}G`); save(); }
async function openMarket(tab) { if (tab) mkTab = tab; const box = $('mktl'); box.textContent = ''; if (Date.now() - MK.at > 4000) { const ok = await mkRefresh(); if (!ok && !MK.at) { const d = document.createElement('div'); d.textContent = "Not connected to the market server"; box.appendChild(d); } }
  box.textContent = ''; const t = myT(), vt = villT(), here = inMarket(), hot = SPECS[MK.hot];
  $('mktg').textContent = `${here ? "In market" : "Outside market (view prices only)"} · ${P.gold.toLocaleString()}G owned · today's hot: ${hot ? hot.n + " (merchants buy at 1.5x)" : '-'} · our village: ${(VT[myVT()] || {}).n || "None"}`;
  const tabs = document.createElement('div'); tabs.className = 'opts2'; for (const [id, l] of [['trade', "Trade Post"], ['pl', "Player market"], ['npc', "Sell specialties"], ['craft', "Workshop"], ['spec', "Our Village"]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (mkTab === id ? ' on' : ''); b.textContent = l; b.addEventListener('click', () => openMarket(id)); tabs.appendChild(b); } box.appendChild(tabs);
  const head = x => { const h = document.createElement('b'); h.className = 'sub'; h.textContent = x; box.appendChild(h); };
  const row = (k, title, sub, btns) => { const r = document.createElement('div'); r.className = 'row'; r.append(icoImg('assets/' + IT[k].ic + '.png', 'rico')); const d = document.createElement('div'); d.textContent = title; const sm = document.createElement('small'); sm.textContent = sub; d.appendChild(sm); r.appendChild(d);
    for (const [l, fn, off, red] of btns) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (off ? ' off' : '') + (red ? ' red' : ''); b.textContent = l; b.addEventListener('click', fn); r.appendChild(b); } box.appendChild(r); };
  if (mkTab === 'trade') { const vt = myVT(), mine = TSPEC[vt] || [];
    head(`Our specialty (+20% when selling) · buying costs more than selling, so gathering it yourself pays off`);
    const ord = [...mine, ...TRK.filter(k => !mine.includes(k))];
    for (const k of ord) { const [sv, bv] = tpOf(k), n = bag(k), sp = mine.includes(k), ov = vtOfItem(k), lockedHere = ov && ov !== vt && Object.values(VONLY).includes(ov);
      if (k === (mine.length ? ord[mine.length] : null)) head("Other villages' goods (buy if you need them)");
      row(k, `${IT[k].n} · sell ${sp ? Math.round(sv * 1.2) : sv}G · buy ${bv}G`, `${sp ? "★ Our specialty (+20% when selling)" : lockedHere ? `${VT[ov].n} specialty` : "Everyone can make"} · ${n} in bag`,
        [["Sell 1", () => tradeSell(k, 1), !here || !n], [`Sell ${Math.min(n, 50) || 50}`, () => tradeSell(k, Math.min(n, 50)), !here || !n], ["Buy 1", () => tradeBuy(k, 1), !here || !bv || P.gold < bv], ["Buy 10", () => tradeBuy(k, 10), !here || !bv || P.gold < bv * 10]]); } }
  else if (mkTab === 'npc') { head("Hwanjang merchant prices (shared by all players · drop when lots are sold)");
    for (const [k] of GOODS) { const d = IT[k], pr = mkPrice(k), base = MK.pr['_' + k] || pr, n = bag(k), arrow = pr > base * 1.05 ? '↑' : pr < base * .95 ? '↓' : '－';
      row(k, `${d.n} · ${pr}G ${arrow}`, `${SPECS[d.good].n}${MK.hot === d.good ? " · hot today!" : ''} · base ${base}G · ${n} in bag`, [["Sell 1", () => sellNPC(k, 1), !here || !n], [`All (${n})`, () => sellNPC(k, n), !here || !n]]); } }
  else if (mkTab === 'pl') { const mine = MK.list.filter(l => l.by === MYID), oth = MK.list.filter(l => l.by !== MYID).sort((a, b) => a.p / a.n - b.p / b.n);
    head(`${oth.length} market listings (cheapest first)`); if (!oth.length) { const d = document.createElement('div'); d.textContent = "No listings yet"; d.style.fontSize = '12px'; box.appendChild(d); }
    for (const l of oth.slice(0, 40)) if (IT[l.k]) row(l.k, `${IT[l.k].n} ×${l.n} · ${l.p.toLocaleString()}G`, `${Math.round(l.p / l.n)}G each · merchant price ${MK.pr[l.k] ? mkPrice(l.k) + 'G' : '-'}${IT[l.k].life ? ' · ' + freshTxt({ k: l.k, t: l.t }) : ''}`, [["Buy", () => buyItem(l), !here || P.gold < l.p]]);
    head(`My listings ${mine.length}/8`); for (const l of mine) if (IT[l.k]) row(l.k, `${IT[l.k].n} ×${l.n} · ${l.p.toLocaleString()}G`, `Returned if unsold in 24 hours`, [["Dismount", () => cancelItem(l), false, true]]);
    head("List from bag (price is for the whole stack)"); for (const e of P.inv.filter(e => itQ(e) > 0)) { const d = IT[e.k]; if (d.melt) continue; const sug = Math.max(1, Math.round((MK.pr[e.k] ? mkPrice(e.k) : d.food ? 8 : d.ammo ? 3 : d.pow ? 120 : 10) * e.n * 1.1));
      const r = document.createElement('div'); r.className = 'row'; r.append(icoImg('assets/' + d.ic + '.png', 'rico')); const tx = document.createElement('div'); tx.textContent = `${d.n} ×${e.n}`; const sm = document.createElement('small'); sm.textContent = d.life ? freshTxt(e) : d.d; tx.appendChild(sm); r.appendChild(tx);
      const inp = document.createElement('input'); inp.className = 'inp'; inp.type = 'number'; inp.min = '1'; inp.value = sug; inp.style.width = '90px'; inp.addEventListener('keydown', ev => ev.stopPropagation()); r.appendChild(inp);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (here ? '' : ' off'); b.textContent = "List"; b.addEventListener('click', () => listItem(e, e.n, +inp.value)); r.appendChild(b); box.appendChild(r); } }
  else if (mkTab === 'craft') { head(vt ? `Workshop · ${vt.name}${SPECS[vt.spec] ? ` (specialty: ${SPECS[vt.spec].n} → 2x in that field)` : ''}` : "The workshop only opens on your village land (or inside your buildings)");
    for (const [k, c] of GOODS) { const d = IT[k], sp = vt && (VT[myVT()] || {}).sp === d.good; const cs = Object.entries(c).map(([x, v]) => `${IT[x].n} ${v}${bag(x) < v ? '✗' : ''}`).join(' · ');
      row(k, `${d.n}${sp ? ' ×2' : ''} · [${SPECS[d.good].n}]`, `${cs} · ${d.d}`, [["Craft", () => makeGood(k, c, 1), !vt || !goodsCost(c)], ["5 times", () => makeGood(k, c, 5), !vt || !goodsCost(c)]]); } }
  else { const vt = myVT(), lead = !t || t.leader === MYID, cost = vt ? 2000 : 0; head(`Our village: ${(VT[vt] || {}).n || "None"}${t ? '' : " (no tribe yet)"}`);
    for (const id in VT) { const v = VT[id], r = document.createElement('div'); r.className = 'row'; r.append(icoImg('assets/' + v.ic + '.png', 'rico')); const d = document.createElement('div'); d.textContent = v.n + (vt === id ? " (current village)" : ''); const sm = document.createElement('small');
      sm.textContent = `${v.d} · trade post specialty: ${v.sell} (+20% when selling)`; d.appendChild(sm); r.appendChild(d);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (lead && vt !== id && P.gold >= cost ? '' : ' off'); b.textContent = vt === id ? "Now" : cost ? `Change ${cost}G` : "Choose (free)";
      b.addEventListener('click', () => { if (vt === id) return; if (!lead) { toast("Only the chieftain can change this"); return; } if (cost && P.gold < cost) { toast(`You need ${cost}G`); return; } P.gold -= cost; P.vt = id; if (t) { t.vt = id; t.spec = v.sp; P.tribeInfo = t; saveTribeDoc(t); } save(); sfx('bonus', .4); toast(`We are now ${v.n}!`); openMarket('spec'); }); r.appendChild(b); box.appendChild(r); }
    const d = document.createElement('div'); d.style.fontSize = '12px'; d.style.marginTop = '6px'; d.textContent = "Each village has its own special buildings. Buy other villages' specialties at the trade post or player market, and sell yours to make money."; box.appendChild(d); }
  hint('market'); $('mktw').classList.remove('hidden'); }

// ═════ 1:1 거래 (플레이어 간 아이템·금화 안전 교환) ═════
let TRADE = null, trBound = false;
async function sendTradeReq(o) { if (!o || !o.id) return; if (P.dead) { toast("You can't trade while down"); return; }
  const r = await mkReq({ t: 'tr_req', id: o.id }); if (!r.ok) { toast(r.m || "Couldn't send trade request"); sfx('cancel', .3); return; }
  $('tribew').classList.add('hidden'); toast(`Sent a 1:1 trade request to ${o.tb}`); sfx('accept', .3); }
function onTradeAsk(m) { if (!m || !m.id) return; if (P.dead) { mkReq({ t: 'tr_ans', id: m.id, ok: false }); return; }
  const o = otherById(m.id), ch = o ? (JOBS[o.job] || JOBS.none).ch : JOBS.none.ch, tb = m.tb || (o && o.tb) || "Adventurer"; sfx('alert', .4);
  showDlg({ x: P.x, y: P.y, free: true }, tb, IMG['f_' + ch], `A ${tb} (Lv.${m.lv || 1}) adventurer sent you a 1:1 trade request!
Accept to trade items and gold directly.`, [
    ["Accept", async () => { closeDlg(); const r = await mkReq({ t: 'tr_ans', id: m.id, ok: true }); if (!r.ok) { toast(r.m || "Couldn't start the trade"); sfx('cancel', .3); } }],
    ["Decline", () => { closeDlg(); mkReq({ t: 'tr_ans', id: m.id, ok: false }); }]]); }
function takeTradeItem(k, n, t) { if (isRes(k)) { bagTake(k, n); return; }
  let rem = n; const list = P.inv.filter(e => e.k === k && Math.abs(e.t - t) <= 1500);
  for (const e of list) { if (rem <= 0) break; const v = Math.min(rem, e.n); e.n -= v; rem -= v; }
  P.inv = P.inv.filter(e => e.n > 0); if (rem > 0) bagTake(k, rem);
  if (P.eq && !P.inv.some(e => e.u === P.eq)) { P.eq = 0; buildBar(); } }
function tradeSlotsNeed(give, take) { const sim = P.inv.map(e => ({ k: e.k, n: e.n, t: e.t }));
  for (const it of give || []) { if (isRes(it.k)) continue; let rem = it.n;
    for (const e of sim) { if (e.k === it.k && Math.abs(e.t - it.t) <= 1500 && e.n > 0) { const v = Math.min(rem, e.n); e.n -= v; rem -= v; if (rem <= 0) break; } }
    for (const e of sim) { if (rem <= 0) break; if (e.k === it.k && e.n > 0) { const v = Math.min(rem, e.n); e.n -= v; rem -= v; } } }
  const left = sim.filter(e => e.n > 0);
  for (const it of take || []) { if (isRes(it.k) || !IT[it.k]) continue;
    if (IT[it.k].deg) { for (let i = 0; i < it.n; i++) left.push({ k: it.k, n: 1, t: it.t }); }
    else { const m = left.find(e => e.k === it.k && Math.abs(e.t - it.t) < 3 * MIN); if (m) m.n += it.n; else left.push({ k: it.k, n: it.n, t: it.t }); } }
  return left.length; }
function tradeAvailSlots() { const off = (TRADE && TRADE.me && TRADE.me.offer && TRADE.me.offer.it) || [];
  const usedRes = {}, usedInv = []; for (const it of off) { if (isRes(it.k)) usedRes[it.k] = (usedRes[it.k] || 0) + it.n; else usedInv.push({ k: it.k, n: it.n, t: it.t }); }
  const out = []; for (const s of invSlots()) { let n = s.n;
    if (s.res) { const u = Math.min(n, usedRes[s.k] || 0); usedRes[s.k] = (usedRes[s.k] || 0) - u; n -= u; }
    else { for (const u of usedInv) { if (u.n > 0 && u.k === s.k && Math.abs(u.t - s.e.t) <= 1500) { const d = Math.min(n, u.n); u.n -= d; n -= d; } }
      for (const u of usedInv) { if (u.n > 0 && u.k === s.k && n > 0) { const d = Math.min(n, u.n); u.n -= d; n -= d; } } }
    if (n > 0) out.push({ ...s, n }); }
  return out; }
function tradeSlotEl(k, n, t, fn, title, sel, eq) { const d = IT[k], b = document.createElement('button'); b.type = 'button';
  b.className = 'islot' + (sel ? ' sel' : '') + (eq ? ' eq' : ''); b.title = title; b.append(icoImg('assets/' + d.ic + '.png', ''));
  const sp = document.createElement('span'); sp.className = 'n'; sp.textContent = n > 1 || isRes(k) ? n : ''; b.appendChild(sp);
  if (d.life) { const q = itQ({ k, t }), fr = document.createElement('span'); fr.className = 'fr'; const i = document.createElement('i'), age = Date.now() - t;
    i.style.width = (age < d.life ? 100 : q * 100) + '%'; i.style.background = age < d.life ? '#7dd34a' : q > .5 ? '#e8c23a' : '#e8483a'; fr.appendChild(i); b.appendChild(fr); }
  b.addEventListener('click', fn); return b; }
async function pushTradeOffer(gold, items) { if (!TRADE || TRADE.busy) return; const tradeId = TRADE.id; TRADE.busy = true;
  const merged = []; for (const it of items) { if (!IT[it.k] || it.n <= 0) continue;
    const m = !IT[it.k].deg && merged.find(x => x.k === it.k && (isRes(it.k) || Math.abs(x.t - it.t) <= 1500));
    if (m) m.n += it.n; else merged.push({ k: it.k, n: it.n, t: isRes(it.k) ? 0 : Math.round(it.t) }); }
  if (merged.length > 20) { TRADE.busy = false; toast("You can only offer up to 20 slots at once"); return; }
  const r = await mkReq({ t: 'tr_offer', n: Math.max(0, Math.floor(gold)), d: merged }); if (!TRADE || TRADE.id !== tradeId) return; TRADE.busy = false;
  if (!r.ok) { toast(r.m || "Couldn't change the offer"); sfx('cancel', .3); } }
function addTradeSlot(s, n) { if (!TRADE) return; n = Math.min(n, s.n); if (n <= 0) return;
  const cur = (TRADE.me.offer.it || []).map(x => ({ ...x })); cur.push({ k: s.k, n, t: s.e ? s.e.t : (s.t || 0) });
  TRADE.sel = null; sfx('move', .25, 1.2); pushTradeOffer(TRADE.me.offer.g || 0, cur); }
function bindTradeUI() { if (trBound) return; trBound = true;
  const gi = $('trGold'); gi.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); $('trGoldSet').click(); } });
  $('trGoldSet').addEventListener('click', () => { if (!TRADE) return; const v = clamp(Math.floor(+gi.value || 0), 0, Math.floor(P.gold)); gi.value = v; sfx('move', .25); pushTradeOffer(v, TRADE.me.offer.it || []); });
  $('trOkBtn').addEventListener('click', async () => { if (!TRADE || TRADE.busy) return;
    if (!TRADE.me.ok) { if ((TRADE.me.offer.g || 0) > P.gold) { toast("Not enough gold"); return; }
      if (tradeSlotsNeed(TRADE.me.offer.it, TRADE.you.offer.it) > MAXSLOT) { toast("Not enough free bag slots · please make room"); sfx('cancel', .3); return; } }
    const tradeId = TRADE.id; TRADE.busy = true; const r = await mkReq({ t: 'tr_ok', ok: !TRADE.me.ok }); if (!TRADE || TRADE.id !== tradeId) return; TRADE.busy = false;
    if (!r.ok) { toast(r.m || "Couldn't process"); sfx('cancel', .3); } else sfx('move', .3, TRADE.me.ok ? .9 : 1.3); });
  $('trCancelBtn').addEventListener('click', () => cancelTrade()); }
function renderTrade() { if (!TRADE) return; bindTradeUI(); invClean();
  const me = TRADE.me, you = TRADE.you, meOff = me.offer || { g: 0, it: [] }, youOff = you.offer || { g: 0, it: [] };
  $('trPeer').textContent = `${you.tb || "Adventurer"} (Lv.${you.lv || 1})`;
  $('trg').textContent = `${P.gold.toLocaleString()}G owned · acceptance resets when offers change · done when both press 「Accept trade」`;
  $('trMeBox').classList.toggle('ok', !!me.ok); $('trYouBox').classList.toggle('ok', !!you.ok);
  $('trMeSt').textContent = me.ok ? "✓ Accepted" : "Preparing"; $('trYouSt').textContent = you.ok ? "✓ Accepted" : "Preparing";
  $('trYouName').textContent = `${you.tb || "Partner"}'s offer`; $('trYouGold').textContent = `${(youOff.g || 0).toLocaleString()} G`;
  if (document.activeElement !== $('trGold')) $('trGold').value = meOff.g || 0;
  const okBtn = $('trOkBtn'); okBtn.textContent = me.ok ? "Cancel accept" : "Accept trade"; okBtn.classList.toggle('on', !!me.ok);
  const ml = $('trMeList'), yl = $('trYouList'), det = $('trDet'), bagl = $('trBag');
  ml.textContent = ''; yl.textContent = ''; det.textContent = ''; bagl.textContent = '';
  for (let i = 0; i < (meOff.it || []).length; i++) { const it = meOff.it[i], d = IT[it.k]; if (!d) continue;
    ml.appendChild(tradeSlotEl(it.k, it.n, it.t, () => { const nx = meOff.it.filter((_, idx) => idx !== i); sfx('move', .2, .9); pushTradeOffer(meOff.g || 0, nx); }, `${d.n} ×${it.n} · tap to remove`)); }
  if (!(meOff.it || []).length) { const d = document.createElement('div'); d.style.fontSize = '11px'; d.style.opacity = '.65'; d.style.gridColumn = '1/-1'; d.textContent = "Nothing offered"; ml.appendChild(d); }
  for (const it of youOff.it || []) { const d = IT[it.k]; if (!d) continue;
    const sel = TRADE.sel && TRADE.sel.you === it;
    yl.appendChild(tradeSlotEl(it.k, it.n, it.t, () => { TRADE.sel = sel ? null : { you: it }; sfx('move', .2); renderTrade(); }, `${d.n} ×${it.n}${d.life ? ' · ' + freshTxt({ k: it.k, t: it.t }) : ''}`, sel)); }
  if (!(youOff.it || []).length) { const d = document.createElement('div'); d.style.fontSize = '11px'; d.style.opacity = '.65'; d.style.gridColumn = '1/-1'; d.textContent = "Nothing offered"; yl.appendChild(d); }
  const avail = tradeAvailSlots();
  if (TRADE.sel && TRADE.sel.bagKey) { const f = avail.find(s => TRADE.sel.bagE ? s.e === TRADE.sel.bagE : s.res && s.k === TRADE.sel.bagKey); if (!f) TRADE.sel = null; else TRADE.sel.bag = f; }
  if (TRADE.sel) { const it = TRADE.sel.you || TRADE.sel.bag, d = IT[it.k], row = document.createElement('div'); row.className = 'row';
    row.append(icoImg('assets/' + d.ic + '.png', 'rico'));
    const tx = document.createElement('div'); tx.textContent = `${d.n} ×${it.n}${TRADE.sel.you ? " (partner's offer)" : ''}`;
    const sm = document.createElement('small'); sm.textContent = [d.d, !isRes(it.k) ? freshTxt({ k: it.k, t: it.t }) : "Doesn't spoil", d.pow ? `Attack ×${(d.pow * (it.t ? .4 + .6 * itQ({ k: it.k, t: it.t }) : 1)).toFixed(2)}` : ''].filter(Boolean).join(' · ');
    tx.appendChild(sm); row.appendChild(tx);
    if (TRADE.sel.bag) { const s = TRADE.sel.bag, btn = (l, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = l; b.addEventListener('click', fn); row.appendChild(b); };
      btn("Offer 1", () => addTradeSlot(s, 1)); if (s.n >= 10) btn("Offer 10", () => addTradeSlot(s, 10)); if (s.n > 1) btn(`All (${s.n})`, () => addTradeSlot(s, s.n)); }
    det.appendChild(row); }
  for (const s of avail) { const d = IT[s.k], sel = !!(TRADE.sel && TRADE.sel.bag && (s.e ? TRADE.sel.bagE === s.e : TRADE.sel.bagKey === s.k));
    bagl.appendChild(tradeSlotEl(s.k, s.n, s.e ? s.e.t : 0, () => { if (s.n === 1) { addTradeSlot(s, 1); return; }
      TRADE.sel = sel ? null : { bag: { k: s.k, n: s.n, t: s.e ? s.e.t : 0 }, bagKey: s.k, bagE: s.e || null }; sfx('move', .2); renderTrade(); }, `${d.n} ×${s.n} · tap to offer`, sel, s.e && s.e.u && s.e.u === P.eq)); }
  if (!avail.length) { const d = document.createElement('div'); d.style.fontSize = '12px'; d.style.opacity = '.7'; d.textContent = "Nothing you can offer"; bagl.appendChild(d); }
  WINS.forEach(id => { if (id !== 'tradew') $(id).classList.add('hidden'); }); $('tradew').classList.remove('hidden'); }
function onTradeState(m) { if (!m || !m.me || !m.you) return;
  const keepSel = TRADE && TRADE.id === m.id ? TRADE.sel : null;
  TRADE = { id: m.id, me: m.me, you: m.you, sel: keepSel, busy: false, finishing: false };
  renderTrade(); }
function onTradeDone(m) { if (!m) return; if (TRADE) TRADE.finishing = true; TRADE = null; $('tradew').classList.add('hidden');
  const gOut = (m.give && m.give.g) | 0, gIn = (m.take && m.take.g) | 0;
  P.gold = Math.max(0, P.gold - gOut) + gIn;
  for (const it of (m.give && m.give.it) || []) takeTradeItem(it.k, it.n | 0, +it.t || 0);
  for (const it of (m.take && m.take.it) || []) if (IT[it.k]) bagAdd(it.k, it.n | 0, +it.t || Date.now());
  save(); if (window.__NET && window.__NET.flushSave) window.__NET.flushSave();
  sfx('bonus', .5); num(P.x, P.y - 26, "1:1 trade complete!", '#7dff8a', true); toast(`Finished a 1:1 trade with ${m.peer || "Partner"}`); }
function onTradeEnd(m) { if (!TRADE) return; TRADE.finishing = true; TRADE = null; $('tradew').classList.add('hidden');
  sfx('cancel', .3); toast((m && m.m) || "The trade was canceled"); }
function cancelTrade() { if (!TRADE) return; const fin = TRADE.finishing; TRADE.finishing = true; TRADE = null; $('tradew').classList.add('hidden');
  if (!fin) { mkReq({ t: 'tr_cancel' }); sfx('cancel', .3); toast("You canceled the trade"); } }

// ═════ 퀘스트 길잡이: 목표 위치 찾기 · 플레이어 주변 화살표 · 「어떻게」 안내 ═════
const QZONE = { Bamboo: 'bamboo', Snake: 'bamboo', Racoon: 'bamboo', NinjaRed: 'bandit', NinjaGray: 'bandit', Caveman: 'bandit', Skeleton: 'grave', SkeletonDemon: 'grave', Spirit: 'grave', Skull: 'grave', Eye: 'grave', Boss: 'grave' };
let QT = null, qtT = 0;
function questTarget() { const q = questDef(), g = q.goal, npc = id => NPCS.find(n => n.id === id) || (id === 'farmer' ? FARMER : null), T = (o, n, how) => o ? { x: o.x, y: o.y, n, how } : { x: 0, y: 0, n: null, how };
  let best = null, bd = 1e9; const near = (x, y, n) => { const dd = Math.hypot(x - P.x, y - P.y); if (dd < bd) { bd = dd; best = { x, y, n }; } };
  if (INTR) { const exitT = { x: (IOX + INTR.dx + 1) * TS, y: (INTR.H - 1) * TS, n: "Exit" };
    if (INTR.cave && P.qs === 1 && g.k === 'st' && g.s === 'ore') { for (const o of INTR.objs) if (o.ore && o.ore !== 's') near((o.tx + o.w / 2) * TS, (o.ty + o.h) * TS, "Ore vein"); return best ? { ...best, how: "Keep hitting the sparkly vein with J (or click)" } : { ...exitT, how: "All veins on this floor are mined · go deeper through the hole (F)" }; }
    return { ...exitT, how: INTR.cave ? "Walk out the stairs below" : "Walk out the door below" }; }
  if (P.qs !== 1) return T(npc('chief'), "Chief Kim Hwanjang", P.qs === 2 ? "F in front of the Chief → claim reward" : "F in front of the Chief to talk → 「Accept」");
  if (g.k === 'kill') { const want = g.m === '*' ? null : new Set(g.m), nm = g.boss ? "Demon King Kim Bones" : g.m === '*' ? "Monster" : MT[g.m[0]].n;
    for (const m of mobs) if (!m.dead && !m.chief && m.t.s !== 'a' && (!want || want.has(m.type))) near(m.x, m.y, nm);
    if (!best) nearChunks(3, c => { for (const sp of c.spawns || []) if (!want || want.has(sp.type)) near(sp.x, sp.y, nm); });
    if (!best && want) { const z = ZONES[QZONE[g.m[0]]]; if (z) best = { x: z.x * TS, y: z.y * TS, n: z.name }; else best = { x: (VX + 18) * TS, y: VY * TS, n: "Fields outside the village" }; }
    return { ...(best || { x: 0, y: 0, n: null }), how: `Approach ${nm} and attack with J (or click) · ${P.qc}/${g.n}` }; }
  if (g.k === 'job') return T(npc('priest'), "Transformation Priest", P.lv < 3 ? `At level 3, press F on the priest (now Lv.${P.lv} · catch more slimes)` : "F in front of the priest → 「Transform」 → choose a class");
  if (g.k === 'build') { if ((P.res.w || 0) < 8) { nearChunks(1, c => { for (const o of c.objs) if (/tree|bamboo/.test(o.key)) near((o.tx + o.w / 2) * TS, (o.ty + o.h) * TS, "Wood"); }); return { ...(best || { x: 0, y: 0, n: null }), how: "Keep hitting trees with J to collect logs → press B to build a tent" }; } return { x: 0, y: 0, n: null, how: "Press B, choose the tent and click empty land" }; }
  if (g.k === 'st') { const s2 = g.s;
    if (s2 === 'tree') { nearChunks(1, c => { for (const o of c.objs) if (/tree|bamboo/.test(o.key)) near((o.tx + o.w / 2) * TS, (o.ty + o.h) * TS, "Wood"); }); return { ...(best || { x: 0, y: 0, n: null }), how: "Keep hitting a tree with J (or click) and it falls" }; }
    if (s2 === 'ore') { const m = TOWN.find(o => o.key === 'mine'); if (m) { const [x, y] = doorOf(m); return { x, y, n: "Hwanjang Old Mine", how: "F at the old mine entrance → mine veins inside with J" }; } }
    if (s2 === 'smelt') return T(npc('smith'), "Blacksmith", "F in front of the blacksmith → 「Smelt ore」 (2 ore + 1 wood)");
    if (s2 === 'craft' || s2 === 'gun') return T(npc('smith'), "Blacksmith", "F in front of the blacksmith → make swords, bows, guns from ingots");
    if (s2 === 'farm') { const plots = P.builds.filter(b => b.k === 'plot'), at = (b, n) => ({ x: (b.tx + .5) * TS, y: (b.ty + 1) * TS + 4, n }), nearP = f => { let r = null, rd = 1e9; for (const b of plots) if (f(b)) { const dd = Math.hypot((b.tx + .5) * TS - P.x, (b.ty + .5) * TS - P.y); if (dd < rd) { rd = dd; r = b; } } return r; };
      const ripe = nearP(b => cropStage(b) === 3); if (ripe) return { ...at(ripe, "Ripe farm"), how: "① It's ripe! F at the farm to harvest → pick up the grain" };
      if (!plots.length) return kitN('plot') ? { x: 0, y: 0, n: null, how: "② B → Farm Plot → 「Place」 → click the ground to lay it (drag for multiple)" } : { ...T(npc('farmer'), "Grandma Potato").x ? T(npc('farmer'), "Grandma Potato") : {}, how: "① F on Grandma Potato → 「Get seeds, water & farm plots」" };
      const empty = nearP(b => cropStage(b) < 0); if (empty) return bag('seed') ? { ...at(empty, "Empty farm"), how: "③ F at the farm → plant seeds" } : { ...T(npc('farmer'), "Grandma Potato"), how: "No seeds · get them from Grandma Potato with F" };
      const dry = nearP(b => { const c = cropObj(pkey(b)); return c && c.w <= Date.now() && cropStage(b) < 3; });
      if (dry) return bag('water') ? { ...at(dry, "Dry farm"), how: "④ F at the farm → water it (watered crops grow 4x faster)" } : { x: 0, y: 0, n: null, how: "No water · draw water with F at water or a well (or wait for slow growth)" };
      const grow = nearP(() => true); return { ...at(grow, "Growing farm"), how: "⑤ Growing (about 2 min) · chop trees or pick herbs in the meantime" }; }
    if (s2 === 'fire' || s2 === 'boil') { for (const b of P.builds) if ((bdef(b.k) || {}).f === 'fire') near((b.tx + b.w / 2) * TS, (b.ty + b.h) * TS, "My campfire"); if (s2 === 'boil') return { x: 0, y: 0, n: null, how: "F next to the sea, a lake or a well → draw water" }; return { ...(best || { x: 0, y: 0, n: null }), how: best ? (s2 === 'fire' ? "Stand still next to the campfire" : "F in front of the campfire → boil river water") : "Build a campfire with B" }; }
    if (s2 === 'nap' || s2 === 'stash') { for (const b of P.builds) { const f = (bdef(b.k) || {}).f; if (s2 === 'nap' ? f === 'bed' : canEnter(b) && (f === 'tent' || f === 'home' || f === 'chief')) { const [x, y] = s2 === 'nap' ? [(b.tx + b.w / 2) * TS, (b.ty + b.h) * TS] : doorOf(b); near(x, y, s2 === 'nap' ? "My sleeping bag" : "My home"); } }
      return { ...(best || { x: 0, y: 0, n: null }), how: s2 === 'nap' ? (best ? "F in front of the sleeping bag (or F on the bed in your tent)" : "Lay a sleeping bag with B or F on the bed in your tent") : "F on a chest or jar in your tent/house → put food in storage" }; }
    if (s2 === 'herb') return { x: 0, y: 0, n: null, how: "F next to blue-leaf herbs in the field bushes" };
    if (s2 === 'band') return { x: 0, y: 0, n: null, how: bag('grass') >= 3 ? "I bag → fodder → 「Make bandage」" : "Cut bushes with J to collect 3 fodder → I → make bandage" };
    if (s2 === 'deep') { const m = TOWN.find(o => o.key === 'mine'); if (m) { const [x, y] = doorOf(m); return { x, y, n: "Hwanjang Old Mine", how: "Enter the old mine and press F at the big cave entrance inside → go down one floor at a time" }; } }
    if (s2 === 'goods') { const t = myT(); return { ...(t ? { x: t.cx * TS, y: t.cy * TS, n: "Our Village" } : { x: 0, y: 0, n: null }), how: t ? "K inside your village land → 「Workshop」 → make" : "First build a building with B to create a tribe" }; }
    if (s2 === 'sold') return { x: VX * TS, y: VY * TS, n: "Hwanjang Square", how: "K in the square → 「Sell to merchants」" };
    if (s2 === 'cook') { for (const b of P.builds) if ((bdef(b.k) || {}).f === 'fire') near((b.tx + b.w / 2) * TS, (b.ty + b.h) * TS, "My campfire"); return { ...(best || { x: 0, y: 0, n: null }), how: best ? "F in front of a campfire (2 grain → rice, raw meat → grilled meat)" : "Build a campfire with B and press F in front of it" }; }
    if (s2 === 'tame' || s2 === 'hunt') { for (const m of mobs) if (!m.dead && m.t.s === 'a' && !m.tamed) near(m.x, m.y, "Wild animal"); return { ...(best || { x: 0, y: 0, n: null }), how: s2 === 'tame' ? "Hold food (fodder, grain, raw meat), approach an animal and press F" : "Attack wild animals with J" }; }
    if (s2 === 'ride') return { x: 0, y: 0, n: null, how: "Press V next to a tamed animal to ride it" };
    if (s2 === 'chest') { nearChunks(3, c => { for (const ch of c.chests) if (ch.open <= NOW) near(ch.x, ch.y, "Treasure Chest"); }); return { ...(best || { x: 0, y: 0, n: null }), how: "Press F in front of a chest to open it (sometimes it bites!)" }; } }
  if (g.k === 'ally') return { ...(P.home ? { x: P.home.x, y: P.home.y, n: "Our base" } : { x: 0, y: 0, n: null }), how: "B → Plank Wall → 「Place」" };
  if (g.k === 'conquer') { let o = null, bd = 1e9; for (const [, q] of others) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (d < bd) { bd = d; o = q; } } return { ...(o ? { x: o.x, y: o.y, n: "Another adventurer" } : { x: 0, y: 0, n: null }), how: "F on an adventurer → 「Duel」, or F at another tribe's door → 「Start Raid」" }; }
  if (g.k === 'village') { const t = myT(), nb = t ? tribeBuilds(t.id) : 0; return { ...(P.home ? { x: P.home.x, y: P.home.y, n: "Our base" } : { x: 0, y: 0, n: null }), how: `Keep building with B · tribe buildings ${nb}/12 (floors like farm plots and fences don't count · check with T)` }; }
  return { x: 0, y: 0, n: null, how: '' }; }
function updQuestGuide() { if (NOW < qtT) return; qtT = NOW + .4; packTick(); QT = questTarget(); if (P.flagCarry) QT = { ...(QT || { x: 0, y: 0, n: null }), how: "🚩 You're holding the tribe flag · press X wherever you want to plant it and make that the new tribe center" }; if (P.pack) { const k = P.pack, left = Math.max(1, Math.ceil((PACK_TTL - (Date.now() - k.at)) / MIN)); QT = { x: k.x, y: k.y, n: "My backpack", how: `${!!INTR === !!k.in ? '' : k.in ? "Your backpack is inside a building/mine · " : "Your backpack is outside · "}F to recover · gone in ${left} min · others can loot it first!` }; } let h = $('qh'); if (!h) { h = document.createElement('div'); h.id = 'qh'; $('qd').after(h); }
  const t = (QT.n ? `→ ${QT.n} ${far(QT.x, QT.y)} · ` : '') + (QT.how || ''); if (h.textContent !== t) h.textContent = t; }
function drawQuestArrow() { if (!QT || !QT.n || P.dead || INTR) return; const dx = QT.x - P.x, dy = QT.y - P.y, dd = Math.hypot(dx, dy);
  if (dd < 40) return; const a = Math.atan2(dy, dx), im = IMG.qarrow, r = 36; if (!im) return;
  ctx.save(); ctx.translate(Math.round(P.x + Math.cos(a) * r - cam.x), Math.round(P.y - 8 + Math.sin(a) * r - cam.y)); ctx.rotate(a); ctx.drawImage(im, 0, 0, 16, 16, -8, -8, 16, 16); ctx.restore(); }
window.__H = { mkPaid, save, P, parsePB, rebuildSets, setHome, toast, log, banner, openInv, bagAdd, GD, IT, getINTR: () => INTR, isStarted: () => started, myId: () => MYID };
window.__dbg = () => ({ BUILD, CUTn: (x, y) => { CUT.set(x + ',' + y, Date.now()); const c = tAt(x, y); clearNat(c); },  W3, wbPil, biomeAt, isleAt, rawV, vAt0, seaD, openStn, openStable, openCraft: m => { openCraft(m); $('craftw').classList.remove('hidden'); }, equip: k => { const e = P.inv.find(e => e.k === k); if (e) { P.eq = e.u; recalc(); buildBar(); } }, safeSet: v => { safeT = v; }, safeGet: () => safeT, openMap, mapSet: (z, dx, dy) => { mapV.z = z; mapV.x += dx; mapV.y += dy; drawMap(); }, openBM, popup, boatKey, layDown, cards3, stnGet, hurtEnv, btyRoll, others, solidAt, isWaterT, tuneOf, REG, natureKey, hitFx3, setHome, confirmPlace, setPlacing: p => { placing = p; }, setGhost: p => { forceGhost = p; }, TRB, WB, mobs, setCam: () => { cam.x = P.x - VWp / 2; cam.y = P.y - VHp / 2; }, savePB, foundTribe, openMarket, makeGood, sellNPC, listItem, buyItem, myT, villT, inMarket, mkBuild, enterBuilding, openStash, openNote, stashOf, hint, IT, AN, bag, bagAdd, bagTake, openInv, openCraft, enterCave, makeCave, tameMob, toggleRide, burst, dropLocal, dropShared, GI, GD, parts, DYING, FARMER, FARM, PUBMINE, hitObj, consume, fireGun, eat, drink, cook, collectProd, prodReady, farmNear, cropStage, fetchWater, TOWN, canEnter, makeAlly, enterBuilding, exitBuilding, killMob, spawnMob, TER, FURN, removeFurn, TERR, getINTR: () => INTR, lootObj, updInvasion, VILLS: () => VILLS, rebuildSets0, VD, setZ: z => { Z = z; VWp = cv.width / Z; VHp = cv.height / Z; }, mkBuild, openStore, startInvasion, getINV: () => INV, getSTORE: () => STORE, moveRes, openForge, oreDrop, WPN, TRB, WB, terrAt, tribeLv, rebuildSets, parsePB, foundTribe, joinTribe, openAch, checkAch, ACH, myLv, getDB: () => DB, W, H, ZONES, P, mobs, useSkill, setJob, NPCS, openDlg, others, syncOther, tchunk, vAt, solidAt, campOf, nearbyTribes, declareWar, conquer, makeAlly, summonMercs, allies, openBuild, openTribes, startPlace, confirmPlace, BUILD, ghostPos, canPlace, chop, TCH, openTribeDlg, interact, nearestInteract, emote, raid: () => raid, setRaid: t => { raidNext = t; }, cam, getPlacing: () => placing, MYID, PAL, startDuel, handleReq, coastW, coastS });
// 창이 열리면 다른 창·팁·대화는 닫아서 겹치지 않게
{ const obs = new MutationObserver(ms => { for (const m of ms) { const el = m.target; if (el.classList.contains('hidden')) continue;
    if (WINS.includes(el.id)) { WINS.forEach(id => { if (id !== el.id) $(id).classList.add('hidden'); }); $('tipw').classList.add('hidden'); if (!$('dlg').classList.contains('hidden')) closeDlg(); }
    else if (el.id === 'dlg') $('tipw').classList.add('hidden'); }
  if (TRADE && !TRADE.finishing && $('tradew').classList.contains('hidden')) cancelTrade(); });
  for (const id of [...WINS, 'dlg']) { const el = $(id); if (el) obs.observe(el, { attributes: true, attributeFilter: ['class'] }); } }
main();
})();
