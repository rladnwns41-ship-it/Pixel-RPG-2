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
const EMO = [1, 4, 7, 10, 13, 19, 21, 28], EMON = ['헉', '화남', '갸웃', '무덤덤', '시무룩', '엉엉', '느낌표', '어질어질'];
for (const n of EMO) IMGS['emo' + n] = 'ui/emote' + n;
const FXD = { thunder: [20, 28, 8], ice: [32, 32, 10], flam: [25, 30, 8], explosion: [40, 40, 9], rockspike: [54, 48, 10], bigspin: [63, 55, 6], spin: [32, 32, 4], slash: [32, 32, 4], cut: [32, 32, 4], cutx: [32, 32, 4], claw: [32, 32, 4], smoke: [32, 32, 6], circle: [32, 32, 6], spirit: [32, 32, 5], pillar: [30, 41, 9], aura: [25, 24, 5], fireball: [16, 16, 4], energy: [16, 16, 4], shuriken: [16, 16, 2], arrow: [13, 5, 1], kunai: [14, 5, 1], rock: [16, 16, 4], bullet: [7, 8, 1], sparkp: [10, 8, 7], water: [44, 33, 10] };
for (const k in FXD) IMGS['fx_' + k] = 'fx/' + k;
// 직업별 무기 4단계 (대장간에서 업그레이드)
const WPN = {
  none: [['Fork', '쇠스랑'], ['Bone', '사골 뼈다귀'], ['Club', '전설의 몽둥이'], ['Pickaxe', '광부왕의 곡괭이']],
  knight: [['Sword', '기사의 검'], ['Sword2', '강철 대검'], ['Lance', '기사단 창'], ['Lance2', '성기사의 창']],
  barb: [['AxeTool', '손도끼'], ['Axe', '전투 도끼'], ['Hammer', '파괴 망치'], ['BigSword', '광전사 대검']],
  mage: [['Stick', '견습 지팡이'], ['MagicWand', '마력 지팡이'], ['Book', '금지된 마법서'], ['Whip', '번개 채찍']],
  rogue: [['Ninjaku', '닌자도'], ['Sai', '쌍 사이'], ['Katana', '카타나'], ['Rapier', '그림자 레이피어']],
};
const WT = [{ m: 1, c: 0 }, { m: 1.15, c: 0 }, { m: 1.4, c: .03 }, { m: 1.85, c: .06 }, { m: 2.5, c: .1 }]; // 0 = 맨손
const UPC = [null, { g: 150, cu: 3 }, { g: 1500, cu: 4, fe: 6 }, { g: 8000, ag: 6, au: 3 }, { g: 30000, mi: 6, au: 4, gem: 2 }];
const ORES = [['cu', '구리', 'BarCopper'], ['fe', '철', 'BarIron'], ['ag', '은', 'BarSilver'], ['au', '금', 'BarGold'], ['mi', '미스릴', 'BarMithril'], ['gem', '보석', 'GemRed']];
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
  village: { x: 60 + OX, y: 45 + OY, name: '환장리', music: 'village' },
  bamboo: { x: 100 + OX, y: 42 + OY, name: '대나무 숲', music: 'field' },
  bandit: { x: 60 + OX, y: 12 + OY, name: '빨간맛 산적단', music: 'field' },
  grave: { x: 18 + OX, y: 48 + OY, name: '김뼈다귀 공동묘지', music: 'ruins' },
  lake: { x: 78 + OX, y: 74 + OY, name: '멀미 호수', music: 'field' },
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
  { k: 'cave', n: '원시인', war: ['Caveman'], chief: 'Caveman', side: ['hut', 'tent_brown', 'hut', 'logs'], gift: '매머드 고기' },
  { k: 'ice', n: '얼음', war: ['Eskimo'], chief: 'Eskimo', side: ['igloo', 'igloo2', 'igloo3', 'igloo'], gift: '냉동 생선' },
  { k: 'sam', n: '무사', war: ['Samurai'], chief: 'Master', side: ['torii', 'house_wood', 'tent3', 'house_wood'], gift: '녹차' },
  { k: 'ninja', n: '닌자', war: ['NinjaGray', 'NinjaRed'], chief: 'NinjaDark', side: ['tent2', 'tent3', 'house_dark', 'rack2'], gift: '수리검 세트' },
  { k: 'bone', n: '해골', war: ['Skeleton', 'SkeletonDemon'], chief: 'SkeletonDemon', side: ['graves', 'ruin', 'moss_house', 'graves'], gift: '칼슘 우유' },
  { k: 'knight', n: '기사단', war: ['Knight'], chief: 'Noble', side: ['tent1', 'tent2', 'house_stone', 'tent1'], gift: '은 식기' },
  { k: 'glad', n: '검투사', war: ['RedGladiator'], chief: 'RedGladiator', side: ['tent1', 'rack', 'tent3', 'rack2'], gift: '단백질 쉐이크' },
  { k: 'monk', n: '수도승', war: ['Monk'], chief: 'Master', side: ['buddha', 'hut', 'buddha2', 'statue_eye'], gift: '향초' },
];
const TNAMES = ['곰탕', '민트초코', '찍먹', '부먹', '월요병', '새벽세시', '치킨무', '양말도둑', '우가우가', '꼰대', '깻잎논쟁', '라면국물', '방구석', '야근', '탕후루', '김치냉장고', '고등어', '뚝배기', '대머리독수리', '삼겹살', '맨발', '코골이', '짠돌이', '노래방', '돌멩이', '감자탕', '반숙란', '눈치게임', '단톡방', '알람끄기'];
const STN = { neutral: '중립', ally: '동맹', war: '전쟁 중', conquered: '정복함' }, STC = { neutral: '#f0e6a0', ally: '#7dff8a', war: '#ff7a5a', conquered: '#9ff' };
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
  const ty = TT[Math.floor(hash2(rx, ry, 304) * TT.length)], name = TNAMES[Math.floor(hash2(rx, ry, 305) * TNAMES.length)] + ' 부족';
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
function solidAt(tx, ty) { if (tx < IOX + 400) { const r = INTR; if (!r) return true; const x = tx - IOX; return x < 0 || ty < 0 || x >= r.W || ty >= r.H || r.grid[ty * r.W + x] === 1; } if (window.__BRG && window.__BRG.size && window.__BRG.has(K2(tx, ty))) return false; return tAt(tx, ty).solid[li(tx, ty)] === 1 || DS.has(K2(tx, ty)); }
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
const WALLK = { post: '판자 성벽', bwall: '벽돌 성벽' }, isWallB = k => Object.prototype.hasOwnProperty.call(WALLK, k);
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
  none: { n: '백수', ch: 'Boy', w: null, hpM: .9, mpM: 1, dmgM: .8, desc: '맥주잔 하나로 세상을 버티는 자' },
  knight: { n: '기사', ch: 'Knight', w: 'Sword', hpM: 1.3, mpM: 1, dmgM: 1, def: .2, desc: '받는 피해 20% 감소. 묵직한 정의.' },
  barb: { n: '광전사', ch: 'RedGladiator', w: 'Axe', hpM: 1.15, mpM: .9, dmgM: 1.2, desc: '도끼가 생각보다 먼저 나간다.' },
  mage: { n: '마법사', ch: 'SorcererBlack', w: 'MagicWand', hpM: .85, mpM: 1.6, dmgM: 1.1, desc: '멀리서 펑펑. 광역기가 미쳤다.' },
  rogue: { n: '도적', ch: 'NinjaDark', w: 'Ninjaku', hpM: 1, mpM: 1.1, dmgM: .95, crit: .18, desc: '빠르고 치명적. 치명타 +18%.' },
};
// 스킬 run(c): c = { e: 엔티티(x,y,dir), remote }
const SK = {
  none: {
    atk: { n: '주먹', ic: 'Punch', cd: .45, mp: 0, run: c => { swing(c, .25); melee(c, 13, .75, 'claw', 'hit'); } },
    q: { n: '발차기', ic: 'Counter', cd: 3, mp: 4, run: c => { swing(c, .3); melee(c, 16, 1.5, 'cutx', 'impact', 26); } },
    e: { n: '맥주잔 투척', ic: 'Potion', cd: 4, mp: 6, run: c => { swing(c, .3); proj(c, 'rock', 170, 1.8, { aoe: 22, end: 'smoke' }); sfx('launch', .4); } },
    r: { n: '한잔해~', ic: 'Heal', cd: 20, mp: 12, run: c => { c.e.cheer = NOW + 1; fx('circle', c.e.x, c.e.y - 6, { scale: 1.5 }); fx('aura', c.e.x, c.e.y - 8, { follow: c.e, loop: 1, fps: 10 }); if (!c.remote) heal(.4); sfx('heal', .5); } },
  },
  knight: {
    atk: { n: '정의 베기', ic: 'Cut', cd: .5, mp: 0, run: c => { swing(c, .25); melee(c, 15, 1, 'slash', 'slash'); } },
    q: { n: '방패 돌진', ic: 'AttackUpgrade', cd: 5, mp: 10, run: c => { swing(c, .3); dash(c, 70, .25, 1.6, 'cut'); sfx('whoosh', .5); } },
    e: { n: '회전 베기', ic: 'Counter', cd: 7, mp: 18, run: c => { swing(c, .6); for (let k = 0; k < 3; k++) later(.1 + k * .2, () => { aoe(c, c.e.x, c.e.y - 6, 30, .95, 18); fx('spin', c.e.x, c.e.y - 6, { scale: 2, fps: 20 }); sfx('slash2', .35); }); } },
    r: { n: '정의의 낙뢰', ic: 'BookThunder', cd: 25, mp: 40, run: c => { swing(c, .5); const [x, y] = ahead(c, 26); fx('circle', x, y, { scale: 3, fps: 10 });
      for (let k = 0; k < 6; k++) later(.25 + k * .08, () => { const a = k / 6 * 6.28; fx('thunder', x + Math.cos(a) * 22, y + Math.sin(a) * 14 - 10, { scale: 2.2, fps: 18 }); }); later(.5, () => { aoe(c, x, y, 46, 5, 20); fx('explosion', x, y - 8, { scale: 2 }); shake(4); sfx('boom', .5); }); sfx('magic', .5); } },
  },
  barb: {
    atk: { n: '도끼질', ic: 'Cut', cd: .7, mp: 0, run: c => { swing(c, .32); melee(c, 17, 1.25, 'cutx', 'slash2', 22); } },
    q: { n: '내려찍기', ic: 'RockSpike', cd: 6, mp: 12, run: c => { leap(c, 46, .45, () => { aoe(c, c.e.x, c.e.y - 4, 34, 2.2, 26); const [x, y] = ahead(c, 16); fx('rockspike', x, y - 14, { scale: 1.3, fps: 22, add: false }); shake(3); sfx('impact', .6); }); sfx('jump', .4); } },
    e: { n: '회오리 도끼', ic: 'Counter', cd: 8, mp: 20, run: c => { swing(c, .9); for (let k = 0; k < 4; k++) later(.05 + k * .22, () => { aoe(c, c.e.x, c.e.y - 6, 36, 1, 14); fx('bigspin', c.e.x, c.e.y - 6, { scale: 1.2, fps: 26 }); sfx('whoosh', .35); }); } },
    r: { n: '광기 폭발', ic: 'MagicWeapon', cd: 30, mp: 30, run: c => { c.e.cheer = NOW + .8; fx('flam', c.e.x, c.e.y - 10, { follow: c.e, loop: 10, fps: 14, scale: 1.4 }); if (!c.remote) { P.buff.rage = NOW + 10; toast('광기 폭발! 10초간 공격력 80%↑ 이동속도 25%↑'); } shake(2); sfx('fire', .5); } },
  },
  mage: {
    atk: { n: '마력탄', ic: 'OrbFire', cd: .55, mp: 0, run: c => { swing(c, .25); proj(c, 'energy', 200, 1.05, { end: 'spirit' }); sfx('magic', .25, 1.4); } },
    q: { n: '화염구', ic: 'Fireball', cd: 4, mp: 14, run: c => { swing(c, .3); proj(c, 'fireball', 170, 2.3, { aoe: 30, end: 'explosion', boom: true }); sfx('fireball', .45); } },
    e: { n: '빙결 폭풍', ic: 'BookIce', cd: 6, mp: 20, run: c => { swing(c, .4); const ts = targets(c, 90, 5); if (!ts.length) { const [x, y] = ahead(c, 34); fx('ice', x, y - 8, { scale: 1.5 }); if (!c.remote) pvpHit(x, y, 30, 1.9); }
      ts.forEach((m, i) => later(i * .09, () => { fx('ice', m.x, m.y - 8, { scale: 1.5 }); if (!c.remote) hitMob(m, 1.9, 0); m.slow = NOW + 2.5; })); sfx('magic', .4, .8); } },
    r: { n: '메테오 샤워', ic: 'Explosion', cd: 28, mp: 50, run: c => { swing(c, .6); const [x, y] = ahead(c, 40); fx('circle', x, y, { scale: 3.5, fps: 8 });
      for (let i = 0; i < 9; i++) later(.35 + i * .16, () => { const mx = x + rnd(-36, 36), my = y + rnd(-26, 26); fx('explosion', mx, my - 10, { scale: 1.4 }); aoe(c, mx, my, 24, 2.4, 10); shake(1.5); sfx('boom', .3); }); } },
  },
  rogue: {
    atk: { n: '난도질', ic: 'Cut', cd: .35, mp: 0, run: c => { swing(c, .2); melee(c, 13, .8, 'cut', 'slash'); } },
    q: { n: '연막 점멸', ic: 'Mist', cd: 6, mp: 10, run: c => { fx('smoke', c.e.x, c.e.y - 6, { scale: 1.5 }); blink(c, 70); if (!c.remote) P.ifr = NOW + .9; later(.02, () => fx('smoke', c.e.x, c.e.y - 6, { scale: 1.2 })); sfx('whoosh', .45); } },
    e: { n: '수리검 난사', ic: 'Shuriken', cd: 5, mp: 14, run: c => { swing(c, .3); for (let k = -1; k <= 1; k++) proj(c, 'shuriken', 230, 1.6, { pierce: true, spread: k * .22, spin: 18 }); sfx('launch', .45); } },
    r: { n: '그림자 난무', ic: 'Camouflage', cd: 24, mp: 35, run: c => shadowDance(c) },
  },
};
const KEYS = ['atk', 'q', 'e', 'r'];
const timers = []; let ACTX = ''; const later = (t, fn) => timers.push({ at: NOW + t, fn, c: ACTX });
function ahead(c, d) { const [dx, dy] = DV[c.e.dir]; return [c.e.x + dx * d, c.e.y + dy * d]; }
function swing(c, t) { c.e.atk = NOW + t; c.e.atkLen = t; }
const survDmg = () => (P.hun >= 70 && P.thr >= 70 ? 1.15 : 1) * (P.hun < 25 ? .8 : 1) * (P.thr < 25 ? .85 : 1) * (P.tmp < 15 ? .75 : 1) * (NOW < (P.warmT || 0) ? 1.08 : 1);
const survCd = () => (window.__INJC ? window.__INJC() : 1) * (P.tmp < 35 ? 1.25 : 1) * (P.thr < 25 ? 1.15 : 1) * (P.slp < 25 ? 1.15 : 1);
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
function updProj(dt) { for (let i = projs.length - 1; i >= 0; i--) { const p = projs[i]; ACTX = p.enemy ? '' : p.ak || ''; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; let end = p.t > p.life || solidP(p.x, p.y + 6);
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
  if (up) { recalc(); P.hp = P.mhp; P.mp = P.mmp; banner('LEVEL UP!', `Lv.${P.lv} ${P.lv >= 200 ? '만렙… 환장하겠네' : '체력·마력 완전 회복'}`); sfx('levelup', .55); log(`레벨 업! Lv.${P.lv}`, 'sys'); fx('pillar', P.x, P.y - 18, { add: false }); fx('circle', P.x, P.y - 6, { scale: 2 }); save(); } }
const homeLost = () => !!(myT() && myT().lost);
const spawnPoint = () => P.home && !homeLost() ? [P.home.x, P.home.y] : [VX * TS + 8, (48 + OY) * TS];
let lastHurt = 0; function hurtPlayer(d, pvp = false) { lastHurt = 0; hurtPlayer0(d, pvp); return lastHurt; }
function hurtPlayer0(d, pvp = false) { if (P.dead) return; if (NOW < P.ifr) { num(P.x, P.y - 22, '회피', '#aef'); return; }
  if (P.sail && boatHurt(d)) { lastHurt = Math.round(d); return; }
  d = Math.round(d * (1 - (JOBS[P.job].def || 0)) * (P.buff.bread > NOW ? .85 : 1) * (pvp ? 1 : rnd(.9, 1.1) * RU('mobdmg', 1))); P.hp -= d; lastHurt = d; P.combat = NOW; P.fightT = Date.now(); P.flash = NOW + .15; num(P.x, P.y - 22, '-' + d, '#ff6060'); if (!pvp && d > P.mhp * .08 && Math.random() < .25 && !P.duel) startBleed(); shake(1.5); sfx('hit2', .4, .8);
  if (P.hp <= 0 && P.duel) { const o = otherById(P.duel.id); P.lost = P.duel.key; P.lostT = NOW; P.duel = null; P.hp = Math.round(P.mhp * .3); P.ifr = NOW + 2; banner('맞짱 패배…', `${o ? o.tb : '상대 부족'}에게 졌습니다. 다음엔 이긴다!`); sfx('cancel', .5); log('맞짱에서 졌습니다', 'k'); return; }
  if (P.hp <= 0) { if (P.ride) toggleRide(); P.hp = 0; P.dead = true; P.fightT = 0; if (window.__logA) window.__logA('die', `${pvp ? '플레이어에게' : '몬스터·환경'} (${Math.round(P.x / TS)},${Math.round(P.y / TS)}) · 가방 ${P.inv.length}칸 배낭으로`); P.st.die++; if (TRADE) cancelTrade(); dropPack(); if (pvp && P.lastPvpBy && NOW - (P.lastPvpT || -99) < 1 && window.__NET && window.__NET.wardie) { window.__NET.wardie(P.lastPvpBy); net3({ t: 'pdie', id: P.lastPvpBy }); } $('dead').classList.remove('hidden'); sfx('cancel', .5);
    setTimeout(() => { P.dead = false; P.hp = P.mhp; P.mp = P.mmp; const lost = Math.floor(P.gold * RU('deathgold', 10) / 100); P.gold -= lost; [P.x, P.y] = spawnPoint(); $('dead').classList.add('hidden'); log(`${P.home && !homeLost() ? '기지에서' : '환장리에서'} 부활! 치료비 ${lost}G를 뜯겼습니다.`, 'sys'); }, RU('respawn', 3) * 1000); } }
/* 죽으면 가방·재료를 모두 배낭에 담아 그 자리에 떨어뜨림. 화살표가 배낭을 먼저 가리키고, 다른 사람도 털 수 있어요 */
const PACK_TTL = 60 * 60000;
function dropPack() { const c = {}; let cnt = 0; const keepI = e => !RU('dropinv', 1) || (!RU('dropeq', 1) && e.u === P.eq);
  for (const e of P.inv) { if (!IT[e.k] || e.k === 'pack' || keepI(e)) continue; c[e.k] = (c[e.k] || 0) + e.n; cnt += e.n; }
  if (RU('dropres', 1)) for (const k of RESK) { const n = Math.floor(P.res[k] || 0); if (n > 0) { c[k] = (c[k] || 0) + n; cnt += n; } }
  if (!cnt) return; { const kp = P.inv.filter(e => IT[e.k] && e.k !== 'pack' && keepI(e)); P.inv.length = 0; P.inv.push(...kp); } for (const k of RESK) if (c[k]) P.res[k] = Math.max(0, (P.res[k] || 0) - c[k]); if (P.eq && !P.inv.some(e => e.u === P.eq)) { P.eq = 0; buildBar(); }
  const at = Date.now(), id = MYID + '_p' + at.toString(36), g = { id, k: 'pack', n: 1, t: at, x: P.x, y: P.y + 4, by: MYID, at, c };
  GD.set(id, g); P.pack = { id, x: g.x, y: g.y, in: INTR ? 1 : 0, at }; P.packNear = 0; save();
  if (DB) DB.doc('drops/' + id).set({ k: 'pack', n: 1, t: at, x: g.x, y: g.y, by: MYID, at, c }).catch(() => {});
  log(`가방에 있던 물건 ${Object.keys(c).length}종이 모두 배낭에 담겨 떨어졌어요! 화살표를 따라가 되찾으세요 (다른 사람이 먼저 털 수 있어요)`, 'sys'); }
function packTick() { const k = P.pack; if (!k) return; if (Date.now() - k.at > PACK_TTL) { P.pack = null; log('배낭이 오래돼서 사라졌어요', 'sys'); save(); return; }
  const same = !!INTR === !!k.in, near = same && Math.hypot(k.x - P.x, k.y - P.y) < 140;
  if (near && !P.dead && !GD.has(k.id)) { P.packNear = (P.packNear || 0) + .4; if (P.packNear > 3) { P.pack = null; log('누군가 내 배낭을 먼저 털어갔어요…', 'sys'); sfx('cancel', .4); save(); } } else P.packNear = 0; }
function freeNear(x, y, ok) { for (let r = 4; r <= 80; r += 4) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r; if (ok(nx, ny)) return [nx, ny]; } return null; }
const isWaterT = (tx, ty) => { if (window.__BRG && window.__BRG.size && window.__BRG.has(K2(tx, ty))) return false; const c = tAt(tx, ty), i = li(tx, ty); return c.wm[i] === 15 || (c.wm[i] > 0 && c.solid[i] === 1); };
function mvBlk(md, x, y) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (tx < IOX + 400) return solidAt(tx, ty); if (md === 1) return BO.has(K2(tx, ty)) || WALLS.has(K2(tx, ty)); /* 나는 동물: 땅·나무·물은 넘고 건물·성벽은 못 넘어요 */ if (md === 3) return !isWaterT(tx, ty); return solidAt(tx, ty) && !isWaterT(tx, ty); }
function moveEnt(e, dx, dy) { const r = 4, t = e === P ? (P.ride ? AN[P.ride.sp] : null) : e.t || (typeof e.sp === 'string' && AN[e.sp]) || null, md = e === P && !P.ride ? (P.sail ? 3 : 2) : t ? (t.fly ? 1 : t.aqua ? 3 : t.swim ? 2 : 0) : 0, bl = md ? (x, y) => mvBlk(md, x, y) : blocked;
  const hull = e === P && P.sail && md === 3; // 배: 몸통 전체가 물 위에 있어야 해요
  const ok = hull ? (x, y) => !bl(x, y) && hullOk(x, y, P._ba || 0) : (x, y) => !bl(x - r, y) && !bl(x + r, y) && !bl(x - r, y - 4) && !bl(x + r, y - 4);
  if (!ok(e.x, e.y)) { const f = freeNear(e.x, e.y, ok); if (f) { e.x = f[0]; e.y = f[1]; return true; } return false; } // 끼었으면(물·벽 속) 가장 가까운 빈 땅으로 — 물을 그냥 건너가지 않게
  if (ok(e.x + dx, e.y + dy)) { e.x += dx; e.y += dy; return true; } if (dx && ok(e.x + dx, e.y)) { e.x += dx; return true; } if (dy && ok(e.x, e.y + dy)) { e.y += dy; return true; } return false; }
function useSkill(k) { if (P.sleep) return; if (k === 'atk' && started && !placing && !P.dead) { wbBeat(); if (P.sail && !(eqD() && eqD().gun)) { fireCannon(); return; } } if (k === 'atk' && eqD() && eqD().gun) { if (started && !placing) fireGun(); return; } if (P.dead || !started || placing || NOW < (P.cds[k] || 0) || NOW < P.moveLock || NOW < P.roll) return; const s = SK[P.job][k];
  if (P.mp < s.mp) { if (k !== 'atk') { toast('마나가 부족합니다'); sfx('cancel', .3); } return; }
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
  if (!FISH && !bag('rod')) { showDlg({ x: P.x, y: P.y, free: true }, '낚싯대', IMG.f_OldMan2, `낚시하려면 낚싯대가 있어야 해요.\n나무 3개로 지금 바로 만들 수 있어요. (나무 ${P.res.w || 0}개)`, [['🎣 만들기 (나무 3)', () => { if ((P.res.w || 0) < 3) { toast('나무가 모자라요 · 나무 앞에서 J로 베요'); return; } P.res.w -= 3; bagAdd('rod', 1); closeDlg(); toast('낚싯대를 만들었어요! 물가에서 C'); sfx('bonus', .4); save(); }], ['그만두기', closeDlg]]); return; }
  if (FISH) { if (FISH.bite && NOW < FISH.bite + 1.1) { const r = Math.random(), big = r > .78; if (r < .06) { const g = 30 + Math.floor(Math.random() * 60); P.gold += g; num(P.x, P.y - 28, `보물 상자! +${g}G`, '#ffd66b', true); sfx('coin', .6); CATCH = { k: 'coin', t: NOW, x: FISH.x, y: FISH.y }; } else { bagAdd('fish', (big ? 2 : 1) * (hasEv('fishing') ? 2 : 1)); if (hasEv('fishing')) { P.gold += 40; num(P.x, P.y - 40, '🎣 낚시 대회 +40G', '#ffd66b', true); } window.__logA && window.__logA('fish', big ? '월척 (생선 2)' : '생선 1'); banner0(big ? '🎣 월척이다!!' : '🎣 낚았다!', big ? '생선 2마리 · 모닥불에 구워 먹어요' : '생선 1마리 · 모닥불에 구워 먹어요'); sfx('bonus', .6); later(.15, () => sfx('jump', .4, 1.6)); CATCH = { k: 'fish', t: NOW, x: FISH.x, y: FISH.y, big }; shake(big ? 3 : 1.5); }
      burst('drop', FISH.x, FISH.y - 4, 10, { up0: 40, up1: 110 }); P.st.fish = (P.st.fish || 0) + 1; FISH = null; save(); return; }
    toast(FISH.bite ? '놓쳤어요… 너무 늦었어요' : '아직이에요! 찌가 「!」 하고 흔들릴 때 C'); FISH = null; sfx('cancel', .3); return; }
  const w = nearWaterT(); if (!w) { toast('물가 바로 옆에서 C를 눌러 낚시해요'); return; }
  FISH = { x: (w[0] + .5) * TS, y: (w[1] + .7) * TS, t0: NOW, bite: 0, at: NOW + 2 + Math.random() * 4 }; P.dir = dirOf(FISH.x - P.x, FISH.y - P.y); burst('drop', FISH.x, FISH.y - 4, 4, { up0: 20, up1: 50 }); sfx('jump', .25, 1.4); toast('찌를 던졌어요 · 「!」가 뜨면 바로 C!'); hint('fish'); }
function updFish() { if (!FISH) return; if (P.moving || P.dead || INTR) { FISH = null; return; }
  if (!FISH.bite && NOW > FISH.at) { FISH.bite = NOW; sfx('alert', .4, 1.5); burst('drop', FISH.x, FISH.y - 4, 6, { up0: 30, up1: 70 }); }
  if (FISH.bite && NOW > FISH.bite + 1.1) { toast('물고기가 도망갔어요…'); FISH = null; return; }
  if (Math.random() < .03) burst('drop', FISH.x + rnd(-2, 2), FISH.y - 2, 1, { up0: 8, up1: 18 }); }
function potion(t) { if (P.dead || !started) return; if (P.pots[t] <= 0) { toast(t === 'hp' ? '체력 물약이 없습니다 · 양조간에서 만드세요' : '마나 물약이 없습니다 · 양조간에서 만드세요'); return; } if (NOW < (P.cds['p' + t] || 0)) return;
  P.pots[t]--; P.cds['p' + t] = NOW + 1; if (t === 'hp') heal(.35); else { const v = Math.round(P.mmp * .45); P.mp = Math.min(P.mmp, P.mp + v); num(P.x, P.y - 22, '+' + v, '#7ac8ff'); } fx('aura', P.x, P.y - 8, { follow: P, loop: .6 }); sfx('heal', .4); }
function dodge() { if (P.ride) return; if (P.dead || !started || NOW < (P.cds.dodge || 0) || NOW < P.moveLock) return; P.cds.dodge = NOW + 1; P.ifr = NOW + .4; P.roll = NOW + .3; const v = moveVec(); if (v) P.dir = dirOf(v[0], v[1]); const [dx, dy] = v || DV[P.dir];
  const l = Math.hypot(dx, dy) || 1; for (let k = 1; k <= 8; k++) later(k * .035, () => moveEnt(P, dx / l * 5, dy / l * 5)); fx('smoke', P.x, P.y - 3, { scale: .6, add: false, alpha: .7 }); sfx('jump', .3); }
function emote(i) { if (!started || P.dead) return; P.st.emo++; P.emo = { i, t: NOW + 2.6, s: (P.emo ? P.emo.s : 0) + 1 }; sfx('voice2', .3); }

// ───── 몬스터 ─────
const MT = {
  Slime: { n: '말랑 슬라임', s: 'm', spd: 26, r: 6, h: 12 }, Slime2: { n: '빨간 슬라임', s: 'm', spd: 30, r: 6, h: 12 }, Mushroom: { n: '독버섯', s: 'm', spd: 28, r: 6, h: 14 },
  Bamboo: { n: '죽순 요괴', s: 'm', spd: 34, r: 6, h: 15 }, Snake: { n: '대나무 뱀', s: 'm', spd: 40, r: 6, h: 12 }, Racoon: { n: '너구리 도둑', s: 'm', spd: 44, r: 6, h: 14 },
  NinjaRed: { n: '산적 닌자', s: 'c', spd: 40, r: 6, h: 15, ranged: 'shuriken', range: 80 }, NinjaGray: { n: '산적 행동대장', s: 'c', spd: 44, r: 6, h: 15 }, Caveman: { n: '산적 몽둥이', s: 'c', spd: 36, r: 6, h: 15, hpM: 1.4 },
  Skeleton: { n: '해골 병사', s: 'c', spd: 36, r: 6, h: 15 }, SkeletonDemon: { n: '해골 악마', s: 'c', spd: 40, r: 6, h: 15, hpM: 1.6 }, Spirit: { n: '원한 유령', s: 'm', spd: 32, r: 6, h: 14, ranged: 'energy', range: 90 }, Skull: { n: '불타는 해골', s: 'm', spd: 46, r: 6, h: 13 }, Eye: { n: '눈알 요괴', s: 'm', spd: 30, r: 6, h: 14, ranged: 'energy', range: 90 },
  Lizard: { n: '호수 도마뱀', s: 'm', spd: 38, r: 6, h: 13 }, Mole: { n: '두더지', s: 'm', spd: 30, r: 6, h: 13, hpM: 1.3 }, Owl: { n: '부엉이', s: 'm', spd: 42, r: 6, h: 14 }, Cyclope: { n: '외눈 거인', s: 'm', spd: 30, r: 8, h: 16, hpM: 2, scale: 1.4 },
  Beast: { n: '멧돼지 괴수', s: 'm', spd: 46, r: 7, h: 14, hpM: 1.5 }, Butterfly: { n: '독나비', s: 'm', spd: 40, r: 6, h: 14, ranged: 'energy', range: 70 },
  Eskimo: { n: '얼음 전사', s: 'c', spd: 36, r: 6, h: 15, hpM: 1.3 }, Samurai: { n: '무사', s: 'c', spd: 42, r: 6, h: 15 }, Knight: { n: '기사', s: 'c', spd: 36, r: 6, h: 15, hpM: 1.5 }, RedGladiator: { n: '검투사', s: 'c', spd: 40, r: 6, h: 15, hpM: 1.3 },
  Monk: { n: '수도승', s: 'c', spd: 40, r: 6, h: 15, ranged: 'energy', range: 85 }, Master: { n: '사범', s: 'c', spd: 40, r: 6, h: 15, hpM: 1.4 }, Noble: { n: '귀족', s: 'c', spd: 36, r: 6, h: 15 }, NinjaDark: { n: '그림자 닌자', s: 'c', spd: 46, r: 6, h: 15, ranged: 'shuriken', range: 80 },
  Boss: { n: '대마왕 김뼈다귀', s: 'b', spd: 34, r: 16, h: 44, boss: true },
  Bear: { n: '불곰', s: 'm', spd: 40, r: 7, h: 15, hpM: 1.8 }, Panda: { n: '성난 판다', s: 'm', spd: 34, r: 7, h: 15, hpM: 1.6 }, Spider: { n: '독거미', s: 'm', spd: 50, r: 6, h: 12 },
  Mouse: { n: '들쥐', s: 'm', spd: 52, r: 5, h: 11, hpM: .7 }, Larva: { n: '애벌레', s: 'm', spd: 22, r: 6, h: 11 }, Snail: { n: '달팽이', s: 'm', spd: 16, r: 6, h: 12, hpM: 1.4 },
  Reptile: { n: '도마뱀 전사', s: 'm', spd: 40, r: 6, h: 14, hpM: 1.2 }, Flam: { n: '불꽃 정령', s: 'm', spd: 38, r: 6, h: 14, ranged: 'fireball', range: 80 },
  TRex: { n: '티라노', s: 'm', spd: 46, r: 9, h: 20, hpM: 2.6, scale: 1.5 }, Dragon: { n: '새끼 용', s: 'm', spd: 42, r: 8, h: 18, hpM: 2.2, ranged: 'fireball', range: 90, fly: 1, scale: 1.3 },
  Bat: { n: '파란 박쥐', s: 'm', spd: 54, r: 5, h: 12, fly: 1, hpM: .8 }, Bat2: { n: '노란 박쥐', s: 'm', spd: 58, r: 5, h: 12, fly: 1, hpM: .8 },
  Octopus: { n: '문어', s: 'm', spd: 30, r: 6, h: 13, swim: 1, ranged: 'energy', range: 70 }, FishMan: { n: '걷는 물고기', s: 'm', spd: 36, r: 6, h: 13, swim: 1 },
  Axolot: { n: '우파루파', s: 'm', spd: 30, r: 6, h: 12, swim: 1 }, Kappa: { n: '갓파', s: 'm', spd: 40, r: 6, h: 14, swim: 1, hpM: 1.3 },
};
const mobs = [];
function spawnMob(sp) { if (hasEv('hunt') && sp.respawn < 9e8 && !sp.boss && MT[sp.type].s !== 'a') sp.elite = Math.random() < .4; const t = MT[sp.type]; const sc = (t.scale || 1) * (sp.elite ? 1.25 : 1); const lv = sp.lv;
  const mhp = Math.round((30 + lv * 22 + lv * lv * .9) * (t.hpM || 1) * (sp.elite ? 3 : 1) * (sp.boss ? 7 : 1) * (sp.chief ? 4 : 1));
  const m = { sp, type: sp.type, t, x: sp.x, y: sp.y, dir: 0, lv, hp: mhp, mhp, r: t.r * sc, h: t.h * sc, sc, dead: false, aggro: false, wt: 0, wx: sp.x, wy: sp.y, atkT: NOW + 1, stun: 0, kx: 0, ky: 0, flash: 0, elite: sp.elite, boss: sp.boss, walk: 0, moving: false, atk: 0, lastHit: 0, special: NOW + 5, id: Math.random().toString(36).slice(2, 8),
    tribe: sp.tribe || null, chief: !!sp.chief, raider: !!sp.raider };
  m.name = sp.boss ? t.n : sp.tribe ? `${sp.tribe.name} ${sp.chief ? '족장' : '전사'}` : (sp.raider ? '약탈단 ' : '') + (sp.elite ? '정예 ' : '') + t.n; sp.mob = m; mobs.push(m); fx('smoke', m.x, m.y - 6, { add: false, alpha: .8 }); return m; }
function frontierKill(m) { if (!P.tribe || INTR || m.raider || INV) return; const tx = Math.floor(m.x / TS), ty = Math.floor(m.y / TS); if (terrAt(tx, ty) === P.tribe) return;
  const gx = Math.floor(tx / 4), gy = Math.floor(ty / 4); let near = false; for (let dy = -4; dy <= 4 && !near; dy++) for (let dx = -4; dx <= 4; dx++) if (TERR.get(K2(gx + dx, gy + dy)) === P.tribe) { near = true; break; } if (!near) return;
  const r0 = TER(P.tribe); P.clr++; savePB(); const left = CLR_STEP - tribeClr(P.tribe) % CLR_STEP;
  if (TER(P.tribe) > r0) { rebuildSets(); banner('영토 확장!', `몬스터를 밀어내고 땅이 넓어졌어요 · 반경 ${TER(P.tribe)}m`); sfx('bonus', .5); } else num(m.x, m.y - m.h - 24, `개척 ${CLR_STEP - left}/${CLR_STEP}`, '#9fe0ff'); }
function killMob(m) { m.dead = true; m.deadAt = NOW; m.sp.respawn = NOW + (m.boss ? 180 : m.chief ? 90 : m.tribe ? 40 : m.sp.starter ? 15 : 45);
  const exp = Math.round((8 + m.lv * 6) * (m.elite ? 3 : 1) * (m.boss ? 40 : 1) * (m.chief ? 6 : 1)), gold = Math.round((2.5 + m.lv * 1.9) * rnd(.7, 1.3) * (m.elite ? 3 : 1) * (m.boss ? 30 : 1) * (m.chief ? 5 : 1) * goldM());
  const isA = m.t.s === 'a'; if (isA) { P.st.hunt++; const a = AN[m.t.sp]; for (let k = 0; k < (a.meat || 1); k++) dropLocal(a.drop || 'rawmeat', 1, m.x, m.y); if (m.t.sp === 'chicken' || Math.random() < .3) dropLocal('grass', 1, m.x, m.y); }
  P.gold += isA ? 0 : gold; P.kills++; if (nightK() > .5 && !INTR) P.st.nkill = (P.st.nkill || 0) + 1; dexAdd('m', m.type); onKill3(m); frontierKill(m); if (m.boss) P.st.boss++; gainExp(exp); num(m.x, m.y - m.h - 10, `+${exp} EXP`, '#b6f05a'); log(isA ? `${m.name} 사냥! +${exp} EXP · 날고기` : `${m.name} 처치! +${exp} EXP, +${gold}G`, 'k');
  fx('smoke', m.x, m.y - 6, { scale: m.boss ? 3 : 1, add: false }); if (!isA) coins.push(...Array.from({ length: Math.min(6, 2 + (gold / 20 | 0)) }, () => ({ x: m.x, y: m.y - 4, vx: rnd(-40, 40), vy: rnd(-80, -40), z: 0, t: 0 }))); sfx('coin', .3);
  const q = questDef(); if (P.qs === 1 && q.goal.k === 'kill' && (q.goal.m === '*' || (q.goal.m.includes(m.type) && !m.tribe && (!q.goal.boss || m.boss)))) { P.qc++; if (P.qc >= q.goal.n) { P.qs = 2; toast('퀘스트 완료!'); sfx('bonus', .5); } }
  if (m.chief && m.tribe && m.tribe.st === 'war') conquer(m.tribe);
  if (m.boss) { banner('대마왕 격파!', '3분 뒤에 또 살아난다는 소문이…'); shake(6); sfx('boom', .6); } }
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
  if (Math.random() < .6) { const x = P.x, y = P.y; fx('circle', x, y, { scale: 4, fps: 5, add: true }); log('김뼈다귀: "내 발바닥 맛 좀 봐라!"', 'k'); m.atk = NOW + 1.2; sfx('alert', .4);
    later(1.1, () => { if (m.dead) return; if (!blocked(x, y)) { m.x = x; m.y = y; } fx('rockspike', x, y - 16, { scale: 1.8, fps: 20, add: false }); fx('explosion', x, y - 10, { scale: 2 }); shake(6); sfx('boom', .6); if (!P.dead && Math.hypot(P.x - x, P.y - y) < 48) hurtPlayer((6 + m.lv * 4.2) * 2.4); }); }
  else { log('김뼈다귀: "얘들아~ 일어나라~"', 'k'); m.atk = NOW + .8; sfx('spirit', .5);
    for (let i = 0; i < 3; i++) { const a = i * 2.1, x = m.x + Math.cos(a) * 40, y = m.y + Math.sin(a) * 30; if (blocked(x, y)) continue; later(.6, () => { const mm = spawnMob({ type: 'Skeleton', x, y, lv: 20, mob: null, respawn: 9e9 }); mm.aggro = true; }); } } }

// ───── 부족 관계 ─────
function provoke(T, m) {
  if (T.st === 'neutral') { const g = NOW - T.warn; if (g < 1.5) return; if (g < 25) { declareWar(T); return; }
    T.warn = NOW; num(m.x, m.y - 26, '경고!', '#ff7a5a', true); log(`${T.name}: "어딜 감히?! 한 번만 더 건드리면 맞짱이다!"`, 'k'); toast(`${T.name}이(가) 화났습니다. 한 번 더 때리면 전쟁!`); sfx('alert', .4); m.dir = dirOf(P.x - m.x, P.y - m.y); return; }
  if (NOW - (T.hint || -99) > 3) { T.hint = NOW; toast(T.st === 'ally' ? '동맹 부족은 공격할 수 없습니다' : '이미 정복한 부족입니다'); } }
function declareWar(T) { if (T.st === 'war') return; const was = T.st; T.st = 'war'; T.rel = 0; saveTribe(T);
  banner(`${T.name}과 맞짱!`, was === 'ally' ? '협약을 찢어버렸습니다. 족장을 쓰러뜨리면 정복!' : '족장을 쓰러뜨리면 부족을 정복합니다'); sfx('alert', .6); shake(3); log(`${T.name}과(와) 전쟁을 시작했습니다!`, 'k');
  for (const m of mobs) if (m.tribe === T && !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 260) m.aggro = true; save(); }
function conquer(T) { T.st = 'conquered'; T.rel = 100; T.tt = NOW - 180; saveTribe(T); P.conq++;
  const g = T.lv * 80; P.gold += g; gainExp(Math.round(need(P.lv) * .3)); P.res.w += 20; P.res.s += 10;
  banner(`${T.name} 정복!`, `+${g}G · 나무 20 · 돌 10 · 이제 공물을 바칩니다`); sfx('bonus', .6); shake(5); fx('pillar', P.x, P.y - 18, { add: false }); log(`${T.name}을(를) 정복했습니다!`, 'sys');
  for (const m of mobs) if (m.tribe === T) { m.aggro = false; m.hp = m.mhp; }
  for (const s of T.mem) if (s.chief) s.respawn = NOW + 6;
  questEvent('conquer'); save(); }
function makeAlly(T) { T.st = 'ally'; T.rel = Math.max(T.rel, 60); saveTribe(T); banner('협약 체결!', `${T.name}과(와) 동맹이 되었습니다`); sfx('bonus', .55); log(`${T.name}과(와) 협약을 맺었습니다`, 'sys'); fx('circle', P.x, P.y - 8, { scale: 2 }); questEvent('ally'); save(); }
/* 협약 끊기: 맞짱 없이 조용히 중립으로 돌아가요 (호감도는 20으로 깎여서 다시 맺으려면 선물·뇌물이 필요) */
function breakAlly(T) { if (T.st !== 'ally') return; T.st = 'neutral'; T.rel = Math.min(T.rel, 20); T.mt = Math.max(T.mt || 0, NOW + 60); saveTribe(T);
  banner('협약을 끊었어요', `${T.name}과(와)의 동맹이 끝났어요 · 이제 중립이에요`); sfx('cancel', .5); log(`${T.name}과(와)의 협약을 끊었습니다`, 'k'); save(); }
function askBreakAlly(T, who, face) { showDlg(who, `${T.name} 족장`, face, `${T.name}과(와)의 협약을 끊을까요?\n전쟁은 아니고 중립으로 돌아가요. 용병은 못 빌리고, 다시 맺으려면 선물이나 뇌물이 필요해요.`,
  [['협약 끊기', () => { closeDlg(); breakAlly(T); }], ['취소', closeDlg]]); }
function saveTribe(T) { SAVED_T[T.id] = { st: T.st, rel: Math.round(T.rel) }; }
// 동맹 용병
const allies = [];
function summonMercs(T, n) { P.st.merc++; for (let i = 0; i < n; i++) { const a = i / n * 6.28, x = P.x + Math.cos(a) * 18, y = P.y + Math.sin(a) * 12;
    allies.push({ ch: T.ty.war[i % T.ty.war.length], name: `${T.name} 용병`, x: blocked(x, y) ? P.x : x, y: blocked(x, y) ? P.y : y, dir: 0, walk: 0, moving: false, atk: 0, atkLen: .3, lv: Math.max(T.lv, P.lv), until: NOW + 120, cd: 0, slot: i }); fx('smoke', x, y - 6, { add: false }); }
  sfx('accept', .5); toast(`${T.name} 용병 ${n}명이 2분간 함께 싸웁니다`); }
function updAllies(dt) { for (let i = allies.length - 1; i >= 0; i--) { const a = allies[i];
    if (NOW > a.until) { fx('smoke', a.x, a.y - 6, { add: false }); allies.splice(i, 1); log(`${a.name}가 돌아갔습니다`, 'sys'); continue; }
    let tg = null, bd = 130; for (const m of mobs) { if (!hostile(m)) continue; const d = Math.hypot(m.x - a.x, m.y - a.y); if (d < bd && Math.hypot(m.x - P.x, m.y - P.y) < 200) { bd = d; tg = m; } }
    a.moving = false; if (NOW < a.atk) continue;
    if (tg) { a.dir = dirOf(tg.x - a.x, tg.y - a.y); if (bd > 14 + tg.r) { const d = bd; a.moving = moveEnt(a, (tg.x - a.x) / d * 66 * dt, (tg.y - a.y) / d * 66 * dt); }
      else if (NOW > a.cd) { a.cd = NOW + .9; a.atk = NOW + .3; a.atkLen = .3; later(.15, () => { if (tg.dead) return; fx('slash', tg.x, tg.y - 8, { fps: 22 }); damageMob(tg, Math.round((6 + a.lv * 3.4) * rnd(.9, 1.1)), false, a.x, a.y, 1); }); } }
    else { const ang = a.slot * 2.1 + 1, tx = P.x + Math.cos(ang) * 20, ty = P.y + Math.sin(ang) * 12, d = Math.hypot(tx - a.x, ty - a.y);
      if (d > 220) { a.x = P.x; a.y = P.y; } else if (d > 10) { a.dir = dirOf(tx - a.x, ty - a.y); a.moving = moveEnt(a, (tx - a.x) / d * (d > 60 ? 95 : 70) * dt, (ty - a.y) / d * (d > 60 ? 95 : 70) * dt); } }
    if (a.moving) a.walk += dt; } }

// ───── 기지 건설 ─────
// 부족 성장 단계 (부족원 전체 건물 수 기준)
const TLV = [[0, '터'], [5, '야영지'], [12, '마을'], [25, '큰 마을'], [45, '성읍'], [75, '도시'], [120, '왕국'], [200, '제국']];
const CLR_STEP = 5; // 경계 밖 몬스터 5마리 = 영토 반경 +1
function tribeClr(id) { let n = P.tribe === id ? P.clr : 0; for (const [, w] of WB) if (w.tb === id) n += w.c || 0; return n; }
const TER = tb => 12 + Math.min(60, Math.floor(tribeClr(tb) / CLR_STEP)); // 영토 반경 (타일): 주변 몬스터를 밀어낸 만큼 넓어짐
const BUILD = [
  { k: 'tent1', n: '갈색 텐트', w: 10, s: 0, f: 'home', d: '첫 건물을 지으면 그 자리에 부족 터가 잡힙니다. 부활 지점' },
  { k: 'tent2', n: '줄무늬 텐트', w: 12, s: 0, f: 'home', d: '기지용 텐트 (부활 지점)' },
  { k: 'tent3', n: '누더기 텐트', w: 6, s: 0, f: 'home', d: '싸구려 기지 텐트. 바람이 숭숭' },
  { k: 'fire1', n: '모닥불', w: 6, s: 4, f: 'fire', d: '장작(나무 1개=3분)을 넣어야 타요 · 타는 동안 회복 5배·빛·주변 밭 빨리 자람·몬스터 덜 옴 · 꺼지면 습격이 잦아져요' },
  { k: 'bedroll', n: '침낭', w: 4, s: 0, f: 'bed', d: 'F: 낮잠 자고 완전 회복 (30초마다)' },
  { hide: 1, k: 'TB', n: '부족 깃발', w: 4, s: 0, d: '우리 부족 색깔 깃발' },
  { k: 'lantern', n: '등불 기둥', w: 3, s: 1, d: '분위기 담당' },
  { hide: 1, k: 'signpost', n: '부족 표지판', w: 3, s: 0, d: '여기가 우리 땅이다' },
  { hide: 1, k: 'cbarrel', n: '나무통', w: 3, s: 0, d: '그냥 통' },
  { hide: 1, k: 'logs', n: '건초 더미', w: 3, s: 0, d: '푹신해 보이지만 따가움' },
  { hide: 1, k: 'sack', n: '곡식 자루', w: 5, s: 0, d: '겨울 대비 식량' },
  { hide: 1, k: 'fishb', n: '생선 통', w: 3, s: 0, d: '냄새 주의' }, { hide: 1, k: 'apples', n: '사과 통', w: 3, s: 0, d: '하루 한 개면 의사가 운다' }, { hide: 1, k: 'cabbage', n: '배추 통', w: 3, s: 0, d: '김장 준비 완료' },
  { k: 'spit', n: '고기 꼬치구이', w: 8, s: 2, f: 'meat', lv: 1, d: 'F: 고기 뜯고 2분간 공격력 +20%' },
  { k: 'rack', n: '무기 거치대', w: 10, s: 6, f: 'rack', lv: 1, d: 'F: 무기 손질, 2분간 치명타 +15%' },
  { k: 'tower', n: '망루', w: 24, s: 12, f: 'tower', lv: 2, d: '근처 적에게 자동으로 화살을 쏩니다' },
  { k: 'hut', o: { cu: 2 }, n: '초가집', w: 30, s: 10, f: 'home', lv: 2, d: '튼튼한 집 (부활 지점)' },
  { k: 'igloo', n: '이글루', w: 0, s: 25, f: 'home', lv: 2, d: '돌로 만든… 이글루? (부활 지점)' },
  { k: 'torii', n: '부족 대문', w: 14, s: 4, lv: 2, d: '마을 입구는 폼이 중요' },
  { k: 'house_wood', o: { cu: 4, fe: 2 }, n: '통나무집', w: 45, s: 15, g: 200, f: 'home', lv: 3, d: '어엿한 집 (부활 지점)' },
  { k: 'house_orange', o: { cu: 4, fe: 2 }, n: '주황 기와집', w: 50, s: 20, g: 300, f: 'home', lv: 3, d: '마을의 자랑' },
  { k: 'house_red', o: { cu: 4, fe: 2 }, n: '빨간 기와집', w: 55, s: 20, g: 300, f: 'home', lv: 3, d: '빨간 지붕은 부자 집' },
  { k: 'house_stone', o: { cu: 3, fe: 3 }, n: '돌집', w: 10, s: 45, g: 300, f: 'home', lv: 3, d: '태풍에도 끄떡없음' },
  { k: 'shop', o: { fe: 4, ag: 1 }, n: '부족 상점', w: 60, s: 20, g: 400, f: 'shop', lv: 4, d: 'F: 어디서든 박씨 상점 이용' },
  { k: 'buddha', n: '수호 불상', w: 0, s: 35, g: 300, lv: 4, d: '마을을 지켜주는(척하는) 불상' },
  { k: 'statue_eye', n: '외눈 석상', w: 0, s: 45, g: 400, lv: 4, d: '밤에 눈이 움직인다는 소문' },
  { k: 'bigtent', o: { ag: 3, au: 1 }, n: '족장 대천막', w: 80, s: 30, g: 800, f: 'chief', lv: 4, d: '부족장의 위엄. 선물 효과 2배 + 주변 회복 5배' },
  { k: 'house_beige', n: '부족 창고', w: 25, s: 15, f: 'store', lv: 1, d: 'F: 들어가서 상자에 F: 부족 공동 창고(재료) + 내 아이템 보관함 80칸. 약탈당할 수 있으니 성벽으로 지키세요' },
  { k: 'post', n: '판자 성벽', w: 2, s: 0, lv: 1, d: '2칸 높이 뾰족 판자벽. 이어 지으면 모서리·끝이 자동으로 맞춰져요' },
  { k: 'bwall', n: '벽돌 성벽', w: 0, s: 3, lv: 2, d: '총안이 있는 2칸 높이 벽돌벽. 누른 채 끌면 길게 이어져요' },
  { k: 'sandbag', n: '모래주머니 방벽', w: 0, s: 4, lv: 0, d: '총알·화살을 막는 낮은 방벽' },
  { k: 'road', n: '흙길', w: 0, s: 0, lv: 0, d: '격자에 맞춰 깔리는 길. 꾹 누른 채 끌면 쭉 깔려요 (공짜)' },
  { k: 'plot', n: '밭고랑', w: 1, s: 0, lv: 0, f: 'plot', d: '끌어서 밭을 일구고 F: 씨앗 심기 → 물 주기(4배 빨리) → 다 익으면 수확해서 곡식 줍기' },
  { k: 'mine', o: { cu: 2 }, n: '광산', w: 40, s: 30, f: 'mine', lv: 1, d: 'F: 지하 갱도로 들어가 광맥을 캐요 · 안쪽 광석 수레에 원석이 쌓여요 (환장리에서 멀수록 좋은 광석)' },
  { k: 'lumber', n: '벌목장', w: 10, s: 5, f: 'lumber', lv: 0, d: 'F: 통나무 2개를 톱질해서 판자 1개로 · 큰 건물과 배를 만들려면 꼭 필요해요' },
  { k: 'stable', n: '마구간', o: { fe: 2 }, w: 20, s: 10, f: 'stable', lv: 1, d: 'F: 탈것의 속도·드리프트·자취를 개조해요' },
  { k: 'quarry', n: '채석장', w: 25, s: 5, f: 'quarry', lv: 1, d: 'F: 시간이 지나면 쌓이는 돌을 가져가요' },
  { k: 'herbg', n: '약초밭', w: 20, s: 10, f: 'herb', lv: 0, d: 'F: 자란 약초를 뽑고, 뽑은 약초는 양조간에서 물약으로 만들어요' },
  { k: 'well', n: '우물', w: 10, s: 20, f: 'well', lv: 0, d: 'F: 물을 길어요 (물통 가득)' },
  { k: 'kiln', n: '미니 화로', w: 4, s: 12, f: 'mini', lv: 0, d: 'F: 원석 2 + 나무 1 → 주괴 1 (제련만)' },
  { k: 'smithy_b', o: { cu: 2 }, n: '대장간', w: 40, s: 50, f: 'smithy', lv: 1, d: '들어가면 화로·모루: 원석 굽기 + 칼·활·총 만들기 (F)' },
  { k: 'brewery_b', n: '양조간', w: 45, s: 20, f: 'brew', lv: 0, d: '들어가면 큰 솥: 외딴섬의 섬 약초로 물약 빚기 (F)' },
  { k: 'kitchen_b', n: '부엌', w: 35, s: 25, f: 'kitchen', lv: 0, d: '들어가면 화덕: 밥·구운 고기·구운 생선 (F)' },
  { k: 'smelter', o: { cu: 1 }, n: '야외 화로 (화로·모루)', w: 30, s: 30, f: 'smelt', lv: 1, d: 'F: 원석 굽기 + 주괴로 칼·활·총 만들기' },
  { k: 'wheat', n: '밀밭', w: 12, s: 0, f: 'farm', lv: 1, d: 'F: 수확하면 곡식·씨앗·나무 (2분마다)' },
  { k: 'cart', n: '짐수레', w: 10, s: 0, lv: 1, d: '마을 분위기 담당' }, { hide: 1, k: 'cart2', n: '과일 수레', w: 12, s: 0, lv: 1, d: '사과 한 개 슬쩍…' },
  { k: 'board', n: '부족 게시판', w: 10, s: 0, f: 'board', lv: 1, d: 'F: 부족 현황·약탈 기록 보기' }, { hide: 1, k: 'laundry', n: '빨래줄', w: 4, s: 0, lv: 1, d: '생활감 +100' },
  { k: 'AF', n: '펄럭이는 깃발', w: 6, s: 0, lv: 1, d: '바람에 펄럭이는 우리 부족 깃발' },
  { hide: 1, k: 'wall_h', n: '돌 성벽', w: 0, s: 6, lv: 2, d: '침략자를 막는 성벽 (2칸)' }, { hide: 1, k: 'wall_1', n: '돌 성벽 (1칸)', w: 0, s: 3, lv: 2, d: '모서리 메우기용' },
  { hide: 1, k: 'wall_post', n: '성벽 기둥', w: 0, s: 4, lv: 2, d: '세로 성벽' }, { hide: 1, k: 'wall_tower', n: '성벽 망대', w: 4, s: 16, lv: 2, d: '성벽 모서리 요새' },
  { k: 'tow_wood', o: { cu: 2 }, n: '나무 망루', w: 30, s: 10, f: 'tower', lv: 2, d: '높은 망루에서 화살을 빠르게 쏩니다' },
  { k: 'tow_stone', o: { fe: 3 }, n: '돌 방어탑', w: 10, s: 40, f: 'tower', lv: 3, d: '돌덩이로 묵직하게' }, { k: 'tow_sand', o: { fe: 3 }, n: '모래성 탑', w: 20, s: 30, f: 'tower', lv: 3, d: '사거리가 길어요' },
  { k: 'watermill', o: { fe: 4 }, n: '물레방아', w: 40, s: 10, lv: 3, d: '빙글빙글 돌아가는 물레방아' },
  { k: 'tow_plant', o: { ag: 2 }, n: '덩굴 탑', w: 40, s: 30, g: 500, f: 'tower', lv: 4, d: '마력 구슬 발사' }, { k: 'tow_white', o: { ag: 2 }, n: '백탑', w: 20, s: 50, g: 600, f: 'tower', lv: 4, d: '수리검 연사' },
  { k: 'tow_fire', o: { au: 2 }, n: '화염탑', w: 30, s: 60, g: 1500, f: 'tower', lv: 5, d: '화염구 폭발' }, { k: 'tow_crystal', o: { mi: 2, gem: 1 }, n: '수정탑', w: 0, s: 80, g: 3000, f: 'tower', lv: 6, d: '가장 강력한 마력 탑 (왕국 단계)' },
  { k: 'oven', o: { cu: 3 }, n: '빵집 화덕', w: 30, s: 25, f: 'bake', lv: 2, d: 'F: 갓 구운 빵 — 완전 회복 + 2분간 방어 +15%' }, { hide: 1, k: 'kilnx', n: '도자기 가마', w: 10, s: 20, lv: 2, d: '마을 공방' },
  { k: 'stall1', o: { cu: 2 }, n: '시장 노점', w: 25, s: 5, f: 'stall', lv: 2, d: 'F: 3분마다 장사 수입 (마을이 클수록 많이)' }, { k: 'stall2', o: { cu: 2 }, n: '과일 노점', w: 25, s: 5, f: 'stall', lv: 2, d: 'F: 3분마다 장사 수입' },
  { k: 'house_gable', o: { cu: 6, fe: 4 }, n: '박공 지붕 큰 집', w: 70, s: 25, g: 400, f: 'home', lv: 3, d: '높은 지붕의 큰 집. 안에 들어갈 수 있어요' }, { k: 'house_big', o: { fe: 6, ag: 2 }, n: '2층 목조 주택', w: 90, s: 30, g: 600, f: 'home', lv: 3, d: '마을의 랜드마크급 큰 집' },
  { k: 'watertower', o: { fe: 4 }, n: '물탱크 망루', w: 60, s: 20, f: 'tower', lv: 4, d: '높은 곳에서 화살을 멀리 쏩니다' },
  { k: 'house_dark', o: { ag: 4, au: 2 }, n: '큰 상가', w: 90, s: 45, g: 800, f: 'home', lv: 5, d: '도시의 상징' },
  { k: 'cabin', o: { cu: 3 }, n: '통나무 오두막', w: 40, s: 10, f: 'home', lv: 2, d: '창문 달린 아늑한 오두막 (부활 지점, 안에 들어가 꾸밀 수 있어요)' },
  { k: 'stilt', o: { cu: 2 }, n: '원두막 창고', w: 35, s: 5, lv: 2, d: '기둥 위에 올린 곡식 창고' }, { k: 'silo', o: { fe: 3 }, n: '곡물 저장탑', w: 50, s: 15, lv: 3, d: '마을이 부자처럼 보여요' },
  { k: 'igloo2', n: '눈 이글루', w: 0, s: 25, f: 'home', lv: 2, d: '하얀 눈집 (부활 지점)' }, { k: 'igloo3', n: '얼음벽돌 이글루', w: 0, s: 35, f: 'home', lv: 3, d: '벽돌처럼 쌓은 얼음집 (부활 지점)' },
  { k: 'arch', o: { fe: 2 }, n: '석조 아치문', w: 0, s: 40, lv: 3, d: '마을 입구에 세우는 돌 아치 (지나갈 수 있어요)' },
  { k: 'moss_cabin', o: { cu: 2 }, n: '덩굴 오두막', w: 35, s: 10, f: 'home', lv: 2, d: '담쟁이가 뒤덮은 숲속 오두막 (부활 지점)' }, { k: 'moss_house2', o: { cu: 3 }, n: '이끼 기와집', w: 40, s: 15, f: 'home', lv: 2, d: '세월이 묻은 기와집 (부활 지점)' },
  { k: 'moss_watch', o: { cu: 3 }, n: '숲 망루', w: 40, s: 10, f: 'tower', lv: 3, d: '덩굴 덮인 망루에서 화살을 쏩니다' },
  { k: 'moss_big', o: { fe: 5, ag: 1 }, n: '숲속 2층집', w: 80, s: 25, g: 500, f: 'home', lv: 4, d: '이끼 낀 큰 목조 주택' }, { k: 'moss_dome', o: { fe: 5, ag: 1 }, n: '숲의 큰 초가', w: 80, s: 25, g: 500, f: 'home', lv: 4, d: '풀로 뒤덮인 거대한 초가집' },
  { k: 'house_orange2', o: { ag: 4, au: 2 }, n: '대저택', w: 100, s: 50, g: 1200, f: 'home', lv: 5, d: '부족 귀족이 사는 집' },
];
const MAXB = 1500;
/* 마을 종류: 시작할 때 하나 고름. 전용 건물은 그 마을만 지을 수 있고, 나머지는 무역소·장터에서 사 와야 함 */
const VT = {
  mine: { n: '광산 마을', ic: 'it/Pickaxe', d: '돌·원석이 2배로 나와요 · 광산·채석장은 광산 마을만 지어요', sp: 'jewel', sell: '돌·원석·보석', p: '돌·원석 ×2', bk: 'mine' },
  wood: { n: '벌목 마을', ic: 'icon/ToolAxe', d: '나무가 2배로 나와요 · 판자도 2배로 켜요', sp: 'wood', sell: '나무', p: '나무 ×2', bk: 'lumber' },
  smith: { n: '대장간 마을', ic: 'icon/Anvil', d: '주괴를 2배로 구워요 · 대장간·야외 화로는 대장간 마을만 지어요', sp: 'smith', sell: '주괴', p: '주괴 ×2', bk: 'smithy_b' },
  brew: { n: '양조 마을', ic: 'icon/GoldCup', d: '음료를 2배로 빚어요', sp: '', sell: '보리차·약초차·식혜', p: '음료 ×2', bk: 'brewery_b' },
  cook: { n: '요리 마을', ic: 'ach/Cook', d: '전투식량을 2배로 만들어요 · 부엌·빵집 화덕은 요리 마을만 지어요', sp: 'cook', sell: '밥·구운 고기·전투식량', p: '전투식량 ×2', bk: 'kitchen_b' },
  farm: { n: '농사 마을', ic: 'it/Hoe', d: '밭 수확이 2배예요 · 밀밭·약초밭은 농사 마을만 지어요', sp: '', sell: '곡식·약초', p: '수확 ×2', bk: 'wheat' } };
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
const rotTxt = b => { const ms = Math.max(0, rotStart(b.born) + ROT_MS - Date.now()), d = Math.floor(ms / DAY_MS), h = Math.ceil(ms % DAY_MS / 3600000); return d ? `${d}일 ${h}시간` : `${h}시간`; };
function rotTick() {
  if (INTR && INTR.b && INTR.b.k && expired(INTR.b)) { toast('건물이 썩어서 무너졌어요!'); exitBuilding(); }
  let n = 0, other = false;
  for (let i = P.builds.length - 1; i >= 0; i--) if (expired(P.builds[i])) { P.builds.splice(i, 1); n++; }
  for (const [, w] of WB) { const len = w.list.length; w.list = w.list.filter(b => !expired(b)); if (w.list.length !== len) other = true; }
  if (!n && !other) return;
  rebuildSets(); if (!n) return;
  setHome(); savePB(); if (started) save();
  log(`🍂 오래된 설치물 ${n}개가 썩어서 사라졌어요`, 'k');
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
  for (const [, list] of all) for (const b of list) if (isFlat(b.k) && !/^pt_/.test(b.k)) { dv(b.tx, b.ty); dv(b.tx + 1, b.ty); dv(b.tx, b.ty + 1); dv(b.tx + 1, b.ty + 1); }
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
const VLINES = ['족장님이 또 성벽 쌓으래요… 허리 아파요.', '창고에 사과 넣어놨어요. 몰래 먹지 마세요!', '요즘 옆 마을이 쳐들어온다는 소문이…', '우리 마을 최고! 물레방아 하나만 더 있으면 좋겠어요.', '밀밭은 2분마다 수확돼요. 알죠?', '망루 밑에서 낮잠 자면 화살 소리에 깨요.', '저는 그냥 지나가는 주민이에요.', '마을이 커지면 이사 오는 사람도 늘어요!', '밤마다 누가 창고를 기웃거려요…'];
function buildVillagers(VS2) { VILLS = []; return; /* 봇 주민 없음 */ const keep = new Map(VILLS.map(v => [v.id, v])); VILLS = [];
  for (const vg of VS2) { const n = Math.min(14, 1 + vg.lv * 2); for (let i = 0; i < n; i++) { const id = vg.tb + ':' + i; let v = keep.get(id);
      if (!v) v = { id, ch: VCHARS[Math.floor(hash2(i, vg.pcx, 611) * VCHARS.length)], x: vg.pcx * TS + 8 + rnd(-30, 30), y: vg.pcy * TS + 8 + rnd(-20, 20), dir: 0, walk: 0, moving: false, gx: null, gy: 0, wait: 0, emo: null };
      v.vg = vg; v.name = `${(TRB.get(vg.tb) || {}).name || '마을'} 주민`; VILLS.push(v); } } }
function updVillagers(dt) { for (const v of VILLS) { if (Math.abs(v.x - P.x) > 520 || Math.abs(v.y - P.y) > 420) continue; v.moving = false; if (NOW < v.wait) continue;
    if (v.gx == null) { const vg = v.vg, r = Math.random(), d = vg.doors.length && r < .55 ? vg.doors[Math.floor(Math.random() * vg.doors.length)] : [vg.pcx + Math.round(rnd(-4, 4)), vg.pcy + Math.round(rnd(-2, 2))];
      v.gx = d[0] * TS + 8; v.gy = d[1] * TS + 10; continue; }
    const dx = v.gx - v.x, dy = v.gy - v.y, d = Math.hypot(dx, dy); if (d < 5) { v.gx = null; v.wait = NOW + rnd(1.5, 6); if (Math.random() < .2) v.emo = { i: Math.floor(Math.random() * EMO.length), t: NOW + 2.2 }; continue; }
    if (moveEnt(v, dx / d * 26 * dt, dy / d * 26 * dt)) { v.moving = true; v.walk += dt; v.dir = dirOf(dx, dy); } else { v.gx = null; v.wait = NOW + rnd(.5, 2); } } }
// ───── 건물 실내 (먼 서쪽 바다 좌표에 방을 만들어 들어감) ─────
const IOX = -60000; let INTR = null;
const ENTERF = new Set(['home', 'store', 'shop', 'chief', 'mine', 'smithy', 'brew', 'kitchen']);
const bk = b => b.k || b.key, bName = b => (bdef(bk(b)) || {}).n || ({ dgate: '고대 유적', tent1: '천막', tent2: '천막', tent3: '천막', bigtent: '족장 대천막' })[bk(b)] || '건물';
const ENTERX = new Set(['tower', 'tow_wood', 'watertower', 'moss_watch', 'tent1', 'tent2', 'tent3', 'bigtent']);
const canEnter = b => !isWallB(bk(b)) && b.w >= 3 && (ENTERF.has((bdef(bk(b)) || {}).f) || ENTERX.has(bk(b)));
const roomKind = b => { const k = bk(b); if (TOWERS[k]) return 'tower'; if (k === 'watermill') return 'mill'; if (/^tent\d$/.test(k)) return 'tent'; return (bdef(k) || {}).f || 'home'; };
const doorOf = b => [(b.tx + b.w / 2) * TS, (b.ty + b.h) * TS + 6];
function ownerOf(b) { if (P.builds.includes(b)) return P.tribe; for (const [, w] of WB) if (w.list.includes(b)) return w.tb; return null; }
const FURN = [['i_bed', '침대', 8, 0], ['i_shelf', '선반', 6, 0], ['i_shelf2', '그릇 선반', 6, 0], ['i_cab', '찬장', 8, 0], ['i_drawer', '서랍장', 5, 0], ['i_bshelf', '책장', 6, 0], ['i_plant', '화분', 3, 0], ['i_stove', '난로', 2, 4], ['i_curtain', '커튼', 4, 0], ['i_chest', '보물 상자', 4, 1], ['i_crate', '나무 상자', 3, 0], ['i_barrel', '술통', 3, 0], ['i_pot', '항아리', 0, 3], ['i_jar', '단지', 0, 2], ['i_sack', '곡식 자루', 2, 0]].map(([k, n, w, s]) => ({ k, n, w, s, d: '집 안 가구', furn: 1 }));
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
function enterBuilding(b) { if (isBty(MYID)) { toast('현상범은 건물에 숨을 수 없어요!'); sfx('cancel', .4); return; } if (pbDirty) { clearTimeout(pbTimer); flushPB(); } // 방금 지은 건물은 들어가기 전에 먼저 저장
  { const tb0 = ownerOf(b), others0 = !P.builds.includes(b) && [...WB.values()].some(w => w.list.includes(b));
    if (others0 && !(tb0 && tb0 === P.tribe) && !(INV && INV.T.id === tb0) && (bdef(bk(b)) || {}).f !== 'mine') { const t = tb0 && TRB.get(tb0);
      if (!t) { toast('남의 집이에요. 들어갈 수 없어요'); sfx('cancel', .3); return; }
      showDlg({ x: P.x, y: P.y, free: true }, `${t.name}의 집`, IMG['f_' + (JOBS[P.job] || JOBS.none).ch], `남의 부족 집이에요. 침략 중일 때만 들어갈 수 있어요.\n지금 ${t.name} 침략을 시작할까요? (전쟁이 선포되고 수비대가 나와요)`,
        [['⚔ 침략 시작', () => { closeDlg(); startInvasion(t).then(() => { if (INV && INV.T.id === t.id) enterBuilding(b); }); }], ['그만두기', closeDlg]]); return; } }
  if ((bdef(bk(b)) || {}).f === 'mine') { b.own = P.builds.includes(b); enterCave(b); return; } if (P.ride) toggleRide(); const tb = ownerOf(b), room = makeRoom(b); room.tb = tb; room.back = doorOf(b); room.enemy = !!(tb && INV && INV.T.id === tb); room.mine = P.builds.includes(b) || (tb === P.tribe && !!tb); room.camp = b.camp || null;
  const key = b.tx + ',' + b.ty; room.key = key; if (INV && room.enemy) { INV.rooms = INV.rooms || {}; const prev = INV.rooms[key]; if (prev) room.objs.forEach((o, i) => { if (prev[i]) o.looted = 1; }); }
  INTR = room; P.x = (IOX + room.dx + 1) * TS; P.y = (room.H - 2) * TS + 4; P.dir = 1; cam.x = P.x - VWp / 2; cam.y = P.y - VHp / 2; sfx('move', .4); fx('smoke', P.x, P.y - 6, { scale: .8, add: false });
  if (room.camp) { const cl = CAMPLOOT.get(key); if (cl && cl.t > NOW) room.objs.forEach((o, i) => { if (cl.l[i]) o.looted = 1; }); }
  const t = TRB.get(tb); if (!tb && !room.mine) { toast(f0brew(b) ? '환장리 공용 양조간 · 솥 앞에서 F로 물약을 만들어요' : room.camp ? (room.camp.st === 'war' ? `${room.camp.name}의 천막에 잠입! 전쟁 중이라 마음껏 털 수 있어요` : `${room.camp.name}의 천막 (전쟁 중일 때만 털 수 있어요)`) : '환장리 주민의 집이에요. 구경만 하고 가요~'); return; }
  if (room.mine && P.builds.includes(b)) later(.6, () => hint('stash')); toast(room.mine ? '우리 부족 건물 안' : room.enemy ? `${t ? t.name : '적'}의 집에 잠입! 서랍·상자·항아리를 F로 뒤져요` : `${t ? t.name : '남의'} 건물 안 (침략 중이 아니면 뒤질 수 없어요)`);
  if (room.enemy && !INV.guarded?.[key]) { INV.guarded = INV.guarded || {}; INV.guarded[key] = 1; const n = room.f === 'store' ? 3 : 1 + Math.floor(Math.random() * 2);
    for (let k = 0; k < n; k++) { const m = spawnMob({ type: pick(['NinjaGray', 'Samurai', 'Knight']), x: (IOX + 2 + Math.random() * (room.W - 4)) * TS, y: (2.5 + Math.random() * (room.H - 5)) * TS, lv: INV.lv, mob: null, respawn: 9e9, raider: true }); m.name = '집 지키는 경비'; m.aggro = true; INV.mobs.push(m); } } }
const decoMode = () => !!(INTR && INTR.mine && P.builds.includes(INTR.b));
function remakeRoom() { const r = INTR, nr = makeRoom(r.b); Object.assign(r, { grid: nr.grid, objs: nr.objs, cv: nr.cv }); }
function canPlaceF(k, tx, ty) { const r = INTR; if (!decoMode()) return '내 집 안에서만 꾸밀 수 있어요'; const d = OB[k], x = tx - IOX;
  if (x < 1 || ty < 1 || x + d[3] > r.W - 1 || ty + d[4] > r.H - 1) return '벽 밖이에요';
  for (let yy = ty; yy < ty + d[4]; yy++) for (let xx = x; xx < x + d[3]; xx++) { if (yy >= r.H - 3 && Math.abs(xx - r.dx - .5) < 2) return '문 앞은 비워두세요';
    for (const o of r.objs) if (xx >= o.tx - IOX && xx < o.tx - IOX + o.w && yy >= o.ty && yy < o.ty + o.h) return '다른 가구랑 겹쳐요'; }
  const px = Math.floor(P.x / TS) - IOX, py = Math.floor(P.y / TS); if (px >= x && px < x + d[3] && py >= ty + d[4] - d[5] && py < ty + d[4]) return '내 발밑이에요';
  if (Math.hypot((tx + d[3] / 2) * TS - P.x, (ty + d[4]) * TS - P.y) > 140) return '너무 멀어요'; return ''; }
function placeFurn(fb, tx, ty) { const r = INTR; if (!r.b.dec) r.b.dec = r.objs.map(o => [o.key, o.tx - IOX, o.ty]); if (r.b.dec.length >= 60) { toast('가구는 60개까지'); return false; }
  r.b.dec.push([fb.k, tx - IOX, ty]); remakeRoom(); savePB(); save(); sfx('impact', .3, 1.5); return true; }
function removeFurn() { const r = INTR; let best = -1, bd = 30; r.objs.forEach((o, i) => { const d = Math.hypot((o.tx + o.w / 2) * TS - P.x, (o.ty + o.h) * TS - P.y); if (d < bd) { bd = d; best = i; } });
  if (best < 0) { toast('가까이 있는 가구가 없어요'); sfx('cancel', .3); return; } if (!r.b.dec) r.b.dec = r.objs.map(o => [o.key, o.tx - IOX, o.ty]);
  const [k] = r.b.dec.splice(best, 1)[0], fb = FURN.find(f => f.k === k); if (fb) { P.res.w += fb.w; P.res.s += fb.s; } remakeRoom(); savePB(); save(); sfx('impact', .3, .8); toast(`${fb ? fb.n : '가구'} 치웠어요 (재료 돌려받음)`); openBuild(); }
function exitBuilding() { if (placing && placing.b.furn) placing = null; if (!INTR) return; const [x, y] = INTR.back;
  if (INTR.cave) { clearCave(); toast('땅 위로 올라왔어요'); if (window.__NET) window.__NET.cave('', 0); }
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
  if (!INV.won && (isFlagB(b.k) || !warTargets().some(x => !isFlat(x.k)))) { INV.won = 1; const T = INV.T; later(.6, () => { banner(isFlagB(b.k) ? '🏆 깃발 함락! 승리!' : '🏆 승리!', isFlagB(b.k) ? `${T.name}의 부족 깃발을 부쉈어요 — 우리가 이겼어요!` : `${T.name}의 건물을 전부 부쉈어요!`); sfx('levelup', .6); shake(5); }); }
  if (big) { const pool = INV.st.r, take = INV.taken, got = []; for (const [rk, n] of SRES) { const left = Math.floor(pool[rk] * .5) - (take[rk] || 0); if (left <= 0) continue; const v = Math.min(left, Math.floor(pool[rk] * .05 * rnd(.6, 1.4))); if (v <= 0) continue; take[rk] = (take[rk] || 0) + v; got.push(`${n} ${v.toLocaleString()}`); }
    const g = Math.round((40 + INV.lv * 5) * rnd(.7, 1.3)); INV.bonus += g; got.push(`${g}G`); banner0(`${bName(b)} 박살!`, `전리품 ${got.join(' · ')} · 부순 건물 ${INV.razed}채`); log(`${bName(b)}을(를) 부쉈다! ${got.join(', ')}`, 'k'); }
  else num((b.tx + .5) * TS, b.ty * TS, '성벽 붕괴!', '#ff7a5a', true); }
function warFxTick() { { const bv = $('bleedvig'); if (bv) bv.classList.toggle('on', P.bleed > 0 && !P.dead); } const now = Date.now(); let ch = false; for (const [k, t] of RUIN) if (t <= now) { RUIN.delete(k); ch = true; } if (ch) rebuildSets();
  const v = $('warvig'); if (v) v.classList.toggle('on', !!INV || NOW < (window.__underAttack || 0)); }
setInterval(() => { try { warFxTick(); } catch (e) {} }, 500);
let WARUNTIL = 0; const warOn = () => Date.now() < WARUNTIL;
function warAnnounce(a, b, mine, victim) { if (mine || victim) WARUNTIL = Date.now() + 2 * 3600 * 1000; const el = $('warban'); if (el) { el.querySelector('b').textContent = '⚔ 전쟁 발발 ⚔'; el.querySelector('span').textContent = `${a} → ${b} 침공!`; el.querySelector('small').textContent = victim ? '우리 마을이 공격받고 있어요! 당장 돌아가서 지켜요!' : mine ? '건물을 J로 때려 부수고, 집 안 상자를 털고, 땅 밖으로 탈출!' : '어딘가에서 큰 전쟁이 벌어졌어요';
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 5200); }
  sfx('alert', .8, .7); later(.25, () => sfx('boom', .55, .6)); later(.6, () => sfx('alert', .6, .6)); shake(victim || mine ? 8 : 3); log(`⚔ 전쟁 발발: ${a}이(가) ${b}을(를) 침공했다!`, 'k'); if (victim) window.__underAttack = NOW + 240; }
function lootObj(o) { const r = INTR; if (!r) return; if (o.looted) { toast('이미 다 털었어요'); return; }
  if (r.mine) { if (r.f === 'store' && o.key === 'i_chest') { showDlg({ x: P.x, y: P.y, free: true }, '창고 상자', IMG.f_OldMan2, '무엇을 넣어 둘까요?', [['부족 공동 창고 (나무·돌·주괴·골드)', () => { closeDlg(); openStore(); }], ...(r.b && P.builds.some(b => b.tx === r.b.tx && b.ty === r.b.ty) ? [['내 아이템 보관함 (음식·무기·물건)', () => { closeDlg(); openStash(); }]] : []), ['그만두기', closeDlg]]); return; } if (canStash(o)) { openStash(); return; } toast('우리 집 물건이에요 (내가 지은 집의 상자·항아리·자루는 저장고로 써요)'); return; }
  if (r.camp && r.camp.st === 'war') { o.looted = 1; o.shake = NOW + .3; sfx('coin', .4); const g = Math.round((15 + r.camp.lv * 2) * rnd(.6, 1.4)); P.gold += g; const ox = (o.tx + o.w / 2) * TS, oy = o.ty * TS; num(ox, oy - 6, `+${g}G`, '#ffd66b', true);
    CAMPLOOT.set(r.key, { t: NOW + 300, l: r.objs.map(x => x.looted ? 1 : 0) }); return; }
  if (!INV && !r.camp && r.tb && r.tb !== P.tribe && TRB.get(r.tb)) { const t = TRB.get(r.tb), why = canInvade(t); if (why) { toast(why); sfx('cancel', .3); return; }
    startInvasion(t).then(() => { if (INV && INV.T.id === t.id && INTR === r) { r.enemy = true; lootObj(o); } }); return; }
  if (!r.enemy || !INV) { toast(r.camp ? '전쟁 중인 부족의 천막만 털 수 있어요' : '남의 물건이에요. 침략 중일 때만 뒤질 수 있어요'); return; }
  o.looted = 1; INV.rooms[r.key] = r.objs.map(x => x.looted ? 1 : 0); o.shake = NOW + .3; sfx('impact', .4, 1.3);
  const share = r.f === 'store' ? .06 : .025, got = []; const pool = INV.st.r, take = INV.taken;
  for (const [k, n] of SRES) { const left = Math.floor(pool[k] * .35) - (take[k] || 0); if (left <= 0) continue; const v = Math.floor(pool[k] * share * rnd(.6, 1.4)); const vv = Math.min(left, v); if (vv <= 0) continue; take[k] = (take[k] || 0) + vv; got.push(`${n} ${vv.toLocaleString()}`); }
  const bonus = Math.round((20 + INV.lv * 3) * rnd(.5, 1.5)); INV.bonus += bonus; got.push(`비상금 ${bonus}G`);
  const ox = (o.tx + o.w / 2) * TS, oy = o.ty * TS; num(ox, oy - 6, got[0] || '빈 서랍', '#ffd66b', true); fx('circle', ox, oy + 8, { scale: 1 }); log('털었다: ' + got.join(', '), 'k');
  coins.push(...Array.from({ length: 5 }, () => ({ x: ox, y: oy + 6, vx: rnd(-50, 50), vy: rnd(-90, -50), z: 0, t: 0 }))); }

const terrAt = (tx, ty) => TERR.get(K2(Math.floor(tx / 4), Math.floor(ty / 4))) || null;
function parsePB(v) { v = v || {}; v.n = '모험가'; const list = [];
  for (const e of Array.isArray(v.l) ? v.l.slice(0, MAXB) : []) { if (!Array.isArray(e) || typeof e[0] !== 'string' || !Object.prototype.hasOwnProperty.call(OB, e[0]) || !bdef(e[0])) continue; const b = mkBuild(e[0], clamp(e[1] | 0, -30000, 30000), clamp(e[2] | 0, -30000, 30000)); b.mine = false; const dc = parseDec(e[3]); if (dc) b.dec = dc; if (e[0] === 'fire1' && +e[4] > 0) b.fu = Math.min(+e[4] * 60000, Date.now() + FUEL_MAX); b.born = bornOf(e[5], b.tx, b.ty); b.wc = Math.max(0, +e[6] || 0); if (+e[7] > 0) b.dz = Math.floor(+e[7]); if (!expired(b)) list.push(b); }
  return { n: String(v.n || '모험가').slice(0, 12), tb: String(v.tb || '').slice(0, 24), c: Math.max(0, Math.min(1e6, v.c | 0)), list }; }
function parseDec(a) { if (!Array.isArray(a)) return null; const out = []; for (const e of a.slice(0, 60)) if (Array.isArray(e) && typeof e[0] === 'string' && /^i_/.test(e[0]) && OB[e[0]]) out.push([e[0], clamp(e[1] | 0, 1, 20), clamp(e[2] | 0, 1, 14)]); return out; }
function parseTribe(id, v) { v = v || {}; return { id, name: String(v.name || '이름없는 부족').slice(0, 16), col: clamp(v.col | 0, 0, NBAN - 1), leader: String(v.leader || '').slice(0, 16), lname: '', cx: +v.cx || 0, cy: +v.cy || 0, t: +v.t || 0, spec: SPECS[v.spec] ? v.spec : '', vt: VT[v.vt] ? v.vt : '', lost: typeof v.lost === 'string' ? v.lost.slice(0, 24) : '', lostAt: +v.lostAt || 0 }; }
// 전쟁에서 진 부족의 땅은 이긴 부족 것
const terrOwner = tb => { const t = tb && TRB.get(tb); return t && t.lost && TRB.has(t.lost) && Date.now() - (t.lostAt || 0) < 2 * DAY_MS ? t.lost : tb; }; // 빼앗은 땅 표시는 이틀까지만
async function saveTribeDoc(t) { if (!DB) return; try { await DB.doc('ptribes/' + t.id).set({ name: t.name, col: t.col, leader: t.leader, lname: t.lname, cx: t.cx, cy: t.cy, t: t.t, spec: t.spec || '', vt: t.vt || '' }); } catch (e) {} }
let pbTimer = 0, pbBusy = false, pbDirty = false;
function savePB() { pbDirty = true; if (!DB) return; clearTimeout(pbTimer); pbTimer = setTimeout(flushPB, 1200); }
async function flushPB() { if (!DB || pbBusy || !pbDirty || !started) return; pbBusy = true; pbDirty = false;
  try { await DB.doc('pb/' + MYID).set({ n: '', tb: P.tribe || '', l: P.builds.map(b => [b.k, b.tx, b.ty, b.dec || 0, b.fu ? Math.ceil(b.fu / 60000) : 0, bornMin(b), b.wc || 0, ...(b.dz ? [b.dz] : [])]), c: P.clr, t: Date.now() }); } catch (e) {} pbBusy = false; if (pbDirty) savePB(); }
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
const SRES = [['g', '골드', 'i/GoldCoin'], ['w', '나무', 'icon/Branch'], ['s', '돌', 'icon/Rock'], ...ORES.map(o => [o[0], o[1], 'icon/' + o[2]])];
let STORE = null, storeUnsub = null, storeFor = undefined, storeBusy = Promise.resolve();
function parseStore(v) { v = v || {}; const r = {}; for (const [k] of SRES) r[k] = Math.max(0, Math.floor(+v[k] || 0)); return { r, shield: +v.shield || 0, log: Array.isArray(v.log) ? v.log.slice(-12).filter(e => e && typeof e.m === 'string').map(e => ({ t: +e.t || 0, m: String(e.m).slice(0, 80), raid: !!e.raid })) : [] }; }
const storeBody = st => ({ ...st.r, shield: st.shield, log: st.log.slice(-12) });
function subStore() { if (storeFor === P.tribe) return; storeFor = P.tribe; if (storeUnsub) { storeUnsub(); storeUnsub = null; } STORE = null; if (!P.tribe) return;
  if (!DB) { STORE = parseStore(P.lstore && P.lstore[P.tribe]); return; }
  storeUnsub = DB.doc('pstore/' + P.tribe).onSnapshot(sn => { STORE = parseStore(sn.exists ? sn.data() : {});
    for (const e of STORE.log) if (e.raid && e.t > (P.seenRaid || 0)) { P.seenRaid = e.t; banner('우리 마을이 약탈당했다!', e.m); sfx('alert', .6); log(e.m, 'k'); save(); }
    if (!$('storew').classList.contains('hidden')) openStore(); }, () => {}); }
function writeStore(id, st) { if (!DB) { P.lstore = P.lstore || {}; P.lstore[id] = storeBody(st); save(); return Promise.resolve(); } storeBusy = storeBusy.then(() => DB.doc('pstore/' + id).set(storeBody(st))).catch(() => {}); return storeBusy; }
function moveRes(k, n, into) { if (!STORE || !P.tribe) return; const have = k === 'g' ? P.gold : P.res[k] || 0; n = Math.min(n, into ? have : STORE.r[k]); if (n <= 0) { toast(into ? '넣을 게 없어요' : '창고에 없어요'); return; }
  if (into) { if (k === 'g') P.gold -= n; else P.res[k] -= n; STORE.r[k] += n; } else { if (k === 'g') P.gold += n; else P.res[k] += n; STORE.r[k] -= n; }
  STORE.log.push({ t: Date.now(), m: `부족원: ${SRES.find(r => r[0] === k)[1]} ${n} ${into ? '넣음' : '꺼냄'}` }); sfx('coin', .35); writeStore(P.tribe, STORE); save(); openStore(); }
function openStore() { subStore(); const box = $('storel'); box.textContent = '';
  if (!P.tribe || !STORE) { $('storeg').textContent = '부족 창고를 불러오는 중… (부족이 있어야 쓸 수 있어요)'; $('storew').classList.remove('hidden'); return; }
  $('storeg').textContent = `${tribeName()} 공동 창고 · 부족원 누구나 넣고 꺼낼 수 있어요 · ${STORE.shield > Date.now() ? `약탈 보호막 ${Math.ceil((STORE.shield - Date.now()) / 60000)}분 남음` : '지금 약탈당할 수 있어요!'}`;
  for (const [k, n, ic] of SRES) { const row = document.createElement('div'); row.className = 'row'; row.append(icoImg(`assets/${ic}.png`, 'rico')); const t = document.createElement('div'); t.textContent = `${n} · 창고 ${STORE.r[k].toLocaleString()}`; const sm = document.createElement('small'); sm.textContent = `내 가방 ${(k === 'g' ? P.gold : P.res[k] || 0).toLocaleString()}`; t.appendChild(sm); row.appendChild(t);
    const step = k === 'g' ? 1000 : 10; for (const [lb, nn, into] of [[`넣기 ${step}`, step, true], ['전부 넣기', 1e12, true], [`꺼내기 ${step}`, step, false]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = lb; b.addEventListener('click', () => moveRes(k, nn, into)); row.appendChild(b); } box.appendChild(row); }
  const h = document.createElement('b'); h.className = 'sub'; h.textContent = '창고 기록'; box.appendChild(h);
  for (const e of [...STORE.log].reverse().slice(0, 10)) { const d = document.createElement('div'); d.className = 'logline' + (e.raid ? ' raid' : ''); d.textContent = `${new Date(e.t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} ${e.m}`; box.appendChild(d); }
  $('storew').classList.remove('hidden'); }
let INV = null;
function canInvade(t) { if (!DB) return '공유 저장소에 연결되어야 침략할 수 있어요'; if (t.id === P.tribe) return '우리 부족이에요'; if (INV) return '이미 침략 중이에요';
  if (!INTR && !nearTribe(t, 40)) return `${t.name}의 건물이나 깃발 가까이(40칸 안)로 가야 시작할 수 있어요`; return ''; }
/* 상대 부족 가까이 있나: 땅 칸이 아니라 그 부족 중심·건물과의 거리로 봐요 (영토가 작거나 건물이 영토 밖에 있어도 OK) */
function nearTribe(t, r) { const px = P.x / TS, py = P.y / TS; if (Math.hypot(px - t.cx, py - t.cy) < TER(t.id) + r) return true;
  for (const [, w] of WB) if (w.tb === t.id) for (const b of w.list) if (Math.hypot(px - (b.tx + b.w / 2), py - (b.ty + b.h)) < r) return true; return false; }
async function startInvasion(t) { const why = canInvade(t); if (why) { toast(why); sfx('cancel', .3); return; }
  if (window.__NET && window.__NET.warq && !(await window.__NET.warq(t.id))) { toast(`${t.name}의 부족원이 아무도 접속해 있지 않아요 · 누가 들어와 있을 때만 전쟁을 걸 수 있어요`); sfx('cancel', .3); return; }
  { const why2 = canInvade(t); if (why2) { toast(why2); return; } }
  let st; try { const sn = await DB.doc('pstore/' + t.id).get(); st = parseStore(sn.exists ? sn.data() : {}); } catch (e) { toast('상대 창고를 읽지 못했어요'); return; }
  if (st.shield > Date.now()) { toast(`${t.name}은(는) 약탈 보호막 중 (${Math.ceil((st.shield - Date.now()) / 60000)}분)`); return; }
  const lv = tribeLv(t.id), n = Math.min(24, 6 + lv * 3), dl = Math.max(5, Math.round(P.lv * (.75 + lv * .07))), list = [];
  const core = [...(WB.values())].flatMap(w => w.tb === t.id ? w.list : []).find(b => (bdef(b.k) || {}).f === 'store') || { tx: t.cx, ty: t.cy, w: 1, h: 1 };
  const cx = (core.tx + core.w / 2) * TS, cy = (core.ty + core.h) * TS + 10, types = ['Knight', 'Samurai', 'NinjaGray', 'RedGladiator', 'Monk', 'Eskimo'];
  for (let i = 0; i < n; i++) { let x = cx, y = cy; for (let k = 0; k < 14; k++) { const a = rnd(0, 6.28), r = rnd(10, 60); x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r * .7; if (!blocked(x, y) && !blocked(x, y - 6)) break; }
    const m = spawnMob({ type: types[i % types.length], x, y, lv: dl, mob: null, respawn: 9e9, raider: true }); m.name = `${t.name} 수비대`; m.aggro = true; list.push(m); }
  INV = { T: t, st, lv: dl, mobs: list, until: NOW + 240, start: NOW, cx, cy, taken: {}, bonus: 0, rooms: {} }; P.st.inv++;
  if (INTR) INTR.enemy = true; INV.razed = 0; warAnnounce(tribeName(), t.name, true, false); if (window.__NET && window.__NET.war) window.__NET.war(t.id); sfx('alert', .7); shake(4); log(`${t.name} 침략 시작!`, 'k'); }
async function updInvasion() { if (!INV) return; const alive = INV.mobs.filter(m => !m.dead && mobs.includes(m));
  if (!INV.cleared && !alive.length) { INV.cleared = 1; const g = 150 + INV.lv * 20; INV.bonus += g; banner('수비대 전멸!', `+${g}G 전리품 · 이제 집에 들어가 마음껏 털고 빠져나가세요`); sfx('bonus', .5); }
  const outside = !INTR && !nearTribe(INV.T, 45); /* 상대 부족에서 충분히 멀어지면 끝 */
  if (P.dead) { for (const m of alive) { mobs.splice(mobs.indexOf(m), 1); } banner('침략 실패…', '붙잡혀서 훔친 걸 전부 빼앗겼습니다'); sfx('cancel', .5); INV = null; return; }
  const any = Object.values(INV.taken).some(v => v > 0) || INV.bonus > 0;
  if (!(outside && any && NOW > INV.start + 3) && NOW <= INV.until) return;
  if (INTR) exitBuilding(); for (const m of alive) { fx('smoke', m.x, m.y - 6, { add: false }); mobs.splice(mobs.indexOf(m), 1); }
  const inv = INV; INV = null; const t = inv.T;
  let st = inv.st; try { const sn = await DB.doc('pstore/' + t.id).get(); st = parseStore(sn.exists ? sn.data() : {}); } catch (e) {}
  const got = []; for (const [k, n] of SRES) { const v = Math.min(st.r[k], inv.taken[k] || 0); if (v <= 0) continue; st.r[k] -= v; if (k === 'g') P.gold += v; else P.res[k] = (P.res[k] || 0) + v; got.push(`${n} ${v.toLocaleString()}`); }
  P.gold += inv.bonus; if (inv.bonus) got.push(`비상금·전리품 ${inv.bonus}G`); if (inv.razed) got.push(`건물 ${inv.razed}채 박살`);
  if (!got.length) { banner('침략 종료', '아무것도 못 털었어요…'); return; }
  P.st.loot = (P.st.loot || 0) + 1; st.shield = Date.now() + 4 * 60000; st.log.push({ t: Date.now(), m: `${tribeName()}에게 약탈당함: ${got.join(', ')}`, raid: true });
  writeStore(t.id, st); gainExp(Math.round(need(P.lv) * .15)); banner('약탈 성공! 무사히 탈출', got.join(' · ')); sfx('bonus', .7); shake(4); fx('pillar', P.x, P.y - 18, { add: false }); log(`${t.name} 약탈: ${got.join(', ')}`, 'sys'); save(); }
function adoptMine(v) { const pb = parsePB(v); if (!pb.list.length) return; P.clr = Math.max(P.clr, pb.c); P.builds = pb.list.map(b => { b.mine = true; if (b.k === 'fire1' && b.fu == null) b.fu = Date.now() + 3 * FUEL_PER; return b; }); if (!P.tribe && pb.tb) P.tribe = pb.tb; rebuildSets(); setHome(); save(); }
function foundTribe(cx, cy, quiet) { window.__logA && window.__logA('tribe', `부족 세움 (${cx},${cy})`); const t = { id: 't' + MYID, name: TNAMES[Math.floor(Math.random() * TNAMES.length)] + ' 부족', col: P.col, leader: MYID, lname: '', cx, cy, t: Date.now(), vt: VT[P.vt] ? P.vt : '', spec: VT[P.vt] ? VT[P.vt].sp : '' };
  TRB.set(t.id, t); P.tribe = t.id; P.tribeInfo = t; saveTribeDoc(t); savePB();
  if (!quiet) { banner('부족 창설!', `${t.name}이(가) 이 땅에 터를 잡았습니다`); sfx('bonus', .55); log(`${t.name} 창설! 영토 경계 밖 몬스터를 처치할수록 땅이 넓어집니다`, 'sys'); } }
function joinTribe(t) { if (P.tribe === t.id) return; if (tribeMembers(t.id).length >= 6) { toast('이 부족은 꽉 찼어요 (6명). 한쪽으로 너무 몰리지 않게 다른 부족이나 혼자 해 봐요'); sfx('cancel', .3); return; } P.tribe = t.id; P.clr = 0; P.tribeInfo = null; rebuildSets(); savePB(); save(); banner('부족 가입!', `이제 ${t.name}의 일원입니다`); sfx('accept', .5); openTribes(); }
function goIndependent() { P.clr = 0; if (!P.builds.length) { P.tribe = null; P.tribeInfo = null; rebuildSets(); savePB(); save(); toast('부족을 나왔습니다. 빈 땅에 첫 건물을 지으면 새 부족이 생겨요'); openTribes(); return; }
  const b = P.builds[0]; foundTribe(b.tx, b.ty + b.h - 1); rebuildSets(); save(); openTribes(); }
function afford(b) { if (b.o) for (const k in b.o) if ((P.res[k] || 0) < b.o[k]) return false; return P.res.w >= b.w && P.res.s >= b.s && P.gold >= (b.g || 0); }
function payCost(b) { P.res.w -= b.w; P.res.s -= b.s; P.gold -= b.g || 0; if (b.o) for (const k in b.o) P.res[k] -= b.o[k]; }
function missTxt(b) { const a = []; if (P.res.w < b.w) a.push(`나무 ${b.w - P.res.w}`); if (P.res.s < b.s) a.push(`돌 ${b.s - P.res.s}`); if (P.gold < (b.g || 0)) a.push(`${b.g - P.gold}G`); if (b.o) for (const k in b.o) if ((P.res[k] || 0) < b.o[k]) a.push(`${ORN[k]} ${b.o[k] - (P.res[k] || 0)}`); return a.join(' · '); }
const kitN = k => P.kit[k] | 0;
function craftB(b) { if (vtLock(b)) { toast(`${VT[b.vt].n}만 지을 수 있어요`); sfx('cancel', .3); return; } if (!afford(b)) { toast(`재료가 모자라요: ${missTxt(b)}`); sfx('cancel', .3); return; } payCost(b); P.kit[b.k] = kitN(b.k) + 1; sfx('impact', .35, 1.4); toast(`${b.n} 완성! 보관함 ${P.kit[b.k]}개 — 「배치」로 놓으세요`); save(); openBuild(); }
function costTxt(b) { const a = []; if (b.w) a.push(`나무 ${b.w}`); if (b.s) a.push(`돌 ${b.s}`); if (b.o) for (const k in b.o) a.push(`${ORN[k]} ${b.o[k]}`); if (b.g) a.push(`${b.g}G`); return a.join(' · ') || '공짜'; }
let forceGhost = null;
function ghostPos() { if (forceGhost) return forceGhost; const d = OB[placing.k], w = d[3], h = d[4]; let fx_, fy_;
  if (mouse.t > NOW - 3 && !matchMedia('(pointer:coarse)').matches) { fx_ = Math.floor(mouse.x / TS); fy_ = Math.floor(mouse.y / TS); }
  else { const ptx = Math.floor(P.x / TS), pty = Math.floor(P.y / TS); // 플레이어 바로 옆(바라보는 쪽)
    if (P.dir === 3) return [Math.floor((P.x + 6) / TS) + 1, pty - h + 1]; if (P.dir === 2) return [Math.floor((P.x - 6) / TS) - w, pty - h + 1];
    if (P.dir === 1) return [ptx - Math.floor(w / 2), pty - h]; return [ptx - Math.floor(w / 2), pty + 1]; }
  return [fx_ - Math.floor(w / 2), fy_ - h + 1]; }
function canPlace(k, tx, ty) { if (/^i_/.test(k)) return canPlaceF(k, tx, ty); const d = OB[k], w = d[3], h = d[4], fr = d[5];
  if (Math.hypot((tx + w / 2) * TS - P.x, (ty + h) * TS - P.y) > (isPaint(k) ? 240 : 140)) return '너무 멀어요';
  if (Math.hypot(tx + w / 2 - VX, ty + h - VY) < 12) return '마을 광장엔 못 지어요';
  if (P.builds.length >= MAXB) return `건물은 ${MAXB}개까지`;
  const lvNeed = (bdef(k) || {}).lv || 0; if (lvNeed > myLv()) return `부족이 ${TLV[lvNeed][1]} 단계가 되면 지을 수 있어요`;
  const ccx = Math.floor(tx + w / 2), ccy = ty + h - 1, own = terrAt(ccx, ccy);
  if (campNear(ccx, ccy, 20)) return '떠돌이 부족 땅이에요';
  if (own && own !== P.tribe) return `${(TRB.get(own) || {}).name || '다른 부족'} 땅이에요`;
  const free3 = (P.flagCarry && !isWallB(k) && !isFlat(k)) || (homeLost() && myT().leader === MYID) || isleAt(ccx, ccy); // 외딴섬은 부족 영토와 상관없이 지을 수 있어요 · 이사 중이거나 땅을 잃었으면 빈 땅 어디든
  if (!isFlagB(k) && !free3) { const mt = myT(); if (mt && tribeBuilds(P.tribe) > 0 && Math.hypot(ccx - mt.cx, ccy - mt.cy) > TER(P.tribe)) return `영토 밖이에요 (반경 ${TER(P.tribe)}m) — 경계 밖 몬스터를 처치하면 땅이 넓어져요`; }
  if (P.tribe && !own && tribeBuilds(P.tribe) > 0 && !isFlagB(k) && !free3) return '우리 부족 땅 밖이에요 (경계 밖 몬스터를 처치하면 땅이 넓어져요)';
  if (!own && Math.hypot(ccx - VX, ccy - VY) < 24) return '환장리와 너무 가까워요. 조금 더 나가서 터를 잡으세요';
  const pty = Math.floor(P.y / TS);
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) { const c = tAt(x, y), i = li(x, y); if (c.wm[i] || c.solid[i] || c.occ[i] || BO.has(K2(x, y))) return '자리가 막혀 있어요';
    if (y >= ty + h - fr && x >= Math.floor((P.x - 5) / TS) && x <= Math.floor((P.x + 5) / TS) && y >= Math.floor((P.y - 5) / TS) && y <= pty) return '내 발밑이에요'; }
  if (!isWallB(k) && !isFlat(k)) { for (let x = tx; x < tx + w; x++) { const wk = WALLS.get(K2(x, ty + h)); if (wk) return '담장에 너무 붙었어요'; } }
  if (isWallB(k)) { for (const yy of [ty - 1]) if (BO.has(K2(tx, yy)) && !WALLS.has(K2(tx, yy))) return '담장 위쪽에 건물이 있어요'; const c2 = tAt(tx, ty - 1), i2 = li(tx, ty - 1); if (c2.occ[i2]) return '나무·바위에 걸려요'; }
  for (const n of NPCS) if (n.x >= tx * TS && n.x < (tx + w) * TS && n.y >= ty * TS && n.y < (ty + h) * TS) return 'NPC 자리예요';
  return ''; }
function startPlace(b) { if (vtLock(b) && !kitN(b.k)) { toast(`${VT[b.vt].n}만 지을 수 있어요`); sfx('cancel', .3); return; } if (b.furn) { if (!afford(b)) { toast(`재료가 모자라요: ${missTxt(b)}`); sfx('cancel', .3); return; } placing = { b, k: b.k }; $('buildw').classList.add('hidden'); toast(`${b.n} 놓을 곳을 고르세요 (클릭·F)`); sfx('move', .3); return; } if (!kitN(b.k) && !(isPaint(b.k) && afford(b))) { toast('먼저 「만들기」로 재료를 써서 만들어 두세요'); sfx('cancel', .3); return; } placing = { b, k: bkey(b) }; $('buildw').classList.add('hidden'); toast(`${b.n} 놓을 곳을 고르세요`); sfx('move', .3); }
let painting = false, paintLast = '', rebuildT = 0;
function rebuildSoon() { clearTimeout(rebuildT); rebuildT = setTimeout(() => { rebuildSets(); savePB(); save(); }, 180); }
function confirmPlace(quiet) { if (!placing) return; const b = placing.b; const [tx, ty] = ghostPos(), why = canPlace(placing.k, tx, ty); if (quiet && why) return;
  if (b.furn) { if (why) { toast(why); sfx('cancel', .3); return; } if (!afford(b)) { toast(`재료가 모자라요: ${missTxt(b)}`); placing = null; return; } payCost(b); if (!placeFurn(b, tx, ty)) { P.res.w += b.w; P.res.s += b.s; placing = null; return; } if (!afford(b)) placing = null; return; }
  if (why) { toast(why); sfx('cancel', .3); return; } if (kitN(b.k)) P.kit[b.k]--; else if (isPaint(b.k) && afford(b)) payCost(b); else { toast('보관함에 남은 게 없어요'); placing = null; return; }
  const nb = mkBuild(placing.k, tx, ty); if (nb.k === 'fire1') nb.fu = Date.now() + FUEL_PER; P.builds.push(nb); P.st.built++; if (window.__logA) window.__logA('build', `${(bdef(nb.k) || {}).n || nb.k} (${nb.tx},${nb.ty})`); P.st['b_' + nb.k] = (P.st['b_' + nb.k] || 0) + 1; if (PRODF[b.f]) P.prod[pkey(nb)] = Date.now();
  const founded = !P.tribe || (homeLost() && myT().leader === MYID && baseB(nb)); if (founded) { if (homeLost()) { P.builds = [nb]; P.homeK = ''; P.home = null; } P.clr = 0; P.flagDone = 0; P.flagCarry = 0; P.builds = P.builds.filter(x => !isFlagB(x.k)); } /* 예전 깃발은 버려요 */ if (founded) foundTribe(Math.floor(tx + nb.w / 2), ty + nb.h - 1);
  if (quiet && !founded) { markBuild(nb, true); if (isWallB(nb.k)) { WALLS.set(K2(tx, ty), nb.k); WOWN.set(K2(tx, ty), myWallOwner()); } P.st.built--; rebuildSoon(); sfx('move', .12, 1.6); if (!kitN(b.k) && !(isPaint(b.k) && afford(b))) { placing = null; painting = false; toast('재료가 떨어졌어요'); } return; }
  rebuildSets(); savePB();
  fx('smoke', (tx + nb.w / 2) * TS, (ty + nb.h) * TS - 8, { scale: 1 + nb.w * .3, add: false }); sfx('impact', .4, 1.2); shake(1);
  if (!P.home && baseB(nb)) { setHome(); if (!founded) banner('기지 건설!', `${bName(nb)} — 이제 여기서 부활해요`); }
  if (b.f === 'home') questEvent('build');
  log(`${b.n} 건설 완료${isFlagB(nb.k) ? '' : ` · ${rotTxt({ born: Date.now() })} 뒤 썩어 없어져요${rotStart(Date.now()) > Date.now() ? ' (주말에 지어서 월요일부터 세요)' : ''}`}`, 'sys'); save(); if (!kitN(b.k) && !(isPaint(b.k) && afford(b))) placing = null; }
function tribeName() { return myT() ? myT().name : '우리 부족'; }
/* 기지 기준: 처음 세운 건물(바닥·성벽 빼고). 그게 없어지면 그다음으로 오래된 건물. 다 철거하고 다른 곳에 새로 지으면 거기가 기지(부활 자리·부족 중심) */
const baseB = b => b && !isFlat(b.k) && !isWallB(b.k) && !isFlagB(b.k) && !(bdef(b.k) || {}).furn;
function setHome() { let t = P.homeK && P.builds.find(b => b.tx + ',' + b.ty === P.homeK && baseB(b)); if (!t) { t = P.builds.find(baseB) || null; P.homeK = t ? t.tx + ',' + t.ty : ''; }
  P.home = t ? { x: (t.tx + t.w / 2) * TS, y: (t.ty + t.h) * TS + 10, b: t } : null;
  const tr = myT(); if (t && tr && tr.leader === MYID && !myFlag() && !P.flagCarry) { const cx = t.tx + Math.floor(t.w / 2), cy = t.ty + t.h - 1; if (tr.cx !== cx || tr.cy !== cy) { tr.cx = cx; tr.cy = cy; saveTribeDoc(tr); setTimeout(rebuildSets, 0); } } }
// X: 가까운 내 건물 철거 (확인 한 번)
function askDemolish() { let best = null, bd = 34; for (const b of P.builds) { if (isFlagB(b.k)) continue; const d = Math.hypot((b.tx + b.w / 2) * TS - P.x, (b.ty + b.h) * TS - P.y); if (d < bd) { bd = d; best = b; } }
  { const fl = myFlag(), fd = fl ? Math.hypot((fl.tx + .5) * TS - P.x, (fl.ty + 2) * TS - P.y) : 1e9; if (fl && fd < 40 && (!best || fd < bd)) { const f = fl; showDlg({ x: P.x, y: P.y, free: true }, '부족 깃발', IMG['f_' + (JOBS[P.job] || JOBS.none).ch], '깃발을 뽑아서 다른 곳에 꽂으면 부족이 그리로 옮겨가요.\n새 자리에 건물을 하나 먼저 지어야 꽂을 수 있어요 · 전쟁 중엔 못 뽑아요', [['🚩 깃발 뽑기', () => { closeDlg(); pickFlag(f); }], ['그만두기', closeDlg]]); return; } }
  if (!best) { toast('가까이(2칸 안)에 내 건물이 없어요'); sfx('cancel', .3); return; }
  showDlg({ x: P.x, y: P.y, free: true }, '철거', IMG['f_' + (JOBS[P.job] || JOBS.none).ch], `${bName(best)}을(를) 뜯을까요? (${rotTxt(best)} 뒤 무너져요)\n${rotStage(best) ? '이미 삭아서 재료 절반만 돌려받아요.' : '뜯은 건물은 보관함에 들어가서 다시 지을 수 있어요.'}`, [['🔨 철거', () => { closeDlg(); demolish(); $('buildw').classList.add('hidden'); }], ['그만두기', closeDlg]]); }
function demolish() { let best = null, bd = 34; for (const b of P.builds) { if (isFlagB(b.k)) continue; const d = Math.hypot((b.tx + b.w / 2) * TS - P.x, (b.ty + b.h) * TS - P.y); if (d < bd) { bd = d; best = b; } }
  if (!best) { toast('가까이 있는 내 건물이 없습니다'); sfx('cancel', .3); return; } const bd2 = bdef(best.k) || { w: 0, s: 0 };
  P.builds.splice(P.builds.indexOf(best), 1); rebuildSets(); savePB(); const old = rotStage(best) > 0; if (bd2.k && (old || isPaint(bd2.k))) { const r = old ? .5 : 1; P.res.w += Math.floor((bd2.w || 0) * r); P.res.s += Math.floor((bd2.s || 0) * r); if (old) for (const k in bd2.o || {}) P.res[k] = (P.res[k] || 0) + Math.floor(bd2.o[k] * r); } else if (bd2.k) P.kit[bd2.k] = kitN(bd2.k) + 1;
  fx('smoke', (best.tx + best.w / 2) * TS, (best.ty + best.h) * TS - 8, { scale: 1.5, add: false }); sfx('impact', .4, .7); toast(old ? `${bd2.n || '건물'} 뜯고 쓸 만한 재료만 건졌어요` : `${bd2.n || '건물'} 뜯어서 보관함에 넣었어요 (다시 배치 가능)`);
  setHome(); if (!P.home && P.builds.length === 0) toast('건물이 하나도 없어요 · 다음에 처음 짓는 건물이 새 기지가 돼요'); save(); openBuild(); }
const PRODF = { herb: [25, 24, '약초'], mine: [45, 30, '광석'], lumber: [15, 60, '나무'], quarry: [18, 60, '돌'] }; // 초당 1개, 최대 저장
function prodReady(b) { const f = (bdef(b.k) || {}).f, d = PRODF[f]; if (!d) return 0; const k = pkey(b); if (!P.prod[k]) P.prod[k] = Date.now(); return Math.min(d[1], Math.floor((Date.now() - P.prod[k]) / 1000 / d[0])); }
function collectProd(b) { const f = (bdef(b.k) || {}).f, d = PRODF[f], n = prodReady(b), cx = (b.tx + b.w / 2) * TS, cy = (b.ty + 1) * TS;
  if (n <= 0) { toast(`아직 쌓인 ${d[2]}이(가) 없어요 (${d[0]}초마다 1개)`); return; } P.prod[pkey(b)] = Date.now() - ((Date.now() - P.prod[pkey(b)]) % (d[0] * 1000)) * (n < d[1]);
  if (f === 'herb') { P.bag.herb += n; num(cx, cy, `약초 +${n}`, '#9fe08a', true); sfx('heal', .35, 1.3); save(); return; }
  if (f === 'mine') { oreDrop(cx, cy + 30, n, .02, P.x, P.y + 10); burst('rock', P.x, P.y - 10, 6); } else { const r = f === 'lumber' ? 'w' : 's'; P.res[r] += n; num(cx, cy, `+${d[2]} ${n}`, '#ffe08a', true); }
  sfx('impact', .4, 1.1); shake(1); save(); }
function eat() { if (P.hun >= 98) { toast('배불러요'); return; } const k = ['ration', 'meal', 'meat', 'cfish', 'milk', 'grain', 'herb', 'rawmeat', 'fish'].find(k => bag(k) > 0); if (!k) { toast('먹을 게 없어요 · 밭 수확, 사냥(날고기 → 모닥불), 가방(I)을 확인하세요'); sfx('cancel', .3); return; } consume(k); }
// 물약은 양조간 솥에서만 만들어요 (몬스터·상자·상점·보상에서는 안 나와요)
const POTS = [['hp', '체력 물약', { herb: 3 }], ['mp', '마나 물약', { herb: 2, water: 1 }]];
const BREW = [['btea', { grain: 2, water: 1 }, 2], ['htea', { herb: 2, water: 1 }, 1], ['sikhye', { grain: 1, milk: 1, water: 1 }, 2]];
function kitchenMenu() { openStn('cook', '', { n: '부엌 화덕' }); }
function openBrew() { openStn('brew'); }
function drink() { if (P.thr >= 98) { toast('목마르지 않아요'); return; } const k = ['btea', 'sikhye', 'water', 'htea', 'milk', 'rwater'].find(k => bag(k) > 0); if (!k) { toast('물이 없어요. 물가나 우물에서 F로 떠 오세요'); sfx('cancel', .3); return; } consume(k); }
const WCAP = 10;
function pickHerb([c, i, x, y]) { if (c.dec[i] === SHERB) { c.dec[i] = -1; c.cv = null; CUT.set('d' + x + ',' + y, Date.now()); bagAdd('sherb', 1); burst('grass', (x + .5) * TS, (y + .7) * TS, 4, { up0: 30, up1: 80 }); fx('mspark', (x + .5) * TS, (y + .5) * TS, { scale: .7 }); num((x + .5) * TS, y * TS, '섬 약초 +1', '#7dffb0', true); sfx('bonus', .3, 1.4); save(); return; } c.dec[i] = -1; c.cv = null; CUT.set('d' + x + ',' + y, Date.now()); const n = 1 + (Math.random() < .25 ? 1 : 0) + (bag('g_sickle') ? 1 : 0); bagAdd('herb', n); burst('grass', (x + .5) * TS, (y + .7) * TS, 3, { up0: 30, up1: 70 }); P.st.herb = (P.st.herb || 0) + n; sfx('move', .35, 1.7); fx('circle', (x + .5) * TS, (y + .5) * TS, { scale: .5 }); num((x + .5) * TS, y * TS, `약초 +${n}`, '#9fe08a'); save(); }
function fetchWater(src) { const n = WCAP - bag('water') - bag('rwater'); if (n <= 0) { toast(`물통이 가득 찼어요 (${WCAP})`); return; } const wk = 'water'; P.st.boil = (P.st.boil || 0) + 1; bagAdd(wk, n); if (wk === 'rwater') { toast(`${src}에서 강물을 떴어요 · 모닥불에 끓이면 깨끗한 물 (그냥 마시면 배탈 조심)`); hint('rwater'); fx('water', P.x, P.y - 6, { scale: .5 }); sfx('magic', .3, 1.6); num(P.x, P.y - 24, `강물 +${n}`, '#7ac8ff'); save(); return; } fx('water', P.x, P.y - 6, { scale: .5 }); sfx('magic', .3, 1.6); num(P.x, P.y - 24, `물 +${n}`, '#7ac8ff'); toast(`${src}에서 물을 떴어요 · 물 ${WCAP}`); save(); }
function cook(src) { const f = src === '모닥불' ? P.builds.find(b => b.k === 'fire1' && Math.hypot((b.tx + 1) * TS - P.x, (b.ty + 1.5) * TS - P.y) < 50) : null; openStn('cook', f ? 'f' + pkey(f) : 'fire', { free: src === '모닥불', n: src === '모닥불' ? '모닥불 요리' : src }); }
function useBuild(b) { { const f0 = (bdef(b.k) || {}).f; if (f0 === 'stable') { openStable(); return; } if (f0 === 'lumber') { openStn('mill', 'm' + pkey(b), { b }); return; } if (PRODF[f0]) { collectProd(b); return; } if (f0 === 'plot') { farmNear(b); return; } if (f0 === 'well') { fetchWater('우물'); return; } if (f0 === 'smelt') { openCraft('forge'); return; } if (f0 === 'mini') { openCraft('mini'); return; } if (f0 === 'fire') { fireMenu(b); return; } } const f = (bdef(b.k) || {}).f; const cd = 'b_' + f; if (f === 'shop') { openShop(); return; } if (f === 'store') { openStore(); return; } if (f === 'board') { openTribes(); return; }
  if (f === 'bake' && (bag('grain') >= 2 || bag('rawmeat'))) { cook('화덕'); return; }
  if (f === 'bake') { if (NOW < (P.cds[cd] || 0)) { toast(`빵이 아직 덜 구워졌어요 (${Math.ceil(P.cds[cd] - NOW)}초)`); return; } P.cds[cd] = NOW + 90; P.hp = P.mhp; P.mp = P.mmp; P.buff.bread = NOW + 120; P.cheer = NOW + 1; sfx('heal', .5); toast('갓 구운 빵! 완전 회복 + 2분간 받는 피해 -15%'); return; }
  if (f === 'stall') { if (NOW < (P.cds[cd] || 0)) { toast(`손님이 아직 없어요 (${Math.ceil(P.cds[cd] - NOW)}초)`); return; } P.cds[cd] = NOW + 180; const g = 40 + myLv() * 40 + VILLS.filter(v => v.vg && v.vg.tb === P.tribe).length * 10; P.gold += g; sfx('coin', .5); toast(`장사 수입 +${g}G (주민이 많을수록 많이 벌어요)`); num(P.x, P.y - 24, `+${g}G`, '#ffd66b', true); return; }
  if (f === 'farm') { if (NOW < (P.cds[cd] || 0)) { toast(`밀이 아직 덜 자랐어요 (${Math.ceil(P.cds[cd] - NOW)}초)`); return; } P.cds[cd] = NOW + 120; P.res.w += 2; for (let k = 0; k < 4 + (bag('g_hoe') ? 2 : 0); k++) dropLocal('grain', 1, (b.tx + 1.5) * TS, (b.ty + 2.6) * TS); dropLocal('seed', 2, (b.tx + 1.5) * TS, (b.ty + 2.6) * TS); P.st.farm++; P.cheer = NOW + 1; sfx('bonus', .4); toast('수확! 곡식 4 · 씨앗 2 · 나무 2'); fx('circle', (b.tx + 1.5) * TS, (b.ty + 1.5) * TS, { scale: 1.5 }); return; }
  if (NOW < (P.cds[cd] || 0)) { toast(`아직 쓸 수 없어요 (${Math.ceil(P.cds[cd] - NOW)}초)`); return; }
  if (f === 'bed') { sleepBed(false); P.st.nap++; P.cds[cd] = NOW + 30; layDown(2, (b.tx + 1.5) * TS, (b.ty + 1.5) * TS); later(3.2, () => { P.hp = P.mhp; P.mp = P.mmp; num(P.x, P.y - 22, '완전 회복!', '#7dff8a'); fx('aura', P.x, P.y - 8, { follow: P, loop: .8 }); sfx('heal', .5); }); toast('쿨쿨… zZ'); }
  else if (f === 'meat') { P.st.meat++; P.cds[cd] = NOW + 90; P.buff.meat = NOW + 120; heal(.5); P.cheer = NOW + 1; sfx('heal', .5); toast('고기 뜯는 중! 2분간 공격력 +20%'); fx('flam', (b.tx + 1) * TS, (b.ty + .6) * TS, { scale: .8 }); }
  else if (f === 'rack') { P.cds[cd] = NOW + 90; P.buff.rack = NOW + 120; P.cheer = NOW + 1; sfx('slash2', .5); toast('무기 손질 완료! 2분간 치명타 +15%'); fx('circle', P.x, P.y - 8, { scale: 1.6 }); } }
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
function fuelFire(b, n) { const room = Math.floor((FUEL_MAX - fireLeft(b)) / FUEL_PER); n = Math.min(n, room, Math.floor(P.res.w || 0)); if (room <= 0) { toast('장작이 가득 찼어요 (최대 60분)'); return; } if (n <= 0) { toast('나무가 없어요 · 나무를 베어 오세요'); sfx('cancel', .3); return; }
  const was = fireLit(b); P.res.w -= n; b.fu = Math.max(Date.now(), b.fu || 0) + n * FUEL_PER; savePB(); save(); lightT = 0; sfx('fire', .45); fx('flam', (b.tx + 1) * TS, (b.ty + 1) * TS - 6, { scale: .8 });
  num((b.tx + 1) * TS, (b.ty + 1) * TS - 24, `장작 +${n} · ${Math.ceil(fireLeft(b) / 60000)}분`, '#ffb766'); if (!was) log('모닥불에 불이 붙었어요!', 'sys'); }
function fireMenu(b) { const left = Math.ceil(fireLeft(b) / 60000), lit = fireLit(b);
  showDlg({ x: P.x, y: P.y, free: true }, '모닥불', IMG['f_' + (JOBS[P.job] || JOBS.none).ch], `${lit ? `🔥 ${left}분 더 타요` : '불이 꺼졌어요'} · 나무 ${Math.floor(P.res.w || 0)}개\n장작 1개 = 3분 (최대 60분)\n타는 동안: 회복 5배 · 밤에 환함 · 주변 밭이 빨리 자람 · 몬스터가 덜 와요`,
    [['🪵 장작 1개 넣기', () => { closeDlg(); fuelFire(b, 1); }], ['🪵 장작 5개 넣기', () => { closeDlg(); fuelFire(b, 5); }], ...(lit ? [['🍚 요리하기', () => { closeDlg(); cook('모닥불'); }]] : []), ['그만두기', closeDlg]]); }
const nearFire = () => { if (window.__HEAT && window.__HEAT()) return true; const chk = o => o.key === 'fire1' && fireLit(o) && Math.hypot((o.tx + 1) * TS - P.x, (o.ty + 1.5) * TS - P.y) < 40;
  for (const b of P.builds) { if (chk(b)) return true; if (b.k === 'bigtent' && Math.hypot((b.tx + 4.5) * TS - P.x, (b.ty + 9) * TS - P.y) < 70) return true; }
  const c = tAt(Math.floor(P.x / TS), Math.floor(P.y / TS)); for (const o of c.objs) if (chk(o)) return true; return false; };
// 습격 이벤트
let raidNext = 0, raid = null;
/* 부족 깃발: 족장이면 기지 옆에 하나 자동으로 꽂혀요. 철거는 안 되고, 전쟁 중에 부서지면 그 부족이 져요 (전쟁 뒤 다시 꽂혀요) */
let flagT = 0, warMe = 0;
const myFlag = () => P.builds.find(b => isFlagB(b.k));
function centerToFlag(f) { const t = myT(); if (!f || !t || t.leader !== MYID) return; const cx = f.tx, cy = f.ty + 1; if (t.cx !== cx || t.cy !== cy) { t.cx = cx; t.cy = cy; P.tribeInfo = t; saveTribeDoc(t); setTimeout(rebuildSets, 0); } }
function pickFlag(f) { if (warMe > Date.now() || INV) { toast('전쟁 중에는 깃발을 뽑을 수 없어요'); sfx('cancel', .3); return; } const t = myT(); if (!t || t.leader !== MYID) { toast('깃발은 족장만 옮길 수 있어요'); return; }
  P.builds.splice(P.builds.indexOf(f), 1); P.flagCarry = 1; rebuildSets(); savePB(); save(); sfx('accept', .5); banner('깃발을 뽑았어요!', '원하는 곳에 건물을 하나 짓고, 그 옆에서 X를 누르면 꽂혀요'); }
function plantFlag() { const t = myT(); if (!t) { P.flagCarry = 0; return; } if (!P.builds.some(b => baseB(b) && Math.hypot((b.tx + b.w / 2) * TS - P.x, (b.ty + b.h) * TS - P.y) < 12 * TS)) { toast('깃발은 내가 지은 건물 근처(12칸 안)에만 꽂을 수 있어요 · 이사할 땐 새 자리에 건물을 하나 먼저 지으세요'); sfx('cancel', .4); return; } const k = 'tb' + (t.col | 0), bx = Math.floor(P.x / TS), by = Math.floor(P.y / TS);
  for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const tx = bx + dx, ty = by + dy - 2; if (canPlace(k, tx, ty)) continue;
    const nb = mkBuild(k, tx, ty); P.builds.push(nb); P.flagCarry = 0; P.flagDone = 1; centerToFlag(nb); rebuildSets(); savePB(); save(); fx('smoke', (tx + .5) * TS, (ty + 2) * TS - 6, { add: false }); sfx('bonus', .5); shake(1);
    banner('부족을 옮겼어요!', `${t.name}의 새 중심 · 영토 반경 ${TER(t.id)}m 그대로`); return; }
  toast(`여기엔 깃발을 꽂을 수 없어요 · ${canPlace(k, bx, by - 2) || '빈 땅에서 다시 해 보세요'}`); sfx('cancel', .3); }
function ensureFlag() { if (NOW < flagT) return; flagT = NOW + 6; const t = myT(); if (!t || t.leader !== MYID || INTR || P.dead || INV || P.flagCarry) return; { const f = myFlag(); if (f) { P.flagDone = 1; centerToFlag(f); return; } } if (P.flagDone || !P.home) return;
  const hb = P.home.b, k = 'tb' + (t.col | 0); for (let r = 1; r <= 6; r++) for (const [dx, dy] of [[-r, hb.h - 2], [hb.w + r - 1, hb.h - 2], [-r, hb.h], [hb.w + r - 1, hb.h], [0, hb.h + r - 1], [hb.w - 1, hb.h + r - 1]]) {
    const tx = hb.tx + dx, ty = hb.ty + dy; if (canPlace(k, tx, ty)) continue; const nb = mkBuild(k, tx, ty); P.builds.push(nb); P.flagDone = 1; rebuildSets(); savePB(); save();
    log('🚩 기지 옆에 부족 깃발을 꽂았어요 · 전쟁 때 이 깃발이 부서지면 바로 져요!', 'sys'); return; } }
function updRaid() { ensureFlag(); if (!P.home || P.dead) return; const lit = baseLit(), rk = lit ? 1.15 : .5; if (!raidNext) raidNext = NOW + rnd(100, 170) * rk;
  if (raid) { const alive = raid.mobs.filter(m => !m.dead && mobs.includes(m));
    if (!alive.length) { P.st.raid++; const g = 60 + P.lv * 20; P.gold += g; P.res.w += 8; P.res.s += 5; banner('습격 격퇴!', `기지를 지켰습니다 · +${g}G · 나무 8 · 돌 5`); sfx('bonus', .55); raid = null; raidNext = NOW + rnd(160, 260) * rk; save(); }
    else if (NOW > raid.until) { for (const m of alive) { fx('smoke', m.x, m.y - 6, { add: false }); mobs.splice(mobs.indexOf(m), 1); } toast('약탈단이 물러갔습니다'); raid = null; raidNext = NOW + rnd(200, 300) * rk; }
    return; }
  if (NOW < raidNext) return; if (Math.hypot(P.x - P.home.x, P.y - P.home.y) > 260 || P.builds.length < 2) { raidNext = NOW + 30; return; }
  const T = nearbyTribes(3).find(t => t.st === 'war'), types = T ? T.ty.war : ['NinjaRed', 'Caveman', 'NinjaGray'], lv = Math.max(3, Math.round(P.lv * .9)), n = Math.min(9, 3 + Math.floor(P.lv / 25) + (lit ? 0 : 2));
  const a = rnd(0, 6.28), list = [];
  for (let i = 0; i < n; i++) { let x = 0, y = 0, ok = false; for (let k = 0; k < 12 && !ok; k++) { x = P.home.x + Math.cos(a + rnd(-.5, .5)) * rnd(110, 160); y = P.home.y + Math.sin(a + rnd(-.5, .5)) * rnd(90, 130); ok = !blocked(x, y) && !blocked(x, y - 6); }
    if (!ok) continue; const m = spawnMob({ type: types[i % types.length], x, y, lv, mob: null, respawn: 9e9, raider: true, tribe: T || null }); m.aggro = true; list.push(m); }
  if (!list.length) { raidNext = NOW + 30; return; }
  raid = { mobs: list, until: NOW + 150 }; banner(T ? `${T.name} 습격!` : '약탈단 습격!', lit ? '기지를 지켜라!' : '모닥불이 꺼져서 적이 몰려와요!'); sfx('alert', .6); shake(3); log('기지에 적이 쳐들어왔습니다!', 'k'); }

// ───── NPC / 퀘스트 / 상점 ─────
const QUESTS = [
  { t: '뽀삐의 젤리 간식', goal: { k: 'kill', m: ['Slime', 'Slime2'], n: 8 }, rew: { exp: 150, gold: 60, hp: 3 }, a: '어이 거기 맥주잔 든 젊은이! 우리 집 개 뽀삐가 젤리를 못 먹어서 우울증에 걸렸다네.\n마을 밖 슬라임 8마리만 잡아서 젤리 좀 구해다 주게.', p: '뽀삐가 창밖만 보고 있다네… 슬라임 8마리!', d: '오오! 뽀삐가 꼬리를 흔드는군! 자네 생각보다 쓸만하구먼.' },
  { t: '환장의 변신', goal: { k: 'job' }, rew: { exp: 260, gold: 120, mp: 2 }, a: '근데 자네 아직도 맨주먹으로 싸우나? 보는 내가 다 민망하네.\n오른쪽 돌집 앞 변신교 교주한테 가서 변신 좀 하고 오게. Lv.3부터 받아준다네.', p: '교주는 오른쪽 돌집 앞에 있다네. 레벨 3은 넘겼겠지?', d: '오호, 이제야 모험가 같구먼! 맥주잔은 내가 맡아두지. (꿀꺽)' },
  { t: '우리 부족 기지', goal: { k: 'build' }, rew: { exp: 400, gold: 150, hp: 2 }, a: '변신했으면 이제 집도 있어야지! 아무 나무나 공격하면 나무가 나온다네.\n나무 모아서 B를 누르고 텐트를 세우게. 첫 텐트가 자네 부족의 기지라네. 죽으면 거기서 부활하지.', p: 'B 키로 건설! 나무가 모자라면 아무 나무나 패게.', d: '오… 텐트가 생각보다 그럴싸하군. 이제 자네도 어엿한 부족장일세!' },
  { t: '죽순 요괴 소동', goal: { k: 'kill', m: ['Bamboo', 'Snake', 'Racoon'], n: 10 }, rew: { exp: 700, gold: 250, hp: 4 }, a: '동쪽 대나무 숲 요괴들이 마을 젓가락을 전부 훔쳐갔네!\n덕분에 사흘째 손으로 국수를 먹고 있어. 숲의 요괴 10마리 혼쭐을 내주게.', p: '손가락이 뜨겁다네… 대나무 숲 요괴 10마리!', d: '젓가락이다! 이 감촉! (딸깍딸깍) 고맙네 정말 고마워!' },
  { t: '도둑맞은 내 틀니', goal: { k: 'kill', m: ['NinjaRed', 'NinjaGray', 'Caveman'], n: 10 }, rew: { exp: 1800, gold: 500, mp: 4 }, a: '큰일났네! 북쪽 빨간맛 산적단이 내 틀니를 훔쳐갔어!\n덕분에 사흘째 죽만 먹고 있다네. 산적 10명 혼쭐을 내주게.', p: '죽… 죽은 이제 싫다네… 산적 10명!', d: '틀니다! (딸깍딸깍) 이제 고기를 씹을 수 있겠어!' },
  { t: '해골들의 헬스장', goal: { k: 'kill', m: ['Skeleton', 'SkeletonDemon', 'Spirit', 'Skull', 'Eye'], n: 12 }, rew: { exp: 3500, gold: 900, hp: 5 }, a: '서쪽 공동묘지 해골들이 밤마다 헬스장 소리를 낸다네. 쇠질 소리 때문에 잠을 못 자!\n뼈밖에 없는 놈들이 근손실 걱정을 왜 하는지… 묘지 괴물 12마리 잡아오게.', p: '3대 몇 치냐고 물어보면 그냥 패게. 묘지 괴물 12마리.', d: '조용해졌군! 오늘 밤은 꿀잠 확정이네.' },
  { t: '대마왕 김뼈다귀', goal: { k: 'kill', m: ['Boss'], n: 1, boss: true }, rew: { exp: 9000, gold: 3000, hp: 8, mp: 8 }, a: '모든 괴물의 우두머리, 대마왕 김뼈다귀가 공동묘지 한가운데서 깨어났네.\n바닥에 빛나는 원이 보이면 무조건 피하게! 부하도 불러낸다네.', p: '김뼈다귀는 공동묘지 한가운데 있다네. 물약 넉넉히 챙기게.', d: '자네가 진짜 해냈어! 오늘부터 환장리의 영웅일세!\n…근데 3분 뒤에 또 살아난다는 소문이 있더군.' },
  { t: '성벽 두르기', goal: { k: 'ally' }, rew: { exp: 12000, gold: 2000, hp: 5 }, a: '이제 다른 모험가들이 쳐들어올 걸세. 기지에 성벽을 둘러 지키게.\nB에서 판자 성벽을 골라 직접 세우게.', p: 'B → 판자 성벽 → 「배치」.', d: '튼튼하구먼! 이제 쉽게 털리진 않겠어.' },
  { t: '첫 전투', goal: { k: 'conquer' }, rew: { exp: 20000, gold: 5000, hp: 10, mp: 10 }, a: '진짜 사람끼리 붙어볼 차례일세. 다른 모험가와 맞짱을 뜨거나, 다른 부족 집에 쳐들어가게.\n이기든 지든 한 번 싸워 보면 된다네.', p: '모험가에게 F → 「맞짱」, 또는 다른 부족 집 문 앞에서 F → 「침략 시작」.', d: '피 끓는 싸움이었군! 이제 진짜 모험가일세!' },
  { t: '터에서 마을로', goal: { k: 'village' }, rew: { exp: 30000, gold: 8000, hp: 10, mp: 10 }, a: '자네 부족 말일세, 아직 텐트 몇 개뿐이지? 건물을 계속 지어서 마을로 키워보게.\n다른 모험가들도 자네 부족에 들어올 수 있다네. 같이 지으면 훨씬 빠르지!', p: '부족 건물이 12개가 되면 마을이라네. (부족원 건물도 합산)', d: '진짜 마을이 됐군! 언젠가 환장리보다 커지겠어. 허허… 허…' },
];
const REPEAT = { t: '무한 젤리 지옥', goal: { k: 'kill', m: '*', n: 20 }, rew: {}, a: '뽀삐가 또 간식을 달라는군. 아무 괴물이나 20마리!\n(보상은 레벨에 맞춰 드림)', p: '아무 괴물이나 20마리라네.', d: '뽀삐: 멍! (번역: 감사합니다 형님)' };
const questDef = () => QUESTS[P.q] || REPEAT;
const questDone = k => k === 'job' ? P.job !== 'none' : k === 'build' ? !!P.home : k === 'ally' ? P.builds.some(b => isWallB(b.k)) : k === 'conquer' ? (P.wins > 0 || (P.st.inv || 0) > 0 || (P.st.pk || 0) > 0 || (P.st.duel || 0) > 0) : k === 'village' ? myLv() >= 2 : false;
function questEvent(k) { const q = questDef(); if (P.qs === 1 && q.goal.k === k) { P.qs = 2; toast('퀘스트 완료!'); sfx('bonus', .5); } }
const NPCS = [
  { id: 'chief', n: '촌장 김환장', ch: 'OldMan', x: (60 + OX) * TS + 8, y: (47 + OY) * TS + 6, dir: 0, act: 'quest' },
  { id: 'priest', n: '변신교 교주', ch: 'Monk', x: (71 + OX) * TS + 8, y: (43 + OY) * TS + 10, dir: 0, act: 'job' },
  { id: 'smith', n: '대장장이 쇠똥 영감', ch: 'OldMan2', x: (67 + OX) * TS + 8, y: (47 + OY) * TS + 8, dir: 2, act: 'forge' },
  { id: 'shop', n: '바가지 박씨', ch: 'Inspector', x: (55 + OX) * TS + 8, y: (40 + OY) * TS + 12, dir: 0, act: 'shop' },
  { id: 'drunk', n: '술고래 아저씨', ch: 'Caveman', x: (52 + OX) * TS + 4, y: (47 + OY) * TS + 8, dir: 3, act: 'talk', lines: ['딸꾹… 내가 왕년에 김뼈다귀랑 팔씨름을… 딸꾹… 졌지.', '변신교 교주 그 양반, 사실 백수 출신이래. 쉿.', '바가지 박씨 강화는 +10부터 진짜 환장한다니까.', '북쪽 산적 닌자는 수리검을 던져. 옆으로 피해!', '대나무 숲 너구리는 빨라. 구르기(Space)를 써.', '서쪽이랑 남쪽은 바다야. 북쪽이랑 동쪽은… 끝이 없대. 딸꾹.', '큰길 따라 북쪽, 동쪽으로 가면 이상한 부족들이 산다더라.'] },
  { id: 'princess', n: '심심한 공주', ch: 'Princess', x: (64 + OX) * TS, y: (45 + OY) * TS + 6, dir: 2, act: 'talk', lines: ['아빠(촌장)가 또 뽀삐 얘기만 하죠? 뽀삐는 사실 고양이예요.', '호수 남쪽엔 멀미 호수가 있어요. 왜 멀미냐고요? 몰라요.', '여기 성 같은 건 없어요. 저도 왜 공주인지 몰라요.', '모닥불 옆에 있으면 피가 엄청 빨리 차요. 기지에 하나 놓으세요.', '망루는 비싸지만 습격 올 때 진짜 든든해요.'] },
  { id: 'guard', n: '산적단 탈출자', ch: 'Samurai', x: (60 + OX) * TS + 8, y: (21 + OY) * TS, dir: 0, act: 'talk', lines: ['저 위가 빨간맛 산적단이야. 난 거기서 설거지 3년 하다 도망쳤지.', '산적 몽둥이는 맷집이 세. 기술로 밀어붙여.', '부족이랑 협약 맺으면 용병을 빌려줘. 맞짱 뜰 때 꼭 데려가.'] },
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
    if (P.qs === 0) { txt = q.a; opts.push(['수락한다', () => { P.qs = 1; P.qc = 0; if (q.goal.k === 'st') P.qb = q.goal.abs ? 0 : (P.st[q.goal.s] || 0); if (questDone(q.goal.k)) P.qs = 2; sfx('accept', .4); closeDlg(); toast('퀘스트 수락: ' + q.t); qtT = 0; setTimeout(() => { const t = questTarget(); if (t.how) banner(q.t, (t.n ? '화살표를 따라가요 · ' : '') + t.how); }, 300); save(); }], ['나중에', closeDlg]); }
    else if (P.qs === 1) { txt = q.p; opts.push(['알겠습니다', closeDlg]); }
    else { txt = q.d; opts.push(['보상 받기', () => { const r = q.rew; const ex = r.exp || Math.round(need(P.lv) * .25), g = r.gold || P.lv * 30; gainExp(ex); P.gold += g;
      log(`퀘스트 보상: ${ex} EXP, ${g}G`, 'sys'); banner('퀘스트 완료!', q.t); sfx('bonus', .55); if (q.id && !P.qdone.includes(q.id)) P.qdone.push(q.id); window.__logA && window.__logA('quest', q.t); if (P.q < QUESTS.length) P.q++; questSkip(); P.qs = 0; P.qc = 0; closeDlg(); save(); }]); } }
  else if (npc.act === 'job') { txt = '어서 오게, 길 잃은 영혼이여. 변신을 원하는가?\n레벨 3 이상이면 언제든 원하는 직업으로 바꿔주지. 공짜라네. (헌금은 환영)'; opts.push(['변신하기', () => { closeDlg(); openJobs(); }], ['구경만', closeDlg]); }
  else if (npc.act === 'forge') { txt = '땅! 땅! …어? 손님이구먼. 원석은 그냥 못 쓰네. 화로에 구워 주괴로 만들어야 칼이든 총이든 두드리지.\n원석은 바위나 광산 갱도에서 나온다네. 마을 서북쪽 환장 폐광부터 가 보게.'; opts.push(['원석 굽기 · 칼·총 만들기', () => { closeDlg(); openCraft('forge'); }], ['직업 무기 업그레이드', () => { closeDlg(); openForge(); }], ['다음에요', closeDlg]); }
  else if (npc.act === 'farm') { openFarmerDlg(); return; }
  else if (npc.act === 'shop') { txt = '어서옵쇼~ 무기 강화도 해드립니다요. 물약은 안 팝니다요, 양조간에서 직접 만드셔야죠.\n나무랑 돌도 팝니다요. 직접 캐는 게 싸긴 하지만요.'; opts.push(['상점 열기', () => { closeDlg(); openShop(); }], ['됐어요', closeDlg]); }
  else { txt = pick(npc.lines); opts.push(['…그렇군요', closeDlg]); }
  showDlg(npc, npc.n, faceOf(npc), txt, opts); }
function openTribeDlg(T, m) { sfx('voice2', .4); const opts = [], gift = T.lv * 15, bribe = T.lv * 50, hasChief = P.builds.some(b => b.k === 'bigtent');
  let txt = `[${T.ty.n} 부족 · Lv.${T.lv} · ${STN[T.st]} · 호감도 ${Math.round(T.rel)}]\n`;
  if (T.st === 'neutral') { txt += pick([`우가! 우리는 ${T.name}. 너 뭐야? 맛있는 거 있어?`, `낯선 부족장이군. 우리 ${T.name}과 친구가 될 텐가, 맞짱을 뜰 텐가?`, `${T.ty.gift} 가져왔으면 들어오고, 아니면 꺼져라.`]);
    opts.push([`선물 (${gift}G)`, () => { if (P.gold < gift) { toast('골드가 모자랍니다'); return; } P.gold -= gift; T.rel = Math.min(100, T.rel + (hasChief ? 40 : 25)); saveTribe(T); sfx('coin', .4); toast(`호감도 ${Math.round(T.rel)}/100`); m.cheer = NOW + 1; save(); openTribeDlg(T, m); }]);
    opts.push([T.rel >= 60 ? '협약 맺기' : `뇌물 협약 (${bribe}G)`, () => { if (T.rel < 60) { if (P.gold < bribe) { toast(`호감도 60 이상이거나 ${bribe}G가 필요합니다`); return; } P.gold -= bribe; } closeDlg(); makeAlly(T); }]);
    opts.push(['교역', () => openTrade(T, m)], ['맞짱 뜨자!', () => { closeDlg(); declareWar(T); }], ['그냥 갈게', closeDlg]); }
  else if (T.st === 'ally') { txt += pick([`오, 우리 ${tribeName()} 친구! 필요한 거 있나?`, `동맹이여, 적을 패러 가는가? 우리 전사를 빌려주지.`]);
    const left = Math.ceil(T.mt - NOW); opts.push([left > 0 ? `용병 (${left}초 후)` : '용병 2명 빌리기', () => { if (NOW < T.mt) { toast('용병들이 아직 쉬는 중'); return; } T.mt = NOW + 150; closeDlg(); summonMercs(T, 2); }]);
    opts.push(['교역 (동맹 우대)', () => openTrade(T, m)], ['협약 끊기 (평화롭게)', () => askBreakAlly(T, m, IMG['f_' + T.ty.chief])], ['협약 파기하고 맞짱!', () => { closeDlg(); declareWar(T); }], ['잘 있어', closeDlg]); }
  else { txt += pick([`대족장님 오셨습니까… 공물 준비해뒀습니다…`, `(덜덜) 이번 달 공물입니다… 살살 해주세요…`]);
    const tl = Math.ceil((T.tt + 180) - NOW); opts.push([tl > 0 ? `공물 (${tl}초 후)` : '공물 걷기', () => { if (NOW < T.tt + 180) { toast('공물은 3분마다 걷을 수 있습니다'); return; } T.tt = NOW; P.st.tax++; const g = T.lv * 25; P.gold += g; P.res.w += 6; P.res.s += 4; const ot = oreDrop(T.x, T.y, 3, .15); toast(`공물: ${g}G · 나무 6 · 돌 4${ot.length ? ' · ' + ot.join(' · ') : ''}`); sfx('coin', .5); save(); openTribeDlg(T, m); }]);
    const left = Math.ceil(T.mt - NOW); opts.push([left > 0 ? `용병 (${left}초 후)` : '용병 3명 차출', () => { if (NOW < T.mt) { toast('용병들이 아직 쉬는 중'); return; } T.mt = NOW + 150; closeDlg(); summonMercs(T, 3); }]);
    opts.push(['교역', () => openTrade(T, m)], ['수고해', closeDlg]); }
  showDlg(m, `${T.name} 족장`, IMG['f_' + T.ty.chief], txt, opts); }
function openTrade(T, m) { const bonus = T.st === 'neutral' ? 1 : 1.5, pw = Math.round(5 * bonus), ps = Math.round(8 * bonus), cnt = 10;
  showDlg(m, `${T.name} 교역소`, IMG['f_' + T.ty.chief], `나무 ${cnt}개 → ${pw * cnt}G · 돌 ${cnt}개 → ${ps * cnt}G\n가진 것: 나무 ${P.res.w} · 돌 ${P.res.s} · ${P.gold}G`, [
    [`나무 ${cnt}개 팔기`, () => { if (P.res.w < cnt) { toast('나무가 모자랍니다'); return; } P.res.w -= cnt; P.gold += pw * cnt; sfx('coin', .4); openTrade(T, m); }],
    [`돌 ${cnt}개 팔기`, () => { if (P.res.s < cnt) { toast('돌이 모자랍니다'); return; } P.res.s -= cnt; P.gold += ps * cnt; sfx('coin', .4); openTrade(T, m); }],
    [`광석 상자 사기 (${T.lv * 12}G)`, () => { const c = T.lv * 12; if (P.gold < c) { toast('골드가 모자랍니다'); return; } P.gold -= c; const ot = oreDrop(T.x, T.y, 3, .1); toast('광석: ' + ot.join(' · ')); sfx('coin', .4); openTrade(T, m); }],
    ['돌아가기', () => openTribeDlg(T, m)]]); }
function closeDlg() { dlgOpen = null; $('dlg').classList.add('hidden'); }
function openJobs() { const box = $('jobs'); box.textContent = '';
  for (const [id, j] of Object.entries(JOBS)) { if (id === 'none') continue; const b = document.createElement('button'); b.type = 'button'; b.className = 'job pd' + (P.job === id ? ' cur' : '');
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(IMG['c_' + j.ch], 0, 0, 16, 16, 0, 0, 16, 16);
    const h = document.createElement('b'); h.textContent = j.n; const p = document.createElement('p'); p.textContent = j.desc; const s = document.createElement('p'); s.textContent = Object.values(SK[id]).map(x => x.n).join(' · '); s.style.color = '#9a2a10'; b.append(c, h, p, s);
    b.addEventListener('click', () => { if (P.lv < 3) { toast('레벨 3부터 변신할 수 있습니다'); sfx('cancel', .3); return; } if (P.job === id) return; setJob(id); $('jobw').classList.add('hidden'); log(`${j.n}(으)로 변신!`, 'sys'); banner('변신 완료!', j.n);
      questEvent('job'); save(); }); box.appendChild(b); }
  $('jobw').classList.remove('hidden'); }
const ENH = [100, 95, 90, 85, 75, 65, 55, 45, 35, 30, 22, 15, 10, 6, 4, 3, 2, 1]; const enhCost = () => Math.round(40 * Math.pow(P.enh + 1, 1.7));
// 바가지 상인 무기 목록: [아이템, 개수, 가격]
const SHOPW = [['c_sword', 1, 600], ['c_axe', 1, 900], ['c_katana', 1, 2500], ['c_big', 1, 5000], ['c_bow', 1, 800], ['arrow', 20, 150], ['c_pistol', 1, 4000], ['c_rifle', 1, 12000], ['c_smg', 1, 15000], ['bullet', 20, 400]];
function openShop() { const box = $('shop'); box.textContent = ''; $('shopg').textContent = `보유 ${P.gold.toLocaleString()}G · 나무 ${P.res.w} · 돌 ${P.res.s} · 무기 +${P.enh}`;
  const items = [
    ['목재 묶음 10개', '직접 패는 게 공짜인데…', 90, () => P.res.w += 10], ['돌 더미 10개', '박씨가 강가에서 주워옴', 130, () => P.res.s += 10],
    [`무기 강화 +${P.enh} → +${P.enh + 1}`, enhTxt(), enhCost(), () => enhance()]];
  for (const [n, d, cost, fn] of items) { const row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = n; const s = document.createElement('small'); s.textContent = d; t.appendChild(s);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = cost + 'G'; b.addEventListener('click', () => { if (P.gold < cost) { toast('골드 부족. 박씨가 비웃습니다.'); sfx('cancel', .3); return; } P.gold -= cost; fn(); if (!n.startsWith('무기')) sfx('coin', .4); save(); openShop(); }); row.append(t, b); box.appendChild(row); }
  const sub = document.createElement('b'); sub.className = 'sub'; sub.textContent = '무기 · 탄약 (산 무기는 I 가방에서 장착)'; box.appendChild(sub);
  for (const [k, n, cost] of SHOPW) { const it = IT[k], row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = n > 1 ? `${it.n} ${n}개` : it.n; const sm = document.createElement('small'); sm.textContent = it.d; t.appendChild(sm);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = cost.toLocaleString() + 'G';
    b.addEventListener('click', () => { if (P.gold < cost) { toast('골드 부족. 박씨가 비웃습니다.'); sfx('cancel', .3); return; } if (P.inv.length >= MAXSLOT) { toast('가방이 꽉 찼어요'); sfx('cancel', .3); return; } P.gold -= cost; bagAdd(k, n); sfx('coin', .4); toast(`${it.n} 구입`); save(); openShop(); });
    row.append(icoImg(`assets/${it.ic}.png`, 'rico'), t, b); box.appendChild(row); }
  const fr = document.createElement('div'); fr.className = 'opts2'; const fb = document.createElement('button'); fb.type = 'button'; fb.className = 'btn'; fb.textContent = '대장간 열기 (무기 업그레이드)'; fb.addEventListener('click', () => { $('shopw').classList.add('hidden'); openForge(); }); fr.appendChild(fb); box.appendChild(fr);
  $('shopw').classList.remove('hidden'); }
function enhance() { const rate = enhRate(), t0 = enhTier(P.enh);
  if (Math.random() * 100 < rate) { P.enh++; if (window.__logA) window.__logA('enh', `성공 → +${P.enh}`); sfx('levelup', .5); banner(`강화 성공! +${P.enh}`, pick(['무기가 빛납니다', '박씨가 놀라 자빠졌습니다', '오늘 운 다 썼습니다'])); fx('circle', P.x, P.y - 8, { scale: 2 }); fx('cspark2', P.x, P.y - 8, { scale: 2 }); const t1 = enhTier(P.enh); if (t1) for (let i = 0; i < 3 + t1 * 2; i++) later(i * .07, () => fx(ENHT[t1].f, P.x + rnd(-16, 16), P.y - rnd(0, 26), { scale: 1 })); if (t1 > t0) { shake(5); banner0(`「${ENHT[t1].t}」 각성!`, `무기 +${P.enh} · 새 효과가 생겼어요`); } }
  else { sfx('cancel', .5); const drop = P.enh >= 5; if (drop) P.enh--; if (window.__logA) window.__logA('enh', `실패 → +${P.enh}`); banner('강화 실패…', drop ? `무기가 울면서 +${P.enh}로 떨어졌습니다` : '다행히 등급은 유지'); fx('smoke', P.x, P.y - 8, { add: false }); } }
// 대장간 창
const icoImg = (src, cls) => { const im = document.createElement('img'); im.src = src; im.alt = ''; im.className = cls || 'ico'; return im; };
function costEls(c) { const box = document.createElement('span'); box.className = 'cost'; if (!c) return box;
  if (c.g) { const s = document.createElement('span'); s.append(icoImg('assets/i/GoldCoin.png', 'ci'), document.createTextNode(c.g.toLocaleString())); if (P.gold < c.g) s.className = 'lack'; box.appendChild(s); }
  for (const [id, n, f] of ORES) if (c[id]) { const s = document.createElement('span'); s.title = n; s.append(icoImg(`assets/icon/${f}.png`, 'ci'), document.createTextNode(c[id])); if (P.res[id] < c[id]) s.className = 'lack'; box.appendChild(s); }
  return box; }
const canPay = c => P.gold >= (c.g || 0) && ORES.every(([id]) => P.res[id] >= (c[id] || 0));
function openForge() { const box = $('forgel'); box.textContent = ''; const job = P.job, t = P.wt[job] || 0;
  $('forgeg').textContent = `지금 직업: ${JOBS[job].n} · 들고 있는 무기: ${t ? WPN[job][t - 1][1] : '맨손'} (공격력 ×${WT[t].m}${WT[t].c ? `, 치명타 +${WT[t].c * 100}%` : ''}) · 강화 +${P.enh}`;
  for (const j of [job, ...Object.keys(WPN).filter(k => k !== job)]) { const cur = P.wt[j] || 0;
    const h = document.createElement('b'); h.className = 'sub'; h.textContent = `${JOBS[j].n} 무기${j === job ? ' (지금 직업)' : ''}`; box.appendChild(h);
    const line = document.createElement('div'); line.className = 'wline';
    WPN[j].forEach(([w, n], i) => { const tier = i + 1, cell = document.createElement('div'); cell.className = 'wcell' + (tier <= cur ? ' own' : tier === cur + 1 ? ' next' : '');
      cell.append(icoImg(`assets/w/${w}.png`, 'wico')); const nm = document.createElement('div'); nm.textContent = n; const st = document.createElement('small'); st.textContent = `×${WT[tier].m}${WT[tier].c ? ` · 치명 +${WT[tier].c * 100}%` : ''}`; cell.append(nm, st);
      if (tier === cur + 1) { cell.appendChild(costEls(UPC[tier])); const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = '업그레이드'; if (!canPay(UPC[tier])) b.classList.add('off');
        b.addEventListener('click', () => { const c = UPC[tier]; if (!canPay(c)) { toast('재료가 모자랍니다. 바위를 부숴 광석을 모으세요'); sfx('cancel', .3); return; } P.gold -= c.g || 0; for (const [id] of ORES) P.res[id] -= c[id] || 0; P.wt[j] = tier;
          banner('무기 업그레이드!', `${n} 획득 · 공격력 ×${WT[tier].m}`); sfx('levelup', .55); if (j === P.job) { fx('pillar', P.x, P.y - 18, { add: false }); P.cheer = NOW + 1; } save(); openForge(); }); cell.appendChild(b); }
      else if (tier <= cur) { const o = document.createElement('small'); o.className = 'tag'; o.textContent = tier === cur ? '사용 중' : '보유'; cell.appendChild(o); }
      else { const o = document.createElement('small'); o.className = 'tag'; o.textContent = '잠김'; cell.appendChild(o); }
      line.appendChild(cell); }); box.appendChild(line); }
  const row = document.createElement('div'); row.className = 'row'; row.append(icoImg('assets/icon/Anvil.png', 'rico')); const t2 = document.createElement('div'); t2.textContent = `무기 강화 +${P.enh} → +${P.enh + 1}`; const sm = document.createElement('small'); sm.textContent = enhTxt(); t2.appendChild(sm);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = enhCost().toLocaleString() + 'G'; b.addEventListener('click', () => { const c = enhCost(); if (P.gold < c) { toast('골드 부족'); sfx('cancel', .3); return; } P.gold -= c; enhance(); save(); openForge(); }); row.append(t2, b); box.appendChild(row);
  $('forgew').classList.remove('hidden'); }
// 건설 창
function previewCanvas(k) { if (k === 'post') { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; // 아이콘은 설치했을 때 모습 그대로 (2칸)
    for (const x of [0, 16]) for (const [a, h, y] of [[0, 15, 0], [6, 9, 15], [8, 8, 24]]) g.drawImage(IMG.HO, 11 * TS, 5 * TS + a, TS, h, x, y, TS, h);
    g.fillStyle = '#1b1416'; g.fillRect(0, 3, 1, 29); g.fillRect(31, 3, 1, 29); return c; } if (OBX[k]) { const im = OBX[k], c = document.createElement('canvas'), s = Math.max(im.width, im.height); c.width = c.height = s; c.getContext('2d').drawImage(im, (s - im.width) / 2, s - im.height); return c; } const d = OB[k], c = document.createElement('canvas'), s = Math.max(d[3], d[4]) * 16; c.width = c.height = s; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(IMG[d[0]], d[1] * 16, d[2] * 16, d[3] * 16, d[4] * 16, (s - d[3] * 16) / 2, s - d[4] * 16, d[3] * 16, d[4] * 16); return c; }
function openBuild() { const box = $('buildl'); box.textContent = ''; const dm = decoMode();
  $('buildh').textContent = dm ? '집 꾸미기' : '부족 건설'; $('demoBtn').textContent = dm ? '가까운 가구 치우기' : '가까운 내 건물 뜯기'; $('colBtn').style.display = dm ? 'none' : '';
  if (dm) { $('buildg').textContent = `${bName(INTR.b)} 안 · 나무 ${P.res.w} · 돌 ${P.res.s} · 가구 ${INTR.objs.length}/60 · 침략자는 상자·서랍을 털어가요`;
    for (const b of FURN) { const row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = b.n; const sm = document.createElement('small'); sm.textContent = costTxt(b); t.appendChild(sm);
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn'; btn.textContent = afford(b) ? '놓기' : '재료 부족'; if (!afford(b)) btn.style.opacity = .6; btn.addEventListener('click', () => startPlace(b));
      row.append(previewCanvas(b.k), t, btn); box.appendChild(row); }
    $('buildw').classList.remove('hidden'); return; }
  $('buildg').textContent = `${P.tribe ? `${tribeName()} · ${TLV[myLv()][1]} · ` : '첫 건물 = 부족 창설 · '}나무 ${P.res.w} · 돌 ${P.res.s} · ${P.gold.toLocaleString()}G · 내 건물 ${P.builds.length}/${MAXB}`;
  for (const b of BUILD) { if (b.hide) continue; const row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = b.n; const s = document.createElement('small'); s.textContent = `${b.d} · ${costTxt(b)}`; t.appendChild(s);
    if (vtLock(b)) { s.textContent = `🔒 ${VT[b.vt].n} 전용 · ${myVT() ? '필요한 건 무역소(K)·장터에서 사 와요' : '시장(K) 「우리 마을」에서 마을 종류를 정해요'} · ${s.textContent}`; row.style.opacity = .5; const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'btn'; bt.textContent = '전용'; bt.style.opacity = .6; bt.addEventListener('click', () => toast(`${VT[b.vt].n}만 지을 수 있어요 · 우리 마을은 ${(VT[myVT()] || {}).n || '마을 없음'}`)); row.append(previewCanvas(bkey(b)), t, bt); box.appendChild(row); continue; }
    const lock = (b.lv || 0) > myLv(); if (lock) { s.textContent = `🔒 ${TLV[b.lv][1]} 단계부터 · ${s.textContent}`; row.style.opacity = .55; }
    else if (!afford(b)) { s.textContent += ` · 모자람: ${missTxt(b)}`; const lk = []; if (P.res.w < b.w) lk.push('w'); if (P.res.s < b.s) lk.push('s'); if (P.gold < (b.g || 0)) lk.push('g'); if (b.o) for (const k in b.o) if ((P.res[k] || 0) < b.o[k]) lk.push(k); if (lk.length) { const h = document.createElement('small'); h.className = 'how'; h.textContent = '얻는 법 · ' + lk.map(getTxt).join(' / '); t.appendChild(h); } }
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn'; const n = kitN(b.k);
    if (isPaint(b.k)) { btn.textContent = lock ? '잠김' : isWallB(b.k) ? '세우기' : '깔기'; if (lock || !afford(b)) btn.style.opacity = .6; btn.addEventListener('click', () => lock ? toast(`부족이 ${TLV[b.lv][1]} 단계가 되면 열려요`) : startPlace(b)); row.append(previewCanvas(bkey(b)), t, btn); box.appendChild(row); continue; }
    btn.textContent = lock ? '잠김' : '만들기'; if (lock || !afford(b)) btn.style.opacity = .6; btn.addEventListener('click', () => lock ? toast(`부족이 ${TLV[b.lv][1]} 단계가 되면 열려요`) : craftB(b));
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn'; b2.textContent = `배치 ${n}`; if (!n || lock) b2.style.opacity = .5; b2.addEventListener('click', () => lock ? toast(`부족이 ${TLV[b.lv][1]} 단계가 되면 열려요`) : startPlace(b));
    row.append(previewCanvas(bkey(b)), t, btn, b2); box.appendChild(row); }
  $('buildw').classList.remove('hidden'); }
// 부족 현황 창
const ARR = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'], arrow = (dx, dy) => ARR[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
const far = (x, y) => `${arrow(x - P.x, y - P.y)} ${Math.round(Math.hypot(x - P.x, y - P.y) / TS)}m`;
function openTribes() { const box = $('tribel'); box.textContent = '';
  const nAlly = Object.values(SAVED_T).filter(t => t.st === 'ally').length;
  $('tribeg').textContent = `${tribeName()} · 동맹 ${nAlly} · 정복 ${P.conq} · 맞짱 승리 ${P.wins}${P.home ? ' · 기지 ' + far(P.home.x, P.home.y) : ''}`;
  const head = t => { const h = document.createElement('b'); h.className = 'sub'; h.textContent = t; box.appendChild(h); };
  const mt = myT();
  head(mt ? `우리 부족: ${mt.name} · ${TLV[myLv()][1]}` : '우리 부족: 아직 없음');
  { const d = document.createElement('div'); d.style.fontSize = '12px'; const nb = mt ? tribeBuilds(mt.id) : 0, nx = TLV[Math.min(TLV.length - 1, myLv() + 1)][0];
    d.textContent = mt ? `부족원 ${tribeMembers(mt.id).length}명 · 건물 ${nb}개${myLv() < TLV.length - 1 ? ` · 다음 단계까지 ${Math.max(0, nx - nb)}개` : ''} · 영토 반경 ${TER(mt.id)}m (다음 확장까지 경계 밖 몬스터 ${CLR_STEP - tribeClr(mt.id) % CLR_STEP}마리)${mt.leader === MYID ? ' · 내가 족장' : ''}`
      : '빈 땅(다른 부족 땅·환장리 근처 제외)에 B로 첫 건물을 지으면 부족이 생깁니다. 아래 플레이어 부족에 가입해도 돼요.'; box.appendChild(d);
    if (mt) { const lv = myLv(), nb = tribeBuilds(mt.id), cur = TLV[lv], nxt = TLV[Math.min(TLV.length - 1, lv + 1)], g = document.createElement('div'); g.className = 'tguide';
      const h = document.createElement('b'); h.textContent = `부족 키우는 법 · 지금 「${cur[1]}」${lv < TLV.length - 1 ? ` → 다음 「${nxt[1]}」` : ' (최고 단계)'}`; g.appendChild(h);
      if (lv < TLV.length - 1) { const bar = document.createElement('div'); bar.className = 'gb tgb'; const i = document.createElement('i'); i.style.width = Math.min(100, (nb - cur[0]) / (nxt[0] - cur[0]) * 100) + '%'; i.style.background = '#7dd34a'; const e = document.createElement('em'); e.textContent = `건물 ${nb} / ${nxt[0]}`; bar.append(i, e); g.appendChild(bar); }
      const unlock = lv < TLV.length - 1 ? BUILD.filter(b => (b.lv | 0) === lv + 1).map(b => b.n).slice(0, 8) : [];
      for (const t of ['① B(건설)로 건물을 지어요. 부족원 모두가 지은 건물이 합쳐서 세져요 (밭고랑·길 같은 바닥 장식은 안 세요)',
        `② 건물 ${Math.max(0, nxt[0] - nb)}개만 더 지으면 「${nxt[1]}」! 단계가 오르면 새 건물이 열리고 노점 수입·포탑 공격력이 올라가요`,
        `③ 영토 넓히기: 우리 땅 경계 밖 몬스터를 ${CLR_STEP}마리 잡을 때마다 영토 반경 +1m (지금 ${TER(mt.id)}m)`,
        '④ 부족원 모으기: 친구가 T → 우리 부족 「가입」 (최대 6명)',
        unlock.length ? `다음 단계에서 열리는 건물: ${unlock.join(', ')}` : ''].filter(Boolean)) { const p = document.createElement('div'); p.textContent = t; g.appendChild(p); }
      box.appendChild(g); hint('tribeup');
    }
    if (mt && mt.leader === MYID && !myFlag() && !P.flagCarry) { const nf = document.createElement('button'); nf.type = 'button'; nf.className = 'btn'; nf.textContent = '🚩 새 부족 깃발 만들기 (나무 20)'; nf.style.marginTop = '6px';
      nf.addEventListener('click', () => { if ((P.res.w || 0) < 20) { toast('나무 20개가 필요해요'); return; } P.res.w -= 20; P.flagCarry = 1; P.flagDone = 1; save(); $('tribew').classList.add('hidden'); banner('새 깃발!', '내 건물 근처에서 X를 누르면 꽂혀요'); }); box.appendChild(nf); }
    if (mt && mt.leader === MYID) { const row = document.createElement('div'); row.className = 'opts2'; const inp = document.createElement('input'); inp.maxLength = 12; inp.value = mt.name; inp.className = 'inp'; inp.style.flex = '1';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = '이름 바꾸기'; b.addEventListener('click', () => { const v = inp.value.trim().slice(0, 12); if (!v) return; if (hasBad(v) || hasInfo(v)) { toast('욕·개인정보가 들어간 이름은 쓸 수 없어요'); sfx('cancel', .3); return; } mt.name = /부족$/.test(v) ? v : v + ' 부족'; P.tribeInfo = mt; saveTribeDoc(mt); save(); toast(`부족 이름: ${mt.name}`); openTribes(); });
      inp.addEventListener('keydown', e => e.stopPropagation()); row.append(inp, b); box.appendChild(row); }
    else if (mt) { const row = document.createElement('div'); row.className = 'opts2'; const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = '탈퇴하고 독립'; b.addEventListener('click', goIndependent); row.appendChild(b); box.appendChild(row); } }
  head(DB ? '플레이어 부족 (실시간 · 접속 안 해도 남아요)' : '플레이어 부족');
  const pts = [...TRB.values()].filter(t => t.id !== P.tribe && tribeBuilds(t.id) > 0).sort((a, b) => Math.hypot(a.cx * TS - P.x, a.cy * TS - P.y) - Math.hypot(b.cx * TS - P.x, b.cy * TS - P.y)).slice(0, 12);
  if (!pts.length) { const d = document.createElement('div'); d.style.fontSize = '12px'; d.textContent = DB ? '아직 다른 플레이어 부족이 없어요. 먼저 터를 잡으세요!' : '공유 저장소에 연결되지 않았어요 (Claude 아티팩트에서 열면 연결됨)'; box.appendChild(d); }
  for (const t of pts) { const row = document.createElement('div'); row.className = 'row'; row.append(previewCanvas('tb' + t.col)); const d = document.createElement('div'); d.textContent = `${t.name} · ${TLV[tribeLv(t.id)][1]}`;
    const sm = document.createElement('small'); sm.textContent = `부족원 ${tribeMembers(t.id).length} · 건물 ${tribeBuilds(t.id)} · ${far(t.cx * TS, t.cy * TS)}`; d.appendChild(sm); row.appendChild(d);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = '가입'; b.addEventListener('click', () => joinTribe(t)); row.appendChild(b);
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn red'; b2.textContent = '침략'; const why = canInvade(t); if (why) { b2.classList.add('off'); b2.title = why; } b2.addEventListener('click', () => { $('tribew').classList.add('hidden'); startInvasion(t); }); row.appendChild(b2); box.appendChild(row); }
  if (P.tribe && STORE && STORE.log.some(e => e.raid)) { head('약탈 당한 기록'); for (const e of STORE.log.filter(e => e.raid).reverse().slice(0, 5)) { const d = document.createElement('div'); d.className = 'logline raid'; d.textContent = `${new Date(e.t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} ${e.m}`; box.appendChild(d); } }
  head('근처 떠돌이 부족 (가서 족장에게 F)');
  for (const T of nearbyTribes(4).slice(0, 10)) { const row = document.createElement('div'); row.className = 'row'; row.append(previewCanvas('tb' + T.bn));
    const t = document.createElement('div'); t.textContent = `${T.name} (${T.ty.n})`; const s = document.createElement('small'); s.textContent = `Lv.${T.lv} · ${STN[T.st]} · 호감도 ${Math.round(T.rel)} · ${far(T.x, T.y)}`; t.appendChild(s); row.appendChild(t);
  if (T.st === 'ally') { const bb = document.createElement('button'); bb.type = 'button'; bb.className = 'btn red'; bb.textContent = '협약 끊기'; bb.addEventListener('click', () => { $('tribew').classList.add('hidden'); askBreakAlly(T, { x: P.x, y: P.y, free: true }, IMG['f_' + T.ty.chief]); }); row.appendChild(bb); }
  box.appendChild(row); }
  head('접속 중인 다른 부족 (실제 플레이어)');
  if (!others.size) { const d = document.createElement('div'); d.textContent = room ? '아직 아무도 없어요. 친구한테 링크를 보내보세요!' : '솔로 플레이 중 (실시간 연결은 Claude 아티팩트에서만)'; d.style.fontSize = '12px'; box.appendChild(d); }
  for (const [, o] of others) { const row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = `${o.tb} (Lv.${o.lv})`;
    const s = document.createElement('small'); s.textContent = `${PAL.has(o.id) ? '동맹' : '중립'}${P.duel && P.duel.id === o.id ? ' · 맞짱 중' : ''} · ${far(o.x, o.y)}`; t.appendChild(s); row.appendChild(t);
    if (!PAL.has(o.id)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = '협약 제안'; b.addEventListener('click', () => sendReq(o, 'ally')); row.appendChild(b); }
    else { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn red'; b.textContent = '협약 끊기'; b.addEventListener('click', () => { $('tribew').classList.add('hidden'); askBreakPal(o); }); row.appendChild(b); }
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn'; b2.textContent = '맞짱 신청'; b2.addEventListener('click', () => sendReq(o, 'duel')); row.appendChild(b2);
    const b3 = document.createElement('button'); b3.type = 'button'; b3.className = 'btn'; b3.textContent = '1:1 거래'; b3.addEventListener('click', () => sendTradeReq(o)); row.appendChild(b3); box.appendChild(row); }
  $('tribew').classList.remove('hidden'); }
function openPlayerDlg(o) { showDlg(o, o.tb, IMG['f_' + (JOBS[o.job] || JOBS.none).ch], `Lv.${o.lv} ${(JOBS[o.job] || JOBS.none).n} 모험가 (이름은 서로 안 보여요)\n${PAL.has(o.id) ? '우리와 동맹인 부족입니다. 같이 다니면 공격력 +10%' : '다른 플레이어의 부족입니다.'}`, [
  ...(PAL.has(o.id) ? [['협약 끊기', () => { closeDlg(); askBreakPal(o); }]] : [['협약 제안', () => { sendReq(o, 'ally'); closeDlg(); }]]), ['맞짱 신청', () => { sendReq(o, 'duel'); closeDlg(); }], ['1:1 거래', () => { sendTradeReq(o); closeDlg(); }],
  ['인사 이모트', () => { emote(6); closeDlg(); }], ['그냥 갈게', closeDlg]]); }

// ───── 도전 과제 ─────
const nAlly = () => Object.values(SAVED_T).filter(t => t.st === 'ally').length;
const ACH = [
  ['k10', '첫 사냥꾼', '몬스터 10마리 처치', () => P.kills >= 10, 100], ['k100', '학살자', '몬스터 100마리 처치', () => P.kills >= 100, 800], ['k1000', '환장 학살자', '몬스터 1000마리 처치', () => P.kills >= 1000, 6000],
  ['lv10', '어엿한 모험가', '레벨 10', () => P.lv >= 10, 300], ['lv50', '고인물', '레벨 50', () => P.lv >= 50, 3000], ['lv100', '환장 고인물', '레벨 100', () => P.lv >= 100, 10000], ['lv200', '만렙… 환장하겠네', '레벨 200', () => P.lv >= 200, 50000],
  ['job', '변신!', '처음으로 변신하기', () => P.job !== 'none', 100], ['boss', '대마왕 격파', '김뼈다귀 쓰러뜨리기', () => P.st.boss >= 1, 1000], ['boss5', '뼈다귀 수집가', '김뼈다귀 5번 쓰러뜨리기', () => P.st.boss >= 5, 5000],
  ['ch10', '상자 사냥꾼', '보물상자 10개 열기', () => P.st.chest >= 10, 300], ['chg', '금빛 행운', '황금 상자 열기', () => P.st.gchest >= 1, 500], ['mimic', '물렸다!', '미믹 만나기', () => P.st.mimic >= 1, 300],
  ['tree1', '나무꾼', '나무 한 그루 쓰러뜨리기', () => P.st.tree >= 1, 50], ['tree50', '벌목왕', '나무 50그루 쓰러뜨리기', () => P.st.tree >= 50, 1500], ['rock20', '석공', '바위 20개 부수기', () => P.st.rock >= 20, 800],
  ['found', '부족장', '부족 세우기 (또는 가입)', () => !!P.tribe, 200], ['b10', '건축가', '건물 10개 짓기', () => P.st.built >= 10, 500], ['b50', '도시계획가', '건물 50개 짓기', () => P.st.built >= 50, 3000],
  ['vill', '마을이다!', '부족을 마을로 키우기', () => myLv() >= 2, 1000], ['city', '도시의 꿈', '부족을 도시로 키우기', () => myLv() >= 5, 8000], ['empire', '환장 제국', '부족을 제국으로 키우기', () => myLv() >= 7, 30000],
  ['crew', '한 식구', '부족원 3명 모으기', () => !!P.tribe && tribeMembers(P.tribe).length >= 3, 1500],
  ['fire', '불멍', '모닥불 곁에서 1분 쉬기', () => P.st.fire >= 60, 200], ['meat', '고기는 진리', '꼬치구이 먹기', () => P.st.meat >= 1, 100], ['nap', '꿀잠', '침낭에서 낮잠', () => P.st.nap >= 1, 100],
  ['ally1', '외교관', '떠돌이 부족과 협약', () => nAlly() >= 1, 800], ['ally5', '평화주의자', '떠돌이 부족 5곳과 협약', () => nAlly() >= 5, 4000],
  ['conq1', '정복자', '떠돌이 부족 정복', () => P.conq >= 1, 1500], ['conq5', '대족장', '떠돌이 부족 5곳 정복', () => P.conq >= 5, 8000],
  ['merc', '용병 대장', '용병 부르기', () => P.st.merc >= 1, 300], ['tax', '세금 징수원', '공물 걷기', () => P.st.tax >= 1, 300],
  ['raid', '기지 방어', '습격 막아내기', () => P.st.raid >= 1, 600], ['raid5', '철벽 방어', '습격 5번 막아내기', () => P.st.raid >= 5, 4000],
  ['duel', '맞짱 승리', '플레이어와 맞짱 이기기', () => P.wins >= 1, 800], ['pally', '친구 부족', '다른 플레이어와 협약', () => PAL.size >= 1, 500],
  ['north', '북쪽 끝으로', '환장리에서 북쪽으로 300m', () => P.st.north >= 300, 600], ['east', '동쪽 끝으로', '환장리에서 동쪽으로 300m', () => P.st.east >= 300, 600], ['far', '방랑자', '환장리에서 1000m 떨어지기', () => P.st.far >= 1000, 5000],
  ['enh10', '강화의 신', '무기 +10 강화', () => P.enh >= 10, 3000], ['rich', '부자', '10만 골드 모으기', () => P.gold >= 100000, 5000],
  ['ore10', '광부', '광석 10개 캐기', () => P.st.ore >= 10, 400], ['deep10', '심연의 광부', '갱도 지하 10층 도달', () => (P.st.deep || 0) >= 10, 1500], ['deep30', '땅속 끝까지', '갱도 지하 30층 도달', () => (P.st.deep || 0) >= 30, 5000], ['gem', '반짝반짝', '보석 얻기', () => P.res.gem >= 1 || P.st.gem >= 1, 800],
  ['w2', '새 무기', '무기를 2단계로 업그레이드', () => Object.values(P.wt).some(t => t >= 2), 500], ['w4', '전설의 무기', '무기를 4단계까지 업그레이드', () => Object.values(P.wt).some(t => t >= 4), 10000],
  ['store', '곳간 열쇠', '부족 창고 짓기', () => P.builds.some(b => b.k === 'house_beige'), 500], ['wall', '만리장성', '성벽 20개 쌓기', () => P.builds.filter(b => /^wall|palisade/.test(b.k)).length >= 20, 2000],
  ['farm', '농부', '밀 10번 수확', () => P.st.farm >= 10, 800], ['inv1', '약탈자', '다른 플레이어 마을 약탈하기', () => P.st.loot >= 1, 3000],
  ['tame1', '조련사', '동물 길들이기', () => P.st.tame >= 1, 500], ['ride', '말 위의 모험가', '동물 타고 달리기', () => P.st.ride >= 1, 300], ['gun1', '총잡이', '활이나 총 만들기', () => P.st.gun >= 1, 800], ['smelt10', '제련공', '주괴 10개 굽기', () => P.st.smelt >= 10, 600],
  ['die', '환장하겠네', '처음으로 쓰러지기', () => P.st.die >= 1, 50], ['emo', '표정 부자', '이모트 10번 쓰기', () => P.st.emo >= 10, 100],
];
const ACHI = { deep10: 'RockSpike', deep30: 'Explosion', k10: 'Cut', k100: 'Counter', k1000: 'Death', lv10: 'Upgrade', lv50: 'AttackUpgrade', lv100: 'DefenseUpgrade', lv200: 'LuckUpgrade', job: 'Permutation', boss: 'Necromancy', boss5: 'BookDeath', ch10: 'Money', chg: 'Alchemy', mimic: 'Vision',
  tree1: 'Harvest', tree50: 'BookPlant', rock20: 'BookRock', found: 'Ring', b10: 'Repair', b50: 'Interact', vill: 'Amulet', city: 'BookLight', empire: 'Explosion', crew: 'Dish', fire: 'BookFire', meat: 'Cook', nap: 'Moon',
  ally1: 'Talk', ally5: 'Sing', conq1: 'Helmet', conq5: 'Armor', merc: 'Hook', tax: 'Scroll', raid: 'Guard', raid5: 'BookWind', duel: 'Punch', pally: 'Shuriken', north: 'Snow', east: 'Sun', far: 'Rain',
  enh10: 'MagicWeapon', store: 'Money', wall: 'Guard', farm: 'Harvest', inv1: 'AttackUpgrade', rich: 'Money', ore10: 'Mine', gem: 'Kunai', w2: 'Camouflage', w4: 'Mist', die: 'Downgrade', emo: 'Talk', tame1: 'Harvest', ride: 'BookWind', gun1: 'AttackUpgrade', smelt10: 'BookFire' };
let achT = 0, lastTLv = -1;
function checkAch() { questTick(); const tx = P.x / TS, ty = P.y / TS; if (!INTR) P.st.north = Math.max(P.st.north, Math.round(VY - ty)); if (!INTR) P.st.east = Math.max(P.st.east, Math.round(tx - VX)); if (!INTR) P.st.far = Math.max(P.st.far, Math.round(Math.hypot(tx - VX, ty - VY)));
  for (const [id, n, d, ok, g] of ACH) { if (P.ach[id]) continue; let done = false; try { done = !!ok(); } catch (e) {} if (!done) continue;
    P.ach[id] = 1; P.gold += g; gainExp(Math.round(g / 2)); banner('도전 과제 달성!', `${n} · +${g}G`); sfx('bonus', .5); log(`도전 과제 「${n}」 달성! +${g}G`, 'sys'); save(); break; }
  const tl = myLv(); if (P.tribe && lastTLv >= 0 && tl > lastTLv) { banner(`${tribeName()} 성장!`, `${TLV[tl][1]}(으)로 커졌습니다 · 땅이 넓어지고 새 건물이 열렸어요`); sfx('levelup', .55); questEvent('village'); rebuildSets(); } lastTLv = P.tribe ? tl : -1; }
function openAch() { const box = $('achl'); box.textContent = ''; const done = ACH.filter(a => P.ach[a[0]]).length; $('achg').textContent = `${done} / ${ACH.length} 달성 · 달성하면 골드와 경험치 보상`;
  for (const [id, n, d, , g] of [...ACH].sort((a, b) => (P.ach[b[0]] ? 1 : 0) - (P.ach[a[0]] ? 1 : 0))) { const row = document.createElement('div'); row.className = 'row'; const ok = !!P.ach[id];
    const im = icoImg(`assets/ach/${ACHI[id] || 'Upgrade'}${ok ? '' : '_d'}.png`, 'aico');
    const t = document.createElement('div'); t.textContent = n + (ok ? ' · 달성' : ''); const sm = document.createElement('small'); sm.textContent = `${d} · 보상 ${g}G`; t.appendChild(sm); if (!ok) row.classList.add('locked'); row.append(im, t); box.appendChild(row); }
  $('achw').classList.remove('hidden'); }
// 보물상자
const CT = [
  { n: '낡은 상자', col: '#d8b98a', gm: 1, re: 180, tint: (r, g, b, L) => [L * 1.15, L * .8, L * .5] },
  { n: '보물 상자', col: '#ff9a7a', gm: 2.2, re: 300, tint: (r, g, b) => [b, g, r] },
  { n: '황금 상자', col: '#ffd24a', gm: 4.5, re: 480, tint: (r, g, b, L) => [Math.min(255, L * 1.6 + 45), Math.min(255, L * 1.3 + 25), L * .3] },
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
  const g = Math.round((25 + c.d * 6) * gm * rnd(.8, 1.4) * (hasEv('lucky') ? 2 : 1)); P.gold += g; window.__logA && window.__logA('chest', (c.tier === 2 ? '황금 ' : '') + '보물상자 · ' + g + 'G'); const exp = Math.round((15 + c.d * 5) * (1 + c.tier * .8)); gainExp(exp);
  const loot = [`${g}G`];
  const wd = 3 + c.tier * 4 + Math.floor(Math.random() * 4), st = c.tier * 3 + Math.floor(Math.random() * 3); P.res.w += wd; P.res.s += st; loot.push(`나무 ${wd}`); if (st) loot.push(`돌 ${st}`); loot.push(...oreDrop(c.x, c.y - 10, c.tier + 1, c.tier === 2 ? .25 : 0));
  if (c.tier >= 1 && Math.random() < (c.tier === 2 ? .35 : .12)) { P.enh++; loot.push(`무기 +${P.enh} 강화!`); }
  if (c.tier >= 1 && Math.random() < (c.tier === 2 ? .6 : .25)) { P.buff.rage = NOW + 30; loot.push('광기 30초'); }
  if (c.tier >= 1) { P.hp = Math.min(P.mhp, P.hp + P.mhp * .3); }
  let mimic = false; if (c.tier >= 1 && Math.random() < (c.tier === 2 ? .10 : .08)) { mimic = true; P.st.mimic++; const sp = { type: c.tier === 2 ? 'Cyclope' : 'Racoon', x: c.x, y: c.y + 6, lv: Math.max(4, Math.round(c.d / 4) + c.tier * 3), elite: true, mob: null, respawn: 9e9 }; c.mim = 1; later(.8, () => { const m = spawnMob(sp); m.name = '미믹 ' + m.t.n; m.aggro = true; }); }
  fx('circle', c.x, c.y - 8, { scale: 1.5 + c.tier * .5 }); if (c.tier === 2) fx('pillar', c.x, c.y - 14); sfx(c.tier ? 'levelup' : 'bonus', .5); if (c.tier === 2) shake(3);
  num(c.x, c.y - 20, `+${g}G`, '#ffd66b', true); num(c.x, c.y - 30, `+${exp} EXP`, '#b6f05a');
  toast(`${T.n}! ${loot.join(' · ')}`); log(`${T.n} 개봉: ${loot.join(', ')}`, 'k'); if (mimic) { banner('미믹이다!', '상자가 이빨을 드러냈습니다'); sfx('alert', .5); }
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
  pack: { n: '배낭', ic: 'it/Bag', d: '죽은 자리에 떨어진 배낭 · F로 통째로 줍기', nobag: 1 },
  w: { n: '나무', ic: 'it/log', res: 1, d: '건축 재료 · 화로 연료' }, s: { n: '돌', ic: 'it/stone', res: 1, d: '건축 재료 · 탄환·화살 재료' },
  pl: { n: '판자', ic: 'it/plank', res: 1, d: '벌목장에서 통나무를 켠 것 · 큰 건물·배·마구간 재료' },
  o_cu: { n: '구리 원석', ic: 'it/ore_cu', res: 1, ore: 'cu', d: '화로에 구우면 구리 주괴' }, o_fe: { n: '철광석', ic: 'it/ore_fe', res: 1, ore: 'fe', d: '화로에 구우면 철 주괴' },
  o_ag: { n: '은 원석', ic: 'it/ore_ag', res: 1, ore: 'ag', d: '화로에 구우면 은 주괴' }, o_au: { n: '금 원석', ic: 'it/ore_au', res: 1, ore: 'au', d: '화로에 구우면 금 주괴' }, o_mi: { n: '미스릴 원석', ic: 'it/ore_mi', res: 1, ore: 'mi', d: '화로에 구우면 미스릴 주괴' },
  cu: { n: '구리 주괴', ic: 'icon/BarCopper', res: 1, d: '가공된 금속 · 제작·건축 재료' }, fe: { n: '철 주괴', ic: 'icon/BarIron', res: 1, d: '가공된 금속 · 칼·총 재료' }, ag: { n: '은 주괴', ic: 'icon/BarSilver', res: 1, d: '가공된 금속' },
  au: { n: '금 주괴', ic: 'icon/BarGold', res: 1, d: '가공된 금속' }, mi: { n: '미스릴 주괴', ic: 'icon/BarMithril', res: 1, d: '전설의 금속' }, gem: { n: '보석', ic: 'icon/GemRed', res: 1, d: '반짝반짝' },
  grain: { n: '곡식', ic: 'it/SeedBig1', life: 40 * MIN, rot: 20 * MIN, food: [12, 0], d: '그냥 씹어도 되지만 모닥불에서 밥을 지으면 훨씬 배불러요 · 동물 먹이' },
  seed: { n: '씨앗', ic: 'it/Seed1', life: 60 * MIN, rot: 30 * MIN, d: '밭고랑에 심어요 (F)' },
  meal: { n: '밥', ic: 'it/Onigiri', life: 20 * MIN, rot: 10 * MIN, food: [40, 0], d: '든든한 밥 한 그릇' },
  water: { n: '물', ic: 'it/Water', life: 30 * MIN, rot: 10 * MIN, food: [0, 35], d: '마시면 수분 회복 · 밭에 뿌리면 쑥쑥 · 동물 물' },
  herb: { n: '약초', ic: 'it/TeaLeaf', life: 15 * MIN, rot: 10 * MIN, food: [4, 0], heal: .08, d: '씹으면 살짝 회복 · 섬 약초와 함께 양조 솥에 올리면 체력 물약' },
  rawmeat: { n: '날고기', ic: 'it/Beaf', life: 8 * MIN, rot: 7 * MIN, food: [10, 0], raw: 1, d: '모닥불에 구워 먹어요. 날로 먹으면 배탈 · 육식 동물 먹이' },
  meat: { n: '구운 고기', ic: 'it/Meat', life: 25 * MIN, rot: 15 * MIN, food: [35, 0], heal: .15, d: '육즙 가득 · 육식 동물 먹이' },
  milk: { n: '우유', ic: 'it/MilkPot', life: 15 * MIN, rot: 10 * MIN, food: [15, 25], d: '길들인 젖소에서 짜요' },
  grass: { n: '꼴(풀)', ic: 'it/Grass', life: 20 * MIN, rot: 10 * MIN, d: '말·소·당나귀 먹이 · 저장고에 덮으면 음식이 오래가요 · 3개로 붕대 · 풀숲을 베면 나와요' },
  rod: { n: '낚싯대', ic: 'i/w_Stick', d: '옛날 낚싯대 (낚시는 없어졌어요) · 상인에게 팔 수 있어요' },
  ration: { n: '전투식량', ic: 'it/Onigiri', life: 120 * MIN, rot: 60 * MIN, food: [55, 10], heal: .1, d: '부엌 화덕에서 밥 1 + 구운 고기나 구운 생선 1 → 2개 · 오래가는 든든한 도시락 (전쟁 필수)' },
  fish: { n: '생선', ic: 'it/Fish', life: 12 * MIN, rot: 8 * MIN, food: [8, 0], raw: 1, d: '물고기를 사냥하면 나와요 · 모닥불에 구우면 구운 생선' },
  cfish: { n: '구운 생선', ic: 'it/Fish', life: 25 * MIN, rot: 15 * MIN, food: [32, 4], heal: .12, d: '노릇노릇 구운 생선 · 든든해요' },
  btea: { n: '보리차', ic: 'icon/GoldCup', life: 60 * MIN, rot: 30 * MIN, food: [5, 45], warm: 1, d: '모닥불·솥에 곡식 2 + 물 1 → 2잔 · 목마름이 쭉 · 몸이 따뜻해져요' },
  htea: { n: '약초차', ic: 'i/LifePot', life: 60 * MIN, rot: 30 * MIN, food: [0, 20], heal: .25, cure: 1, d: '모닥불·솥에 약초 2 + 물 1 · 체력 25% · 배탈이 나아요' },
  sikhye: { n: '식혜', ic: 'it/MilkPot', life: 45 * MIN, rot: 20 * MIN, food: [20, 35], d: '모닥불·솥에 곡식 1 + 우유 1 + 물 1 → 2잔 · 배도 차고 목도 축여요' },
  rwater: { n: '강물', ic: 'i/WaterPot', life: 30 * MIN, rot: 10 * MIN, food: [0, 30], dirty: 1, d: '물가에서 뜬 날물 · 그냥 마시면 배탈 날 수 있어요 · 모닥불에 끓이면 깨끗한 물 (우물 물은 바로 마셔도 돼요)' },
  ice: { n: '얼음', ic: 'ach/Snow', life: 6 * MIN, rot: 4 * MIN, melt: 1, d: '집 저장고에 넣으면 음식이 아주 오래가요 · 가방에선 금방 녹아 물이 돼요 · 갱도 돌덩이에서 나와요' },
  g_hoe: { n: '철 괭이', ic: 'it/Hoe', good: 'smith', d: '제철 특산품 · 가방에 있으면 밀 수확 곡식 +2' }, g_pick: { n: '강철 곡괭이', ic: 'it/Pickaxe', good: 'smith', d: '제철 특산품 · 가방에 있으면 광석 캐는 힘 +1' },
  g_sickle: { n: '날 선 낫', ic: 'it/Sickle', good: 'smith', d: '제철 특산품 · 가방에 있으면 약초 +1' }, g_hammer: { n: '대장 망치', ic: 'icon/ToolHammer', good: 'smith', d: '제철 특산품 · 시장에서 잘 팔려요' },
  g_crate: { n: '튼튼한 나무 상자', ic: 'it/CrateEmpty', good: 'wood', d: '목조 특산품 · 집 저장고에 넣으면 저장고 +5칸 (한 번)' }, g_can: { n: '나무 물뿌리개', ic: 'it/WateringCan', good: 'wood', d: '목조 특산품 · 시장에서 잘 팔려요' },
  g_shovel: { n: '나무 삽', ic: 'it/Shovel', good: 'wood', d: '목조 특산품 · 시장에서 잘 팔려요' }, g_chest: { n: '조각 궤짝', ic: 'it/chest', good: 'wood', d: '목조 특산품 · 비싼 공예품' },
  g_yaki: { n: '꼬치구이 묶음', ic: 'it/Yakitori', good: 'cook', life: 90 * MIN, rot: 30 * MIN, food: [60, 0], heal: .2, d: '요리 특산품 · 아주 든든해요 (유통기한 있음)' },
  g_bento: { n: '도시락 꾸러미', ic: 'it/Bag', good: 'cook', life: 80 * MIN, rot: 30 * MIN, food: [70, 30], d: '요리 특산품 · 밥과 물을 한 번에 (유통기한 있음)' },
  g_cup: { n: '금 술잔', ic: 'icon/GoldCup', good: 'jewel', d: '세공 특산품 · 아주 비싸게 팔려요' }, g_jbox: { n: '보석함', ic: 'it/LittleTreasureChest', good: 'jewel', d: '세공 특산품 · 가장 비싼 공예품' },
  band: { n: '붕대', ic: 'ui/sk_Heal', life: 90 * MIN, rot: 30 * MIN, heal: .1, band: 1, d: '피가 나는 걸 멈추고 체력 10% 회복 · 꼴(풀) 3개로 만들어요' },
  arrow: { n: '화살', ic: 'it/Arrow', life: 60 * MIN, rot: 30 * MIN, ammo: 1, d: '활에 씀 · 오래되면 휘어서 사라져요' },
  bullet: { n: '탄환', ic: 'it/bullet', life: 40 * MIN, rot: 20 * MIN, ammo: 1, d: '총에 씀 · 화약이 눅눅해지면 사라져요' },
  c_sword: { n: '철검', ic: 'w/Sword', wp: 'Sword', pow: 1.35, d: '든든한 기본 칼' }, c_axe: { n: '전투 도끼', ic: 'w/Axe', wp: 'Axe', pow: 1.45, chop: 2, d: '나무가 두 배로 잘 베여요' },
  c_katana: { n: '강철 카타나', ic: 'w/Katana', wp: 'Katana', pow: 1.6, crit: .08, d: '치명타 +8%' }, c_big: { n: '대검', ic: 'w/BigSword', wp: 'BigSword', pow: 1.95, d: '묵직한 한 방' },
  c_bow: { n: '사냥 활', ic: 'it/Bow', gun: 'arrow', wp: 'Bow', pow: 1.3, cd: .5, spd: 230, proj: 'arrow', d: '화살을 쏴요 (J·클릭)' },
  c_pistol: { n: '화승 권총', ic: 'it/Pistol', gun: 'bullet', wp: 'Pistol', pow: 2.4, cd: .6, spd: 330, proj: 'bullet', bang: 1, d: '탕! 탄환 1발' },
  c_rifle: { n: '엽총', ic: 'it/Rifle', gun: 'bullet', wp: 'Rifle', pow: 3.8, cd: 1.1, spd: 400, proj: 'bullet', pierce: 1, bang: 1, d: '관통하는 묵직한 한 발' },
  c_smg: { n: '연발총', ic: 'it/Smg', gun: 'bullet', wp: 'Smg', pow: 1.25, cd: .16, spd: 360, proj: 'bullet', bang: 1, d: '드르륵 연사' },
  c_bow2: { n: '장궁', ic: 'it/Bow2', gun: 'arrow', wp: 'Bow2', pow: 1.9, cd: .7, spd: 290, proj: 'arrow', pierce: 1, range: 1.1, d: '멀리 날아가 적을 꿰뚫는 큰 활' },
  c_revolver: { n: '리볼버', ic: 'it/Pistol', gun: 'bullet', wp: 'Revolver', pow: 3.2, cd: .8, spd: 360, proj: 'bullet', bang: 1, d: '권총보다 묵직한 한 발' },
  c_shotgun: { n: '산탄총', ic: 'it/Rifle', gun: 'bullet', wp: 'Shotgun', pow: 1.1, cd: 1.3, spd: 330, proj: 'bullet', bang: 1, pellets: 5, spread: .13, cost: 2, range: .3, d: '탄환 2발로 5개 알갱이가 퍼져 나가요 · 가까이서 최강' },
  c_sniper: { n: '저격총', ic: 'it/Rifle', gun: 'bullet', wp: 'Sniper', pow: 7, cd: 2, spd: 600, proj: 'bullet', pierce: 1, bang: 1, range: 1.3, d: '느리지만 아주 멀리, 아주 세게 관통' },
  c_auto: { n: '자동소총', ic: 'it/Smg', gun: 'bullet', wp: 'Auto', pow: 1.9, cd: .2, spd: 380, proj: 'bullet', bang: 1, d: '빠르고 센 연사 · 미스릴이 들어가요' },
};
for (const k in IT) { const it = IT[k]; if (/^c_/.test(k)) { it.life = 30 * MIN; it.rot = 60 * MIN; it.deg = 1; } }
// 재료 얻는 법 (길들이기·제작·건설·가방에서 보여줘요)
const GET = { w: '나무 앞에서 J(공격)로 베기 · 큰 나무일수록 많이 나와요', s: '바위·돌덩이를 J로 때리기 · 폐광 바위에서도 나와요',
  o_cu: '환장리 서북쪽 환장 폐광에서 곡괭이질(J) · 얕은 층에 많아요', o_fe: '폐광 1층부터 · 조금 깊을수록 많아요', o_ag: '폐광 깊은 층 (지하 4층부터 잘 나와요)', o_au: '폐광 더 깊은 층 (지하 7층부터)', o_mi: '폐광 아주 깊은 층 (지하 12층부터)',
  cu: '구리 원석 2 + 나무 1을 화로(F)·환장리 대장장이에게서 굽기', fe: '철광석 2 + 나무 1을 화로(F)·환장리 대장장이에게서 굽기', ag: '은 원석 2 + 나무 1을 화로에서 굽기', au: '금 원석 2 + 나무 1을 화로에서 굽기', mi: '미스릴 원석 2 + 나무 1을 화로에서 굽기',
  gem: '폐광 바위를 깨면 가끔 · 깊을수록 잘 나와요', grain: '밭에서 수확 (씨앗 심기 → 물 주기 → 2분 뒤 F) · 상자·감자 할매에게서도', seed: '감자 할매(F) · 밭을 수확하면 같이 나와요 · 상자',
  water: '바다·호수·우물 옆에서 F로 뜨기', rwater: '예전에 뜬 강물 · 요리 솥에서 끓이면 물', herb: '들판 풀숲의 약초를 F로 뽑기 · 부족 약초밭',
  rawmeat: '동물(닭·돼지·소·멧돼지…)을 사냥하면 떨어져요', meat: '날고기를 모닥불(F)에서 굽기', meal: '곡식 2개를 모닥불(F)에서 밥 짓기',
  grass: '풀숲·덤불을 J로 베면 꼴(풀)이 나와요 · 밭 수확 때도', milk: '길들인 젖소에게 F → 우유 짜기', ice: '폐광 지하 2층부터 돌덩이를 깨면 나와요', ration: '부엌 화덕: 밥 1 + 구운 고기나 생선 1', btea: '모닥불·솥: 곡식 2 + 물 1', htea: '모닥불·솥: 약초 2 + 물 1', sikhye: '모닥불·솥: 곡식 1 + 우유 1 + 물 1', fish: '물속 물고기를 잡으면 (J로 공격)', cfish: '생선을 모닥불·화덕에서 굽기', band: '꼴(풀) 3개로 만들기 (가방 I → 꼴 → 붕대 만들기)',
  arrow: '화로·모루에서 나무 2 + 돌 1 → 화살 10개', bullet: '화로·모루에서 구리 주괴 1 + 돌 2 → 탄환 12개', g: '몬스터 사냥 · 시장(K)에서 팔기 · 퀘스트' };
// 모든 아이템의 쓰는 곳 (가방에서 보여줘요)
const USE = { w: '건물·성벽 짓기 · 화살 · 주괴 굽는 땔감', s: '건물·성벽 · 모래주머니 · 화살·탄환', o_cu: '화로에서 구리 주괴로', o_fe: '화로에서 철 주괴로', o_ag: '화로에서 은 주괴로', o_au: '화로에서 금 주괴로', o_mi: '화로에서 미스릴 주괴로',
  cu: '활·탄환·총 · 대장간 · 무기 강화', fe: '칼·도끼·총 · 무기 강화', ag: '카타나·대검·엽총 · 무기 강화', au: '대검·연발총 · 금 술잔 · 무기 강화', mi: '최고 단계 무기 강화', gem: '수정탑 · 보석함 · 최고 강화',
  grain: '밥 짓기 · 보리차·식혜 · 말·소·돼지 먹이', seed: '밭에 심기 · 닭·앵무새·개구리 먹이', meal: '먹기 · 전투식량', water: '마시기 · 밭에 물 · 양조 · 동물 물', rwater: '끓여서 물로', herb: '약초차 · 물약 · 배탈 치료',
  rawmeat: '구워서 구운 고기 · 들개·사자 먹이', meat: '먹기 · 전투식량 · 육식 동물 먹이', milk: '마시기 · 식혜', grass: '붕대 · 말·소 먹이 · 저장고 덮개', ice: '저장고에 넣어 음식 오래 보관', band: '출혈 멈추기',
  arrow: '활 쏘기', bullet: '총 쏘기', fish: '구워서 구운 생선', cfish: '먹기 · 전투식량', ration: '먹기 (전쟁 때 최고)', btea: '마시기 (몸이 따뜻)', htea: '마시기 (체력·배탈)', sikhye: '마시기 (배+물)',
  g_hoe: '밀 수확 +2 · 시장', g_pick: '광석 캐는 힘 +1 · 시장', g_sickle: '약초 +1 · 시장', g_hammer: '시장에서 비싸게', g_crate: '저장고 +5칸', g_can: '물 1개로 밭 8칸 (보통 4칸) · 시장', g_shovel: '시장에서 비싸게', g_chest: '시장에서 비싸게',
  g_yaki: '먹기 (아주 든든)', g_bento: '먹기 (밥+물)', g_cup: '시장에서 아주 비싸게', g_jbox: '시장에서 가장 비싸게' };
const getTxt = k => GET[k] ? `${(IT[k] || {}).n || (k === 'g' ? '골드' : k)}: ${GET[k]}` : '';
const RESK = Object.keys(IT).filter(k => IT[k].res), isRes = k => !!(IT[k] && IT[k].res);
const GUNS = new Set(['Pistol', 'Rifle', 'Smg', 'Bow', 'Bow2', 'Revolver', 'Shotgun', 'Sniper', 'Auto']);
for (const [g, p] of [['Pistol', 'it/Pistol'], ['Rifle', 'it/Rifle'], ['Smg', 'it/Smg'], ['Bow', 'it/Bow'], ['Bow2', 'it/Bow2'], ['Revolver', 'it/Pistol'], ['Shotgun', 'it/Rifle'], ['Sniper', 'it/Rifle'], ['Auto', 'it/Smg']]) { IMGS['w_' + g] = p; WNAMES.add(g); }
for (const k in IT) IMGS['ic_' + k] = IT[k].ic;
const itQ = e => { const d = IT[e.k]; if (!d || !d.life) return 1; const age = Date.now() - e.t; return age < d.life ? 1 : Math.max(0, 1 - (age - d.life) / d.rot); };
const MAXSLOT = 60;
let uidSeq = Date.now() % 1e6;
function bag(k) { if (isRes(k)) return P.res[k] || 0; let n = 0; for (const e of P.inv) if (e.k === k && itQ(e) > 0) n += e.n; return n; }
function bagAdd(k, n, t = Date.now(), quiet) { if (IT[k]) dexAdd('i', k); if (!IT[k] || n <= 0) return true; if (isRes(k)) { P.res[k] = (P.res[k] || 0) + n; return true; }
  if (IT[k].deg) { let ok = true; for (let i = 0; i < n; i++) { if (P.inv.length >= MAXSLOT) { dropLocal(k, 1, P.x, P.y, t); ok = false; continue; } P.inv.push({ k, n: 1, t, u: ++uidSeq }); } if (!ok && !quiet) toast('가방이 꽉 차서 바닥에 떨어뜨렸어요'); return ok; }
  const e = P.inv.find(e => e.k === k && !e.u && canStackT(k, e.t, t)); if (e) { e.t = Math.round((e.t * e.n + t * n) / (e.n + n)); e.n += n; return true; }
  if (P.inv.length >= MAXSLOT) { dropLocal(k, n, P.x, P.y, t); if (!quiet) toast('가방이 꽉 차서 바닥에 떨어뜨렸어요'); return false; } P.inv.push({ k, n, t }); return true; }
function bagTake(k, n) { if (isRes(k)) { const v = Math.min(n, P.res[k] || 0); P.res[k] -= v; return { n: v, q: 1, t: Date.now() }; }
  const list = P.inv.filter(e => e.k === k && itQ(e) > 0).sort((a, b) => a.t - b.t); let got = 0, qs = 0, t = Date.now();
  for (const e of list) { if (got >= n) break; const v = Math.min(n - got, e.n); e.n -= v; got += v; qs += itQ(e) * v; t = Math.min(t, e.t); }
  P.inv = P.inv.filter(e => e.n > 0); if (P.eq && !P.inv.some(e => e.u === P.eq)) P.eq = 0; return { n: got, q: got ? qs / got : 0, t }; }
let spoilT = 0;
function invClean() { if (!Array.isArray(P.inv)) P.inv = []; if (NOW < spoilT) return; spoilT = NOW + 1; invMerge(); const gone = {}; P.inv = P.inv.filter(e => { if (itQ(e) > 0) return true; gone[e.k] = (gone[e.k] || 0) + e.n; return false; }); if (gone.ice) { const n = gone.ice; delete gone.ice; bagAdd('water', n, Date.now(), true); toast(`얼음 ${n}개가 녹아 물이 됐어요 · 얼음은 집 저장고에 넣어야 오래가요`); hint('ice'); }
  const g = Object.entries(gone); if (g.length) { hint('spoiled'); for (const [k, n] of g) { const d = IT[k]; toast(d.deg ? `${d.n}이(가) 녹슬어 부서졌어요` : `${d.n} ${n}개가 ${d.ammo ? '못 쓰게 돼서' : '상해서'} 버렸어요`); } if (P.eq && !P.inv.some(e => e.u === P.eq)) { P.eq = 0; buildBar(); } sfx('cancel', .25); save(); if (!$('invw').classList.contains('hidden')) openInv(true); } }
const fmtMin = ms => ms >= 60 * MIN ? `${Math.floor(ms / 60 / MIN)}시간 ${Math.round(ms / MIN % 60)}분` : ms >= MIN ? `${Math.ceil(ms / MIN)}분` : `${Math.ceil(ms / 1000)}초`;
function freshTxt(e) { const d = IT[e.k]; if (!d.life) return d.res ? '썩지 않아요' : ''; const age = Date.now() - e.t, q = itQ(e);
  if (age < d.life) return `${d.deg ? '새것' : '신선'} · ${fmtMin(d.life - age)} 뒤부터 ${d.deg ? '녹슬기 시작' : '상하기 시작'}`;
  return d.deg ? `녹스는 중 · 성능 ${Math.round((.4 + .6 * q) * 100)}% · ${fmtMin(d.rot * q)} 뒤 부서짐` : `상하는 중 ${Math.round(q * 100)}% · ${fmtMin(d.rot * q)} 뒤 사라짐`; }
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
  if (!g.mag || NOW - g.born < .55 || P.dead) continue; if (!bagFits(g.k, g.t)) { if (Math.hypot(P.x - g.x, P.y - g.y) < 20 && NOW > (window.__fullT || 0)) { window.__fullT = NOW + 5; toast('가방이 꽉 찼어요 · 칸을 비우면 주울 수 있어요'); } continue; } const dx = P.x - g.x, dy = P.y - 4 - g.y, d = Math.hypot(dx, dy); if (d > 64) continue;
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
async function pickShared(g) { if (g.busy) return; g.busy = 1; if (g.k !== 'pack' && P.inv.length >= MAXSLOT && !isRes(g.k)) { toast('가방이 꽉 찼어요'); g.busy = 0; return; }
  if (DB) { try { const sn = await DB.doc('drops/' + g.id).get(); if (!sn.exists) { GD.delete(g.id); toast('누가 먼저 주워갔어요!'); return; } await DB.doc('drops/' + g.id).delete(); } catch (e) { g.busy = 0; toast((e && e.keep) || '줍지 못했어요'); return; } }
  GD.delete(g.id); if (g.k === 'pack') { const mine = P.pack && P.pack.id === g.id; let kinds = 0; for (const k in g.c) { kinds++; if (!bagAdd(k, g.c[k])) dropLocal(k, g.c[k], P.x, P.y); } if (mine) P.pack = null;
    num(P.x, P.y - 26, mine ? '배낭 되찾음!' : `배낭 털기 +${kinds}종`, '#ffe08a', true); sfx('bonus', .4); log(mine ? `내 배낭을 되찾았어요 (${kinds}종)` : `누군가 떨어뜨린 배낭을 털었어요! (${kinds}종)`, 'k'); save(); if (!$('invw').classList.contains('hidden')) openInv(true); return; }
  bagAdd(g.k, g.n, g.t); num(P.x, P.y - 26, `+${g.n} ${IT[g.k].n}`, '#ffe08a'); sfx('coin', .35, 1.3); if (g.by && g.by !== MYID) log(`누군가 떨어뜨린 ${IT[g.k].n} ${g.n}개를 주웠어요`, 'k'); save(); if (!$('invw').classList.contains('hidden')) openInv(true); }
function dropFromBag(sel, n) { let k, t; if (sel.res) { k = sel.k; n = Math.min(n, P.res[k] || 0); if (n <= 0) return; P.res[k] -= n; t = Date.now(); }
  else { const e = P.inv.find(x => x === sel.e); if (!e) return; k = e.k; t = e.t; n = Math.min(n, e.n); e.n -= n; if (!e.n) P.inv.splice(P.inv.indexOf(e), 1); if (P.eq && e.u === P.eq && !e.n) { P.eq = 0; buildBar(); } }
  dropShared(k, n, t); hint('drop'); toast(`${IT[k].n} ${n}개를 바닥에 버렸어요 · 아무나 주워갈 수 있어요`); save(); openInv(true); }

// ───── 가방 창 ─────
let invSel = null;
function invSlots() { const out = []; for (const k of RESK) if ((P.res[k] || 0) > 0) out.push({ k, res: 1, n: P.res[k] });
  const ord = k => IT[k].deg ? 0 : IT[k].ammo ? 1 : IT[k].food ? 2 : 3; for (const e of [...P.inv].sort((a, b) => ord(a.k) - ord(b.k) || a.k.localeCompare(b.k) || a.t - b.t)) out.push({ k: e.k, e, n: e.n }); return out; }
function openInv(keep) { const box = $('invl'), det = $('invd'); box.textContent = ''; det.textContent = ''; invClean(); hint('fresh');
  const sl = invSlots(); if (keep && invSel) invSel = sl.find(s => (invSel.e ? s.e === invSel.e : s.res && s.k === invSel.k)) || null; else if (!keep) invSel = null;
  $('invg').textContent = `칸 ${P.inv.length}/${MAXSLOT} (+ 재료) · 음식·물·약초는 상해서 사라지고, 칼·총은 녹슬어 약해지다 부서져요 · 버린 물건은 다른 사람도 주울 수 있어요`;
  for (const s of sl) { const d = IT[s.k], b = document.createElement('button'); b.type = 'button'; b.className = 'islot' + (invSel === s ? ' sel' : '') + (s.e && s.e.u && s.e.u === P.eq ? ' eq' : ''); b.title = d.n;
    b.append(icoImg('assets/' + d.ic + '.png', '')); const n = document.createElement('span'); n.className = 'n'; n.textContent = s.n > 1 || s.res ? s.n : ''; b.appendChild(n);
    if (s.e && d.life) { const q = itQ(s.e), fr = document.createElement('span'); fr.className = 'fr'; const i = document.createElement('i'); const age = Date.now() - s.e.t; i.style.width = (age < d.life ? 100 : q * 100) + '%'; i.style.background = age < d.life ? '#7dd34a' : q > .5 ? '#e8c23a' : '#e8483a'; fr.appendChild(i); b.appendChild(fr); }
    b.addEventListener('click', () => { invSel = s; sfx('move', .2); openInv(true); }); box.appendChild(b); }
  if (!sl.length) { const d = document.createElement('div'); d.textContent = '가방이 비었어요'; box.appendChild(d); }
  if (invSel) { const s = invSel, d = IT[s.k], row = document.createElement('div'); row.className = 'row'; row.append(icoImg('assets/' + d.ic + '.png', 'rico'));
    const t = document.createElement('div'); t.textContent = `${d.n} ×${s.n}`; const sm = document.createElement('small'); sm.textContent = [d.d, s.e ? freshTxt(s.e) : '썩지 않아요', d.pow ? `공격력 ×${(d.pow * (s.e ? .4 + .6 * itQ(s.e) : 1)).toFixed(2)}` : ''].filter(Boolean).join(' · '); t.appendChild(sm); if (USE[s.k]) { const u2 = document.createElement('small'); u2.className = 'how'; u2.style.color = '#7a3a10'; u2.textContent = '쓰는 곳 · ' + USE[s.k]; t.appendChild(u2); } if (GET[s.k]) { const g2 = document.createElement('small'); g2.className = 'how'; g2.textContent = '얻는 법 · ' + GET[s.k]; t.appendChild(g2); } row.appendChild(t);
    const btn = (l, fn, red) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (red ? ' red' : ''); b.textContent = l; b.addEventListener('click', fn); row.appendChild(b); };
    if (d.food || d.heal || d.use) btn(d.use || (d.band ? '붕대 감기' : d.food && d.food[1] && !d.food[0] ? '마시기' : '먹기'), () => { consume(s.k); openInv(true); }); if (s.k === 'grass') btn('붕대 만들기 (풀 3)', () => { craftBand(); openInv(true); });
    if (d.pow) btn(s.e.u === P.eq ? '내려놓기' : '장착', () => { P.eq = s.e.u === P.eq ? 0 : s.e.u; buildBar(); sfx(P.eq ? 'slash2' : 'move', .35); toast(P.eq ? `${d.n} 장착!${d.gun ? ` (${IT[d.gun].n} ${bag(d.gun)}개)` : ''}` : '무기를 내려놨어요'); sendFx('eq'); save(); openInv(true); });
    btn('1개 버리기', () => dropFromBag(s, 1), true); if (s.n > 1) btn(s.res ? `${Math.min(10, s.n)}개 버리기` : '전부 버리기', () => dropFromBag(s, s.res ? 10 : s.n), true); det.appendChild(row); }
  $('invw').classList.remove('hidden'); }
function consume(k) { const d = IT[k]; if (!bag(k)) return; if (window.__logA) window.__logA('eat', d.n); if (d.use) { useItem3(k); return; } if (d.food) { const [h, t] = d.food; if (h && !t && P.hun >= 98 && !(k === 'herb' && P.sick > 0)) { toast('배불러요'); return; } if (t && !h && P.thr >= 98) { toast('목마르지 않아요'); return; } }
  const r = bagTake(k, 1), q = r.q; if (d.food) { P.hun = Math.min(100, P.hun + d.food[0] * q); P.thr = Math.min(100, P.thr + d.food[1] * q); }
  if (d.heal) heal(d.heal * q); let msg = `${d.n} ${d.food && d.food[1] && !d.food[0] ? '꿀꺽' : '냠냠'}${q < 1 ? ` (상해서 효과 ${Math.round(q * 100)}%)` : ''}`;
  { const ch = d.raw ? .4 : d.dirty ? .3 : q < .5 ? .5 : q < .85 && d.food ? .15 : 0; if (Math.random() < ch) { getSick(d.raw ? 50 : d.dirty ? 40 : 60); msg += ' · 배탈 났어요! (약초를 먹으면 나아요)'; } }
  if ((k === 'herb' || IT[k].cure) && P.sick > 0) { P.sick = 0; msg += ' · 배탈이 나았어요'; } if (d.band) { const b = P.bleed > 0; P.bleed = 0; msg = b ? '붕대를 감았어요 · 피가 멎었어요' : '붕대를 감았어요'; } if (k === 'meal' || k === 'meat' || IT[k].warm) { P.warmT = NOW + 150; P.tmp = Math.min(100, (P.tmp || 0) + 12); msg += ' · 몸이 따뜻해져요'; }
  toast(msg); sfx('heal', .35, d.food && d.food[1] ? 1.5 : 1.2); num(P.x, P.y - 24, d.food && d.food[1] && !d.food[0] ? '수분 ↑' : '배부름 ↑', d.food && d.food[1] && !d.food[0] ? '#7ac8ff' : '#ffb766'); save(); }

// ───── 제련 (원석 → 주괴) · 제작 (주괴 → 칼·총) ─────
const SMELT = ['cu', 'fe', 'ag', 'au', 'mi'];
const RECIPES = [['c_sword', { fe: 3, w: 2 }, 1], ['c_axe', { fe: 3, w: 3 }, 1], ['c_katana', { fe: 4, ag: 1 }, 1], ['c_big', { fe: 6, ag: 2, au: 1 }, 1],
  ['c_bow', { w: 6, cu: 1 }, 1], ['arrow', { w: 2, s: 1 }, 10], ['c_pistol', { fe: 4, cu: 3, w: 2 }, 1], ['c_rifle', { fe: 7, cu: 3, w: 4, ag: 1 }, 1], ['c_smg', { fe: 8, ag: 3, au: 1 }, 1], ['bullet', { cu: 1, s: 2 }, 12],
  ['c_bow2', { w: 8, fe: 2, ag: 1 }, 1], ['c_revolver', { fe: 5, cu: 3, ag: 2, w: 2 }, 1], ['c_shotgun', { fe: 8, cu: 4, w: 5 }, 1], ['c_sniper', { fe: 10, cu: 3, ag: 3, au: 2, w: 4 }, 1], ['c_auto', { fe: 10, ag: 4, au: 2, mi: 1 }, 1]];
let craftMode = 'forge';
function smeltOre(id, max) { const o = 'o_' + id, n = Math.min(max, Math.floor((P.res[o] || 0) / 2), P.res.w || 0); if (!n) { toast(`${IT[o].n} 2개 + 나무 1개가 필요해요`); sfx('cancel', .3); return; }
  P.res[o] -= n * 2; P.res.w -= n; const smul = myVT() === 'smith' ? 2 : 1; P.res[id] += n * smul; P.st.smelt = (P.st.smelt || 0) + n; sfx('fire', .5, .8); shake(1); fx('flam', P.x + rnd(-6, 6), P.y - 14, { scale: .7 }); burst('spark', P.x, P.y - 10, 6, { up0: 60, up1: 120 });
  num(P.x, P.y - 24, `${IT[id].n} +${n * smul}`, '#ffe08a'); toast(`${IT[o].n} ${n * 2}개를 구워 ${IT[id].n} ${n * smul}개 (나무 ${n}개 땔감)${smul > 1 ? ' · 대장간 마을 2배' : ''}`); save(); openCraft(craftMode); }
function canCraft(c) { for (const k in c) if ((P.res[k] || 0) < c[k]) return false; return true; }
function craft(r) { const [k, c, n] = r; if (!canCraft(c)) { toast('재료가 모자라요'); sfx('cancel', .3); return; } if (IT[k].deg && P.inv.length >= MAXSLOT) { toast('가방이 꽉 찼어요'); return; }
  for (const x in c) P.res[x] -= c[x]; bagAdd(k, n); if (IT[k].gun) P.st.gun = (P.st.gun || 0) + 1; P.st.craft = (P.st.craft || 0) + 1;
  sfx('impact', .5, 1.2); later(.15, () => sfx('impact', .45, 1.5)); later(.3, () => sfx('levelup', .35, 1.3)); burst('spark', P.x, P.y - 10, 10, { up0: 60, up1: 140 }); fx('circle', P.x, P.y - 8, { scale: 1.2 });
  banner(`${IT[k].n} 완성!`, IT[k].deg ? '가방(I)에서 장착하세요 · 오래 두면 녹슬어요' : `${n}개 · 가방에 넣었어요`); save(); openCraft(craftMode); }
function openCraft(mode) { craftMode = mode; const box = $('craftl'); box.textContent = ''; const full = mode !== 'mini';
  $('crafth').textContent = full ? '화로 · 모루 (제련·제작)' : '미니 화로 (제련)'; $('craftg').textContent = `광석은 바로 못 써요. 화로에 구워 주괴로 만든 뒤 ${full ? '모루에서 칼·총을 만들어요' : '대장간(제철소·환장리 대장장이)에서 칼·총을 만들어요'} · 나무 ${P.res.w} · 돌 ${P.res.s}`;
  const h = document.createElement('b'); h.className = 'sub'; h.textContent = '제련: 원석 2 + 나무 1 → 주괴 1'; box.appendChild(h);
  for (const id of SMELT) { const o = 'o_' + id, row = document.createElement('div'); row.className = 'row'; row.append(icoImg('assets/' + IT[o].ic + '.png', 'rico'), icoImg('assets/' + IT[id].ic + '.png', 'rico'));
    const t = document.createElement('div'); t.textContent = `${IT[o].n} → ${IT[id].n}`; const sm = document.createElement('small'); sm.textContent = `원석 ${P.res[o] || 0}개 · 주괴 ${P.res[id] || 0}개`; t.appendChild(sm); row.appendChild(t);
    for (const [l, m] of [['1개 굽기', 1], ['10개 굽기', 10]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + ((P.res[o] || 0) < 2 ? ' off' : ''); b.textContent = l; b.addEventListener('click', () => smeltOre(id, m)); row.appendChild(b); } box.appendChild(row); }
  const h2 = document.createElement('b'); h2.className = 'sub'; h2.textContent = full ? '제작: 주괴로 칼·활·총 만들기' : '제작은 대장간에서 (제철소 · 환장리 대장장이)'; box.appendChild(h2);
  for (const r of RECIPES) { const [k, c, n] = r, d = IT[k], row = document.createElement('div'); row.className = 'row'; if (!full) row.classList.add('locked'); row.append(icoImg('assets/' + d.ic + '.png', 'rico'));
    const t = document.createElement('div'); t.textContent = `${d.n}${n > 1 ? ` ×${n}` : ''}`; const sm = document.createElement('small'); sm.textContent = `${d.d}${d.pow ? ` · 공격력 ×${d.pow}` : ''}`; t.appendChild(sm);
    const cs = document.createElement('span'); cs.className = 'cost'; cs.style.justifyContent = 'flex-start'; for (const x in c) { const s = document.createElement('span'); s.append(icoImg('assets/' + IT[x].ic + '.png', 'ci'), document.createTextNode(`${c[x]}`)); if ((P.res[x] || 0) < c[x]) s.className = 'lack'; cs.appendChild(s); } t.appendChild(cs); { const lk = Object.keys(c).filter(x => (P.res[x] || 0) < c[x]); if (lk.length) { const h = document.createElement('small'); h.className = 'how'; h.textContent = '모자란 재료 얻는 법 · ' + lk.map(getTxt).join(' / '); t.appendChild(h); } } row.appendChild(t);
    if (full) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (canCraft(c) ? '' : ' off'); b.textContent = '만들기'; b.addEventListener('click', () => craft(r)); row.appendChild(b); } box.appendChild(row); }
  $('craftw').classList.remove('hidden'); }

// ───── 원거리 무기 (활·총) ─────
function fireGun() { const d = eqD(); if (!d || !d.gun) return false; if (P.dead || NOW < (P.cds.atk || 0) || NOW < P.moveLock) return true;
  const cost = d.cost || 1; if (bag(d.gun) < cost) { if (NOW > (P.cds.noammo || 0)) { P.cds.noammo = NOW + 1.5; toast(`${IT[d.gun].n}이(가) 없어요 · 대장간에서 만들어요`); sfx('cancel', .3); } return true; }
  let best = null, bd = 160; for (const m of mobs) { if (!hostile(m)) continue; const dd = Math.hypot(m.x - P.x, m.y - P.y); if (dd < bd) { bd = dd; best = m; } } if (best && !moveVec() && NOW - (P.aimT || -9) > .05) P.dir = dirOf(best.x - P.x, best.y - P.y);
  bagTake(d.gun, cost); P.cds.atk = NOW + d.cd; P.combat = NOW; P.gunKick = NOW + .1; gunShot(PC, d, eqQ()); sendFx('gun'); return true; }
function gunShot(c, d, q) { const [dx, dy] = DV[c.e.dir]; const n = d.pellets || 1; for (let i = 0; i < n; i++) proj(c, d.proj, d.spd, d.pow * q, { pierce: !!d.pierce, life: d.range || .8, spread: (i - (n - 1) / 2) * (d.spread || 0) });
  if (d.bang) { fx('sparkp', c.e.x + dx * 14, c.e.y - 8 + dy * 8, { fps: 40 }); fx('smoke', c.e.x + dx * 16, c.e.y - 8 + dy * 8, { scale: .35, add: false, alpha: .6 }); sfx('impact', .45, 2.1); sfx('launch', .3, .7); if (!c.remote) shake(1); } else sfx('launch', .35, 1.3); }
function drawGun(name, x, y, dir, kick) { const im = IMG['w_' + name]; if (!im) return; const [dx, dy] = DV[dir]; ctx.save(); ctx.translate(Math.round(x + dx * 5 - cam.x), Math.round(y - 7 + dy * 3 - cam.y));
  if (dir === 2) ctx.scale(-1, 1); else if (dir === 0) ctx.rotate(Math.PI / 2); else if (dir === 1) ctx.rotate(-Math.PI / 2);
  if (name === 'Bow' || name === 'Bow2') ctx.rotate(Math.PI / 2); ctx.drawImage(im, Math.round(-3 - kick * 3), Math.round(-im.height / 2)); ctx.restore(); }

// ───── 동물: 야생 · 길들이기 · 타기 · 같이 싸우기 ─────
const AN = {
  horse: { n: '말', im: 'Horse', side: 'Horse_s', ride: 2, food: ['grain', 'grass'], spd: 46, hp: 2, tame: 3, pass: 1 },
  horseb: { n: '흑마', im: 'HorseB', side: 'HorseB_s', ride: 2.2, food: ['grain', 'grass'], spd: 52, hp: 2.3, tame: 4, pass: 1 },
  donkey: { n: '당나귀', im: 'Donkey', side: 'Donkey_s', ride: 1.6, food: ['grass', 'grain'], spd: 36, hp: 2.2, tame: 2, pass: 1 },
  cow: { n: '젖소', im: 'Cow', side: 'Cow_s', food: ['grass', 'grain'], spd: 24, hp: 2.6, tame: 2, pass: 1, milk: 1, meat: 3 },
  pig: { n: '돼지', im: 'Pig', food: ['grain'], spd: 30, hp: 1.6, tame: 2, pass: 1, meat: 3 },
  chicken: { n: '닭', im: 'Chicken', food: ['seed', 'grain'], spd: 34, hp: .6, tame: 1, pass: 1, meat: 1 },
  dog: { n: '들개', im: 'Dog', food: ['meat', 'rawmeat'], spd: 54, hp: 1.2, tame: 2, atk: .9, neu: 1, meat: 1 },
  boar: { n: '멧돼지', im: 'Boar', food: ['grain', 'rawmeat'], spd: 48, hp: 2.2, tame: 3, atk: 1.2, ride: 1.7, neu: 1, meat: 3 },
  monkey: { n: '원숭이', im: 'Monkey', food: ['grain'], spd: 52, hp: 1, tame: 2, atk: .7, pass: 1 },
  hyena: { n: '하이에나', im: 'Hyena', food: ['rawmeat', 'meat'], spd: 54, hp: 1.5, tame: 3, atk: 1.1, meat: 1 },
  lion: { n: '사자', im: 'Lion', side: 'Lion_s', food: ['meat', 'rawmeat'], spd: 50, hp: 3.6, tame: 4, atk: 2, ride: 2.1, weak: 1, meat: 2 },
  croc: { n: '악어', ms: 'Croc', food: ['fish', 'rawmeat'], spd: 40, hp: 3, tame: 3, atk: 1.4, ride: 1.5, swim: 1, neu: 1, weak: 1, meat: 2 },
  eagle: { n: '독수리', ms: 'Eagle', food: ['fish', 'rawmeat'], spd: 64, hp: 1.4, tame: 3, atk: 1.2, fly: 1, ride: 1.6, neu: 1, meat: 1 },
  parrot: { n: '앵무새', im: 'Parrot', food: ['seed', 'grain'], spd: 46, hp: .6, tame: 2, pass: 1, meat: 1 },
  fish: { n: '물고기', im: 'Fish', food: ['seed'], spd: 40, hp: .5, tame: 1, pass: 1, swim: 1, aqua: 1, still: 1, notame: 1, drop: 'fish', meat: 1 }, // 물가에서 J로 잡아요
  frog: { n: '개구리', im: 'Frog', food: ['seed'], spd: 36, hp: .6, tame: 1, pass: 1, swim: 1, meat: 1 },
};
for (const k in AN) { const a = AN[k]; if (a.ms) { a.im = a.ms; IMGS['m_' + a.ms] = 'm/' + a.ms; IMGS['anf_' + k] = 'm/' + a.ms + '_f'; } else { IMGS['an_' + a.im] = 'an/' + a.im; IMGS['anf_' + k] = 'an/' + a.im + '_f'; } if (a.side) IMGS['an_' + a.side] = 'an/' + a.side;
  MT['A_' + k] = { n: (a.pass ? '' : '야생 ') + a.n, s: 'a', sp: k, spd: a.spd, r: k === 'lion' || k === 'cow' ? 8 : 6, h: k === 'lion' ? 18 : 13, hpM: a.hp, passive: !!a.pass, neutral: !!a.neu, fly: !!a.fly, swim: !!a.swim, aqua: !!a.aqua }; }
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
function tameMob(m) { if (m.dead) return; const a = AN[m.t.sp]; if (P.pets.length >= MAXPET) { toast(`동물은 ${MAXPET}마리까지 데리고 다닐 수 있어요 (풀어주기로 자리 만들기)`); return; }
  if (a.weak && m.hp > m.mhp * .35) { tameHelp(m, `${a.n}는 너무 사나워요! 먼저 때려서 체력을 35% 아래로 깎은 뒤 먹이를 주세요.`); sfx('alert', .3); return; }
  const f = a.food.find(k => bag(k) > 0); if (!f) { tameHelp(m, `먹이가 없어요! ${a.food.map(k => IT[k].n).join(' 또는 ')}이(가) 가방에 있어야 해요.`); sfx('cancel', .3); return; }
  bagTake(f, 1); m.tp = (m.tp || 0) + 1; m.aggro = false; m.flee = 0; m.stun = NOW + 1.2; m.dir = dirOf(P.x - m.x, P.y - m.y); m.emoH = { k: 'emoH', t: NOW + 1.3 }; sfx('voice2', .35, 1.4);
  if (m.tp < a.tame) { num(m.x, m.y - m.h - 6, `${IT[f].n} 냠! ♥ ${m.tp}/${a.tame}`, '#ff9ab0'); return; }
  m.dead = true; m.deadAt = NOW - .55; m.sp.respawn = NOW + 90; const pet = { u: ++uidSeq, sp: m.t.sp, x: m.x, y: m.y, hun: 80, thr: 80, zero: 0, stay: 0, dir: 0, walk: 0, moving: false, hf: 1, cd: 0, atk: 0, nm: a.n };
  P.pets.push(pet); P.st.tame = (P.st.tame || 0) + 1; burst('spark', m.x, m.y - 8, 12); fx('circle', m.x, m.y - 6, { scale: 1.4 }); sfx('bonus', .5);
  P.st['tame_' + m.t.sp] = (P.st['tame_' + m.t.sp] || 0) + 1; dexAdd('a', m.t.sp); window.__logA && window.__logA('tame', a.n); banner(`${a.n} 길들이기 성공!`, `${a.ride ? 'V로 타기 · ' : ''}${a.atk ? '같이 싸워요 · ' : ''}${a.milk ? 'F로 우유 짜기 · ' : ''}배고픔·목마름을 챙겨주세요`); save(); }
function tameHelp(m, why) { const a = AN[m.t.sp], done = m.tp || 0;
  const txt = `${why}\n\n길들이는 법: ${a.n} 앞에서 F를 눌러 먹이를 ${a.tame}번 주면 친구가 돼요 (지금 ♥${done}/${a.tame})${a.weak ? ' · 사나운 동물은 먼저 체력을 35% 아래로' : ''}\n\n먹이 얻는 법\n` + a.food.map(k => `· ${getTxt(k)} (가방에 ${bag(k)}개)`).join('\n') + `\n\n친구가 되면: ${[a.ride ? `타고 다니기 (V, 속도 ×${a.ride})` : '', a.atk ? '같이 싸우기' : '', a.milk ? '우유 짜기' : '', '밥·물을 챙겨줘야 해요'].filter(Boolean).join(' · ')}`;
  showDlg({ x: P.x, y: P.y, free: true }, `${a.n} 길들이기`, IMG['anf_' + m.t.sp], txt, [['알겠어요', closeDlg]]); }
function petFood(p, kind) { const a = AN[p.sp]; if (kind === 'water') { if (!bag('water')) { toast('물이 없어요 · 물가나 우물에서 떠 오세요'); return; } const r = bagTake('water', 1); p.thr = Math.min(100, p.thr + 60 * r.q); fx('water', p.x, p.y - 8, { scale: .5 }); sfx('magic', .3, 1.6); toast(`${p.nm}에게 물을 줬어요`); }
  else { const f = a.food.find(k => bag(k) > 0); if (!f) { toast(`먹이가 없어요: ${a.food.map(k => IT[k].n).join(' 또는 ')}`); return; } const r = bagTake(f, 1); p.hun = Math.min(100, p.hun + 50 * r.q); sfx('heal', .3, 1.4); toast(`${p.nm}에게 ${IT[f].n}을(를) 줬어요`); }
  p.emoH = { k: 'emoH', t: NOW + 1.2 }; save(); }
function openPetDlg(p) { const a = AN[p.sp], st = p.hun < 1 || p.thr < 1 ? `\n굶주려서 힘이 없어요! ${Math.ceil((300 - p.zero) / 60)}분 안에 챙기지 않으면 떠나요` : p.hun < 25 || p.thr < 25 ? '\n배고프거나 목말라해요' : '\n기분 좋아 보여요';
  const opts = [['밥·물 챙기기', () => { if (p.hun < 95) petFood(p, 'food'); if (p.thr < 95) petFood(p, 'water'); if (p.hun >= 95 && p.thr >= 95) toast(`${p.nm}는 배부르고 목도 안 말라요`); openPetDlg(p); }]];
  if (a.ride) opts.push([P.ride === p ? '내리기' : '타기', () => { closeDlg(); toggleRide(p); }]);
  if (a.milk) opts.push(['우유 짜기', () => { if (NOW < (p.milkT || 0)) { toast(`아직 우유가 안 찼어요 (${Math.ceil(p.milkT - NOW)}초)`); return; } if (p.hun < 40) { toast('배고파서 우유가 안 나와요. 먹이 먼저!'); return; } p.milkT = NOW + 120; p.hun -= 15; bagAdd('milk', 2); sfx('heal', .35, 1.6); toast('우유 2병을 짰어요'); openPetDlg(p); }]);
  opts.push([p.stay ? '따라와!' : '여기서 기다려', () => { p.stay = p.stay ? 0 : 1; toast(p.stay ? `${p.nm}가 여기서 기다려요` : `${p.nm}가 따라와요`); closeDlg(); save(); }]);
  opts.push(['더보기 ▾', () => showDlg(p, `${p.nm} · 더보기`, IMG['anf_' + p.sp], `먹이 얻는 법\n${a.food.map(k => '· ' + getTxt(k)).join('\n')}\n· ${getTxt('water')}\n\n물가에 두면 스스로 물을 마셔요.`, [
    ['풀어주기', () => { showDlg(p, `${p.nm}`, IMG['anf_' + p.sp], '정말 자연으로 돌려보낼까요?', [['풀어준다', () => { if (P.ride === p) toggleRide(p); P.pets.splice(P.pets.indexOf(p), 1); fx('smoke', p.x, p.y - 6, { add: false }); closeDlg(); toast(`${p.nm}를 풀어줬어요`); save(); }], ['아니요', () => openPetDlg(p)]]); }],
    ['돌아가기', () => openPetDlg(p)]])]);
  showDlg(p, `${p.nm}${P.ride === p ? ' (타는 중)' : ''}`, IMG['anf_' + p.sp], `[${a.n}] 배부름 ${Math.round(p.hun)} · 수분 ${Math.round(p.thr)}${a.atk ? ' · 같이 싸움' : ''}${a.ride ? ` · 탈것 (속도 ×${a.ride})` : ''}\n먹이: ${a.food.map(k => `${IT[k].n} ${bag(k)}개`).join(' · ')} · 물 ${bag('water')}개${st}`, opts); }
function toggleRide(p) { if (P.ride) { const r = P.ride; P.ride = null; r.x = P.x + 10; r.y = P.y + 2; if (blocked(r.x, r.y)) { r.x = P.x; } P.x -= 6; sfx('jump', .3); toast(`${r.nm}에서 내렸어요`); sendFx('ride'); return; }
  if (!p) { let bd = 30; for (const q of P.pets) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (AN[q.sp].ride && d < bd) { bd = d; p = q; } } if (!p) { toast('가까이에 탈 수 있는 동물이 없어요'); return; } }
  P.rv = [0, 0]; if (!AN[p.sp].ride) { toast('이 동물은 탈 수 없어요'); return; } if (INTR) { toast('안에서는 탈 수 없어요'); return; } if (p.hun < 5 || p.thr < 5) { toast(`${p.nm}가 너무 지쳤어요. 먹이와 물부터!`); return; }
  P.ride = p; p.stay = 0; P.x = p.x; P.y = p.y; P.st.ride = (P.st.ride || 0) + 1; sfx('jump', .4, .8); later(.1, () => sfx('voice2', .3, .6)); toast(AN[p.sp].fly ? `${p.nm} 타고 하늘로! 나무·강·바다 위로 날아가요 (건물·성벽은 못 넘어요 · V로 내리기)` : `${p.nm} 타기! (V로 내리기)`); sendFx('ride'); }
function updPets(dt) { if (!P.trail) P.trail = []; if (P._trI !== INTR) { P._trI = INTR; P.trail = []; } if ((!INTR || INTR.cave) && (!P.trail.length || Math.hypot(P.x - P.trail[P.trail.length - 1][0], P.y - P.trail[P.trail.length - 1][1]) > 4)) { P.trail.push([P.x, P.y]); if (P.trail.length > 80) P.trail.shift(); }
  let fi = 0; for (let i = P.pets.length - 1; i >= 0; i--) { const p = P.pets[i], a = AN[p.sp], riding = P.ride === p;
    const k = riding && P.moving ? 1.6 : 1; p.hun = Math.max(0, p.hun - dt / 15 * k); p.thr = Math.max(0, p.thr - dt / 11 * k);
    if (p.hun <= 0 || p.thr <= 0) { p.zero += dt; if (p.zero > 300) { if (riding) P.ride = null; P.pets.splice(i, 1); banner(`${p.nm}가 떠났어요…`, '배고프고 목말라서 야생으로 돌아갔습니다'); sfx('cancel', .5); save(); continue; } } else p.zero = 0;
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
  [...box.children].forEach((r, i) => { const p = P.pets[i]; if (!p) return; r.querySelector('b').textContent = `${p.nm}${P.ride === p ? ' · 타는 중' : p.stay ? ' · 대기' : ''}`; const g = r.querySelectorAll('.gb');
    g[0].firstChild.style.width = p.hun + '%'; g[0].lastChild.textContent = `밥 ${Math.ceil(p.hun)}`; g[1].firstChild.style.width = p.thr + '%'; g[1].lastChild.textContent = `물 ${Math.ceil(p.thr)}`; r.classList.toggle('warn', p.hun < 15 || p.thr < 15); }); }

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
  if (hv) { P.st.farm += hv; const g = hv * 3; P.gold += g; num(P.x, P.y - 30, `수확 ${hv}칸! +${g}G`, '#ffe08a', true); sfx('bonus', .4); }
  if (pl) toast(`씨앗 ${pl}개를 심었어요 · 물을 주면 4배 빨리 자라요`); if (wt) { toast(`밭 ${wt}칸에 물을 줬어요 (물 ${Math.ceil(wt / 4)}개 사용) · 2분 30초 동안 촉촉`); sfx('magic', .3, 1.7); }
  if (noSeed && !pl && !hv && !wt) toast('씨앗이 없어요 · 환장리 농부 할매에게 받거나 수확하면 나와요');
  else if (!pl && !hv && !wt) { const left = Math.min(...mine.filter(p => cropStage(p) >= 0 && cropStage(p) < 3).map(p => { const c = cropObj(pkey(p)); return (GROW - c.g) / (c.w > Date.now() ? 1 : .25); })); toast(isFinite(left) ? `아직 자라는 중 · 약 ${fmtMin(left)} 남음${bag('water') ? '' : ' (물이 있으면 빨리 자라요)'}` : '밭에 할 일이 없어요'); }
  save(); }
// 환장리 시범 농장 (농부 할매가 돌보는 밭)
const FARM = { x0: 72 + OX, y0: 47 + OY, w: 7, h: 3 };
function farmDemoStage(i) { const t = (NOW * .25 + i * 3.7) % 16; return t < 3 ? 0 : t < 7 ? 1 : t < 11 ? 2 : 3; }
const FARMER = { id: 'farmer', n: '농부 감자 할매', ch: 'OldMan3', x: (FARM.x0 + 3) * TS + 8, y: (FARM.y0 + FARM.h + 1) * TS + 8, dir: 1, act: 'farm', walk: 0, moving: false, gx: null, wait: 0 };
function updFarmer(dt) { const f = FARMER; if (Math.abs(f.x - P.x) > 600) return; f.moving = false; if (dlgOpen === f) { f.dir = dirOf(P.x - f.x, P.y - f.y); return; } if (NOW < f.wait) return;
  if (f.gx == null) { const i = Math.floor(Math.random() * FARM.w), j = Math.floor(Math.random() * FARM.h); f.gx = (FARM.x0 + i) * TS + 8; f.gy = (FARM.y0 + FARM.h) * TS + 6 + (j === 0 ? 0 : 0); f.ti = i; return; }
  const dx = f.gx - f.x, dy = f.gy - f.y, d = Math.hypot(dx, dy); if (d < 3) { f.gx = null; f.dir = 1; f.wait = NOW + rnd(2, 4); const px = (FARM.x0 + f.ti) * TS + 8, py = (FARM.y0 + 1) * TS + 8;
      if (Math.random() < .6) { fx('water', px, py, { scale: .45 }); sfx('magic', .15, 1.8); } else burst('grass', px, py + 4, 3, { up0: 30, up1: 70 }); return; }
  f.dir = dirOf(dx, dy); f.x += dx / d * 22 * dt; f.y += dy / d * 22 * dt; f.moving = true; f.walk += dt; }
function openFarmerDlg() { const left = Math.ceil(((P.farmGift || 0) + 10 * MIN - Date.now()) / 1000);
  showDlg(FARMER, FARMER.n, IMG['f_' + FARMER.ch], '어이구 왔는가. 농사는 이렇게 짓는 거여.\n① B 건설 → 밭고랑을 끌어서 깔고  ② F로 씨앗 심고  ③ 물을 주면(F) 4배 빨리 자라  ④ 다 익으면 F로 베서 떨어진 곡식을 주워\n⑤ 모닥불·화덕에서 곡식 2개로 밥 1그릇. 씨앗은 수확할 때 또 나오니 계속 돌리면 자급자족이여. 곡식·꼴은 말이랑 소도 잘 먹어.', [
    [left > 0 ? `씨앗 받기 (${fmtMin(left * 1000)} 뒤)` : '씨앗·물·밭고랑 받기', () => { if (Date.now() < (P.farmGift || 0) + 10 * MIN) { toast('조금 이따 다시 오게'); return; } P.farmGift = Date.now(); bagAdd('seed', 8); bagAdd('water', 5); bagAdd('grain', 4); const np = P.builds.filter(b => b.k === 'plot').length + kitN('plot'); if (np < 6) P.kit.plot = kitN('plot') + (6 - np); sfx('accept', .4); toast(np < 6 ? `씨앗 8 · 물 5 · 곡식 4 · 밭고랑 ${6 - np}개 받았어요 → B → 밭고랑 → 「배치」로 깔아요` : '씨앗 8 · 물 5 · 곡식 4 받았어요 (가방 I)'); hint('farm'); closeDlg(); save(); }],
    ['곡식 10개 팔기 (+40G)', () => { if (bag('grain') < 10) { toast('곡식이 10개 있어야 해'); return; } bagTake('grain', 10); P.gold += 40; sfx('coin', .4); toast('곡식 판 돈 +40G'); }], ['고마워요', closeDlg]]); }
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
function enterCave(b, dp = 1, up) { if (isBty(MYID)) { toast('현상범은 동굴에 숨을 수 없어요!'); sfx('cancel', .4); return; } window.__logA && window.__logA('cave', `동굴 ${dp}층`); if (P.ride) toggleRide(); const prev = INTR && INTR.cave ? INTR : null; if (prev) clearCave();
  const cave = makeCave(b, dp); cave.back = prev ? prev.back : doorOf(b); cave.key = b.tx + ',' + b.ty; cave.skey = cave.key + ',' + dp; cave.tb = ownerOf(b); INTR = cave;
  if (up && cave.hole) { P.x = (cave.hole.tx + 1.5) * TS; P.y = (cave.hole.ty + 3.8) * TS; } else { P.x = (IOX + cave.dx + 1) * TS; P.y = (cave.H - 3) * TS + 4; }
  P.dir = up ? 0 : 1; cam.x = P.x - VWp / 2; cam.y = P.y - VHp / 2; sfx('move', .4, .7); later(.1, () => sfx('impact', .2, .6)); fx('smoke', P.x, P.y - 6, { scale: .8, add: false });
  if (dp > (P.st.deep || 0)) P.st.deep = dp; later(1.2, () => { hint(dp >= 4 ? 'deep' : 'cave'); hint('oreshare'); }); if (window.__NET) window.__NET.cave(cave.skey, b.pub ? 1 : 0);
  const MN = ['구리', '철', '은', '금', '미스릴'];
  banner(`${b.pub ? '환장 폐광' : '광산 갱도'} 지하 ${dp}층`, `${MN[cave.top]}까지 나와요 · 몬스터 Lv.${cave.spawns.length ? cave.spawns[0].lv : '?'}~ · 구멍(F)으로 더 깊이${dp % 10 === 0 ? ' · ⚠ 보스층' : ''}`); }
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
  if (flag && myT() && myT().leader === MYID) log('🚩 부족 깃발을 빼앗겼어요… T(부족) 창에서 새 깃발을 만들 수 있어요', 'k');
  log(quiet ? `💥 자리를 비운 사이 전쟁으로 내 건물 ${n}채가 부서져 사라졌어요` : `💥 내 건물이 전쟁에서 부서져 완전히 사라졌어요${P.builds.some(baseB) ? '' : ' · 이제 건물이 없어서 환장리에서 부활해요'}`, 'k'); }
window.__G = { lostB(k, x, y) { if (!started) { LOSTB_Q.push([k, x, y]); return; } applyLost([[k, x, y]]); },
  lostBs(l) { const list = (Array.isArray(l) ? l : []).filter(e => Array.isArray(e)).map(e => [String(e[0]), e[1] | 0, e[2] | 0]); if (!started) { LOSTB_Q.push(...list); return; } applyLost(list, true); },
  ruins(l) { for (const k in l) { const [x, y] = k.split(',').map(Number); if (isFinite(x) && isFinite(y)) RUIN.set(K2(x, y), Date.now() + (+l[k] || 0)); } rebuildSets(); },
  ruin(k, ms, by) { const [x, y] = String(k).split(',').map(Number); if (!isFinite(x) || !isFinite(y) || RUIN.has(K2(x, y))) return; RUIN.set(K2(x, y), Date.now() + (+ms || 600000)); let hit = null, tb = ''; for (const b of P.builds) if (b.tx === x && b.ty === y) { hit = b; tb = P.tribe; } if (!hit) for (const [, w] of WB) for (const b of w.list) if (b.tx === x && b.ty === y) { hit = b; tb = w.tb; }
    rebuildSets(); if (!hit) return; if (Math.hypot((x + hit.w / 2) * TS - P.x, (y + hit.h) * TS - P.y) < 400) boomAt(hit, !isWallB(hit.k)); if (tb && tb === P.tribe && by !== MYID) { banner0(`우리 ${bName(hit)}이(가) 부서졌다!`, '10분 뒤 다시 세워져요 · 침략자를 쫓아내요!'); sfx('alert', .6); window.__underAttack = NOW + 240; } },
  chat(m) { if (!m || m.id === MYID || typeof m.s !== 'string') return; const t = hasInfo(m.s) ? '(개인정보라 가려졌어요)' : censor(m.s.slice(0, 80)); chatLine(`${m.room ? '[방] ' : ''}${String(m.tb || '떠돌이').slice(0, 16)} 모험가`, t, m.room ? 'room' : '');
    for (const [, o] of others) if (o.id === m.id) { o.chat = t; o.chatUntil = Date.now() + 7000; } },
  chatno() { toast('채팅은 1초에 한 번만 보낼 수 있어요'); },
  warst(m) { const mine = (P.tribe && (P.tribe === m.ab || P.tribe === m.bb)) || (INV && INV.T.id === m.bb); if (!mine) return; const a = String(m.a || '떠돌이 무리').slice(0, 16), b = String(m.b || '').slice(0, 16), n = m.need | 0;
    toast(`⚔ ${a} ${m.da | 0}/${n} 쓰러짐 · ${b} ${m.db | 0}/${n} 쓰러짐 — 먼저 ${n}번 쓰러지는 쪽이 져요`); },
  warend(m) { if (P.tribe && (P.tribe === m.wb || P.tribe === m.lb)) warMe = 0; const W = String(m.w || '떠돌이 무리').slice(0, 16), L = String(m.l || '').slice(0, 16), meW = (P.tribe && P.tribe === m.wb) || m.wp === MYID, meL = P.tribe && P.tribe === m.lb;
    const why = m.why === 'flag' ? `${L}의 부족 깃발이 부서졌어요!` : m.why === 'razed' ? `${L}의 건물이 전부 무너졌어요` : m.why === 'defend' ? `${L}이(가) 5번 쓰러져 물러났어요` : `${L}이(가) 5번 쓰러졌어요`;
    const el = $('warban'); if (el) { el.querySelector('b').textContent = `🏆 ${W} 승리!`; el.querySelector('span').textContent = why; el.querySelector('small').textContent = !m.wb ? (meL ? '우리 부족이 졌어요… 부서진 건물은 사라졌어요. 부족을 만들어 쳐들어온 게 아니라 땅은 지켰어요' : meW ? '부족이 있었다면 영토를 차지했을 거예요! (부족을 만들고 쳐들어가면 땅을 가져와요)' : `${W}이(가) ${L}을(를) 무너뜨렸어요`) : meL ? '우리 부족이 졌어요… 땅을 모두 빼앗겼어요. 이제 환장리에서 부활해요. 다시 쳐들어가서 이기면 되찾아요!' : meW ? `${L}의 영토를 모두 차지했다!` : `${W}이(가) ${L}의 영토를 모두 차지했어요`;
      el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 6500); }
    if (meW) { sfx('bonus', .8); later(.3, () => sfx('levelup', .6)); for (let i = 0; i < 6; i++) later(i * .2, () => fx('pillar', P.x + rnd(-40, 40), P.y - 18 + rnd(-20, 10), { add: false })); P.st.warWin = (P.st.warWin || 0) + 1; if (INV) INV.until = NOW; }
    else if (meL) { sfx('cancel', .7); later(.3, () => sfx('alert', .5, .6)); shake(6); window.__underAttack = 0; } else sfx('alert', .5);
    if (meW || meL) WARUNTIL = 0; log(`🏆 전쟁 끝: ${W} 승리 · ${why}`, 'k'); setTimeout(() => { try { rebuildSets(); } catch (e) {} }, 800); save(); },
  war(m) { const mine = !!(INV && INV.T.id === m.bb), victim = m.bb && m.bb === P.tribe; if (P.tribe && (P.tribe === m.ab || P.tribe === m.bb)) warMe = Date.now() + 2 * 3600e3; warAnnounce(String(m.a || '누군가').slice(0, 16), String(m.b || '어느 부족').slice(0, 16), mine, victim);
    if (victim || (P.tribe && P.tribe === m.ab)) log('🚩 부족 깃발이 부서지면 바로 져요! 깃발을 지키세요', 'k'); if (mine) log('🚩 상대 부족 깃발을 부수면 바로 이겨요!', 'k'); },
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
function nickProblem(nm) { const s = String(nm || '').trim(); if (!s) return ''; if (hasBad(s)) return '욕이나 나쁜 말이 들어간 닉네임은 쓸 수 없어요';
  if (hasInfo(s) || /\d{3,}/.test(s)) return '전화번호·학교·SNS 같은 개인정보가 들어간 닉네임은 안 돼요';
  if (new RegExp(`^[${SURN}][가-힣]{1,2}$`).test(s.replace(/\s/g, ''))) return '실명처럼 보이는 닉네임은 안 돼요 (예: 김철수). 별명을 지어 주세요';
  if (/^(관리자|운영자|admin|gm)/i.test(s)) return '운영자처럼 보이는 닉네임은 안 돼요'; return ''; }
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
  if (n >= 6) { kickOut('정지 1시간', `${why} 경고가 6번 쌓여 1시간 동안 접속이 정지됐어요.`, 60); return; }
  if (n >= 3) { chatMute = Date.now() + 10 * MIN; banner('채팅 금지 10분', `${why} 경고 ${n}번 · 6번이면 접속 정지`); sfx('alert', .5); return; }
  banner(`경고 ${n}/6`, `${why} · 3번이면 채팅 금지, 6번이면 접속 정지`); sfx('alert', .4); }
function chatFilter(t) { if (Date.now() < chatMute) { toast(`채팅 금지 중이에요 (${fmtMin(chatMute - Date.now())} 남음)`); return null; }
  if (hasInfo(t)) { toast('개인정보(학교·반·전화번호·SNS·주소·실명)는 채팅으로 보낼 수 없어요. 신상이 털리면 현실에서 압박받을 수 있어요'); addStrike('개인정보 공유 시도'); return null; }
  if (hasBad(t)) { addStrike('욕설·나쁜 말'); return censor(t); } return t; }
// AFK · 수업 시간 · 정지 → 접속 종료
let lastAct = 0, afkWarned = false, kicked = false;
const markAct = () => { lastAct = NOW; afkWarned = false; };
addEventListener('keydown', markAct, true); addEventListener('pointerdown', markAct, true);
function kickOut(title, msg, banMin) { if (kicked) return; kicked = true; if (banMin) banFor(banMin, msg); try { save(); savePB(); } catch (e) {} started = false; keys.clear();
  $('kickh').textContent = title; $('kickt').textContent = msg; $('hud').classList.add('hidden'); WINS.forEach(id => $(id).classList.add('hidden')); closeDlg(); $('kickw').classList.remove('hidden'); sfx('cancel', .5); }
let ruleT = 0;
function updRules() { if (!lockSub && DB && window.NSRPG_ARTIFACT) { lockSub = true; try { DB.doc('cfg/lock').onSnapshot(sn => { const v = sn.exists ? sn.data() : {}; window.__G.setLock(v.on, v.msg); }, () => {}); } catch (e) {} } if (!started || NOW < ruleT) return; ruleT = NOW + 1;
  if (schoolLock()) { kickOut('지금은 접속이 잠겨 있어요', LOCK.msg || '운영자가 게임을 잠갔어요. 잠금이 풀리면 다시 들어와요!'); return; }
  const idle = NOW - lastAct; if (idle > AFK_KICK) { kickOut('자리 비움 (AFK)', '5분 동안 아무것도 안 해서 접속이 끊겼어요. AFK는 금지예요.'); return; }
  if (idle > AFK_WARN && !afkWarned) { afkWarned = true; banner('자리 비움 경고', '1분 안에 움직이지 않으면 접속이 끊겨요'); sfx('alert', .5); } }
// 필수 안내 (건너뛰기 없음 · 페이지마다 다 읽을 시간 · 마지막에 전부 동의)
const RPAGES = [
  ['이름 없는 Survival RPG에 온 걸 환영해요', 'ach/Ring', '시작하기 전에 꼭 지켜야 할 규칙이에요. 건너뛸 수 없어요.\n\n① 신상은 절대 공개하지 마세요\n실명·학교·학년/반·사는 곳·전화번호·SNS·얼굴 사진을 게임 안에서든 현실에서든 밝히지 마세요. 신상이 노출되면 게임에서 생긴 일로 현실에서 압박받을 수 있어요.\n그래서 이 게임에서는 서로 닉네임이 안 보여요. 채팅에 개인정보를 쓰면 자동으로 막히고 경고가 쌓여요.'],
  ['싸움은 게임 안에서만', 'ach/Helmet', '② 침략·약탈·놀리기는 이 게임의 재미예요. 마음껏 해도 돼요.\n하지만 하고 싶은 말은 게임 채팅으로만! 현실에서 따로 찾아가거나, 메신저·DM·단톡으로 따지면 안 돼요.\n\n③ 한쪽 팀으로 너무 몰리지 마세요\n한 부족에 사람이 몰리면 게임이 재미없어져요. 부족은 6명까지만 들어갈 수 있어요.\n\n④ 혼자 해도 괜찮아요\n부족 없이 혼자 자원을 모으고 집을 지어도 충분히 즐길 수 있어요.'],
  ['자원 모으는 법', 'ach/Harvest', '· 나무: 나무를 때리면(J·클릭) 쓰러지고 통나무가 떨어져요. 가까이 가면 저절로 주워요\n· 돌·원석: 바위를 때리거나, 환장리 서북쪽 「환장 폐광」 안에서 광맥을 캐요\n· 주괴: 원석은 바로 못 써요. 미니 화로·대장간(환장리 대장장이)에서 구워요 → 칼·활·총 제작\n· 꼴: 풀숲을 베면 나와요 (말·소 먹이)\n· 곡식: 농부 할매에게 씨앗 받기 → 밭고랑(B 건설)에 심기 → 물 주기 → 수확\n· 고기: 야생 동물 사냥 → 모닥불에 굽기 · 물: 물가·우물에서 F\n· 음식·무기는 오래 두면 상하거나 녹슬어요. 모은 건 가방(I)에서 확인!'],
  ['하면 정지되는 것', 'ach/Downgrade', '⑤ 수업 시간처럼 하면 안 되는 시간엔 하지 마세요\n운영자가 게임을 잠그면(점검·수업 시간 등) 접속이 막혀요.\n\n⑥ 친목질 금지 · AFK 금지\n끼리끼리 몰려다니며 다른 사람 따돌리기 금지. 5분 동안 아무것도 안 하면 자동으로 접속이 끊겨요.\n\n⑦ 약한 사람 괴롭히기 금지\nLv.5 미만 초보와 안전 지대(환장리 광장·건물 안)에 있는 사람은 공격할 수 없어요. 약한 사람만 골라 계속 괴롭히면 정지.\n\n⑧ 채팅은 고운 말로\n욕은 자동으로 가려지고 경고가 쌓여요. 3번이면 채팅 금지 10분, 6번이면 접속 정지 1시간.'],
  ['닉네임 규칙 · 약속하기', 'ach/Scroll', '⑨ 닉네임에 실명·욕·전화번호·학교 이름은 쓸 수 없어요. 별명을 지어 주세요.\n\n아래 약속에 모두 체크해야 시작할 수 있어요.'],
];
const RCHECK = ['내 신상(실명·학교·사는 곳·연락처)을 절대 밝히지 않을게요', '침략·놀리기 얘기는 게임 채팅으로만 하고 현실로 가져가지 않을게요', '수업 시간처럼 하면 안 되는 시간엔 하지 않을게요', '친목질·AFK·양학·학살을 하지 않을게요 (어기면 정지)', '채팅은 고운 말로 할게요'];
let rPage = 0, rTimer = 0, rDone = null;
function rulesOK() { try { return +localStorage.getItem(LS_RULES) >= RULESV; } catch (e) { return false; } }
function showRules(done) { rDone = done; rPage = 0; $('title').classList.add('hidden'); $('rulew').classList.remove('hidden'); renderRule(); }
function renderRule() { const [h, ic, body] = RPAGES[rPage], last = rPage === RPAGES.length - 1; $('ruleh').textContent = h; $('ruleic').src = `assets/${ic}.png`; $('rulet').textContent = body; $('rulep').textContent = `${rPage + 1} / ${RPAGES.length}`;
  const box = $('rulec'); box.textContent = ''; const btn = $('ruleBtn'); btn.disabled = true; btn.classList.add('off'); clearInterval(rTimer);
  if (last) { const upd = () => { const ok = [...box.querySelectorAll('input')].every(i => i.checked); btn.disabled = !ok; btn.classList.toggle('off', !ok); btn.textContent = ok ? '약속하고 시작하기' : '모두 체크해 주세요'; };
    for (const t of RCHECK) { const l = document.createElement('label'); l.className = 'rchk'; const i = document.createElement('input'); i.type = 'checkbox'; i.addEventListener('change', upd); l.append(i, document.createTextNode(t)); box.appendChild(l); } upd(); return; }
  let left = 6; const tick = () => { btn.textContent = left > 0 ? `천천히 읽어요… ${left}` : '다 읽었어요 · 다음'; if (left <= 0) { btn.disabled = false; btn.classList.remove('off'); clearInterval(rTimer); } left--; }; tick(); rTimer = setInterval(tick, 1000); }
function ruleNext() { if ($('ruleBtn').disabled) return; sfx('move', .3); if (rPage < RPAGES.length - 1) { rPage++; renderRule(); return; }
  try { localStorage.setItem(LS_RULES, String(RULESV)); } catch (e) {} $('rulew').classList.add('hidden'); const f = rDone; rDone = null; if (f) f(); else $('title').classList.remove('hidden'); }
function titleGate() { const b = banInfo(), msg = $('gatemsg'); if (b) { msg.textContent = `접속 정지 중 · ${fmtMin(b.until - Date.now())} 남음\n${b.why}`; msg.classList.remove('hidden'); return false; }
  if (schoolLock()) { msg.textContent = `운영자가 게임을 잠갔어요${LOCK.msg ? ' · ' + LOCK.msg : ''}`; msg.classList.remove('hidden'); return false; }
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
  tree: { id: 'n_tree', t: '나무꾼 데뷔', goal: { k: 'st', s: 'tree', n: 3, t: '나무 쓰러뜨리기' }, rew: { exp: 220, gold: 80 }, a: '집을 지으려면 나무가 있어야지! 아무 나무나 계속 때리면 쿵 하고 쓰러진다네.\n떨어진 통나무는 가까이 가면 저절로 주워져. 나무 3그루만 쓰러뜨려 보게.', p: '나무를 계속 때리게. 3그루!', d: '허허, 팔뚝이 굵어졌구먼! 그 통나무는 집도 짓고 화로 땔감도 된다네.' },
  ore: { id: 'n_ore', t: '환장 폐광 탐험', goal: { k: 'st', s: 'ore', n: 5, t: '원석 캐기 (환장 폐광)' }, rew: { exp: 350, gold: 120 }, a: '마을 서북쪽에 「환장 폐광」이 있다네. 입구 앞에서 F를 누르면 지하 갱도로 내려가지.\n안에 반짝이는 광맥 바위를 때려서 원석 5개만 캐 오게. 두더지 조심하고!', p: '폐광 안 반짝이는 바위를 때리게. 원석 5개!', d: '오오, 철광석까지 캤구먼! 근데 원석은 그대로는 못 쓴다네…' },
  smelt: { id: 'n_smelt', t: '불맛 제련', goal: { k: 'st', s: 'smelt', n: 3, t: '주괴 굽기 (대장장이·화로)' }, rew: { exp: 450, gold: 150 }, a: '원석은 화로에 구워야 주괴가 된다네. 쇠똥 영감(대장장이)한테 가서 「원석 굽기」를 해 보게.\n원석 2개 + 나무 1개 = 주괴 1개. 주괴 3개!', p: '대장장이한테 가서 원석을 굽게. 주괴 3개!', d: '반짝반짝한 주괴로구먼. 이제 뭐든 두드릴 수 있겠어.' },
  craft: { id: 'n_craft', t: '나만의 첫 무기', goal: { k: 'st', s: 'craft', n: 1, t: '대장간에서 무기·탄약 만들기' }, rew: { exp: 600, gold: 200, hp: 2 }, a: '주괴가 있으면 대장간에서 칼이든 활이든 만들 수 있지. 아무거나 하나 만들어 보게.\n만든 무기는 가방(I)에서 장착! 단, 오래 두면 녹슬어서 약해지니 아껴 두지 말고 쓰게.', p: '대장간(쇠똥 영감)에서 아무 무기나 만들게.', d: '그 칼 잘 빠졌구먼! 녹슬기 전에 실컷 휘두르게.' },
  farm: { id: 'n_farm', t: '농부 수업', goal: { k: 'st', s: 'farm', n: 2, t: '밭 수확하기' }, rew: { exp: 900, gold: 250, hp: 2 }, a: '이제 집도 있으니 밥은 스스로 벌어야지. 마을 동쪽 감자 할매한테 가면 씨앗이랑 밭고랑을 공짜로 준다네.\n① 할매에게 F → 씨앗·밭고랑 받기\n② B → 밭고랑 → 「배치」 → 땅을 클릭\n③ 밭 앞에서 F = 씨앗 심기, 한 번 더 F = 물 주기\n④ 2분쯤 지나 다 익으면 F로 수확!\n밭 2칸만 수확해 오게. 화살표가 할 일을 알려줄 걸세.', p: '할매 → 밭고랑 배치 → F 심기 → F 물 → 기다렸다가 F 수확. 2칸!', d: '자급자족의 시작이로구먼! 수확할 때 씨앗도 또 나오니 계속 돌리게.' },
  cook: { id: 'n_cook', t: '밥심', goal: { k: 'st', s: 'cook', n: 3, t: '모닥불·화덕에서 요리하기 (밥·구운 고기)' }, rew: { exp: 900, gold: 250 }, a: '곡식은 생으로 씹으면 배가 안 차. 모닥불이나 화덕에서 곡식 2개로 밥을 짓게.\n사냥한 날고기도 구우면 든든하지. 요리 3번!', p: '모닥불 옆에서 F! 밥이든 고기든 3번.', d: '냄새 좋구먼! 갓 만든 음식은 신선해서 오래 간다네.' },
  tame: { id: 'n_tame', t: '동물 친구', goal: { k: 'st', s: 'tame', n: 1, t: '야생 동물 길들이기 (먹이 들고 F)' }, rew: { exp: 1500, gold: 400 }, a: '들판에 말이며 소며 개며 잔뜩 돌아다니지? 먹이를 들고 가까이 가서 F를 누르면 친해진다네.\n말·소는 곡식이나 꼴, 개는 고기를 좋아하지. 한 마리 길들여 오게!', p: '먹이를 들고 동물에게 F. 하트가 다 차면 성공!', d: '귀여운 녀석이구먼! 밥이랑 물 안 주면 떠나니까 잘 챙기게.' },
  ride: { id: 'n_ride', t: '말 달리자', goal: { k: 'st', s: 'ride', n: 1, t: '동물 타기 (V)' }, rew: { exp: 1800, gold: 450 }, a: '말이나 당나귀를 길들였으면 V를 눌러 올라타 보게! 두 배는 빨라진다네.\n사자를 타는 미친 놈도 있다던데… 그건 자네 마음이고.', p: '탈 수 있는 동물을 길들이고 V!', d: '바람을 가르는 맛! 이제 대륙 끝까지 금방이겠어.' },
  hunt: { id: 'n_hunt', t: '사냥꾼', goal: { k: 'st', s: 'hunt', n: 5, t: '야생 동물 사냥' }, rew: { exp: 4000, gold: 900, hp: 3 }, a: '멧돼지랑 하이에나가 밭을 헤집어 놓는다네. 야생 동물 5마리를 사냥해 오게.\n떨어지는 날고기는 모닥불에 구워 먹으면 되고.', p: '야생 동물 5마리!', d: '오늘 저녁은 고기 파티로구먼!' },
  gun: { id: 'n_gun', t: '총잡이 수련', goal: { k: 'st', s: 'gun', n: 1, t: '활이나 총 만들기' }, rew: { exp: 6000, gold: 1500 }, a: '해골 놈들은 멀리서 쏘는 게 제일이지. 대장간에서 활이나 총을 만들어 보게.\n총은 탄환, 활은 화살이 필요하니 같이 만들어 두고.', p: '대장간에서 활이나 총!', d: '탕! 소리 한번 시원하구먼. 탄환은 눅눅해지기 전에 쓰게.' },
  chest: { id: 'n_chest', t: '보물 사냥', goal: { k: 'st', s: 'chest', n: 5, t: '보물 상자 열기' }, rew: { exp: 15000, gold: 3000, hp: 5 }, a: '대륙 곳곳에 보물 상자가 숨어 있다네. 5개를 열어 보게.\n가끔 이빨 달린 녀석(미믹)도 있으니 조심!', p: '보물 상자 5개!', d: '부자가 됐구먼! 미믹한테 물린 데는 괜찮나?' },
};
Object.assign(NQ, {
  fire: { id: 'n_fire', t: '불멍 타임', goal: { k: 'st', s: 'fire', n: 30, t: '모닥불 곁에서 쉬기 (초)' }, rew: { exp: 300, gold: 100 }, a: '집 지었으면 모닥불도 하나 있어야지. B로 모닥불을 짓고 그 옆에 30초만 서 있어 보게.\n모닥불 곁에선 피가 5배 빨리 차고 몸도 따뜻해진다네.', p: '모닥불 옆에 가만히 30초!', d: '따뜻하지? 다치면 모닥불부터 찾게.' },
  nap: { id: 'n_nap', t: '꿀잠 한숨', goal: { k: 'st', s: 'nap', n: 1, t: '침낭이나 집 침대에서 자기' }, rew: { exp: 350, gold: 100 }, a: '오래 돌아다니면 졸려서 꾸벅 존다네. B로 침낭을 깔거나 내 텐트 안 침대에서 F로 한숨 자게.', p: '침낭이나 침대 앞에서 F!', d: '개운하지? 피로 막대가 바닥나기 전에 자게.' },
  boil: { id: 'n_boil', t: '깨끗한 물', goal: { k: 'st', s: 'boil', n: 3, t: '물 뜨기' }, rew: { exp: 600, gold: 180 }, a: '목이 마르면 큰일이지. 바다나 호수, 우물 옆에서 F로 물을 떠 오게. 3번!', p: '물가나 우물 옆에서 F', d: '잘했네. 물은 G로 마시면 된다네.' },
  herb: { id: 'n_herb', t: '약초 캐기', goal: { k: 'st', s: 'herb', n: 5, t: '약초 뽑기' }, rew: { exp: 600, gold: 180, hp: 2 }, a: '들판 풀숲에 파란 잎 약초가 숨어 있지. 가까이 가서 F로 뽑게. 배탈 나면 약초 하나면 낫는다네.', p: '약초 앞에서 F · 5개', d: '섬 약초랑 같이 양조하면 물약이 된다네.' },
  band: { id: 'n_band', t: '응급처치', goal: { k: 'st', s: 'band', n: 2, t: '붕대 만들기' }, rew: { exp: 700, gold: 200 }, a: '센 놈한테 맞으면 피가 난다네. 풀숲을 J로 베서 꼴(풀)을 모으고, I 가방에서 꼴을 눌러 「붕대 만들기」! 2개 만들어 두게.', p: '풀숲 베기 → I → 꼴 → 붕대 만들기', d: '피 나면 가방에서 붕대를 감게.' },
  stash: { id: 'n_stash', t: '음식 지키기', goal: { k: 'st', s: 'stash', n: 3, t: '집 저장고에 음식 넣기' }, rew: { exp: 800, gold: 250 }, a: '음식은 시간이 지나면 상해. 내 텐트 안 상자·항아리에 F를 누르면 저장고가 열리지. 음식 3개를 넣어 두게.\n풀이나 얼음을 같이 넣으면 훨씬 오래 간다네.', p: '내 텐트 안 상자에서 F → 음식 넣기', d: '이제 음식 썩을 걱정 덜했구먼!' },
  deep3: { id: 'n_deep3', t: '지하 3층', goal: { k: 'st', s: 'deep', n: 3, abs: 1, t: '갱도 지하 3층 도착' }, rew: { exp: 1500, gold: 400 }, a: '폐광은 끝이 없다네. 안쪽 큰 동굴 입구에서 F를 누르면 한 층씩 내려가지. 지하 3층까지 가 보게! 깊을수록 좋은 광석, 대신 춥고 몬스터도 세다네.', p: '갱도 안 큰 입구에서 F → 3층까지', d: '3층이라니 대단하구먼! 밥이랑 붕대 챙겨서 더 내려가 보게.' },
  ore30: { id: 'n_ore30', t: '광부의 하루', goal: { k: 'st', s: 'ore', n: 30, t: '원석 캐기' }, rew: { exp: 2500, gold: 700, hp: 2 }, a: '원석 30개를 캐 오게. 갱도 광맥을 J로 계속 때리면 된다네.', p: '갱도 광맥 · 원석 30개', d: '이 정도면 진짜 광부일세!' },
  goods: { id: 'n_goods', t: '첫 특산품', goal: { k: 'st', s: 'goods', n: 2, t: '공방에서 특산품 만들기' }, rew: { exp: 4000, gold: 900 }, a: '부족이 생겼으면 장사를 해야지! 우리 마을 땅 안에서 K → 「공방」에서 특산품을 만들게. 족장이 특산을 정하면 그 분야는 2배라네.', p: '우리 마을에서 K → 공방 → 만들기', d: '좋은 물건이구먼. 이제 시장에 팔아 보게!' },
  sold: { id: 'n_sold', t: '첫 장사', goal: { k: 'st', s: 'sold', n: 150, t: '상인에게 팔기 (G)' }, rew: { exp: 4500, gold: 600 }, a: '환장리 광장에서 K를 누르면 시장이 열리지. 특산품을 상인에게 팔아 150G를 벌어 오게. 오늘의 인기 분야는 1.5배로 산다네!', p: '환장리 광장에서 K → 상인에게 팔기', d: '장사 수완이 좋구먼! 다른 마을과 사고팔면 다 같이 부자가 된다네.' },
  deep10: { id: 'n_deep10', t: '심연으로', goal: { k: 'st', s: 'deep', n: 10, abs: 1, t: '갱도 지하 10층 도착' }, rew: { exp: 25000, gold: 6000, hp: 8, mp: 8 }, a: '지하 10층엔 보스가 산다는 소문이 있네. 따뜻한 밥, 붕대, 물을 넉넉히 챙겨서 내려가 보게.', p: '지하 10층까지!', d: '살아 돌아왔구먼! 자네는 진짜 환장 대륙의 영웅일세.' },
});
Object.assign(NQ, {
  night: { id: 'n_night', t: '밤의 사냥꾼', goal: { k: 'st', s: 'nkill', n: 10, t: '밤에 몬스터 잡기' }, rew: { exp: 30000, gold: 4000, hp: 5 }, a: '해가 지면 몬스터가 사나워진다네. 모닥불을 피워 두고, 밤에 몬스터 10마리를 잡아 오게.', p: '🌙 밤(오른쪽 위 표시)에 몬스터 10마리', d: '밤도 무섭지 않구먼!' },
  kitchen: { id: 'n_kitchen', t: '우리 집 부엌', goal: { k: 'st', s: 'b_kitchen_b', n: 1, t: '부엌 짓기' }, rew: { exp: 32000, gold: 3000 }, a: '밥은 든든히 먹어야지. B → 부엌을 지어 보게. 안에 화덕이 있어서 전투식량도 만들 수 있다네.', p: 'B → 부엌 → 「배치」', d: '냄새 좋구먼!' },
  smithy: { id: 'n_smithy', t: '대장간 세우기', goal: { k: 'st', s: 'b_smithy_b', n: 1, t: '대장간 짓기' }, rew: { exp: 36000, gold: 3500 }, a: '무기는 직접 두드려야 제맛이지. B → 대장간을 지어 보게. 구리 주괴 2개가 필요하다네.', p: 'B → 대장간 → 「배치」', d: '쇳소리가 들리는구먼!' },
  brew: { id: 'n_brew', t: '양조 장인', goal: { k: 'st', s: 'brew', n: 5, t: '물약 빚기·차 끓이기' }, rew: { exp: 40000, gold: 4000 }, a: '모닥불 솥에 곡식과 물을 올리면 보리차가 되지. 바다 건너 외딴섬의 「섬 약초」를 구하면 양조 솥에서 진짜 물약도 빚을 수 있다네. 합쳐서 5개!', p: '모닥불 F → 요리하기 → 곡식 2 + 물 1 = 보리차', d: '시원하구먼!' },
  croc: { id: 'n_croc', t: '악어 조련사', goal: { k: 'st', s: 'tame_croc', n: 1, t: '악어 길들이기' }, rew: { exp: 50000, gold: 5000, hp: 5 }, a: '남동쪽 멀미 호수에 악어가 산다네. 때려서 기운을 뺀 뒤 생선이나 날고기를 3번 주면 친구가 되지. 타면 물 위도 달린다네!', p: '멀미 호수 악어: 체력 35% 아래로 → 먹이 3번', d: '악어를 탔다고?! 자네 미쳤구먼!' },
  trench: { id: 'n_trench', t: '성벽 쌓기', goal: { k: 'st', s: 'b_post', n: 10, t: '판자 성벽 세우기' }, rew: { exp: 45000, gold: 4000 }, a: '전쟁은 오래 간다네. B → 판자 성벽을 골라 꾹 누른 채 끌면 길게 세워진다네. 마을을 빙 둘러 보게.', p: 'B → 판자 성벽 → 끌어서 10칸', d: '이제 버틸 수 있겠어!' },
  dex: { id: 'n_dex', t: '도감 수집가', goal: { k: 'st', s: 'dex', n: 40, abs: 1, t: '도감 칸 채우기 (K)' }, rew: { exp: 60000, gold: 6000, hp: 5, mp: 5 }, a: 'K를 누르면 도감이 열린다네. 몬스터를 잡고, 동물을 길들이고, 아이템을 모으면 한 칸씩 채워지지. 40칸을 채워 오게!', p: 'K 도감 · 새 몬스터 잡기·새 아이템 얻기', d: '대륙 박사구먼!' },
  daily: { id: 'n_daily', t: '성실한 모험가', goal: { k: 'st', s: 'daily', n: 3, t: '오늘의 의뢰 다 끝낸 날' }, rew: { exp: 70000, gold: 8000 }, a: 'O를 누르면 매일 바뀌는 「오늘의 의뢰」가 있다네. 3개를 다 끝낸 날이 3일이 되면 오게. 연속으로 하면 상자가 더 좋아진다네!', p: 'O 오늘의 의뢰 3개 다 하기 (3일)', d: '꾸준함이 최고지!' },
  wboss: { id: 'n_wboss', t: '월드 보스 토벌', goal: { k: 'st', s: 'wboss', n: 1, t: '월드 보스 잡기에 참여' }, rew: { exp: 90000, gold: 10000, hp: 10, mp: 10 }, a: '매일 낮 12시 30분, 저녁 7시에 환장리 동쪽 들판에 거대한 월드 보스가 나타난다네. 모두 힘을 합쳐 쓰러뜨리게!', p: '12:30 · 19:00 환장리 동쪽 들판', d: '대륙을 구했구먼!' },
  war: { id: 'n_war', t: '전쟁 영웅', goal: { k: 'st', s: 'warWin', n: 1, t: '전쟁에서 이기기' }, rew: { exp: 120000, gold: 12000, hp: 10 }, a: '부족끼리 전쟁에서 이겨 보게. 상대를 5번 쓰러뜨리거나 건물을 다 부수면 이긴다네.', p: '다른 부족 집 문에서 F → 침략 시작', d: '대족장이로구먼!' },
  deep20: { id: 'n_deep20', t: '끝없는 심연', goal: { k: 'st', s: 'deep', n: 20, abs: 1, t: '갱도 지하 20층 도착' }, rew: { exp: 150000, gold: 15000, hp: 15, mp: 15 }, a: '지하 20층… 거기까지 간 사람은 아무도 없다네. 전투식량과 붕대를 잔뜩 챙기게.', p: '지하 20층까지!', d: '전설이 되었구먼!' },
});
QUESTS.length = 0; QUESTS.push(OLDQ[0], OLDQ[1], NQ.tree, NQ.ore, NQ.smelt, NQ.craft, OLDQ[2], NQ.fire, NQ.nap, NQ.farm, NQ.cook, NQ.boil, NQ.herb, NQ.band, NQ.stash, OLDQ[3], NQ.tame, NQ.ride, NQ.deep3, OLDQ[4], NQ.hunt, NQ.ore30, OLDQ[5], NQ.gun, OLDQ[6], NQ.chest, OLDQ[7], NQ.goods, NQ.sold, OLDQ[8], OLDQ[9], NQ.deep10, NQ.night, NQ.kitchen, NQ.smithy, NQ.brew, NQ.croc, NQ.trench, NQ.war, NQ.deep20);
// 오늘의 의뢰: 날마다(한국 시간) 3개 · 다 받으면 연속 출석 상자
const DPOOL = [['kills', 15, '몬스터 15마리 잡기'], ['tree', 12, '나무 12그루 베기'], ['rock', 10, '바위 10번 깨기'], ['ore', 15, '원석 15개 캐기'], ['farm', 3, '작물 3번 거두기'], ['cook', 4, '요리 4번 하기'], ['hunt', 4, '야생 동물 4마리 사냥'],
  ['herb', 3, '약초 3개 뽑기'], ['built', 3, '건물 3개 짓기'], ['brew', 2, '음료 2잔 빚기'], ['nkill', 5, '밤에 몬스터 5마리 잡기'], ['boil', 2, '강물 2번 끓이기'], ['chest', 1, '보물 상자 1개 열기'], ['smelt', 3, '주괴 3번 굽기']];
const dayKey = (off = 0) => new Date(Date.now() + 9 * 3600e3 - off * 86400e3).toISOString().slice(0, 10);
const stOf = k => k === 'kills' ? P.kills : (P.st[k] || 0);
function dailyGet() { const d = dayKey(); if (!P.daily || P.daily.d !== d) { let h = 0; for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0; const pool = DPOOL.slice(), pick = []; while (pick.length < 3) { h = (h * 1103515245 + 12345) >>> 0; pick.push(pool.splice(h % pool.length, 1)[0]); }
    P.daily = { d, q: pick.map(([k, n, t]) => ({ k, n, t, b: stOf(k), got: 0 })) }; } return P.daily; }
function dailyRew() { return { g: 80 + P.lv * 12, e: Math.round(need(P.lv) * .06) }; }
function openDaily() { $('dailyw').classList.remove('hidden'); const D = dailyGet(), L = $('dailyl'); L.innerHTML = ''; const r = dailyRew();
  for (const q of D.q) { const cur = Math.min(q.n, stOf(q.k) - q.b), done = cur >= q.n, row = document.createElement('div'); row.className = 'drow' + (q.got ? ' got' : done ? ' done' : '');
    row.innerHTML = `<b></b><div class="dbar"><i style="width:${Math.round(cur / q.n * 100)}%"></i></div><small></small>`; row.querySelector('b').textContent = q.t; row.querySelector('small').textContent = q.got ? '받았어요 ✔' : `${cur} / ${q.n} · 보상 ${r.g}G + 경험치`;
    if (done && !q.got) { const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'btn'; bt.textContent = '받기'; bt.addEventListener('click', () => { q.got = 1; P.gold += r.g; gainExp(r.e); sfx('coin', .5); num(P.x, P.y - 26, `+${r.g}G`, '#ffd66b', true);
        if (D.q.every(x => x.got)) { const st = P.streak || { n: 0, d: '' }; st.n = st.d === dayKey(1) ? st.n + 1 : 1; st.d = D.d; P.streak = st; P.st.daily = (P.st.daily || 0) + 1; const g = 150 + Math.min(st.n, 7) * 100; P.gold += g; const extra = st.n % 7 === 0 ? ['mi', 2] : st.n % 3 === 0 ? ['gem', 2] : ['au', 1]; P.res[extra[0]] = (P.res[extra[0]] || 0) + extra[1];
          banner(`🎁 연속 ${st.n}일 출석 상자!`, `+${g}G · ${IT[extra[0]] ? IT[extra[0]].n : ({ mi: '미스릴 주괴', gem: '보석', au: '금 주괴' })[extra[0]]} ${extra[1]}개 · 내일도 오면 더 좋아져요`); sfx('bonus', .7); }
        save(); openDaily(); }); row.appendChild(bt); } L.appendChild(row); }
  const st = P.streak && (P.streak.d === dayKey() || P.streak.d === dayKey(1)) ? P.streak.n : 0; $('dailyh').textContent = `연속 출석 ${st}일 · 3개 다 받으면 출석 상자 (3일째 보석 · 7일째 미스릴) · 내일 새 의뢰`; }
function dailyTick() { if (!started) return; const D = dailyGet(); const n = D.q.filter(q => !q.got && stOf(q.k) - q.b >= q.n).length; const el = $('dailybadge'); if (el) { el.textContent = n ? String(n) : ''; el.classList.toggle('hidden', !n); } if (n && !D.told) { D.told = 1; toast('오늘의 의뢰를 끝냈어요! O를 눌러 보상 받기'); sfx('coin', .3); } }

// 도감 (K): 몬스터·동물·아이템을 처음 만나면 한 칸
function dexAdd(c, k) { return; if (!P.dex) P.dex = {}; const key = c + ':' + k; if (P.dex[key]) return; P.dex[key] = 1; P.st.dex = Object.keys(P.dex).length; if (started && P.st.dex > 3) { toast(`📖 도감 새 칸: ${c === 'm' ? (MT[k] || {}).n || k : c === 'a' ? (AN[k] || {}).n : (IT[k] || {}).n}`); dexMile(); } }
const DEXALL = () => [...MONS.filter(m => MT[m]).map(m => ['m', m]), ...Object.keys(MT).filter(k => MT[k].s === 'c' && !MT[k].boss).map(k => ['m', k]), ...Object.keys(AN).map(k => ['a', k]), ...Object.keys(IT).map(k => ['i', k])];
function dexMile() { const all = DEXALL().length, have = DEXALL().filter(([c, k]) => P.dex[c + ':' + k]).length, pc = have / all, got = P.dexM || 0, steps = [.1, .25, .5, .75, 1];
  for (let i = got; i < steps.length; i++) if (pc >= steps[i]) { P.dexM = i + 1; const g = [300, 1000, 3000, 8000, 20000][i]; P.gold += g; P.res.gem = (P.res.gem || 0) + i + 1; banner(`📖 도감 ${Math.round(steps[i] * 100)}% 달성!`, `+${g}G · 보석 ${i + 1}개${i === 4 ? ' · 칭호 「대륙 박사」' : ''}`); sfx('bonus', .7); save(); } }
function openDex() { $('dexw').classList.remove('hidden'); if (!P.dex) P.dex = {}; const L = $('dexl'); L.innerHTML = ''; const all = DEXALL(); let have = 0;
  for (const [c, k] of all) { const on = !!P.dex[c + ':' + k]; if (on) have++; const d = document.createElement('div'); d.className = 'dex' + (on ? ' on' : ''); const im = document.createElement('img');
    im.src = c === 'm' ? (MT[k].s === 'c' ? `assets/c/${k}_f.png` : `assets/m/${k}_f.png`) : c === 'a' ? `assets/${AN[k].ms ? 'm/' : 'an/'}${AN[k].im}_f.png` : `assets/${IT[k].ic}.png`; im.alt = ''; im.onerror = () => { im.style.visibility = 'hidden'; };
    const n = document.createElement('small'); n.textContent = on ? (c === 'm' ? MT[k].n : c === 'a' ? AN[k].n : IT[k].n) : '???'; d.append(im, n); L.appendChild(d); }
  $('dexh').textContent = `${have} / ${all.length}칸 (${Math.round(have / all.length * 100)}%) · 10%·25%·50%·75%·100%마다 골드와 보석 · 몬스터는 잡거나, 동물은 길들이거나, 아이템은 얻으면 채워져요`; }
const QBLK = { n_kitchen: 'cook', n_smithy: 'smith', n_brew: 'brew' }, qBlocked = q => !!(q && QBLK[q.id] && myVT() && QBLK[q.id] !== myVT());
function questSkip() { while (P.q < QUESTS.length && (P.qdone.includes(QUESTS[P.q].id) || qBlocked(QUESTS[P.q]))) P.q++; }
function questTick() { if (qBlocked(QUESTS[P.q])) { P.q++; questSkip(); P.qs = 0; P.qc = 0; } const q = questDef(); if (P.qs === 1 && q.goal.k === 'st' && (P.st[q.goal.s] || 0) - (P.qb || 0) >= q.goal.n) { P.qs = 2; toast('퀘스트 완료!'); sfx('bonus', .5); save(); } }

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
  if (k === 'escape') { if (placing) { placing = null; toast('건설 취소'); return; } closeDlg(); WINS.forEach(id => $(id).classList.add('hidden')); return; }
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
const USEN = { herb: '약초밭에서 약초 뽑기', well: '우물에서 물 긷기', smelt: '대장간 (원석 굽기·칼·총 만들기)', mini: '미니 화로 (원석 굽기)', fire: '모닥불', plot: '밭 돌보기 (심기·물 주기·수확)', mine: '광산에서 광석 꺼내기', lumber: '벌목장 (통나무 → 판자 · 배 만들기)', stable: '마구간 (탈것 개조)', quarry: '채석장 돌 가져가기', bake: '빵 굽기', stall: '장사 수입 받기', bed: '침낭에서 낮잠', meat: '고기 구워 먹기', rack: '무기 손질', shop: '부족 상점 열기', store: '부족 창고 열기', farm: '밀 수확하기', board: '부족 게시판 보기' };
function interact() { if (placing) { confirmPlace(); return; } if (P.sail || P.sleep) return; const n = nearestInteract(); if (!n) return; if (n.fire3) { douse(n.fire3); return; }
  if (n.npc) { n.npc.dir = dirOf(P.x - n.npc.x, P.y - n.npc.y); openDlg(n.npc); } else if (n.chest) openChest(n.chest);
  else if (n.chief) { n.chief.dir = dirOf(P.x - n.chief.x, P.y - n.chief.y); openTribeDlg(n.chief.tribe, n.chief); } else if (n.build) useBuild(n.build); else if (n.player) openPlayerDlg(n.player); else if (n.herb) pickHerb(n.herb); else if (n.water) fetchWater('물가'); else if (n.cookf) cook('모닥불'); else if (n.door) enterBuilding(n.door); else if (n.ibed) sleepBed(true); else if (n.station) { const st = n.station.station; if (st === 'forge') openCraft('forge'); else if (st === 'brew') openBrew(); else kitchenMenu(); } else if (n.iobj) lootObj(n.iobj); else if (n.exit) { if (INTR.cave && INTR.dp > 1) caveUp(); else exitBuilding(); } else if (n.hole) caveDown(); else if (n.gd) pickShared(n.gd); else if (n.pet) openPetDlg(n.pet); else if (n.tame) tameMob(n.tame); else if (n.cart) collectProd(INTR.b); else if (n.vill) { const v = n.vill; v.dir = dirOf(P.x - v.x, P.y - v.y); v.wait = NOW + 4; sfx('voice', .35); showDlg(v, v.name, IMG['f_' + v.ch], pick(VLINES), [['그렇구나', closeDlg]]); } }

document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b) setTimeout(() => b.blur(), 0); }, true);
$('demoBtn').addEventListener('click', () => decoMode() ? removeFurn() : demolish());
$('colBtn').addEventListener('click', () => { const mt = myT(); if (mt && mt.leader !== MYID) { toast('깃발 색은 족장만 바꿀 수 있어요'); return; } P.col = ((mt ? mt.col : P.col) + 1) % NBAN; if (mt) { mt.col = P.col; P.tribeInfo = mt; saveTribeDoc(mt); } for (const b of P.builds) if (/^(tb|fl)\d$/.test(b.k)) { b.k = b.key = b.k.slice(0, 2) + P.col; b.d = OB[b.k]; } rebuildSets(); savePB(); save(); openBuild(); sfx('move', .3); });
// 터치 조작은 mobInit() (확장)

// ───── HUD ─────
function buildBar() { const bar = $('bar'); bar.textContent = ''; const lb = { atk: 'J', q: 'Q', e: 'E', r: 'R' };
  for (const k of KEYS) { const s = SK[P.job][k], gd = k === 'atk' && eqD() && eqD().gun ? eqD() : null; const d = document.createElement('div'); d.className = 'sk'; d.dataset.k = k; d.title = gd ? `${gd.n} · ${IT[gd.gun].n} 사용` : `${s.n} · 마나 ${s.mp} · ${s.cd}초`; const im = document.createElement('img'); im.src = gd ? 'assets/' + gd.ic + '.png' : 'assets/ui/sk_' + s.ic + '.png'; im.alt = s.n; if (gd) im.style.objectFit = 'contain';
    const kk = document.createElement('span'); kk.className = 'k'; kk.textContent = lb[k]; const cd = document.createElement('div'); cd.className = 'cd'; d.append(im, kk); if (k === 'atk') { const q = document.createElement('span'); q.className = 'q'; d.appendChild(q); } d.appendChild(cd); bar.appendChild(d); }
  for (const [k, lbl, src] of [['php', '1', 'i/LifePot'], ['pmp', '2', 'i/WaterPot']]) { const d = document.createElement('div'); d.className = 'sk'; d.dataset.k = k; const im = document.createElement('img'); im.src = 'assets/' + src + '.png'; im.alt = ''; im.style.width = '20px'; im.style.height = '24px';
    const kk = document.createElement('span'); kk.className = 'k'; kk.textContent = lbl; const q = document.createElement('span'); q.className = 'q'; const cd = document.createElement('div'); cd.className = 'cd'; d.append(im, kk, q, cd); bar.appendChild(d); }
  bar.querySelectorAll('.sk').forEach(d => d.addEventListener('click', () => { const k = d.dataset.k; if (k === 'php') potion('hp'); else if (k === 'pmp') potion('mp'); else useSkill(k); })); }
const hc = {}; function st(id, v) { if (hc[id] !== v) { hc[id] = v; $(id).textContent = v; } }
const GOALT = { deep: '갱도 깊이 내려가기', job: '변신교 교주에게 변신하기 (Lv.3+)', build: 'B를 눌러 텐트 세우기 (나무는 나무를 패서)', ally: '아무 부족과 협약 맺기 (T로 위치 확인)', conquer: '아무 부족에게 맞짱 걸고 족장 쓰러뜨리기', village: '부족 건물 12개로 마을 만들기 (T로 현황 확인)' };
function updHUD() { st('pname', P.name); st('plv', `Lv.${P.lv} ${JOBS[P.job].n}`);
  $('hpb').firstChild.style.width = (P.hp / P.mhp * 100) + '%'; $('hpb').lastChild.textContent = `${Math.ceil(P.hp)}/${P.mhp}`;
  $('mpb').firstChild.style.width = (P.mp / P.mmp * 100) + '%'; $('mpb').lastChild.textContent = `${Math.floor(P.mp)}/${P.mmp}`;
  $('hgb').firstChild.style.width = P.hun + '%'; $('hgb').lastChild.textContent = `배부름 ${Math.ceil(P.hun)}`; $('thb').firstChild.style.width = P.thr + '%'; $('thb').lastChild.textContent = `수분 ${Math.ceil(P.thr)}`;
  st('bagt', `밥 ${bag('meal')} · 고기 ${bag('meat') + bag('rawmeat')} · 곡식 ${bag('grain')} · 물 ${bag('water')}`); updPetHUD();
  { const d = eqD(), q = document.querySelector('#bar [data-k=atk] .q'); if (q) q.textContent = d && d.gun ? bag(d.gun) : ''; }
  $('xpb').firstChild.style.width = (P.lv >= 200 ? 100 : P.exp / need(P.lv) * 100) + '%'; st('pgold', `${P.gold.toLocaleString()} G · 무기 +${P.enh}`);
  const q = questDef(); st('qt', (P.q >= QUESTS.length ? '[반복] ' : `[${P.q + 1}/${QUESTS.length}] `) + q.t);
  st('qd', P.qs === 0 ? '환장리 촌장 김환장에게 말을 걸어보세요 (F)' : P.qs === 2 ? '완료! 보상 받는 중…' : q.goal.k === 'st' ? `${q.goal.t} ${Math.min(q.goal.n, (P.st[q.goal.s] || 0) - (P.qb || 0))}/${q.goal.n}` : GOALT[q.goal.k] || `${q.goal.boss ? '대마왕 김뼈다귀' : q.goal.m === '*' ? '아무 괴물' : MT[q.goal.m[0]].n + (q.goal.m.length > 1 ? ' 등' : '')} 처치 ${P.qc}/${q.goal.n}`);
  document.querySelectorAll('#bar .sk').forEach(d => { const k = d.dataset.k; if (!k) return; let p = 0; if (SK[P.job][k]) { const s = SK[P.job][k], gd = k === 'atk' && eqD() && eqD().gun ? eqD() : null; p = Math.max(0, ((P.cds[k] || 0) - NOW) / (gd ? gd.cd : s.cd)); d.style.opacity = P.mp < s.mp ? .5 : 1; } else { const t = k === 'php' ? 'hp' : 'mp'; p = Math.max(0, (P.cds['p' + t] || 0) - NOW); d.querySelector('.q').textContent = P.pots[t]; } d.lastChild.style.setProperty('--p', (p * 100).toFixed(1) + '%'); });
  if (skT && NOW > skT) { $('skname').textContent = ''; skT = 0; }
  updRes(); const vl = INTR ? [INTR.cave ? `지하 ${INTR.dp}층 (최고 ${P.st.deep || INTR.dp}층)` : '건물 안'] : [`환장리 ${far(VX * TS, VY * TS)}`]; if (P.home && !INTR) vl.push(`기지 ${far(P.home.x, P.home.y)}`);
  const T = INTR ? null : nearbyTribes(1)[0]; if (T && Math.hypot(T.x - P.x, T.y - P.y) > 18 * TS) vl.push(`${T.name} ${far(T.x, T.y)}`);
  if (!INTR) { if (W3.boss) vl.push(`보스 ${far(W3.boss.x * TS, W3.boss.y * TS)}`); else if (W3.mer) vl.push(`암상인 ${far(W3.mer.x * TS, W3.mer.y * TS)}`); if (btyOn() && W3.bty.pid !== MYID) vl.push(`현상범 ${far(W3.bty.x * TS, W3.bty.y * TS)}`); }
  while (vl.length < 4) vl.push(' '); st('comp', vl.slice(0, 4).join('\n')); st('clock', `${clockTxt()} ${nightK() > .5 ? '밤' : '낮'} · ${INTR ? '실내' : P.bio === 6 && onWater(P.x, P.y) ? '먼바다' : BN[P.bio | 0]}`); }
const RESL = [['w', '나무', 'Branch'], ['s', '돌', 'Rock'], ...ORES];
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
function sendChat(t) { t = (t || '').trim().slice(0, 80); if (!t) return; t = chatFilter(t); if (!t) return; chatLine(INTR && !INTR.cave ? '[방] 나' : '나', t, 'me'); chatMsg = t; chatAt = Date.now(); if (window.__NET && window.__NET.chat) window.__NET.chat(t); }
function chatLine(who, t, cls = '') { const d = document.createElement('div'); d.className = 'ch ' + cls; const b = document.createElement('b'); b.textContent = who; d.append(b, document.createTextNode(t)); const L = $('log'), atEnd = L.scrollHeight - L.scrollTop - L.clientHeight < 40; L.appendChild(d); while (L.children.length > 60) L.firstChild.remove(); if (atEnd) L.scrollTop = L.scrollHeight; }
/* 플레이어와의 협약 끊기: 내 쪽에서 지우고, 상대에게도 알려요 (상대가 멀리 있거나 접속 중이 아니면 상대 쪽엔 늦게 반영돼요) */
function breakPal(o) { if (!PAL.has(o.id)) return; PAL.delete(o.id); save(); toast(`${o.tb}과(와)의 협약을 끊었어요`); sfx('cancel', .4); log(`${o.tb}과(와) 협약을 끊었습니다`, 'k');
  if (room) { rqSeq++; P.rq = { to: o.id, k: 'break', s: rqSeq * 1000 + Math.floor(Math.random() * 999), exp: NOW + 8 }; } }
function askBreakPal(o) { showDlg({ x: P.x, y: P.y, free: true }, o.tb, IMG['f_' + (JOBS[o.job] || JOBS.none).ch], `${o.tb}과(와)의 협약을 끊을까요?\n끊으면 서로 공격할 수 있게 되고, 같이 다녀도 공격력 보너스가 없어요.`, [['협약 끊기', () => { closeDlg(); breakPal(o); }], ['취소', closeDlg]]); }
function sendReq(o, k) { if (!room) { toast('실시간 연결이 없습니다'); return; } if (k === 'duel' && P.duel) { toast('이미 맞짱 중입니다'); return; } 
  rqSeq++; P.rq = { to: o.id, k, s: rqSeq * 1000 + Math.floor(Math.random() * 999), exp: NOW + 20 }; toast(`${o.tb}에게 ${k === 'ally' ? '협약' : '맞짱'}을 신청했습니다`); sfx('accept', .3); $('tribew').classList.add('hidden'); }
function startDuel(o, key) { P.duel = { id: o.id, key, until: NOW + 120 }; P.hs = []; o.hsSeen = o.lastHs || 0; P.hp = P.mhp; banner('맞짱 시작!', `${o.tb} 모험가와 1:1! 체력이 바닥나면 패배`); sfx('alert', .6); shake(3); log('맞짱 시작 (2분)', 'k'); }
const inSafe = (x, y) => Math.hypot(x / TS - VX, y / TS - VY) < 20 || (INTR && !INTR.cave);
const whyTag = w => /안전/.test(w) ? '안전 지대' : /Lv\.5/.test(w) ? '초보 보호(Lv.5 미만)' : /동맹/.test(w) ? '동맹' : '보호 중';
const whyCode = w => /안전/.test(w) ? -2 : /Lv\.5/.test(w) ? -3 : /동맹/.test(w) ? -4 : -2;
// 이 상대를 때릴 수 있나? 이유 문자열(못 때림) 또는 '' (때릴 수 있음)
function pvpWhy(o) { if (!o || o.dead) return 'x'; if (P.duel && P.duel.id === o.id) return ''; if (!RU('pvp', 1)) return '지금은 운영자가 사람끼리 공격을 꺼 뒀어요'; if (isBty(o.id) || isBty(MYID)) return ''; if (hasEv('peace')) return '평화 이벤트 중에는 사람을 공격할 수 없어요'; if (PAL.has(o.id)) return '동맹은 공격할 수 없어요'; if (inSafe(P.x, P.y) || inSafe(o.x, o.y)) return '환장리 광장·건물 안은 안전 지대예요';
  if (P.lv < 5 || (o.lv | 0) < 5) return 'Lv.5 미만 초보는 보호받아요'; return ''; }
let pvpWarnT = 0;
function pvpHit(x, y, r, mult) { if (!P.hs) P.hs = []; for (const [, o] of others) { const d0 = Math.min(Math.hypot(o.x - x, o.y - y), Math.hypot(o.tx - x, o.ty - y)); if (o.dead || d0 > r + 10) continue; const why = pvpWhy(o);
    if (why) { if (why !== 'x' && NOW > pvpWarnT) { pvpWarnT = NOW + 2; toast(why); num(o.x, o.y - 28, whyTag(why), '#9ad0ff'); } continue; }
    const [d, crit] = playerDmg(mult), lvF = clamp(((o.lv | 0) + 10) / (P.lv + 10), .5, 1.6), dd = Math.max(1, Math.round(d * .35 * lvF)); /* 레벨 차이 보정: 고수는 덜, 초보는 더 아프게 */ hSeq++; P.hs.push([hSeq, dd, o.id, crit ? 1 : 0]); if (P.hs.length > 12) P.hs.shift(); P.combat = NOW; P.fightT = Date.now();
    o.pend = o.pend || {}; o.pend[hSeq] = NOW; o.flash = NOW + .15; burst('spark', o.x, o.y - 8, 3); sfx('hit', .25, 1.2); } }
function handleReq(o, s) {
  if (!P.ha) P.ha = []; if (!P.hs) P.hs = [];
  if (s.rq && s.rq.to === MYID && s.rq.k === 'break' && s.rq.s !== o.rqSeen) { o.rqSeen = s.rq.s; if (PAL.delete(o.id)) { save(); banner('협약이 끊겼어요', `${o.tb}이(가) 협약을 끊었습니다`); sfx('cancel', .4); log(`${o.tb}이(가) 협약을 끊었습니다`, 'k'); } }
  if (s.rq && s.rq.to === MYID && s.rq.s !== o.rqSeen) { o.rqSeen = s.rq.s; const k = s.rq.k === 'duel' ? 'duel' : 'ally', key = o.id + ':' + s.rq.s; sfx('alert', .4);
    showDlg({ x: P.x, y: P.y, free: true }, o.tb, IMG['f_' + (JOBS[o.job] || JOBS.none).ch], `어느 모험가(Lv.${o.lv})가 ${k === 'ally' ? '협약을 제안했습니다! 동맹끼리 붙어 다니면 공격력 +10%' : '맞짱을 신청했습니다! 2분 동안 1:1 대결 (지면 체력 30%로 끝)'}`, [
      ['수락', () => { P.ak = { to: o.id, k, s: s.rq.s, exp: NOW + 15 }; if (k === 'ally') { PAL.add(o.id); banner('협약 체결!', `${o.tb}과(와) 동맹`); save(); } else startDuel(o, key); closeDlg(); }],
      ['거절', () => { P.ak = { to: o.id, k: 'no', s: s.rq.s, exp: NOW + 15 }; closeDlg(); }]]); }
  if (s.ak && s.ak.to === MYID && P.rq && s.ak.s === P.rq.s && P.rq.to === o.id) { const k = P.rq.k, key = MYID + ':' + P.rq.s; P.rq = null;
    if (s.ak.k === 'no') { toast(`${o.tb}이(가) 거절했습니다`); sfx('cancel', .4); } else if (k === 'ally') { PAL.add(o.id); banner('협약 체결!', `${o.tb}과(와) 동맹`); sfx('bonus', .5); save(); } else startDuel(o, key); }
  if (Array.isArray(s.hs)) { let mx = o.hsSeen || 0;
    for (const h of s.hs) { if (!Array.isArray(h)) continue; const q = +h[0] || 0, to = h[2] === undefined ? s.ht : h[2]; if (to !== MYID || q <= (o.hsSeen || 0)) continue; mx = Math.max(mx, q);
      { const w = pvpWhy(o); if (w) { P.ha.push([o.id, q, whyCode(w)]); continue; } } // 안전 지대 등: 무효
      P.lastPvpBy = o.id; P.lastPvpT = NOW; const got = hurtPlayer(clamp(+h[1] || 0, 0, P.mhp * .4), true); P.ha.push([o.id, q, got, h[3] ? 1 : 0]); if (got > 0 && !P.duel) { P.pvpT = NOW; if (NOW > (o.warnT || 0)) { o.warnT = NOW + 10; log(`${o.tb} 모험가가 공격하고 있어요!`, 'k'); } } }
    if (P.ha.length > 16) P.ha.splice(0, P.ha.length - 16); if (mx > (o.hsSeen || 0)) P.haT = NOW; o.hsSeen = mx; o.lastHs = mx; }
  // 때린 쪽: 상대가 「맞았다」고 확인해준 것만 숫자로 보여줘요
  if (Array.isArray(s.ha)) for (const a of s.ha) { if (!Array.isArray(a) || a[0] !== MYID) continue; const q = +a[1] || 0; if (q <= (o.haSeen || 0)) continue; o.haSeen = q; if (o.pend) delete o.pend[q];
    const g = +a[2]; if (g > 0) { num(o.x, o.y - 22, '-' + g, a[3] ? '#ffd66b' : '#ff4a3a', true); o.flash = NOW + .18; o.myHitT = NOW; burst('spark', o.x, o.y - 8, a[3] ? 12 : 6, { up0: 40, up1: 120 }); fx(a[3] ? 'cutx' : 'claw', o.x, o.y - 8, { fps: 24, scale: a[3] ? 1.3 : 1 }); shake(a[3] ? 3 : 1.5); sfx(a[3] ? 'hit2' : 'hit', .5); if (a[3]) later(.05, () => sfx('impact', .4, .8)); if (!P.pvpHint) { P.pvpHint = 1; hint('pvp'); } } else if (g === 0) num(o.x, o.y - 22, '회피', '#aef'); else if (g <= -2) num(o.x, o.y - 22, g === -3 ? '초보 보호(Lv.5 미만)' : g === -4 ? '동맹' : '안전 지대', '#9ad0ff'); }
  if (P.duel && P.duel.id === o.id && s.ls === P.duel.key) { P.duel = null; P.wins++; const g = 100 + o.lv * 10; P.gold += g; gainExp(Math.round(need(P.lv) * .08)); banner('맞짱 승리!', `${o.tb}을(를) 눌렀습니다 · +${g}G`); sfx('bonus', .6); P.cheer = NOW + 1.5; save(); } }
async function initRoom() { for (let i = 0; i < 40 && !(window.claude && typeof window.claude.use === 'function'); i++) await new Promise(r => setTimeout(r, 250));
  if (!(window.claude && typeof window.claude.use === 'function')) return; try { room = await window.claude.use('room'); } catch (e) { room = null; } if (!room) return;
  room.onPeers(ch => { for (const p of ch.left) dropOther(p.peer); for (const p of ch.peers) if (!p.sameTab) syncOther(p); updOnline(); }, () => { room = null; updOnline(); }); updOnline(); }
function updOnline() { const n = others.size; $('online').textContent = room ? (n ? `접속 중 ${n + 1}명` : '실시간 연결됨') : '솔로 플레이'; }
function syncOther(p) { const s = p.presence || {}; if (typeof s.x !== 'number' || typeof s.y !== 'number' || !JOBS[s.j]) { dropOther(p.peer); return; }
  let o = others.get(p.peer); if (!o) { o = { x: s.x, y: s.y, dir: 0, job: s.j, walk: 0, atk: 0, atkLen: .3, jump: 0, cheer: 0, fxSeq: Array.isArray(s.fx) ? s.fx[0] : 0, emS: Array.isArray(s.em) ? s.em[0] : 0, blSig: '' }; o.c = { e: o, remote: true }; others.set(p.peer, o); log('다른 모험가가 나타났습니다', 'sys'); }
  o.job = s.j; o.wn = typeof s.wn === 'string' && WNAMES.has(s.wn) ? s.wn : null; o.rd = typeof s.rd === 'string' && AN[s.rd] ? s.rd : null; o.rt = Array.isArray(s.rt) && TRAILS[s.rt[0]] && TRAILS[s.rt[1]] ? s.rt : null; o.bt = clamp(+s.bt || 0, 0, 1); o.sw = s.sw ? 1 : 0; o.enh = clamp(s.en | 0, 0, 99); o.sl = Array.isArray(s.sl) && typeof s.sl[1] === 'number' && typeof s.sl[2] === 'number' ? { k: s.sl[0] === 1 ? 1 : 2, x: s.sl[1], y: s.sl[2] } : null;
  { const pt = Array.isArray(s.pt) ? s.pt.filter(a => Array.isArray(a) && AN[a[0]] && typeof a[1] === 'number' && typeof a[2] === 'number').slice(0, 3) : []; o.pc = o.pc || []; o.pc.length = pt.length;
    pt.forEach((a, i) => { const q = o.pc[i] || (o.pc[i] = { x: a[1], y: a[2], walk: 0, hf: 1 }); if (q.sp !== a[0]) { q.x = a[1]; q.y = a[2]; } q.sp = a[0]; q.tx = a[1]; q.ty = a[2]; netSample(q, a[1], a[2], netTime(o, s.tm)); q.dir = a[3] | 0; q.mv = !!a[4]; if (q.dir === 2) q.hf = -1; else if (q.dir === 3) q.hf = 1; }); } o.tx = s.x; o.ty = s.y; const stt = netTime(o, s.tm); netSample(o, s.x, s.y, stt); o.dir = s.d | 0; o.mv = !!s.m; o.name = '모험가'; o.lv = s.l | 0; o.hp = clamp(+s.h || 0, 0, 1); { const was = o.dead; o.dead = !!s.dd; if (!was && o.dead && (NOW - (o.myHitT || -99) < 5 || Object.values(o.pend || {}).some(t => NOW - t < 5))) pvpKO(o); }
  o.id = typeof s.id === 'string' ? s.id.slice(0, 16) : p.peer; o.tb = typeof s.tb === 'string' && s.tb ? s.tb.slice(0, 20) : '떠돌이 부족';
  if (!(o.chatUntil > Date.now())) { o.chat = typeof s.c === 'string' && Date.now() - (+s.ct || 0) < 7000 ? (hasInfo(s.c) ? '(개인정보라 가려졌어요)' : censor(s.c.slice(0, 80))) : ''; if (o.chat && o.lastChat !== s.ct) { o.lastChat = s.ct; chatLine(`${o.tb} 모험가`, o.chat); } }
  if (Array.isArray(s.em) && s.em[0] !== o.emS) { o.emS = s.em[0]; const i = s.em[1] | 0; if (i >= 0 && i < EMO.length) o.emo = { i, t: NOW + 2.6 }; }
  if (!DB && Array.isArray(s.b)) { const sig = JSON.stringify(s.b).length + ':' + (s.tbid || ''); if (sig !== o.blSig) { o.blSig = sig; WB.set(o.id, parsePB({ n: o.name, tb: s.tbid, l: s.b })); rebuildSets(); } }
  if (!DB && s.tr && typeof s.tbid === 'string' && s.tbid) TRB.set(s.tbid.slice(0, 24), parseTribe(s.tbid.slice(0, 24), { name: s.tr.n, col: s.tr.c, lname: s.tr.l, cx: s.tr.x, cy: s.tr.y, leader: o.id }));
  if (Array.isArray(s.fx) && s.fx[0] !== o.fxSeq) { o.fxSeq = s.fx[0]; const [, k, x, y, d] = s.fx; if (typeof x === 'number') { o.tx = x; o.ty = y; netSample(o, x, y); o.dir = d | 0; } if (k === 'cannon') cannonShot(o.c); else if (k === 'gun') { const d = Object.values(IT).find(x => x.gun && x.wp === o.wn); if (d) { o.gunKick = NOW + .1; gunShot(o.c, d, 1); } } else if (SK[o.job] && SK[o.job][k]) { try { SK[o.job][k].run(o.c); } catch (e) {} } }
  handleReq(o, s); }
function pvpKO(o) { if (isBty(o.id)) net3({ t: 'bclaim', id: o.id }); P.st.pk = (P.st.pk || 0) + 1; P.kos = (P.kos || 0) + 1; const st = NOW - (P.koT || -99) < 20 ? (P.koS || 0) + 1 : 1; P.koS = st; P.koT = NOW;
  fx('explosion', o.x, o.y - 10, { scale: 1.6 }); fx('smoke', o.x, o.y - 12, { add: false, alpha: .8, scale: 1.8 }); burst('spark', o.x, o.y - 8, 26, { up0: 80, up1: 200 }); later(.08, () => fx('pillar', o.x, o.y - 18, { add: false }));
  num(o.x, o.y - 34, 'K.O.!', '#ff3a2a', true); shake(7); sfx('boom', .6); later(.12, () => sfx('hit2', .6, .7)); later(.35, () => sfx('bonus', .55));
  banner0(st >= 3 ? `${st}연속 처치!!` : st === 2 ? '더블 킬!' : '처치!', `${o.tb === "우리 부족" ? "떠돌이" : o.tb} 모험가(Lv.${o.lv})를 쓰러뜨렸다 · 누적 ${P.kos}명`); log(`⚔ ${o.tb === "우리 부족" ? "떠돌이" : o.tb} 모험가를 쓰러뜨렸다! (연속 ${st})`, 'k'); save(); }
function dropOther(id) { const o = others.get(id); if (!o) return; others.delete(id); if (!DB && WB.delete(o.id)) rebuildSets(); if (P.duel && P.duel.id === o.id) { P.duel = null; toast('상대가 도망갔습니다. 맞짱 무효!'); } log('모험가 한 명이 떠났습니다', 'sys'); }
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
  if (P.rq && NOW > P.rq.exp) { if (P.rq.k !== 'break') toast('신청이 만료되었습니다'); P.rq = null; } if (P.ak && NOW > P.ak.exp) P.ak = null; if (P.lost && NOW - P.lostT > 10) P.lost = null;
  room.presence({ tm: Math.round(performance.now()), v: 4, pl: INTR ? (INTR.cave ? 'c:' + INTR.skey : 'b:' + INTR.b.tx + ',' + INTR.b.ty) : '', wn: eqSprite() || wpnOf(P.job, P.wt[P.job] || 0), rd: P.ride ? P.ride.sp : null, rt: P.ride ? [tuneOf(P.ride).t, tuneOf(P.ride).dt, P.drift ? 1 : 0] : null, bt: P.sail && P.boat ? +(P.boat.hp / boatMax()).toFixed(2) || .01 : 0, sw: P.swim ? 1 : 0, en: P.enh, sl: P.sleep ? [P.sleep.k, Math.round(P.sleep.x), Math.round(P.sleep.y)] : null, pt: INTR ? null : P.pets.filter(p => p !== P.ride).slice(0, 3).map(p => [p.sp, Math.round(p.x), Math.round(p.y), p.dir, p.moving ? 1 : 0]), id: MYID, n: '', tb: tribeName(), j: P.job, x: Math.round(P.x), y: Math.round(P.y), d: P.dir, m: moving ? 1 : 0, l: P.lv, h: +(P.hp / P.mhp).toFixed(2), dd: P.dead ? 1 : 0, c: window.__NET && window.__NET.chat ? null : chatMsg || null, ct: chatAt || null, fx: lastFx,
    em: P.emo ? [P.emo.s, P.emo.i] : null, b: DB ? null : P.builds.map(b => [b.k, b.tx, b.ty]), tbid: P.tribe || '', tr: !DB && myT() ? { n: myT().name, c: myT().col, l: '', x: myT().cx, y: myT().cy } : null, rq: P.rq ? { to: P.rq.to, k: P.rq.k, s: P.rq.s } : null, ak: P.ak ? { to: P.ak.to, k: P.ak.k, s: P.ak.s } : null,
    hs: P.hs.length ? P.hs : null, ht: P.duel ? P.duel.id : null, ha: P.ha.length ? P.ha : null, ls: P.lost, x2: window.__TMX ? window.__TMX() : null }).catch(() => {}); }

// ───── 저장 ─────
const SAVE = 'hwanjang2d_v2';
function save() { try { localStorage.setItem(SAVE, JSON.stringify({ sat: Date.now(), name: P.name, job: P.job, lv: P.lv, exp: P.exp, gold: P.gold, enh: P.enh, pots: P.pots, q: P.q, qid: questDef().id || '', qs: P.qs, qc: P.qc, qb: P.qb, qdone: P.qdone.slice(0, 80), qv: 2, kills: P.kills,
  cut: [...CUT].slice(-6000).map(([k, t]) => [k, Math.floor(t / 60000)]), res: P.res, kit: P.kit, clr: P.clr, prod: P.prod, crop: P.crop, hun: P.hun, thr: P.thr, vt: P.vt, pack: P.pack, flagCarry: P.flagCarry ? 1 : 0, flagDone: P.flagDone ? 1 : 0, daily: P.daily, streak: P.streak, dex: P.dex, dexM: P.dexM, tmp: Math.round(P.tmp), slp: Math.round(P.slp), sick: Math.round(P.sick), bleed: Math.round(P.bleed), hints: P.hints, stash: P.stash, inv: P.inv.slice(0, MAXSLOT).map(e => [e.k, e.n, e.t, e.u || 0]), eq: P.eq, pets: P.pets.map(p => [p.sp, Math.round(p.hun), Math.round(p.thr), p.stay ? 1 : 0, p.tune || 0]), boat: P.boat, stn: P.stn, farmGift: P.farmGift || 0, builds: P.builds.map(b => [b.k, b.tx, b.ty, b.dec || 0, bornMin(b), b.wc || 0, b.dz || 0]), col: P.col, conq: P.conq, wins: P.wins, tribes: SAVED_T, pal: [...PAL].slice(0, 50), tribe: P.tribe, tribeInfo: P.tribeInfo || (myT() && myT().leader === MYID ? myT() : null), ach: P.ach, st: P.st, wt: P.wt, lstore: P.lstore || null, ext: window.__EXTS ? window.__EXTS() : null, seenRaid: P.seenRaid || 0 })); } catch (e) {} }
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
      for (const L of LIGHTS) hole(L[0], L[1], L[2]); if (window.__LAMPS) window.__LAMPS(hole); ctx.drawImage(nc, -1, -1); } if (INTR && INTR.dg) dgDark(); }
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
    if (P.home && Math.abs(P.home.x - P.x) < VWp && Math.abs(P.home.y - P.y) < VHp) { const b = P.home.b; const [x, y] = SC(P.home.x, b.ty * TS - 4); text(`내 집 · ${rotTxt(b)} 남음`, x, y, rotStage(b) >= 2 ? '#ffb27a' : '#9ff'); }
    if (!INTR) { const f0 = ctx.font; ctx.font = `${10 * Math.max(1, Math.round(DPR))}px Galmuri11`; const lb = b => { const cx = (b.tx + b.w / 2) * TS, by = (b.ty + b.h) * TS; if (Math.abs(cx - P.x) > VWp * .6 || Math.abs(by - P.y) > VHp * .65 || isFlagB(b.k) || (P.home && P.home.b === b) || RUIN.has(K2(b.tx, b.ty)) || (TRAPK && TRAPK[b.k] && !b.mine)) return; if (window.__FLATK && window.__FLATK.has(b.k)) return; if ((isWallB(b.k) || isFlat(b.k) || (TRAPK && TRAPK[b.k])) && Math.hypot(cx - P.x, by - 8 - P.y) > 26) return; const top = OBX[b.k] ? by - OBX[b.k].height : b.ty * TS - (isWallB(b.k) ? TS : 0), [x, y] = SC(cx, top - 2), r = rotStage(b); if (!r && Math.hypot(cx - P.x, by - P.y) > 44) return; text(`${rotTxt(b)} 남음`, x, y, r >= 3 ? '#ff7a6a' : r === 2 ? '#ffb27a' : r === 1 ? '#ffe9a0' : '#d8ffd0'); }; for (const b of P.builds) lb(b); for (const [, w] of WB) for (const b of w.list) lb(b); ctx.font = f0; }
    for (const [, t] of TRB) { if (Math.abs(t.cx * TS - P.x) > VWp || Math.abs(t.cy * TS - P.y) > VHp || !tribeBuilds(t.id)) continue; const [x, y] = SC(t.cx * TS + 8, t.cy * TS - 40);
      text(`${t.name} · ${TLV[tribeLv(t.id)][1]}`, x, y, t.id === P.tribe ? '#9ff' : '#f0e6a0', 4); }
    if (window.__OHS) window.__OHS(); for (const m of mobs) { if (m.dead || Math.hypot(m.x - P.x, m.y - P.y) > 160) continue; const [x, y] = SC(m.x, m.y - m.h - 4); if (window.__BTY) window.__BTY(m, x, m.wb ? SC(m.x, m.y - m.d.fh * m.d.sc * .72)[1] : y - 4 * DPR); if (m.aggro || m.hp < m.mhp || m.boss) { const bw = (m.wb ? 0 : m.boss ? 60 : m.chief ? 34 : 22) * Z / 2, bh = 3 * Z / 2; ctx.fillStyle = '#000'; ctx.fillRect(x - bw / 2 - 1, y, bw + 2, bh + 2); ctx.fillStyle = m.boss ? '#ff3a2a' : '#e8484f'; ctx.fillRect(x - bw / 2, y + 1, bw * m.hp / m.mhp, bh); }
      text(m.wb ? m.name : `Lv.${m.lv} ${m.name}`, x, m.wb ? SC(m.x, m.y - m.d.fh * m.d.sc * .72)[1] : y - 4 * DPR, m.tribe ? STC[m.tribe.st] : m.boss ? '#ff7a5a' : m.elite ? '#ffb64a' : '#fff'); }
    for (const a of allies) { const [x, y] = SC(a.x, a.y - 18); text(a.name, x, y, '#7dff8a'); }
    for (const [, o] of others) { const [x, y] = SC(o.x, o.y - (o.rd ? 26 : 18)); const duel = P.duel && P.duel.id === o.id; if (window.__OHD) window.__OHD(o, x, y); if (window.__TML && window.__TML(o, x, y)) {} else if (duel || PAL.has(o.id)) text(duel ? '[맞짱]' : '[동맹]', x, y, duel ? '#ff7a5a' : '#7dff8a'); if (isBty(o.id)) text('☠ 현상범', x, y - 12 * DPR, '#ff5a4a', 4); if (o.bt) { const w = 36 * Z / 2; ctx.fillStyle = '#000'; ctx.fillRect(x - w / 2 - 1, y - 40 * Z / 2, w + 2, 6); ctx.fillStyle = '#e8a23a'; ctx.fillRect(x - w / 2, y - 40 * Z / 2 + 1, w * o.bt, 4); } if (o.chat) bubble(o.chat, x, y - 6 * DPR); }
    const [px, py] = SC(P.x, P.y - 18); if (chatMsg && Date.now() - chatAt < 7000) bubble(chatMsg, px, py - 6 * DPR);
    const pr = $('prompt');
    if (placing) { const [tx, ty] = ghostPos(), why = canPlace(placing.k, tx, ty); pr.classList.remove('hidden'); st('prompt', `${placing.b.n}: ${why || 'F·클릭 = 설치'} · Esc 취소 · 나무 ${P.res.w} 돌 ${P.res.s}`); }
    else { const ni = nearestInteract(); if (P.sail && !P.dead) { pr.classList.remove('hidden'); st('prompt', 'J  대포 · V  배에서 내리기'); } else if (ni && !dlgOpen && !P.dead) { pr.classList.remove('hidden'); st('prompt', ni.dgo ? ni.dgo.pr : ni.fire3 ? `F  물 뿌려서 불 끄기 (물 ${bag('water') + bag('rwater')})` : ni.npc ? `F  ${ni.npc.n}에게 말 걸기` : ni.chest ? `F  ${CT[ni.chest.tier].n} 열기` : ni.chief ? `F  ${ni.chief.tribe.name} 족장과 대화` : ni.herb ? 'F  꽃 뽑기 (약초)' : ni.water ? 'F  물 뜨기' : ni.cookf ? `F  모닥불에 밥 짓기·고기 굽기 (곡식 ${bag('grain')} · 날고기 ${bag('rawmeat')})` : ni.gd ? (ni.gd.k === 'pack' ? `F  ${P.pack && P.pack.id === ni.gd.id ? '내 배낭 되찾기' : '떨어진 배낭 털기'} (${Object.keys(ni.gd.c || {}).length}종)` : `F  ${IT[ni.gd.k].n} ${ni.gd.n}개 줍기`) : ni.pet ? `F  ${ni.pet.nm} 돌보기 (배부름 ${Math.round(ni.pet.hun)} · 수분 ${Math.round(ni.pet.thr)})${AN[ni.pet.sp].ride ? ' · V 타기' : ''}` : ni.tame ? `F  ${AN[ni.tame.t.sp].n} 길들이기 (먹이: ${AN[ni.tame.t.sp].food.map(k => IT[k].n).join('/')} ♥${ni.tame.tp || 0}/${AN[ni.tame.t.sp].tame})` : ni.cart ? `F  광석 수레 비우기 (${prodReady(INTR.b)}개 쌓임)` : ni.build ? `F  ${USEN[ni.f]}${PRODF[ni.f] ? ` (${prodReady(ni.build)}개 쌓임)` : ni.f === 'fire' ? (fireLit(ni.build) ? ` (🔥 ${Math.ceil(fireLeft(ni.build) / 60000)}분 · 장작 넣기·요리)` : ' (꺼짐 · 장작 넣기)') : ni.f === 'bake' ? ` (곡식 ${bag('grain')} · 날고기 ${bag('rawmeat')})` : ''}` : ni.door ? `F  ${bName(ni.door)} 들어가기` : ni.ibed ? 'F  침대에서 푹 자기 (피로 완전 회복)' : ni.station ? (ni.station.station === 'forge' ? 'F  화로·모루 (원석 굽기 · 무기 만들기)' : ni.station.station === 'brew' ? 'F  양조 솥 (물약 빚기)' : 'F  화덕 (밥·구운 고기·구운 생선)') : ni.iobj ? (ni.iobj.looted ? '이미 털린 곳' : canStash(ni.iobj) ? 'F  저장고 열기 (음식 보관 · 얼음/풀로 오래)' : INTR && INTR.mine && INTR.f === 'store' && ni.iobj.key === 'i_chest' ? 'F  부족 창고 열기' : 'F  뒤지기') : ni.exit ? (INTR && INTR.cave && !INTR.dg && INTR.dp > 1 ? `F  위층(지하 ${INTR.dp - 1}층)으로 올라가기` : 'F  밖으로 나가기') : ni.hole ? INTR.dg ? `F  계단으로 내려가기 (지하 ${INTR.dp + 1}층 · 더 어려운 퍼즐)` : `F  더 깊이 내려가기 (지하 ${INTR.dp + 1}층 · 더 좋은 광석, 더 센 몬스터)` : ni.vill ? `F  ${ni.vill.name}와 수다` : `F  ${ni.player.tb}에게 말 걸기`); } else pr.classList.add('hidden'); }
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
function zoneAt() { if (INTR && INTR.dg) return [`고대 유적 · 지하 ${INTR.dp}층`, 'dungeon']; if (INTR && INTR.cave) return [`${INTR.b.pub ? '환장 폐광' : '광산 갱도'} · 지하 ${INTR.dp}층`, 'ruins']; if (INTR) { const t = TRB.get(INTR.tb); return [`${t ? t.name : INTR.camp ? INTR.camp.name : INTR.mine ? '우리' : '환장리'} ${bName(INTR.b)} 안`, INTR.enemy ? 'boss' : 'village']; } for (const k in ZONES) { const z = ZONES[k]; if (Math.hypot(P.x / TS - z.x, P.y / TS - z.y) < (k === 'village' ? 13 : 16)) return [z.name, z.music]; }
  const T = nearbyTribes(1)[0]; if (T && Math.hypot(T.x - P.x, T.y - P.y) < 17 * TS) return [T.name, T.st === 'war' ? 'boss' : 'village'];
  const own = terrAt(Math.floor(P.x / TS), Math.floor(P.y / TS)); if (own) { const t = TRB.get(own); return [`${t ? t.name : '어느 부족'} ${TLV[tribeLv(own)][1]}${own === P.tribe ? ' (우리 땅)' : ' · T에서 침략 가능'}`, INV ? 'boss' : 'village']; }
  const tx = P.x / TS, ty = P.y / TS, lv = Math.round(6 + Math.hypot(tx - VX, ty - VY) / 6); const dir = ty < 0 && tx > W ? '북동쪽' : ty < 0 ? '북쪽' : tx > W ? '동쪽' : '';
  return [inCore(tx, ty) ? '야생' : `${dir} 끝없는 땅 · 위험도 Lv.${lv}`, inCore(tx, ty) ? 'field' : (Math.floor(lv / 30) % 2 ? 'ruins' : 'field')]; }
function loop(t) { requestAnimationFrame(loop); let dt = Math.min(.05, (t - last) / 1000); last = t; if (performance.now() < HSTOP) dt *= .1; NOW += dt;
  for (let i = timers.length - 1; i >= 0; i--) if (NOW >= timers[i].at) { const f = timers[i].fn, tc = timers[i].c || '', pn = projs.length; timers.splice(i, 1); ACTX = tc; try { f(); if (tc) for (let j = pn; j < projs.length; j++) projs[j].ak = tc; } catch (e) { console.error(e); } }
  if (started) { let moving = false;
    if (!P.dead && NOW > P.moveLock && NOW > P.roll && !chatting && !dlgOpen) { const v = moveVec(); if (P.ride) moving = rideMove(v, dt); else if (v) { const l = Math.hypot(v[0], v[1]); const sp = 72 * spd3() * (P.buff.rage > NOW ? 1.25 : 1) * (P.job === 'rogue' ? 1.1 : 1) * Math.min(1, l) * (NOW < P.atk ? .4 : 1) * survSpd();
        if (NOW > P.atk) P.dir = dirOf(v[0], v[1]); let mx = v[0] / l * sp * dt, my = v[1] / l * sp * dt; [mx, my] = sepBlock(mx, my); moving = moveEnt(P, mx, my); } }
    if (!P.dead) sepChars(dt); sepCrowd(dt);
    P.moving = moving; if (moving) P.walk += dt;
    if (!P.dead && !INV && RU('hunger', 1)) { const wk = (warOn() ? 1.5 : 1) * wk3(); P.hun = Math.max(0, P.hun - dt / 20 * wk); P.thr = Math.max(0, P.thr - dt / 14 * wk * thr3()); // 배고픔 약 33분, 목마름 약 23분
      for (const [v, k, m] of [[P.hun, 'h', '배가 고파요! H로 밥을 먹어요 (밥은 밭 수확 → 모닥불·화덕에서 짓기)'], [P.thr, 't', '목말라요! G로 물을 마셔요 (물가나 우물에서 F로 물 뜨기)']]) { if (v < 20 && !P['w' + k]) { P['w' + k] = 1; toast(m); sfx('alert', .4); } if (v > 30) P['w' + k] = 0; }
      if ((P.hun <= 0 || P.thr <= 0) && P.hp > P.mhp * .1) { P.hp -= P.mhp * .004 * dt; } }
    if (!P.dead && P.hun > 0 && P.thr > 0) { const rg = (NOW - P.combat > 5 ? 1 : .15) * (nearFire() ? 5 : 1) * survRegen() * (stormOut() ? 0 : 1); P.hp = Math.min(P.mhp, P.hp + P.mhp * .012 * rg * dt); P.mp = Math.min(P.mmp, P.mp + P.mmp * .03 * (nearFire() ? 3 : 1) * dt); }
    if (P.buff.rage > NOW && Math.random() < .15) fx('flam', P.x + rnd(-6, 6), P.y - rnd(4, 14), { scale: .6, fps: 20 });
    if (nearFire()) P.st.fire += dt; if (NOW > achT) { achT = NOW + 1; checkAch(); }
    if (INTR && P.y > (INTR.H - .45) * TS) { if (INTR.cave && INTR.dp > 1) caveUp(); else exitBuilding(); }
    if (NOW > (P.invT || 0)) { P.invT = NOW + .5; updInvasion(); subStore(); }
    updRules(); updSurv(dt); updQuestGuide(); updVillagers(dt); updFarmer(dt); updCave(); updMobs(dt); updAllies(dt); updPets(dt); updGI(dt); flushPick(); invClean(); updTowers(); updRaid(); updProj(dt); updOthers(dt); updExt(dt); pushPresence(moving);
    if (P.duel && NOW > P.duel.until) { P.duel = null; banner('맞짱 무승부', '시간 초과! 둘 다 대단했다'); sfx('cancel', .4); }
    let tcx = P.x - VWp / 2, tcy = P.y - 8 - VHp / 2; if (BZ > 1 && W3.boss) { tcx += (W3.boss.x * TS - P.x) * .4; tcy += clamp((W3.boss.y * TS - 60 - P.y) * .5, -95, 95); } if (INTR) { if (INTR.W * TS < VWp) tcx = IOX * TS + INTR.W * TS / 2 - VWp / 2; if (INTR.H * TS < VHp) tcy = INTR.H * TS / 2 - VHp / 2; }
    cam.x = lerp(cam.x, tcx, Math.min(1, dt * 8)); cam.y = lerp(cam.y, tcy, Math.min(1, dt * 8));
    if (dlgOpen && !dlgOpen.free && Math.hypot(dlgOpen.x - P.x, dlgOpen.y - P.y) > 40) closeDlg();
    updHUD();
    const [zn0, zm0] = zoneAt(); let zm = zm0; const zn = zn0 + (started && inSafe(P.x, P.y) ? (isBty(MYID) ? ' · 현상범은 안전 지대 없음' : ' · 안전 지대') : '') + (!INTR && nightK() > .5 ? ' · 🌙 밤' : '');
    const bossNear = mobs.some(m => (m.boss || (m.chief && m.aggro) || m.raider) && !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 150); if (bossNear) zm = 'boss'; music(zm);
    if (zn !== zoneName) { const first = !zoneName; zoneName = zn; st('zone', zn); if (!first && !zn.includes('끝없는 땅') && zn !== '야생') toast(zn); }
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
  sherb: { n: '섬 약초', ic: 'it/sherb', life: 600 * MIN, rot: 200 * MIN, d: '바다 건너 외딴섬에서만 자라는 약초 · 암상인과 물물교환' },
  frost: { n: '서리 결정', ic: 'it/frost', d: '눈 덮인 땅에서 나와요' }, sunst: { n: '태양석', ic: 'it/GemYellow', d: '사막의 나무·바위·수정에서 나와요' }, vcrystal: { n: '독 결정', ic: 'it/vcrystal', d: '보랏빛 늪에서 나와요' },
  honey: { n: '꿀', ic: 'it/Honey', life: 180 * MIN, rot: 60 * MIN, food: [25, 12], heal: .1, d: '짙은 숲의 나무에서 나와요' }, nut: { n: '벚꽃 열매', ic: 'it/Nut', life: 180 * MIN, rot: 60 * MIN, food: [22, 0], d: '벚꽃 땅의 나무에서 나와요' },
  dcore: { n: '재해의 핵', ic: 'it/GemPurple', d: '자연재해 때 몬스터를 잡으면 가끔 나와요 · 암상인이 탐내요' }, scale: { n: '보스의 비늘', ic: 'it/BarPurple', d: '월드 보스의 증표 · 암상인과 거래해요' },
  lighter: { n: '라이터', ic: 'it/ScrollFire', d: 'L 키로 앞에 불을 놓아요 · 20초 뒤 꺼지고, 물로 끌 수 있어요' },
  boat: { n: '돛단배', ic: 'it/boat', d: '물가에서 V로 타요 · 바다에서 걷기의 2배 속도 · J로 대포' },
  xgift: { n: '선물 상자', ic: 'it/gift', use: '열어 보기', d: '크리스마스 선물 · 열거나 환장리 트리에 걸어요' },
  p_rage: { n: '분노 물약', ic: 'i/LifePot', use: '마시기', d: '3분 동안 공격력 +30%' }, p_swift: { n: '신속 물약', ic: 'i/WaterPot', use: '마시기', d: '3분 동안 이동 속도 +25%' },
  p_fish: { n: '물숨 물약', ic: 'it/MilkPot', use: '마시기', d: '5분 동안 헤엄쳐도 지치지 않고 빨라요' }, p_warm: { n: '재해 저항 물약', ic: 'it/EmptyPot', use: '마시기', d: '3분 동안 재해의 바람·추위·피해를 절반만 받아요' },
  c_void: { n: '흑요 레이피어', ic: 'w/Rapier', wp: 'Rapier', pow: 2.6, crit: .15, dark: 1, hfx: 'spirit2', d: '암흑 무기 · 치명타 +15%' },
  c_frost: { n: '빙하의 창', ic: 'w/Lance2', wp: 'Lance2', pow: 2.5, dark: 1, hfx: 'iceb', slow: 1, d: '암흑 무기 · 맞으면 느려져요' },
  c_flame: { n: '용암 망치', ic: 'w/Hammer', wp: 'Hammer', pow: 2.8, dark: 1, hfx: 'flam', d: '암흑 무기 · 때릴 때마다 불길' },
  c_dragon: { n: '보스 사냥꾼의 대검', ic: 'w/BigSword', wp: 'BigSword', pow: 3.3, crit: .08, dark: 1, hfx: 'explosion', d: '월드 보스에게서만 나오는 전설의 검' },
  c_star: { n: '별 수리검', ic: 'it/ScrollThunder', gun: 'arrow', wp: 'Star', pow: 2.5, cd: .32, spd: 300, proj: 'magshu', pierce: 1, dark: 1, hfx: 'mspark', d: '암흑 무기 · 화살을 써서 관통하는 별을 던져요' } });

// ───── 새 검 8종 (대장간 제작) ─────
Object.assign(IT, {
  c_ninjaku: { n: '닌자도', ic: 'w/Ninjaku', wp: 'Ninjaku', pow: 1.5, crit: .12, d: '가볍고 빠른 칼 · 치명타 +12%' },
  c_sai: { n: '쌍갈래 사이', ic: 'w/Sai', wp: 'Sai', pow: 1.45, crit: .18, d: '찌르기 전문 · 치명타 +18%' },
  c_sword2: { n: '기사의 장검', ic: 'w/Sword2', wp: 'Sword2', pow: 1.8, d: '기사단이 쓰는 묵직한 장검' },
  c_fire: { n: '화염검', ic: 'w/SwordFire', wp: 'SwordFire', pow: 2.05, hfx: 'flam', d: '벨 때마다 불꽃이 튀어요' },
  c_ice: { n: '서리검', ic: 'w/SwordIce', wp: 'SwordIce', pow: 1.95, hfx: 'iceb', slow: 1, d: '맞은 적은 2초 동안 느려져요' },
  c_thunder: { n: '번개 카타나', ic: 'w/KatanaThunder', wp: 'KatanaThunder', pow: 2.2, crit: .1, hfx: 'thunder', d: '번개가 내리꽂혀요 · 치명타 +10%' },
  c_shadow: { n: '그림자 닌자도', ic: 'w/NinjakuShadow', wp: 'NinjakuShadow', pow: 2.15, crit: .2, hfx: 'spirit2', d: '보이지 않는 일격 · 치명타 +20%' },
  c_mithril: { n: '미스릴 대검', ic: 'w/BigSwordMithril', wp: 'BigSwordMithril', pow: 2.45, crit: .05, hfx: 'mspark', d: '대장간에서 만들 수 있는 가장 강한 검' },
});
for (const w of ['SwordFire', 'SwordIce', 'KatanaThunder', 'NinjakuShadow', 'BigSwordMithril']) IMGS['w_' + w] = 'i/w_' + w;
RECIPES.push(['c_ninjaku', { fe: 4, ag: 1, w: 2 }, 1], ['c_sai', { fe: 3, cu: 2 }, 1], ['c_sword2', { fe: 6, ag: 2 }, 1], ['c_fire', { fe: 6, au: 3, gem: 1 }, 1], ['c_ice', { ag: 5, mi: 1, gem: 1 }, 1], ['c_thunder', { au: 4, mi: 2, gem: 1 }, 1], ['c_shadow', { ag: 4, mi: 2, gem: 2 }, 1], ['c_mithril', { mi: 4, au: 3, gem: 2 }, 1]);
for (const k of ['c_ninjaku', 'c_sai', 'c_sword2', 'c_fire', 'c_ice', 'c_thunder', 'c_shadow', 'c_mithril', 'sherb', 'frost', 'sunst', 'vcrystal', 'honey', 'nut', 'dcore', 'scale', 'lighter', 'boat', 'xgift', 'p_rage', 'p_swift', 'p_fish', 'p_warm', 'c_void', 'c_frost', 'c_flame', 'c_dragon', 'c_star']) { IMGS['ic_' + k] = IT[k].ic; if (/^c_/.test(k)) Object.assign(IT[k], { life: 720 * MIN, rot: 1440 * MIN, deg: 1 }); }
IMGS.w_Star = 'fx/bigshu'; WNAMES.add('Star'); GUNS.add('Star');
Object.assign(GET, { pl: '벌목장(B)에서 통나무 2개 → 판자 1개', sherb: '배를 타고 바다 건너 외딴섬에서 F로 뽑기', frost: '북쪽 눈 땅의 나무·바위·수정', sunst: '동쪽 사막의 나무·바위·수정', vcrystal: '보랏빛 늪의 나무·바위·수정', honey: '짙은 숲의 나무', nut: '벚꽃 땅의 나무', dcore: '자연재해 중 바깥 몬스터 사냥 · 현상범 생존', scale: '월드 보스 처치', lighter: '화로·모루: 철 1 + 구리 1 → 5번', boat: '벌목장에서 판자 30 + 철 4', xgift: '크리스마스 이벤트 중 몬스터 사냥' });
Object.assign(USE, { pl: '집·건물 짓기 · 배 만들기 · 마구간', sherb: '암상인 물물교환', frost: '암상인 · 마구간 · 재료', sunst: '저항 물약 · 암상인 · 마구간', vcrystal: '물숨 물약 · 암상인', honey: '분노 물약 · 먹기', nut: '신속 물약 · 먹기', dcore: '암상인 무기', scale: '암상인 무기', lighter: 'L 키로 불 놓기', boat: '물가에서 V' });
RECIPES.push(['lighter', { fe: 1, cu: 1 }, 5]);
RESL.splice(2, 0, ['pl', '판자', null]); ORN.pl = '판자'; P.res.pl = 0; P.boat = null; P.stn = {}; P.stab = {};

// ───── 짤린 그림 고치기: 원래 그림 전체를 발밑에 맞춰 그려요 ─────
const OBX = {}; // key → [이미지, w, h]
function buildOBX() { const mk = (w, h, parts) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (const [im, sx, sy, sw, sh, dx, dy] of parts) g.drawImage(IMG[im], sx * 16, sy * 16, sw * 16, sh * 16, dx * 16, dy * 16, sw * 16, sh * 16); return c; };
  OBX.house_big = mk(64, 112, [['HO', 25, 7, 4, 7, 0, 0]]); OBX.moss_dome = mk(64, 112, [['HO', 25, 12, 4, 2, 0, 5], ['AB', 16, 5, 4, 5, 0, 0]]);
  OBX.silo = mk(32, 64, [['HO', 19, 9, 2, 4, 0, 0]]); OBX.watertower = mk(48, 80, [['HO', 16, 6, 3, 5, 0, 0]]); }
const OBXR = new Map();
function obxImg(k, st) { if (!st) return OBX[k]; const key = k + st; let c = OBXR.get(key); if (c) return c; const im = OBX[k]; c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = ROTF[st]; g.drawImage(im, 0, 0); OBXR.set(key, c); return c; }

// ───── 기후: 0 초원 1 짙은 숲 2 벚꽃 땅 3 독 늪 4 사막 5 눈 땅 6 외딴섬 ─────
const BN = ['초원', '짙은 숲', '벚꽃 땅', '독 늪', '사막', '눈 땅', '외딴섬'], REG = [null, 'honey', 'nut', 'vcrystal', 'sunst', 'frost', 'sherb'];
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
MT.Pirate = { n: '해적선', s: 'ship', spd: 44, r: 15, h: 34, hpM: 2.6, swim: 1, aqua: 1, ranged: 'cannon', range: 130 };
function natDrop(o, ox, oy) { const b = biomeAt(o.tx + 1, o.ty + 1), k = REG[b], cr = /^cr_/.test(o.key), m = hasEv('drop2') ? 2 : 1; if (hasEv('drop2')) dropLocal(CHOP[o.key][0], 2, ox, oy); if (b === 5 && CHOP[o.key][0] === 's' && Math.random() < .5) dropLocal('ice', 1, ox, oy); if (!k) return;
  if (cr || Math.random() < (b === 6 ? .12 : .24)) { dropLocal(k, (cr ? 2 : 1) * m, ox, oy, Date.now(), { sp: 35 }); fx('mspark', ox, oy - 12, { fps: 14 }); hint3(`${IT[k].n}을(를) 찾았어요! ${BN[b]}에서만 나오는 재료예요`); } }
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
    P.sail = 0; window.__logA && window.__logA('boat', '배에서 내림'); if (best) { P.x = best[0]; P.y = best[1]; toast('배에서 내렸어요'); } else toast('바다에 뛰어들었어요! 오래 헤엄치면 지쳐요'); sfx('splash', .5); return true; }
  if (P.ride || INTR || !bag('boat')) return false; if (!nearWater(P.x, P.y, 2)) return false; const w = openSea(P.x, P.y, 14); if (!w) { toast('배를 띄울 만큼 넓은 바다가 근처에 없어요'); sfx('cancel', .3); return true; } P.x = w[0]; P.y = w[1]; P.sail = 1; P.sailAt = NOW; P._ba = null; window.__logA && window.__logA('boat', `배 띄움 (${Math.round(P.x / TS)},${Math.round(P.y / TS)})`); if (!P.boat || P.boat.hp <= 0) P.boat = { hp: boatMax() }; P.boat.hp = Math.min(P.boat.hp, boatMax()); sfx('splash', .6); burst('drop', P.x, P.y, 10, { up0: 40, up1: 100, rx: 14 }); toast('돛을 올려라! J 대포 · V 내리기'); return true; }
function sinkBoat() { P.sail = 0; P.boat = null; bagTake('boat', 1); window.__logA && window.__logA('boat', '배가 부서짐'); banner3('배가 부서졌다!', '헤엄쳐서 가까운 땅으로 가세요'); sfx('boom2', .6); shake(6); fx('explosion', P.x, P.y - 8, { scale: 2 }); burst('wood', P.x, P.y - 6, 16, { sp1: 90, up1: 160 }); for (let i = 0; i < 4; i++) dropLocal('pl', 2, P.x, P.y); save(); }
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
const ENHT = [null, { n: 5, t: '반짝이는 날', f: 'mspark', h: 'mspark' }, { n: 8, t: '푸른 기운', f: 'spiritb', h: 'spiritb' }, { n: 11, t: '타오르는 불꽃', f: 'flam', h: 'flam' }, { n: 14, t: '얼어붙는 서리', f: 'iceb', h: 'iceb' }, { n: 17, t: '천둥의 분노', f: 'thunder', h: 'thunder' }, { n: 20, t: '신화', f: 'cspark', h: 'explosion' }];
const enhTier = e => { let t = 0; for (let i = 1; i < ENHT.length; i++) if (e >= ENHT[i].n) t = i; return t; };
const enhMul = e => 1 + e * .08 + e * e * .004; // 갈수록 한 단계가 더 세져요
const enhRate = () => Math.min(100, ENH[Math.min(P.enh, ENH.length - 1)] * (hasEv('half') ? 1.5 : 1));
const enhTxt = () => { const nx = ENHT.find(t => t && t.n > P.enh); return `성공 확률 ${enhRate()}% · 실패 확률 ${(100 - enhRate()).toFixed(0)}% · 공격력 +${Math.round((enhMul(P.enh) - 1) * 100)}% → +${Math.round((enhMul(P.enh + 1) - 1) * 100)}%${P.enh >= 5 ? ' · 실패하면 한 단계 하락' : ' · 실패해도 유지'}${nx ? ` · +${nx.n}에 「${nx.t}」 효과` : ''}`; };
// 레벨 아우라: 걸을 때 발밑에 남는 자취 (모두에게 보여요)
const AURA = [[10, 'spark'], [25, 'leafp'], [40, 'boost'], [60, 'ember'], [80, 'spiritb'], [100, 'thunder'], [130, 'frost'], [160, 'gold'], [190, 'myth']];
const AURAN = { spark: '별빛', leafp: '꽃잎', boost: '빛무리', ember: '불씨', spiritb: '푸른 혼', thunder: '천둥', frost: '서리', gold: '황금', myth: '신화' };
const auraOf = lv => { let a = ''; for (const [l, k] of AURA) if (lv >= l) a = k; return a; };
function trailFx(k, x, y, big) { const s = big ? 1.3 : 1; switch (k) {
  case 'spark': fx('mspark', x + rnd(-5, 5), y - 2, { scale: .45 * s, fps: 14, under: 1 }); break; case 'leafp': burst('leafp', x, y - 6, big ? 4 : 2, { z0: 4, up0: 10, up1: 40 }); break; case 'leaf': burst('leaf', x, y - 4, big ? 4 : 2, { z0: 2, up0: 10, up1: 50 }); break;
  case 'boost': fx('boost', x, y - 6, { scale: .55 * s, fps: 14, under: 1 }); break; case 'ember': fx('flam', x + rnd(-4, 4), y - 6, { scale: .5 * s, fps: 16, under: 1 }); burst('fire', x, y, 1, { up0: 10, up1: 50 }); break;
  case 'spiritb': fx('spiritb', x + rnd(-6, 6), y - 6, { scale: .65 * s, fps: 12, under: 1 }); break; case 'thunder': fx('thunder', x + rnd(-8, 8), y - 8, { scale: .8 * s, fps: 20, under: 1 }); fx('cspark', x, y, { scale: .7 * s, fps: 16, under: 1 }); break;
  case 'frost': fx('iceb', x + rnd(-6, 6), y - 5, { scale: .6 * s, fps: 18, under: 1 }); fx('flake', x, y - 8, { scale: .6, fps: 14 }); break; case 'gold': fx('cspark2', x, y, { scale: .9 * s, fps: 14, under: 1 }); fx('mspark', x + rnd(-8, 8), y - 8, { scale: .6, fps: 16 }); break;
  case 'myth': fx('cspark2', x, y, { scale: 1.1, fps: 16, under: 1 }); fx(pick(['flam', 'iceb', 'spiritb', 'thunder']), x + rnd(-9, 9), y - 7, { scale: .8, fps: 18, under: 1 }); burst('spark', x, y - 4, 2); break; case 'dust': fx('smoke', x, y - 3, { scale: .45 * s, add: false, alpha: .6, under: 1 }); } }
function auraTick(e, lv, mv, enh) { if (e.sleep || e.sl || e.dead) return; if (NOW < (e.auT || 0)) return; e.auT = NOW + (mv ? .16 : .55); const k = auraOf(lv); if (k && (mv || lv >= 60)) trailFx(k, e.x, e.y, false); const t = enhTier(enh); if (t && Math.random() < .35 + t * .06) { const [dx, dy] = DV[e.dir | 0]; fx(ENHT[t].f, e.x + dx * 7 + rnd(-3, 3), e.y - 9 + dy * 5, { scale: .35 + t * .05, fps: 18 }); } }

// ───── 탈것: 관성 · 드리프트 · 부스트 · 자취 ─────
const TRAILS = { dust: ['흙먼지', {}], leaf: ['나뭇잎', { honey: 3 }], leafp: ['벚꽃잎', { nut: 4 }], ember: ['불꽃', { sunst: 5 }], frost: ['서리', { frost: 5 }], spark: ['별가루', { gem: 3 }], spiritb: ['푸른 혼', { vcrystal: 6 }], thunder: ['천둥', { dcore: 2, gem: 3 }], gold: ['황금', { au: 6, gem: 5 }] };
const tuneOf = p => p.tune || (p.tune = { e: 0, d: 0, t: 'dust', dt: 'dust', own: ['dust'] });
function rideMove(v, dt) { const p = P.ride, T = tuneOf(p), a = AN[p.sp]; if (!P.rv) P.rv = [0, 0]; const l = v ? Math.hypot(v[0], v[1]) || 1 : 1, sp = 72 * a.ride * (1 + T.e * .1) * (p.hun < 15 || p.thr < 15 ? .55 : 1) * survSpd() * spd3() * (NOW < (P.bst || 0) ? 1.45 : 1), tx = v ? v[0] / l * sp : 0, ty = v ? v[1] / l * sp : 0, sh = keys.has('shift');
  const k = Math.min(1, dt * (sh ? Math.max(1.1, 2.6 - T.d * .4) : v ? 9 : 7)); P.rv[0] += (tx - P.rv[0]) * k; P.rv[1] += (ty - P.rv[1]) * k; const s = Math.hypot(P.rv[0], P.rv[1]); let dr = false;
  if (sh && v && s > 45) { const c = (P.rv[0] * tx + P.rv[1] * ty) / (s * sp); dr = c < .93; } P.drift = dr; if (dr) { P.dch = Math.min(2, (P.dch || 0) + dt); if (NOW > (P.drT || 0)) { P.drT = NOW + .05; trailFx(T.dt, P.x - P.rv[0] * .04, P.y, true); trailFx('dust', P.x, P.y, true); if (Math.random() < .3) sfx('whoosh', .12, 1.6); } }
  else if (!sh && (P.dch || 0) > .35) { P.bst = NOW + .5 + P.dch * (.5 + T.d * .15); P.dch = 0; sfx('launch', .5); punch = .7; fx('boost', P.x, P.y - 6, { scale: 1.2, fps: 18 }); num(P.x, P.y - 34, '부스트!', '#ffe08a', true); } else if (!sh) P.dch = 0;
  if (v && NOW > P.atk) P.dir = dirOf(v[0], v[1]); if (s < 4) { P.rv[0] = P.rv[1] = 0; return false; } const [mx, my] = sepBlock(P.rv[0] * dt, P.rv[1] * dt); const ok = moveEnt(P, mx, my); if (!ok) { P.rv[0] *= .3; P.rv[1] *= .3; } if (ok && NOW > (P.trT || 0)) { P.trT = NOW + .13; trailFx(T.t, P.x - P.rv[0] * .05, P.y); } return ok; }
function openStable() { const L = $('stabl'); L.textContent = ''; $('stabg').textContent = '탈것마다 따로 꾸며요 · 달리면서 Shift를 누르고 방향을 꺾으면 드리프트, 떼면 부스트!'; const rs = P.pets.filter(p => AN[p.sp].ride); if (!rs.length) { const d = document.createElement('div'); d.textContent = '탈 수 있는 동물이 없어요 · 말·당나귀·사자 등을 먼저 길들이세요'; L.appendChild(d); }
  const pay = c => { for (const k in c) if (bag(k) < c[k]) { toast(`재료가 모자라요: ${ct(c)}`); sfx('cancel', .3); return false; } for (const k in c) bagTake(k, c[k]); return true; }, ct = c => Object.keys(c).map(k => `${IT[k].n} ${c[k]}`).join(' · ') || '공짜';
  for (const p of rs) { const T = tuneOf(p), h = document.createElement('b'); h.className = 'sub'; h.textContent = `${p.nm} · 최고 속도 ×${(AN[p.sp].ride * (1 + T.e * .1)).toFixed(2)}`; L.appendChild(h);
    const up = (n, key, max, cost, d) => { const r = document.createElement('div'); r.className = 'row'; r.append(icoImg('assets/ui/' + (key === 'e' ? 'st_Upgrade' : 'sk_Camouflage') + '.png', 'rico')); const t = document.createElement('div'); t.textContent = `${n} ${'★'.repeat(T[key])}${'☆'.repeat(max - T[key])}`; const s = document.createElement('small'); s.textContent = T[key] >= max ? `${d} · 최고 단계` : `${d} · ${ct(cost)}`; t.appendChild(s); const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = T[key] >= max ? '완료' : '개조'; b.disabled = T[key] >= max; b.addEventListener('click', () => { if (!pay(cost)) return; T[key]++; sfx('levelup', .5); save(); openStable(); }); r.append(t, b); L.appendChild(r); };
    up('엔진(다리 힘)', 'e', 5, { pl: 8 * (T.e + 1), fe: 4 * (T.e + 1), ...(T.e > 1 ? { sunst: T.e } : {}) }, '한 단계마다 속도 +10%'); up('드리프트', 'd', 3, { pl: 10, cu: 6 * (T.d + 1), ...(T.d ? { frost: 3 * T.d } : {}) }, '더 길게 미끄러지고 부스트가 오래가요');
    for (const [key, nm] of [['t', '달릴 때 자취'], ['dt', '드리프트 자취']]) { const d = document.createElement('div'); d.className = 'trl'; const l = document.createElement('span'); l.textContent = nm; d.appendChild(l); for (const k in TRAILS) { const own = T.own.includes(k), b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (T[key] === k ? ' on' : own ? '' : ' off'); b.textContent = TRAILS[k][0]; b.title = own ? '고르기' : ct(TRAILS[k][1]); b.addEventListener('click', () => { if (!own) { if (!pay(TRAILS[k][1])) return; T.own.push(k); sfx('bonus', .4); } T[key] = k; sfx('move', .3); trailFx(k, P.x, P.y, true); save(); openStable(); }); d.appendChild(b); } L.appendChild(d); } }
  $('stabw').classList.remove('hidden'); }

// ───── 작업대: 칸에 재료를 올려서 만들기 (요리 · 양조 · 벌목장) ─────
const STNK = {
  cook: { n: '요리 솥', t: 4, fuel: 1, ic: 'ach/Cook', r: [[{ grain: 2 }, 'meal', 1], [{ rawmeat: 1 }, 'meat', 1], [{ fish: 1 }, 'cfish', 1], [{ rwater: 1 }, 'water', 1], [{ meal: 1, meat: 1 }, 'ration', 2], [{ meal: 1, cfish: 1 }, 'ration', 2], [{ grain: 2, water: 1 }, 'btea', 2], [{ herb: 2, water: 1 }, 'htea', 1], [{ grain: 1, milk: 1, water: 1 }, 'sikhye', 2]] },
  brew: { n: '양조 솥', t: 8, fuel: 1, ic: 'ach/Alchemy', r: [[{ herb: 2, water: 1 }, '@hp', 3], [{ herb: 1, water: 2 }, '@mp', 3], [{ honey: 1, water: 1 }, 'p_rage', 2], [{ nut: 1, water: 1 }, 'p_swift', 2], [{ vcrystal: 1, water: 1 }, 'p_fish', 2], [{ sunst: 1, water: 1 }, 'p_warm', 2]] },
  mill: { n: '벌목장 톱', t: 1.6, fuel: 0, ic: 'icon/ToolAxe', r: [[{ w: 2 }, 'pl', 1]] } };
const outN = k => k === '@hp' ? '체력 물약' : k === '@mp' ? '마나 물약' : IT[k].n, outI = k => 'assets/' + (k === '@hp' ? 'i/LifePot' : k === '@mp' ? 'i/WaterPot' : IT[k].ic) + '.png';
let stnO = null;
function stnGet(key) { const s = P.stn[key] || (P.stn[key] = { s: [null, null, null], f: 0, fw: 0, o: null, p: 0 }); return s; }
function stnMatch(kind, s) { const have = {}; for (const e of s.s) if (e) have[e[0]] = (have[e[0]] || 0) + e[1]; const ks = Object.keys(have); if (!ks.length) return null; return STNK[kind].r.find(([c]) => Object.keys(c).length === ks.length && ks.every(k => c[k] && have[k] >= c[k])) || null; }
function stnMul(kind, k) { const v = myVT(); return (kind === 'mill' && v === 'wood') || (kind === 'brew' && v === 'brew') || (k === 'ration' && v === 'cook') || (/tea$|sikhye/.test(k) && v === 'brew') ? 2 : 1; }
function stnTick(kind, s, free) { const S = STNK[kind], now = Date.now(); let n = 0; for (let g = 0; g < 400; g++) { const r = stnMatch(kind, s); if (!r || (s.o && s.o[0] !== r[1])) { s.p = 0; break; } if (S.fuel && !free && s.f <= 0) { if (s.fw > 0) { s.fw--; s.f = 5; } else { s.p = 0; break; } } if (!s.p) { s.p = now; break; } if (now - s.p < S.t * 1000) break; s.p += S.t * 1000; if (S.fuel && !free) s.f--;
    for (const k in r[0]) { let q = r[0][k]; for (let i = 0; i < 3; i++) { const e = s.s[i]; if (!e || e[0] !== k || !q) continue; const u = Math.min(q, e[1]); e[1] -= u; q -= u; if (!e[1]) s.s[i] = null; } } const a = r[2] * stnMul(kind, r[1]); s.o = [r[1], (s.o ? s.o[1] : 0) + a]; n++;
    if (kind === 'cook') { if (r[1] === 'water') P.st.boil++; else P.st.cook++; } if (kind === 'brew' || /tea$|sikhye/.test(r[1])) P.st.brew = (P.st.brew || 0) + a; } return n; }
function openStn(kind, key, o = {}) { stnO = { kind, key: key || (INTR ? INTR.key + ':' + kind : kind), free: !!o.free, b: o.b || null, x: P.x, y: P.y, sig: '' }; WINS.forEach(w => $(w).classList.add('hidden')); closeDlg(); $('stnw').classList.remove('hidden'); $('stnh').textContent = o.n || STNK[kind].n; $('stni').src = 'assets/' + STNK[kind].ic + '.png'; drawStn(true); }
const stnIn = k => STNK[stnO.kind].r.some(([c]) => c[k]);
function stnPut(k, all) { const s = stnGet(stnO.key), have = bag(k); if (!have) return; let i = s.s.findIndex(e => e && e[0] === k); if (i < 0) i = s.s.findIndex(e => !e); if (i < 0) { toast('칸이 꽉 찼어요 · 올린 재료를 눌러서 빼세요'); return; } const n = all ? Math.min(have, 64) : 1; bagTake(k, n); if (s.s[i]) s.s[i][1] += n; else s.s[i] = [k, n]; sfx('move', .35, 1.5); drawStn(true); save(); }
function stnBack(i) { const s = stnGet(stnO.key), e = s.s[i]; if (!e) return; bagAdd(e[0], e[1]); s.s[i] = null; s.p = 0; sfx('move', .3, 1.1); drawStn(true); save(); }
function stnTake() { const s = stnGet(stnO.key); if (!s.o) return; const [k, n] = s.o; s.o = null; window.__logA && window.__logA('craft', `${outN(k)} ×${n}`); if (k[0] === '@') P.pots[k.slice(1)] += n; else bagAdd(k, n); num(P.x, P.y - 26, `${outN(k)} +${n}`, '#ffe08a', true); sfx('coin', .4, 1.3); questTick(); drawStn(true); save(); }
function slotEl(ic, n, title, fn, cls = '') { const b = document.createElement('button'); b.type = 'button'; b.className = 'islot ' + cls; b.title = title; if (ic) b.append(icoImg(ic, '')); if (n) { const s = document.createElement('span'); s.className = 'n'; s.textContent = n; b.appendChild(s); } if (fn) b.addEventListener('click', fn); return b; }
function drawStn(force) { if (!stnO) return; const { kind, key, free } = stnO, S = STNK[kind], s = stnGet(key); stnTick(kind, s, free); const r = stnMatch(kind, s), run = s.p && r, pr = run ? clamp((Date.now() - s.p) / S.t / 1000, 0, 1) : 0; $('stnp').style.width = pr * 100 + '%'; $('stnf').style.height = S.fuel ? (free ? 100 : s.f * 20) + '%' : '0%';
  const sig = JSON.stringify([s.s, s.o, s.fw, s.f > 0]) + P.inv.length + P.res.w; if (!force && sig === stnO.sig) return; stnO.sig = sig;
  const I = $('stns'); I.textContent = ''; s.s.forEach((e, i) => I.appendChild(slotEl(e ? outI(e[0]) : '', e ? e[1] : '', e ? `${IT[e[0]].n} · 눌러서 빼기` : '아래 가방에서 재료를 올려요', () => stnBack(i)))); const O = $('stno'); O.textContent = ''; O.appendChild(slotEl(s.o ? outI(s.o[0]) : r ? outI(r[1]) : '', s.o ? s.o[1] : '', s.o ? `${outN(s.o[0])} · 눌러서 가져가기` : '완성품', stnTake, s.o ? 'ready' : 'ghost'));
  $('stnfw').classList.toggle('hidden', !S.fuel || free); const F = $('stnfs'); F.textContent = ''; F.appendChild(slotEl('assets/it/log.png', s.fw || '', '땔감(통나무) · 눌러서 5개 넣기', () => { const n = Math.min(5, P.res.w || 0); if (!n) { toast('통나무가 없어요'); return; } P.res.w -= n; s.fw += n; sfx('fire', .4); drawStn(true); save(); }));
  $('stng').textContent = r ? `${outN(r[1])} 만드는 중…${S.fuel && !free && s.f <= 0 && !s.fw ? ' 땔감이 없어요!' : ''}` : s.s.some(e => e) ? '이 조합으로는 아무것도 안 돼요' : '재료를 위 칸에 올리면 저절로 만들어져요 (누르면 1개, Shift+누르면 전부)';
  const R = $('stnr'); R.textContent = ''; for (const [c, k, n] of S.r) { const ok = Object.keys(c).every(x => bag(x) >= c[x]), b = document.createElement('button'); b.type = 'button'; b.className = 'rcp' + (ok ? '' : ' off'); b.title = Object.keys(c).map(x => `${IT[x].n} ${c[x]}`).join(' + '); for (const x in c) { b.append(icoImg(outI(x), 'ci'), document.createTextNode(c[x] + ' ')); } b.append(icoImg('assets/ui/wood/arrow_right.png', 'ca'), icoImg(outI(k), 'ci'), document.createTextNode(`${outN(k)} ×${n * stnMul(kind, k)}`)); b.addEventListener('click', () => { if (!ok) { toast(`재료가 모자라요: ${b.title}`); sfx('cancel', .3); return; } s.s.forEach((e, i) => { if (e && !c[e[0]]) { bagAdd(e[0], e[1]); s.s[i] = null; } }); for (const x in c) { const i0 = s.s.findIndex(e => e && e[0] === x), i = i0 >= 0 ? i0 : s.s.findIndex(e => !e); bagTake(x, c[x]); if (s.s[i]) s.s[i][1] += c[x]; else s.s[i] = [x, c[x]]; } sfx('move', .4, 1.4); drawStn(true); save(); }); R.appendChild(b); }
  const X = $('stnx'); X.textContent = ''; if (kind === 'mill') { const btn = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; b.addEventListener('click', fn); X.appendChild(b); }; if (stnO.b) btn(`쌓인 통나무 가져가기 (${prodReady(stnO.b)})`, () => { collectProd(stnO.b); drawStn(true); }); btn('돛단배 만들기 (판자 30 · 철 4)', () => { if (bag('boat')) { toast('이미 배가 있어요'); return; } if (bag('pl') < 30 || bag('fe') < 4) { toast('판자 30개와 철 주괴 4개가 필요해요'); sfx('cancel', .3); return; } bagTake('pl', 30); bagTake('fe', 4); bagAdd('boat', 1); P.boat = { hp: boatMax() }; sfx('levelup', .5); banner3('돛단배 완성!', '물가에서 V를 누르면 타요'); save(); drawStn(true); }); if (P.boat && P.boat.hp < boatMax()) btn('배 고치기 (판자 8)', () => { if (bag('pl') < 8) { toast('판자 8개가 필요해요'); return; } bagTake('pl', 8); P.boat.hp = boatMax(); sfx('impact', .4); toast('배를 새것처럼 고쳤어요'); save(); drawStn(true); }); }
  const B = $('stnb'); B.textContent = ''; const seen = new Set(); for (const k of [...RESK, ...P.inv.map(e => e.k)]) { if (seen.has(k) || !stnIn(k) || bag(k) <= 0) continue; seen.add(k); B.appendChild(slotEl(outI(k), bag(k), `${IT[k].n} · 올리기 (Shift = 전부)`, e => stnPut(k, e.shiftKey))); } if (!seen.size) { const d = document.createElement('div'); d.textContent = '여기에 쓸 재료가 가방에 없어요'; B.appendChild(d); } }
setInterval(() => { if (!started || !stnO) return; if ($('stnw').classList.contains('hidden')) { stnO = null; return; } if (Math.hypot(P.x - stnO.x, P.y - stnO.y) > 60) { $('stnw').classList.add('hidden'); stnO = null; return; } drawStn(); if (stnO && stnGet(stnO.key).p && Math.random() < .25) { fx(stnO.kind === 'mill' ? 'smoke' : 'flam', P.x + rnd(-8, 8), P.y - 20, { scale: .5, add: stnO.kind !== 'mill' }); if (stnO.kind === 'mill') burst('wood', P.x, P.y - 12, 2); } }, 200);

// ───── 아이템 쓰기 · 버프 ─────
function useItem3(k) { if (!bag(k)) return; if (k === 'xgift') { bagTake(k, 1); const r = Math.random(); if (r < .35) { const g = 60 + Math.floor(Math.random() * 120); P.gold += g; toast(`선물 상자에서 ${g}G!`); } else { const [i, n] = pick([['pl', 8], ['honey', 2], ['nut', 2], ['frost', 3], ['gem', 1], ['ration', 2], ['p_swift', 1], ['p_rage', 1], ['sikhye', 2]]); bagAdd(i, n); toast(`선물 상자에서 ${IT[i].n} ${n}개!`); } fx('mspark', P.x, P.y - 12, { scale: 1.3 }); sfx('bonus', .5); save(); return; }
  const D = { p_rage: 180, p_swift: 180, p_fish: 300, p_warm: 180 }[k]; if (!D) return; bagTake(k, 1); P.buff[k] = NOW + D; fx('aura', P.x, P.y - 8, { follow: P, loop: 1 }); fx('boost', P.x, P.y - 8, { scale: 1.2 }); sfx('heal', .5, 1.2); toast(`${IT[k].n}! ${IT[k].d}`); save(); }
const bf3 = k => (P.buff[k] || 0) > NOW, resist = () => bf3('p_warm') ? .5 : 1;
const dmg3 = () => (bf3('p_rage') ? 1.3 : 1) * (stormOut() ? 1 - .3 * resist() : 1), spd3 = () => (window.__GSP || 1) * (window.__HSP || 1) * (bf3('p_swift') ? 1.25 : 1) * (P.trSlow > NOW ? P.trSlowK || .5 : 1) * (hasEv('fast') ? 1.3 : 1) * (P.ride && hasEv('rudolph') ? 1.6 : 1) * (stormOut() && disOn() !== 'meteor' ? 1 - .42 * resist() : 1) * (P.swim ? (bf3('p_fish') ? .85 : .55) : 1) * (P.sail ? 2 : 1);
const expM = () => (window.__HEX || 1) * RU('exp', 1) * (hasEv('exp2') ? 2 : 1) * (hasEv('whitex') ? 1.3 : 1) * (hasEv('hunt') ? 1.3 : 1) * (stormOut() ? 1.5 : 1), goldM = () => (window.__HGD || 1) * RU('gold', 1) * (hasEv('gold2') ? 2 : 1) * (hasEv('hunt') ? 1.3 : 1) * (stormOut() ? 1.5 : 1);
const wk3 = () => (stormOut() ? 2.5 : 1) * (P.swim ? 1.6 : 1), thr3 = () => !INTR && P.bio === 4 ? 1.8 : 1;
const temp3 = () => INTR ? 0 : (window.__SCOLD ? window.__SCOLD() : 0) + (P.bio === 5 ? -34 : P.bio === 4 ? (nightK() > .5 ? -10 : 14) : 0) + (disOn() === 'snow' ? -55 * resist() : disOn() === 'lava' ? 25 : 0) + (P.swim ? -18 : 0);
function onKill3(m) { onKillEv3(m); kAgg3[m.name || m.type] = (kAgg3[m.name || m.type] || 0) + 1; if (m.type === 'Pirate') { for (let i = 0; i < 5; i++) dropLocal('pl', 2, m.x, m.y); if (Math.random() < .35) dropLocal('gem', 1, m.x, m.y); if (Math.random() < .3) dropLocal('sherb', 1, m.x, m.y); fx('explosion', m.x, m.y - 8, { scale: 2 }); sfx('boom2', .5); P.st.pirate = (P.st.pirate || 0) + 1; }
  if (stormOut() && Math.random() < (m.elite ? .6 : .14)) { dropLocal('dcore', 1, m.x, m.y); hint3('재해의 핵이 떨어졌어요! 암상인이 탐내는 물건이에요'); } if (hasEv('xmas') && Math.random() < (m.elite ? .7 : .22)) dropLocal('xgift', 1, m.x, m.y); killFx3(m); }

// ───── 자연재해 ─────
const DISN = { snow: ['눈보라', '밖에 있으면 바람에 날아가고 몸이 얼어요. 집 안으로!', 'ach/Snow'], storm: ['태풍', '강풍에 날아가고 벼락이 떨어져요. 집 안으로!', 'ui/st_Rain'], lava: ['용암 분출', '땅이 용암으로 뒤덮여요! 바다·호수로 도망치세요 (집 안도 뜨거워요)', 'ui/st_BookFire'], meteor: ['유성우', '불덩이가 쏟아져요. 빛나는 원을 피하세요!', 'ach/Explosion'] };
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
function updDis(dt) { const D = W3.dis, on = disOn(); if (D && !on && sNow() < D.from && warnD !== D.seed) { warnD = D.seed; popup(`${DISN[D.k][0]} 경보`, `1분 뒤 시작돼요!\n${DISN[D.k][1]}\n식량과 물을 챙겨서 5분을 버티세요. 밖에서 싸우면 경험치·골드 1.5배!`, 'assets/' + DISN[D.k][2] + '.png', D.from); sfx('siren', .6); } if (!on) { SKY.length = 0; return; } if (on === 'meteor' || on === 'storm') skyTick(on); updSky(); if (P.dead) return;
  if (INTR) { if (on === 'lava' && disK() > .25 && disK() < .95 && NOW > disT) { disT = NOW + 2; hurtEnv(INTR.cave ? .06 : .035); hint3('집 안도 뜨거워요! 바다나 호수로 가야 안전해요'); } return; }
  if (on === 'snow' || on === 'storm') { const [wx, wy, g] = windNow(), f = ((on === 'storm' ? 34 : 20) + g * (on === 'storm' ? 150 : 95)) * resist() * (P.sail ? .6 : 1); if (NOW > P.moveLock) moveEnt(P, wx * f * dt, wy * f * dt); if (g > .8 && NOW > gustT) { gustT = NOW + 5; P.roll = NOW + .5; num(P.x, P.y - 30, '으아아~', '#dff', true); sfx('whoosh', .6, .7); for (let i = 1; i <= 10; i++) later(i * .05, () => moveEnt(P, wx * 11 * resist(), wy * 11 * resist())); } if (NOW > disT) { disT = NOW + 3; hurtEnv(on === 'snow' ? .03 : .02); } if (Math.random() < .004) sfx('storm', .25); }
  if (on === 'lava' && NOW > disT && lavaAt3(P.x, P.y) && !(P.ride && AN[P.ride.sp].fly)) { disT = NOW + .5; hurtEnv(.07); fx('flam', P.x, P.y - 6, { scale: .9 }); sfx('fire', .3); } }
// 화면 날씨 (에셋 입자)
function drawWeather(dt) { if (INTR) { WP.length = 0; return; } const on = disOn(), snow = on === 'snow' ? 3 : hasEv('whitex') ? 1.6 : P.bio === 5 || hasEv('xmas') ? .55 : 0, rain = on === 'storm' ? 3 : 0, W = VWp, H = VHp, w = windNow(), gust = on ? .5 + w[2] : .15, ash = on === 'lava' ? 1 : 0; const want = snow * 60 + rain * 60 + ash * 45; while (WP.length < want) WP.push({ x: Math.random() * W, y: Math.random() * H, k: rain ? 1 : ash ? 2 : 0, f: Math.floor(Math.random() * 7), s: rnd(.7, 1.3), t: Math.random() * 9 }); if (WP.length > want) WP.length = Math.floor(want); const cx = cam.x - (W3.cx ?? cam.x), cy = cam.y - (W3.cy ?? cam.y); W3.cx = cam.x; W3.cy = cam.y;
  for (const p of WP) { p.t += dt; const vx = p.k === 1 ? -90 + w[0] * 160 * gust : p.k === 2 ? Math.sin(p.t) * 14 : Math.sin(p.t * 1.6) * 12 + (on ? w[0] * 260 * gust : 0), vy = p.k === 1 ? 330 : p.k === 2 ? -26 : (on ? 70 + w[1] * 120 : 26); p.x = ((p.x + vx * p.s * dt - cx) % W + W) % W; p.y = ((p.y + vy * p.s * dt - cy) % H + H) % H; if (p.k === 1) ctx.drawImage(IMG.p_Rain, (p.f % 3) * 8, 0, 8, 8, p.x, p.y, 8, 8); else if (p.k === 2) ctx.drawImage(IMG.p_Fire, (5 + p.f % 6) * 8, 0, 8, 12, p.x, p.y, 8, 12); else ctx.drawImage(IMG.p_Snow, p.f * 8, 0, 8, 8, p.x, p.y, 8, 8); }
  if (rain) for (let i = 0; i < 14; i++) ctx.drawImage(IMG.p_RainF, Math.floor(Math.random() * 3) * 8, 0, 8, 8, Math.random() * W, Math.random() * H, 8, 8);
  if ((on === 'snow' || on === 'storm') && IMG.fog) { ctx.globalAlpha = on === 'snow' ? .2 + w[2] * .16 : .1; const fx0 = ((NOW * 60 * Math.sign(w[0] || 1)) % 320 + 320) % 320, fy0 = (NOW * 14) % 180; for (let y = -180; y < H; y += 180) for (let x = -320; x < W + 320; x += 320) ctx.drawImage(IMG.fog, x + fx0, y + fy0); ctx.globalAlpha = 1; }
  if (on) { ctx.fillStyle = on === 'lava' ? 'rgba(190,40,0,.16)' : on === 'storm' ? 'rgba(16,24,60,.34)' : on === 'snow' ? 'rgba(205,225,250,.17)' : 'rgba(120,30,20,.13)'; ctx.fillRect(-4, -4, W + 8, H + 8); } }

// ───── 새 직업 3종: 물닌자 · 불닌자 · 주술사 ─────
Object.assign(JOBS, {
  wninja: { n: '물닌자', ch: 'NinjaWater', w: 'Sai', hpM: 1.05, mpM: 1.2, dmgM: 1, desc: '물처럼 흐른다. 스킬에 맞은 적은 느려진다.' },
  fninja: { n: '불닌자', ch: 'NinjaFire', w: 'Katana', hpM: .95, mpM: 1, dmgM: 1.15, crit: .08, desc: '불꽃 연타. 몰려든 적을 한 번에 태운다.' },
  shaman: { n: '주술사', ch: 'Shaman', w: 'Stick', hpM: 1.05, mpM: 1.4, dmgM: .95, desc: '정령을 부른다. 멀리서 치고 스스로 치유한다.' },
});
for (const j of ['NinjaWater', 'NinjaFire', 'Shaman']) { IMGS['c_' + j] = 'c/' + j; IMGS['f_' + j] = 'c/' + j + '_f'; }
Object.assign(WPN, {
  wninja: [['Sai', '물의 사이'], ['Ninjaku', '물결 닌자도'], ['Rapier', '해류 레이피어'], ['Katana', '심해의 카타나']],
  fninja: [['Ninjaku', '불씨 닌자도'], ['Katana', '화염 카타나'], ['Sword2', '용암 대검'], ['BigSword', '태양의 대검']],
  shaman: [['Stick', '정령 지팡이'], ['Bone', '토템 뼈'], ['Club', '대지의 몽둥이'], ['Book', '영혼의 서']],
});
for (const k of ['wninja', 'fninja', 'shaman']) if (P.wt[k] == null) P.wt[k] = 1;
const slowAround = (x, y, r, t) => { for (const m of mobs) if (!m.dead && Math.hypot(m.x - x, m.y - y) < r) m.slow = NOW + t; };
Object.assign(SK, {
  wninja: {
    atk: { n: '물칼', ic: 'Cut', cd: .4, mp: 0, run: c => { swing(c, .22); melee(c, 14, .85, 'sarc', 'slash'); } },
    q: { n: '물방울 탄', ic: 'OrbWater', cd: 4, mp: 12, run: c => { swing(c, .3); proj(c, 'bigball', 190, 1.9, { aoe: 26, end: 'water' }); const [x, y] = ahead(c, 60); later(.3, () => slowAround(x, y, 40, 2.5)); sfx('splash', .45); } },
    e: { n: '물기둥', ic: 'WaterCanon', cd: 7, mp: 18, run: c => { swing(c, .4); const [x, y] = ahead(c, 34); fx('pillar', x, y - 16, { scale: 1.5, fps: 14 }); later(.3, () => { aoe(c, x, y, 34, 2.4, 30); slowAround(x, y, 40, 3); shake(2); sfx('wave', .5); }); } },
    r: { n: '해일', ic: 'Mist', cd: 24, mp: 38, run: c => { swing(c, .7); for (let k = 0; k < 6; k++) later(.05 + k * .14, () => { const [x, y] = ahead(c, 16 + k * 16); fx('water', x, y - 10, { scale: 1.5, fps: 16 }); aoe(c, x, y, 26, 1.7, 22); slowAround(x, y, 30, 3); }); if (!c.remote) heal(.12); sfx('wave', .6); shake(3); } },
  },
  fninja: {
    atk: { n: '불꽃베기', ic: 'Cut', cd: .38, mp: 0, run: c => { swing(c, .2); melee(c, 14, .9, 'slashc', 'slash'); const [x, y] = ahead(c, 12); fx('flam', x, y - 8, { scale: .6, fps: 20 }); } },
    q: { n: '화염 돌진', ic: 'Fireball', cd: 5, mp: 12, run: c => { swing(c, .3); for (let k = 0; k < 4; k++) later(k * .06, () => fx('flam', c.e.x, c.e.y - 8, { scale: .8, fps: 18 })); dash(c, 76, .25, 1.8, 'cut'); sfx('fire', .5); } },
    e: { n: '불 수리검', ic: 'BookFire', cd: 5, mp: 15, run: c => { swing(c, .3); for (let k = -1; k <= 1; k++) proj(c, 'fireball', 230, 1.5, { pierce: true, spread: k * .2, end: 'flam' }); sfx('fireball', .45); } },
    r: { n: '화염 폭풍', ic: 'OrbFire', cd: 26, mp: 40, run: c => { swing(c, .8); for (let k = 0; k < 8; k++) later(.1 + k * .12, () => { const a = k / 8 * 6.28, x = c.e.x + Math.cos(a) * 30, y = c.e.y + Math.sin(a) * 20; fx('flam', x, y - 10, { scale: 1.4, fps: 16 }); aoe(c, x, y, 28, .12, 14); sfx('fire', .25); }); later(1.1, () => { fx('explosion', c.e.x, c.e.y - 10, { scale: 2.2 }); aoe(c, c.e.x, c.e.y, 46, .25, 30); shake(4); sfx('boom', .5); }); } },
  },
  shaman: {
    atk: { n: '정령탄', ic: 'OrbPlant', cd: .55, mp: 0, run: c => { swing(c, .25); proj(c, 'energy', 190, 1.05, { end: 'spiritb' }); sfx('magic', .25, 1.2); } },
    q: { n: '덩굴 가시', ic: 'BookPlant', cd: 4, mp: 12, run: c => { swing(c, .3); proj(c, 'plantspike', 210, 2, { pierce: true, life: 1 }); sfx('launch', .4, .8); } },
    e: { n: '정령의 치유', ic: 'Heal', cd: 12, mp: 22, run: c => { swing(c, .4); fx('aura', c.e.x, c.e.y - 8, { follow: c.e, loop: 2, fps: 10, scale: 1.3 }); fx('spirit2', c.e.x, c.e.y - 14, { scale: 1.6 }); if (!c.remote) heal(.3); aoe(c, c.e.x, c.e.y, 30, .8, 20); sfx('heal', .55); } },
    r: { n: '영혼 폭풍', ic: 'Necromancy', cd: 26, mp: 45, run: c => { swing(c, .6); const ts = targets(c, 120, 6); if (!ts.length) { const [x, y] = ahead(c, 40); fx('spirit2', x, y - 10, { scale: 2 }); if (!c.remote) pvpHit(x, y, 30, 2.5); }
      ts.forEach((m, i) => later(i * .1, () => { fx('spirit2', m.x, m.y - 10, { scale: 2 }); fx('mspark', m.x, m.y - 12); if (!c.remote) hitMob(m, 2.7, 0); m.slow = NOW + 2; })); if (!c.remote) heal(.12); sfx('spirit', .5); } },
  },
});

// ───── 황금기사 ─────
JOBS.gknight = { n: '황금기사', ch: 'KnightGold', w: 'Sword2', hpM: 1.35, mpM: 1, dmgM: 1.05, def: .25, desc: '황금 갑옷. 받는 피해 25% 감소, 잠깐 무적이 되는 방패.' };
WPN.gknight = [['Sword2', '황금 장검'], ['Lance', '황금 창'], ['Lance2', '태양 기사단 창'], ['BigSword', '황금왕의 대검']]; if (P.wt.gknight == null) P.wt.gknight = 1;
SK.gknight = {
  atk: { n: '황금 베기', ic: 'Cut', cd: .5, mp: 0, run: c => { swing(c, .25); melee(c, 15, 1.05, 'slashc', 'slash'); } },
  q: { n: '황금 방패', ic: 'DefenseUpgrade', cd: 9, mp: 14, run: c => { swing(c, .3); fx('shieldy', c.e.x, c.e.y - 10, { follow: c.e, loop: 3, fps: 12, scale: 1.4 }); if (!c.remote) { P.ifr = NOW + 1.5; toast('황금 방패! 1.5초 무적'); } aoe(c, c.e.x, c.e.y, 24, .8, 30); sfx('magic', .45, .7); } },
  e: { n: '성검 회전', ic: 'MagicWeapon', cd: 7, mp: 18, run: c => { swing(c, .5); for (let k = 0; k < 2; k++) later(.1 + k * .22, () => { aoe(c, c.e.x, c.e.y - 6, 34, 1.1, 18); fx('corange', c.e.x, c.e.y - 6, { scale: 2.4, fps: 16 }); fx('spin', c.e.x, c.e.y - 6, { scale: 2, fps: 20 }); sfx('slash2', .35); }); } },
  r: { n: '황금 심판', ic: 'BookLight', cd: 26, mp: 40, run: c => { swing(c, .6); const [x, y] = ahead(c, 30); fx('circle', x, y, { scale: 3.2, fps: 10 }); for (let k = 0; k < 10; k++) later(.15 + k * .05, () => fx('mspark', x + rnd(-34, 34), y + rnd(-24, 16) - 10, { scale: 1.2 }));
    later(.6, () => { aoe(c, x, y, 50, 3.5, 24); fx('corange', x, y - 8, { scale: 4, fps: 12 }); fx('explosion', x, y - 10, { scale: 1.8 }); shake(4); sfx('boom', .45); if (!c.remote) heal(.15); }); sfx('magic', .5, 1.2); } },
};

// ───── 관리자 로그: 몬스터 처치는 1분마다 묶어서 ─────
const kAgg3 = {}; setInterval(() => { const ks = Object.keys(kAgg3); if (!ks.length) return; const t = ks.map(k => `${(MT[k] && MT[k].n) || k} ${kAgg3[k]}`).join(', '); for (const k of ks) delete kAgg3[k]; window.__logA && window.__logA('kill', t); }, 60000);

// ───── 월드 보스 (밤에만 · 협동 박자 전투) ─────
const BOSSD = [{ k: 'TenguRed', n: '핏빛 대텐구', fw: 82, fh: 82, idle: 6, atk: ['Attack', 15, 82], hit: 8, sc: 2.4 }, { k: 'SquidRed', n: '심연의 대문어', fw: 76, fh: 79, idle: 4, atk: ['Attack', 6, 79], hit: 4, sc: 2.4 }, { k: 'GiantRedSamurai', n: '붉은 거인 무사', fw: 96, fh: 48, idle: 6, atk: ['AttackRight', 4, 96], hit: 4, sc: 2.6 }, { k: 'GiantRacoonGold', n: '황금 너구리 대왕', fw: 60, fh: 60, idle: 6, atk: ['Attack', 4, 60], hit: 0, sc: 3 }, { k: 'GiantBamboo2', n: '분노한 죽순 군주', fw: 62, fh: 62, idle: 6, atk: ['Attack', 5, 62], hit: 4, sc: 3 }, { k: 'GiantFlam', n: '불의 화신', fw: 50, fh: 50, idle: 5, atk: null, hit: 3, sc: 3.4 }];
for (const b of BOSSD) { IMGS['b_' + b.k + '_i'] = `b/${b.k}/Idle`; if (b.hit) IMGS['b_' + b.k + '_h'] = `b/${b.k}/Hit`; if (b.atk) IMGS['b_' + b.k + '_a'] = `b/${b.k}/${b.atk[0]}`; IMGS['bf_' + b.k] = `b/${b.k}/Faceset`; }
const WBCYC = 12000, BEATS = [4000, 5000, 6000, 7000]; let WB3 = null, wbPrev = -1, wbCyc = -1, wbAtk = 0, wbTg = [], wbRing = [], wbHitB = new Set(), wbN = [0, 0, 0, 0], wbSeen = 0, wbShot = 0;
const wbKind3 = (seed, i) => { const r = ih(seed, i, 7); return i % 2 === 0 ? (r < .5 ? 0 : 3) : r < .5 ? 1 : 2; };
const wbPil = (seed, cyc, part) => { const n = clamp(part, 1, 3), a0 = ih(seed, cyc, 9) * Math.PI * 2, o = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; o.push([Math.cos(a) * 120, Math.sin(a) * 80 + 20]); } return o; };
const wbXY = () => [W3.boss.x * TS, W3.boss.y * TS], wbPh = () => (sNow() - W3.boss.t0) % WBCYC, wbStun = () => W3.boss && sNow() < W3.boss.stun;
function setBoss(m) { if (!m || !m.on) { if (WB3) { const i = mobs.indexOf(WB3); if (i >= 0) mobs.splice(i, 1); fx('smoke', WB3.x, WB3.y - 30, { scale: 4, add: false }); } WB3 = null; W3.boss = null; return; } W3.boss = m; W3.off = m.now - Date.now(); const [x, y] = [m.x * TS, m.y * TS], d = BOSSD[m.k] || BOSSD[0];
  if (!WB3) { WB3 = { wb: true, boss: true, type: 'Boss', t: { n: d.n, s: 'w', spd: 0, r: 34, h: 90 }, sp: { x, y, respawn: 9e9 }, x, y, dir: 0, lv: 99, r: 34, h: 90, sc: 1, dead: false, aggro: true, kx: 0, ky: 0, flash: 0, atk: 0, stun: 0, name: d.n, d, wt: 0 }; wbCyc = -1; wbTg = []; wbRing = []; } WB3.mhp = m.max; WB3.hp = m.hp; if (!mobs.includes(WB3)) mobs.push(WB3);
  if (started && !((EXT().ob ?? (P.lv > 1 ? 9 : 0)) < 9) && wbSeen !== m.t0) { wbSeen = m.t0; popup(`월드 보스 출현: ${d.n}`, `${far(x, y)} 떨어진 곳에 나타났어요! (오른쪽 위에 방향 표시)\n체력 5만 · 아침이 오기 전까지 여럿이 모일수록 쉬워요\n· 빛나는 원과 불고리는 피하고 (Space)\n· 「다 같이!」가 뜨면 박자에 맞춰 J\n· 기둥이 서면 한 명씩 나눠 서세요\n성공하면 보스가 기절해서 공격력이 확 올라가요.`, `assets/b/${d.k}/Faceset.png`, m.end); sfx('siren', .7); later(.4, () => sfx('boom2', .6)); } }
function bossZoom(on) { if (BZ === (on ? 1.35 : 1)) return; BZ = on ? 1.35 : 1; resize(); cam.x = P.x - VWp / 2; cam.y = P.y - 8 - VHp / 2; } // 보스가 화면에 다 들어오게
function bossHurt(f) { if (!P.dead) { if (NOW < P.ifr) { num(P.x, P.y - 22, '회피!', '#aef', true); return; } hurtPlayer(P.mhp * f * .6 / (1 - (JOBS[P.job].def || 0)) * .97); } }
function updBoss(dt) { const b = $('wbbar'), B = W3.boss, hud = $('wbcue'); if (!B || !WB3) { bossZoom(false); b.classList.add('hidden'); hud.classList.add('hidden'); return; } const [bx, by] = wbXY(), dist = Math.hypot(P.x - bx, P.y - by), near = dist < 420 && !INTR; b.classList.toggle('hidden', !near); bossZoom(near); if (near) { b.querySelector('i').style.width = B.hp / B.max * 100 + '%'; b.querySelector('span').textContent = `${WB3.name} · ${Math.max(0, Math.round(B.hp)).toLocaleString()} / ${B.max.toLocaleString()} · 아침까지 ${fmtLeft(B.end)}${wbStun() ? ' · 기절! 피해 3배' : ''}`; }
  const n = sNow(); if (n < B.t0 || !near) { hud.classList.toggle('hidden', !near); if (near) hud.innerHTML = `<b>보스가 깨어나요… ${Math.ceil((B.t0 - n) / 1000)}</b>`; return; } const cyc = Math.floor((n - B.t0) / WBCYC), ph = wbPh(), k = wbKind3(B.seed, cyc); if (cyc !== wbCyc) { wbCyc = cyc; wbPrev = -1; wbTg = []; wbRing = []; wbHitB = new Set(); wbN = [0, 0, 0, 0]; } const at = t => wbPrev < t && ph >= t;
  if (k === 0) for (let w = 0; w < 4; w++) { const t = 3200 + w * 1700; if (at(t - 1300)) { wbAtk = NOW; for (let i = 0; i < 6; i++) { const a = ih(B.seed, cyc * 40 + w * 8 + i, 11) * 6.28, r = 55 + ih(B.seed, cyc * 40 + w * 8 + i, 12) * 170; wbTg.push([bx + Math.cos(a) * r, by + Math.sin(a) * r * .75, NOW + 1.3]); } wbTg.push([P.x, P.y, NOW + 1.3]); sfx('alert', .25, .7); } }
  if (k === 3) for (let w = 0; w < 5; w++) if (at(2600 + w * 1500)) { wbAtk = NOW; wbRing.push({ t: NOW, hit: 0 }); sfx('fireball', .4, .7); shake(2); }
  if (k === 1) BEATS.forEach((t, i) => { if (at(t - 1000)) sfx('move', .5, .8 + i * .12); if (at(t)) { sfx('impact2', .45); fx('cspark', bx, by - 40, { scale: 5, fps: 16 }); } });
  if (k === 2 && at(900)) sfx('spirit', .5); if (k === 2 && at(7000)) sfx('boom', .4);
  if (!wbStun() && k !== 1 && NOW > wbShot) { wbShot = NOW + 2.6; wbAtk = NOW; const o = cyc + Math.floor(ph / 2600) * .37; for (let i = 0; i < 12; i++) { const a = o + i / 12 * 6.283; projs.push({ name: B.k === 1 ? 'bigball' : B.k === 4 ? 'plantspike' : 'fireball', x: bx + Math.cos(a) * 30, y: by - 20 + Math.sin(a) * 24, vx: Math.cos(a) * 78, vy: Math.sin(a) * 78, t: 0, life: 3.4, mult: 0, o: {}, remote: true, hit: new Set(), rot: a, enemy: true, dmg: P.mhp * .07, c: { remote: true } }); } sfx('launch', .25, .7); }
  for (let i = wbTg.length - 1; i >= 0; i--) { const t = wbTg[i]; if (NOW < t[2]) continue; wbTg.splice(i, 1); fx('explosion', t[0], t[1] - 10, { scale: 1.9 }); fx('rockspike', t[0], t[1] - 14, { add: false, fps: 20 }); shake(3); sfx('boom', .3); if (Math.hypot(P.x - t[0], P.y - t[1]) < 30) bossHurt(.33); }
  for (let i = wbRing.length - 1; i >= 0; i--) { const r = wbRing[i], R = 34 + (NOW - r.t) * 165; if (R > 330) { wbRing.splice(i, 1); continue; } if (!r.hit && Math.abs(Math.hypot(P.x - bx, (P.y - by) / .8) - R) < 10) { r.hit = 1; bossHurt(.24); } } wbPrev = ph;
  let h = ''; if (wbStun()) h = bannerT ? '' : '<b class="g">기절! 지금 모두 공격!</b>'; else if (k === 1 && ph < 8300) { h = `<b>다 같이! 원이 닫히는 순간 J (${B.need}명 필요)</b><div class="bts">${BEATS.map((t, i) => `<i class="${wbN[i] >= B.need ? 'ok' : ph > t + 500 ? 'no' : ph > t - 1000 && ph <= t + 500 ? 'now' : ''}">${wbN[i]}/${B.need}</i>`).join('')}</div>`; } else if (k === 2 && ph < 7000) h = `<b>기둥마다 한 명씩 서세요! ${Math.ceil((7000 - ph) / 1000)}</b>`; else if (k === 0 && ph > 1800 && ph < 9200) h = '<b>빛나는 원을 피하세요!</b>'; else if (k === 3 && ph > 2000 && ph < 10500) h = '<b>불고리가 닿을 때 Space로 구르기!</b>'; hud.classList.toggle('hidden', !h); if (hud.dataset.h !== h) { hud.dataset.h = h; hud.innerHTML = h; } }
function wbBeat() { const B = W3.boss; if (!B || !WB3 || INTR || wbKind3(B.seed, wbCyc) !== 1) return; const ph = wbPh(); BEATS.forEach((t, i) => { if (Math.abs(ph - t) < 300 && !wbHitB.has(i)) { wbHitB.add(i); net3({ t: 'wbsync', i: wbCyc, n: i }); num(P.x, P.y - 34, '딱!', '#7dffb0', true); fx('cspark2', P.x, P.y - 8, { scale: 1.3 }); punch = .8; } }); }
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
const fmtLeft = u => { const s = Math.max(0, Math.ceil((u - sNow()) / 1000)), d = Math.floor(s / 86400); return d ? `${d}일 ${Math.floor(s % 86400 / 3600)}시간` : s >= 3600 ? `${Math.floor(s / 3600)}시간 ${Math.floor(s % 3600 / 60)}분` : s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };
function popTick() { if (popOn) $('poptm').textContent = popOn[3] > sNow() ? `남은 시간 ${fmtLeft(popOn[3])}` : ''; }
$('popx').addEventListener('click', () => { sfx('move', .3); popNext(); }); $('popok').addEventListener('click', () => { sfx('accept', .3); popNext(); });
const banner3 = (a, b) => { banner(a, b); banner0(a, b); };
const EVIC = { exp2: 'ui/st_Upgrade', gold2: 'ach/Money', drop2: 'ach/Harvest', fast: 'ui/st_Boot', hunt: 'ach/Death', peace: 'ach/Guard', half: 'ui/st_LuckUpgrade', xmas: 'it/gift', notice: 'ach/Talk' };
const evSeen = new Set(); try { for (const i of JSON.parse(localStorage.getItem('nsrpg_ev') || '[]')) evSeen.add(i); } catch (e) {}
function evPop() { if (!started) return; let ch = false; for (const e of W3.ev) { if (evSeen.has(e.id)) continue; evSeen.add(e.id); ch = true; popup(e.k === 'notice' ? '운영자 공지' : `이벤트 시작: ${e.ti}`, e.msg, `assets/${EVIC[e.k] || 'ach/Scroll'}.png`, e.until); sfx('bonus', .6); log(`📢 ${e.ti}: ${e.msg}`, 'sys'); } if (ch) try { localStorage.setItem('nsrpg_ev', JSON.stringify([...evSeen].slice(-40))); } catch (e) {} }

// ───── 암상인 ─────
const BMT = [['c_void', 1, { dcore: 3, gem: 8, mi: 3 }], ['c_frost', 1, { frost: 14, dcore: 2, gem: 5 }], ['c_flame', 1, { sunst: 12, dcore: 2, au: 4 }], ['c_star', 1, { scale: 2, vcrystal: 8, gem: 4 }], ['c_dragon', 1, { scale: 6, dcore: 5, gem: 12 }], ['lighter', 5, { sunst: 2, fe: 2 }], ['p_rage', 2, { honey: 4, sherb: 1 }], ['boat', 1, { pl: 20, gem: 2 }], ['gem', 4, { frost: 5, sunst: 5, vcrystal: 5 }], ['sherb', 3, { honey: 4, nut: 4 }], ['mi', 3, { scale: 1, dcore: 1 }]];
let MERN = null, merG = 0; function setMer(m) { if (MERN && (!m || MERN.mid !== m.id)) { NPCS.splice(NPCS.indexOf(MERN), 1); MERN = null; if (!$('bmw').classList.contains('hidden')) { $('bmw').classList.add('hidden'); toast('암상인이 어둠 속으로 사라졌어요'); } } W3.mer = m || null; if (m && !MERN) { MERN = { id: 'bm', mid: m.id, n: '암상인', ch: 'Sultan', x: m.x * TS + 8, y: m.y * TS + 8, dir: 0, act: 'bm' }; NPCS.push(MERN); if (started) { log(`🕯 암상인이 나타났어요! ${far(MERN.x, MERN.y)} · ${fmtLeft(m.until)} 뒤 떠나요 (오른쪽 위에 방향 표시)`, 'sys'); sfx('spirit', .5); } } }
function updMer() { if (!MERN || INTR || P.dead) return; const d = Math.hypot(P.x - MERN.x, P.y - MERN.y); if (d < 230 && merG !== MERN.mid) { merG = MERN.mid; const lv = Math.max(15, P.lv + 6); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = MERN.x + Math.cos(a) * 70, y = MERN.y + Math.sin(a) * 55; if (blocked(x, y)) continue; const m = spawnMob({ type: i % 2 ? 'Vampire' : 'NinjaDark', x, y, lv, mob: null, respawn: 9e9, elite: i === 0 || i === 3 }); m.name = '암시장 경비'; } toast('암시장 경비가 막아서요! 쓰러뜨리고 거래하세요'); sfx('alert', .5); } if (Math.random() < .03) fx('smoke', MERN.x + rnd(-10, 10), MERN.y - 4, { add: false, alpha: .4, scale: .7 }); }
MT.Vampire = { n: '밤의 암살자', s: 'c', spd: 46, r: 6, h: 15, hpM: 1.5 };
function openBM() { if (mobs.some(m => !m.dead && m.name === '암시장 경비' && MERN && Math.hypot(m.x - MERN.x, m.y - MERN.y) < 130)) { toast('경비가 남아 있어요! 먼저 쓰러뜨려야 거래할 수 있어요'); sfx('cancel', .4); return; }
  const L = $('bml'); L.textContent = ''; $('bmg').textContent = `여기서만 파는 물건이야. 금화랑 귀한 물건만 받지… · ${fmtLeft(W3.mer ? W3.mer.until : 0)} 뒤 떠남`;
  const s = (MERN ? MERN.mid : 1) % 100000, pickN = (arr, n, salt) => arr.map((e, i) => [hash2(s, i, salt), e]).sort((a, b) => a[0] - b[0]).slice(0, n).map(e => e[1]);
  const ls = [...pickN(BMW, 3, 801), ...pickN(BMP, 4, 802), ...pickN(BMT, 2, 803)];
  const have = x => x === 'G' ? P.gold : bag(x), nm = x => x === 'G' ? '금화' : IT[x].n, icn = x => x === 'G' ? 'assets/i/GoldCoin.png' : 'assets/' + IT[x].ic + '.png';
  const sec = t => { const h = document.createElement('div'); h.className = 'bmsec'; h.textContent = t; L.appendChild(h); };
  ls.forEach(([k, n, c], idx) => { if (idx === 0) sec('암시장 전용 무기'); else if (idx === 3) sec('암시장 전용 물약'); else if (idx === 7) sec('그 밖의 물건');
    const it = IT[k], r = document.createElement('div'); r.className = 'row'; r.append(icoImg('assets/' + it.ic + '.png', 'rico')); const t = document.createElement('div'); t.textContent = `${it.n}${n > 1 ? ` ×${n}` : ''}${it.pow ? ` · 공격 ×${it.pow}` : ''}`; const sm = document.createElement('small'); sm.textContent = it.d; t.appendChild(sm);
    const cs = document.createElement('span'); cs.className = 'cost'; cs.style.justifyContent = 'flex-start'; let ok = true;
    for (const x in c) { const e = document.createElement('span'); e.title = nm(x); e.append(icoImg(icn(x), 'ci'), document.createTextNode(x === 'G' ? `${c[x].toLocaleString()}G` : `${nm(x)} ${bag(x)}/${c[x]}`)); if (have(x) < c[x]) { e.className = 'lackd'; ok = false; } cs.appendChild(e); }
    t.appendChild(cs); const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (ok ? '' : ' off'); b.textContent = '사기';
    b.addEventListener('click', () => { for (const x in c) if (have(x) < c[x]) { toast(x === 'G' ? '금화가 모자라요' : '재료가 모자라요'); sfx('cancel', .3); return; }
      if (!bagFits(k)) { toast('가방에 자리가 없어요'); sfx('cancel', .3); return; }
      for (const x in c) { if (x === 'G') P.gold -= c[x]; else bagTake(x, c[x]); } bagAdd(k, n); window.__logA && window.__logA('merchant', `${it.n} ×${n} ← ${Object.keys(c).map(x => nm(x) + ' ' + c[x]).join(', ')}`); sfx('levelup', .5, .8); fx('spirit2', P.x, P.y - 10, { scale: 1.4 }); toast(`${it.n}을(를) 손에 넣었어요`); save(); openBM(); });
    r.append(t, b); L.appendChild(r); });
  $('bmw').classList.remove('hidden'); }

// ───── 현상범 ─────
const btyOn = () => W3.bty && sNow() >= W3.bty.from && sNow() < W3.bty.until, isBty = id => !!(btyOn() && W3.bty.pid === id);
function btyRoll(m) { if (!started) return; const w = $('btyw'), S = $('btys'), c = m.cand, N = 34; w.classList.remove('hidden'); S.textContent = ''; $('btyt').textContent = '오늘의 현상범은…?'; $('btym').textContent = ''; S.style.transition = 'none'; S.style.transform = 'translateX(0)'; const seq = Array.from({ length: N + 4 }, (_, i) => i === N ? m.win : Math.floor(Math.random() * c.length)); for (const i of seq) { const e = c[i], d = document.createElement('div'); d.className = 'bc'; d.append(icoImg(`assets/c/${(JOBS[e.j] || JOBS.none).ch}_f.png`, '')); const b = document.createElement('b'); b.textContent = String(e.tb).slice(0, 10); const s = document.createElement('small'); s.textContent = `Lv.${e.lv}`; d.append(b, s); S.appendChild(d); }
  requestAnimationFrame(() => requestAnimationFrame(() => { const it = S.children[N]; S.style.transition = 'transform 6s cubic-bezier(.08,.7,.12,1)'; S.style.transform = `translateX(${-(it.offsetLeft + it.offsetWidth / 2 - S.parentElement.clientWidth / 2)}px)`; })); let k = 0; const tick = () => { if (k++ > 22) return; sfx('move', .35, 1 + k * .02); setTimeout(tick, 60 + k * k * 1.15); }; tick();
  setTimeout(() => { S.children[N].classList.add('win'); const me = m.pid === MYID; $('btyt').textContent = me ? '현상범은 바로 당신!' : `현상범: ${c[m.win].tb} 모험가 (Lv.${c[m.win].lv})`; $('btym').textContent = me ? `${m.min}분 동안 잡히지 않으면 큰 보상을 받아요. 안전 지대도 소용없어요. 도망쳐요!` : `${m.min}분 안에 쓰러뜨리면 암흑 무기와 현상금! 20초마다 대략 위치가 오른쪽 위에 떠요.`; sfx(me ? 'siren' : 'bonus', .7); shake(5); }, 6300); setTimeout(() => w.classList.add('hidden'), 11500); }
$('btyx').addEventListener('click', () => $('btyw').classList.add('hidden'));
function btyEnd(m) { const tb = String(m.tb || '').slice(0, 16); popup(m.why === 'killed' ? '현상범 검거!' : m.why === 'alive' ? '현상범 생존!' : '현상 수배 취소', m.why === 'killed' ? `${String(m.by || '').slice(0, 16)} 모험가가 ${tb}의 현상범을 쓰러뜨리고 암흑 무기를 손에 넣었어요.` : m.why === 'alive' ? `${tb}의 현상범이 끝까지 살아남아 보상을 챙겼어요.` : '현상범이 접속을 끊어서 오늘 수배는 끝났어요.', 'assets/ach/Death.png'); }

// ───── 라이터와 불 ─────
const FIRE3 = new Map(); let fireHurt = 0;
function igniteKey() { if (INTR || P.dead) return; if (!bag('lighter')) { toast('라이터가 없어요 · 화로에서 철 1 + 구리 1로 만들어요'); sfx('cancel', .3); return; } if (NOW < (P.cds.ign || 0)) return; const [dx, dy] = DV[P.dir], x = Math.floor((P.x + dx * 18) / TS), y = Math.floor((P.y - 3 + dy * 16) / TS); if (Math.hypot(x - VX, y - VY) < 24) { toast('환장리 안에서는 불장난 금지!'); return; } if (isWaterT(x, y)) { toast('물에는 불이 안 붙어요'); return; } P.cds.ign = NOW + 3; bagTake('lighter', 1); sfx('fire', .5); if (N3()) net3({ t: 'ign', i: x, n: y }); else fireSet(x, y, 20000); }
function fireSet(x, y, ms) { const k = K2(x, y); if (ms > 0) { FIRE3.set(k, { x, y, until: NOW + ms / 1000 }); fx('flam', x * TS + 8, y * TS + 2, { scale: 1.2 }); } else if (FIRE3.delete(k)) { fx('smoke', x * TS + 8, y * TS + 4, { add: false }); burst('drop', x * TS + 8, y * TS + 4, 10, { up0: 30, up1: 90 }); sfx('splash', .4, 1.4); } }
function douse(f) { const k = bag('rwater') ? 'rwater' : 'water'; if (!bag(k)) { toast('물이 없어요! 물가에서 떠 오세요'); return; } bagTake(k, 1); fx('water', f.x * TS + 8, f.y * TS + 2, { scale: .7 }); if (N3()) net3({ t: 'douse', i: f.x, n: f.y }); else fireSet(f.x, f.y, 0); toast('불을 껐어요!'); save(); }
function drawFires() { if (INTR) return; const im = IMG.fx_flam; for (const [k, f] of FIRE3) { const l = f.until - NOW; if (l <= 0) { FIRE3.delete(k); fx('smoke', f.x * TS + 8, f.y * TS, { add: false, alpha: .6 }); continue; } if (im) for (const [ox, s] of [[-3, .8], [5, .65], [1, 1]]) { const q = s * Math.min(1, l / 4) * 1.1; ctx.drawImage(im, (Math.floor(NOW * 11 + ox) % 5 + 1) * 25, 0, 25, 30, Math.round(f.x * TS + 8 + ox - 12 * q - cam.x), Math.round(f.y * TS + 12 - 30 * q - cam.y), 25 * q, 30 * q); } if (Math.random() < .03) fx('smoke', f.x * TS + 8, f.y * TS - 12, { add: false, alpha: .4, scale: .7 }); } }
function updFires() { for (const [, f] of FIRE3) if (Math.hypot(P.x - f.x * TS - 8, P.y - f.y * TS - 10) < 11 && NOW > fireHurt && !P.dead && !INTR) { fireHurt = NOW + .8; hurtEnv(.02); } }

// ───── 크리스마스 트리 ─────
const XTREE = { id: 'xtree', n: '크리스마스 트리', ch: '', x: (VX + 6) * TS, y: (VY - 4) * TS, dir: 0, act: 'xtree' };
const XTREES = [XTREE];
function xmasTick() { const on = hasEv('xmas'); if (on && !xtreeOK) { xtreeOK = true; xtreePlaceAll(); }
  for (const t of XTREES) { const i = NPCS.indexOf(t); if (on && i < 0 && t.ok) NPCS.push(t); else if ((!on || !t.ok) && i >= 0) NPCS.splice(i, 1); if (on && t.ok && Math.hypot(P.x - t.x, P.y - t.y) < 300 && Math.random() < .3) fx('mspark', t.x + rnd(-30, 30), t.y - rnd(8, 60), { scale: .6, fps: 10 }); } }
function openXtree(T = XTREE) { const n = bag('xgift'); showDlg(T, '크리스마스 트리', IMG.f_Princess, `다 같이 선물 상자를 걸면 단계마다 접속한 모두가 큰 선물을 받아요!\n지금 ${W3.xg} / ${W3.xgoal}개 · 내 선물 상자 ${n}개`, [[`선물 ${n}개 모두 걸기`, () => { if (!n) { toast('선물 상자가 없어요 · 몬스터를 잡으면 나와요'); return; } const N = N3(); if (N && N.saveNow) N.saveNow(); bagTake('xgift', n); save(); if (N && N.saveNow) N.saveNow(); net3({ t: 'xgift', n }); fx('mspark', T.x, T.y - 40, { scale: 2 }); sfx('bonus', .6); closeDlg(); }], ['하나 열어 보기', () => { if (!n) { toast('선물 상자가 없어요'); return; } useItem3('xgift'); openXtree(T); }], ['닫기', closeDlg]]); }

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
    g.font = 'bold 12px Galmuri11'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const t = `현상범 (대략)${out ? ' ' + arrow(bx - ex, by - ey) : ''}`; g.lineWidth = 4; g.strokeStyle = 'rgb(59,54,67)'; g.strokeText(t, ex, ey + 25); g.fillStyle = '#ff8a8a'; g.fillText(t, ex, ey + 25); }
  if (W3.mer && W3.mer.until > sNow() && W3.mer.x != null) { // 암상인 위치
    const mx2 = X(W3.mer.x + .5), my2 = Y(W3.mer.y + .5), ex = clamp(mx2, 26, W2 - 26), ey = clamp(my2, 26, H2 - 44), out = ex !== mx2 || ey !== my2, fi = IMG.f_Sultan || IMG.c_Sultan, pr = (performance.now() / 700) % 1;
    if (!out) { g.strokeStyle = `rgba(255,214,107,${1 - pr})`; g.lineWidth = 3; g.beginPath(); g.arc(mx2, my2, 10 + pr * 24, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(30,20,40,.8)'; g.fillRect(Math.round(ex - 15), Math.round(ey - 15), 30, 30); if (fi) g.drawImage(fi, 0, 0, fi === IMG.f_Sultan ? fi.width : 16, fi === IMG.f_Sultan ? fi.height : 16, Math.round(ex - 13), Math.round(ey - 13), 26, 26); g.strokeStyle = '#ffd66b'; g.lineWidth = 2; g.strokeRect(Math.round(ex - 15), Math.round(ey - 15), 30, 30);
    g.font = 'bold 12px Galmuri11'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const t = `암상인 · ${fmtLeft(W3.mer.until)}${out ? ' ' + arrow(mx2 - ex, my2 - ey) : ''}`; g.lineWidth = 4; g.strokeStyle = 'rgb(59,54,67)'; g.strokeText(t, ex, ey + 25); g.fillStyle = '#ffd66b'; g.fillText(t, ex, ey + 25); }
  if (hasEv('xmas')) { let near = null, nd = 1e9; for (const t of XTREES) { if (!t.ok) continue; const d = Math.hypot(t.x - P.x, t.y - P.y); if (d < nd) { nd = d; near = t; } } // 크리스마스 트리 위치
    for (const t of XTREES) { if (!t.ok) continue; const tx = X(t.x / TS), ty = Y(t.y / TS - 1), ex = clamp(tx, 22, W2 - 22), ey = clamp(ty, 22, H2 - 40), out = ex !== tx || ey !== ty; if (out && t !== near) continue;
      g.fillStyle = 'rgba(20,50,30,.85)'; g.fillRect(Math.round(ex - 12), Math.round(ey - 12), 24, 24); if (IMG.N) g.drawImage(IMG.N, 0, 32, 64, 48, Math.round(ex - 11), Math.round(ey - 9), 22, 17); if (IMG.orn_y) g.drawImage(IMG.orn_y, Math.round(ex - 4), Math.round(ey - 13), 8, 8); g.strokeStyle = '#ff6a5a'; g.lineWidth = 2; g.strokeRect(Math.round(ex - 12), Math.round(ey - 12), 24, 24);
      if (t === near) { g.font = 'bold 12px Galmuri11'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const s2 = `가장 가까운 트리 · ${Math.round(nd / TS)}m${out ? ' ' + arrow(tx - ex, ty - ey) : ''}`; g.lineWidth = 4; g.strokeStyle = 'rgb(59,54,67)'; g.strokeText(s2, ex, ey + 22); g.fillStyle = '#ffd0c8'; g.fillText(s2, ex, ey + 22); } } }
  { const dg = TOWN.find(o => o.key === 'dgate'); if (dg) { const gx = X(dg.tx + 1.5), gy = Y(dg.ty + 3), ex = clamp(gx, 26, W2 - 26), ey = clamp(gy, 26, H2 - 44), out = ex !== gx || ey !== gy, ic = IMG.ic_relic; // 고대 유적 입구
    g.fillStyle = 'rgba(20,40,30,.85)'; g.fillRect(Math.round(ex - 14), Math.round(ey - 14), 28, 28); if (ic) g.drawImage(ic, Math.round(ex - 10), Math.round(ey - 10), 20, 20); g.strokeStyle = '#7ce0a0'; g.lineWidth = 2; g.strokeRect(Math.round(ex - 14), Math.round(ey - 14), 28, 28);
    g.font = 'bold 12px Galmuri11'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const t = `고대 유적${P.st.dgclr ? ` · ${P.st.dgclr}층 돌파` : ''}${out ? ' ' + arrow(gx - ex, gy - ey) : ''}`; g.lineWidth = 4; g.strokeStyle = 'rgb(59,54,67)'; g.strokeText(t, ex, ey + 24); g.fillStyle = '#9ff0b8'; g.fillText(t, ex, ey + 24); } }
  if (pend) requestAnimationFrame(drawMap); }
{ const c = $('wmapc'); let dr = null; c.addEventListener('pointerdown', e => { dr = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (!dr) return; const s = 2 * mapV.z; mapV.x -= (e.clientX - dr[0]) / s; mapV.y -= (e.clientY - dr[1]) / s; dr = [e.clientX, e.clientY]; drawMap(); }); c.addEventListener('pointerup', () => { dr = null; });
  c.addEventListener('wheel', e => { e.preventDefault(); const r = c.getBoundingClientRect(), s0 = 2 * mapV.z, px = e.clientX - r.left - r.width / 2, py = e.clientY - r.top - r.height / 2, wx = mapV.x + px / s0, wy = mapV.y + py / s0; mapV.z = clamp(mapV.z * (e.deltaY < 0 ? 1.25 : .8), .5, 4); const s1 = 2 * mapV.z; mapV.x = wx - px / s1; mapV.y = wy - py / s1; drawMap(); }, { passive: false }); setInterval(drawMap, 500); }

// ───── 상태 카드 (오른쪽 창 아래) ─────
function cards3() { const a = [], L = u => u > NOW ? Math.ceil(u - NOW) : 0, add = (ic, n, d, t, c) => a.push([ic, n, d, t ? (t > 5940 ? `${Math.floor(t / 3600)}시간` : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`) : '', c]), sv = u => Math.max(0, (u - sNow()) / 1000);
  if (disOn()) add(DISN[disOn()][2], DISN[disOn()][0], '밖은 위험해요', sv(W3.dis.until), 'bad'); else if (W3.dis && sNow() < W3.dis.from) add(DISN[W3.dis.k][2], `${DISN[W3.dis.k][0]} 경보`, '곧 시작돼요', sv(W3.dis.from), 'bad'); if (isBty(MYID)) add('ach/Death', '내가 현상범', '살아남으세요', sv(W3.bty.until), 'bad');
  if (P.hun >= 70 && P.thr >= 70) add('ach/Dish', '배부름', '공격 +15%', 0, 'good'); else { if (P.hun < 25) add('ach/Dish', '배고픔', '공격 -20%', 0, 'bad'); if (P.thr < 25) add('ui/st_Water', '목마름', '공속 -15%', 0, 'bad'); }
  if (window.__SADD) window.__SADD(add); if (P.tmp < 15) add('ach/Snow', '꽁꽁', '체력이 닳아요', 0, 'bad'); else if (P.tmp < 35) add('ach/Snow', '추움', '느려져요', 0, 'bad'); if (P.slp < 25) add('ach/Moon', P.slp <= 0 ? '쓰러질 듯' : '졸림', '느려져요', 0, 'bad'); if (P.sick > 0) add('ui/st_Downgrade', '배탈', '체력이 닳아요', P.sick, 'bad'); if (P.bleed > 0) add('ach/Cut', '출혈', '붕대를 감아요', P.bleed, 'bad'); if (warOn()) add('ach/Counter', '전쟁 중', '배고픔 1.5배', 0, 'bad');
  if (P.swim && !bf3('p_fish')) add('ui/st_WaterCanon', '헤엄', (P.swimT || 0) > 35 ? '지쳤어요!' : '지치는 중', Math.max(0, 35 - (P.swimT || 0)), (P.swimT || 0) > 25 ? 'bad' : ''); if (P.sail && P.boat) add('it/boat', '돛단배', `내구 ${Math.ceil(P.boat.hp / boatMax() * 100)}%`, 0, ''); if (NOW < (P.warmT || 0)) add('ach/Sun', '든든함', '공격 +8%', L(P.warmT), 'good');
  for (const [k, ic, n, d] of [['meat', 'it/Meat', '고기 힘', '공격 +20%'], ['rack', 'ach/Repair', '날 손질', '치명 +15%'], ['bread', 'ach/DefenseUpgrade', '갓 구운 빵', '피해 -15%'], ['rage', 'ui/sk_MagicWeapon', '광기', '공격 +80%'], ['p_rage', 'i/LifePot', '분노', '공격 +30%'], ['p_swift', 'ui/st_Boot', '신속', '속도 +25%'], ['p_fish', 'ui/st_OrbWater', '물숨', '안 지쳐요'], ['p_warm', 'ach/Guard', '재해 저항', '피해 절반'], ['p_iron', 'i/PotIron', '강철', '받는 피해 -30%'], ['p_vamp', 'i/PotVamp', '흡혈', '때리면 회복'], ['p_hawk', 'i/PotHawk', '매의 눈', '치명 +15%'], ['p_wise', 'i/PotWise', '지혜', '경험치 +50%'], ['p_regen', 'i/PotRegen', '재생', '매초 회복']]) if ((P.buff[k] || 0) > NOW) add(ic, n, d, L(P.buff[k]), 'good');
  if (nearFire()) add('ach/BookFire', '모닥불', '회복 5배', 0, 'good'); if (allies.length) add('ach/Interact', `용병 ${allies.length}`, '함께 싸워요', 0, 'good'); if (P.duel) add('ach/Punch', '맞짱', '1:1 대결', L(P.duel.until), 'bad'); if (INV) add('ach/Death', '침략 중', '털고 도망!', L(INV.until), 'bad');
  for (const e of W3.ev) if (e.k !== 'notice' && e.until > sNow()) add(EVIC[e.k] || 'ach/Scroll', e.ti.replace(/^🎄 /, ''), '이벤트', sv(e.until), 'ev');
  const S = $('sts'), key = a.map(x => x[0] + x[1] + x[2]).join('|'); if (S.dataset.k !== key) { S.dataset.k = key; S.textContent = ''; for (const [ic, n, d, , c] of a) { const e = document.createElement('div'); e.className = 'card ' + c; const t = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), m = document.createElement('i'); b.textContent = n; s.textContent = d; t.append(b, s); e.append(icoImg(`assets/${ic}.png`, ''), t, m); S.appendChild(e); } } a.forEach((x, i) => { const m = S.children[i] && S.children[i].lastChild; if (m && m.textContent !== x[3]) m.textContent = x[3]; }); }

// ───── 업데이트 노트 (U) ─────
const UPV = '2027-01-01a'; const UPN = [['2026-12-31 · 모바일 최적화', [['폰에서 더 편하게', '버튼, 정보판, 팁이 서로 겹치지 않아요. 스킬 버튼에 그림이 생겼고, 안내도 키보드 글자 대신 버튼 이름으로 나와요.'], ['전체 화면','폰에서 전체 화면으로 할 수 있어요. 아이폰은 공유 버튼 → 「홈 화면에 추가」 후 새 아이콘으로 열어요.'], ['폰에서도 드리프트', '탈것을 타면 구르기 버튼이 드리프트 버튼으로 바뀌어요. 누른 채 꺾었다가 떼면 부스트!'], ['더 빠른 접속', '그림과 소리를 한 번에 묶어 받아서 접속이 빨라졌어요. 버벅이는 폰은 화질을 알아서 맞춰요.'], ['꾹 누르기', '폰에서 기계에 재료를 올릴 때 꾹 누르면 전부 올라가요.']]], ['2026-12-31 · 산업 마을', [['저마다 다른 집', '조립식 집(단층 · 2층 · 3층)이 생겼어요. 지붕, 벽, 굴뚝, 간판, 깃발, 앞마당을 골라 세상에 하나뿐인 집을 지어요. 이미 지은 집도 새로 단장할 수 있어요.'], ['주민', '조립식 집을 지으면 주민이 이사 와요. 머리 위 부탁을 들어주면 골드와 경험치를 주고, 기분 좋은 주민은 공장을 빠르게 해 줘요. 하루에 한 번 집세도 내요.'], ['돌길과 가스등', '디딤돌 길 네 가지를 끌어서 깔아요. 풀이 틈으로 보이고 이동이 20% 빨라요. 가스등은 밤길을 밝혀요.'], ['유리와 온실', '돌을 빻아 모래로, 모래를 구워 유리로! 온실에서는 겨울에도 곡식과 약초가 자라요.'], ['증기 난방탑', '보일러에서 증기관을 이으면 주변이 겨울에도 따뜻해요.'], ['연구소', '공장에서 만든 물건으로 기술 12가지를 연구해요. 한 번 배우면 영원히 남아요.'], ['비행선', '부족이 힘을 모아 다섯 부분을 완성하면 산과 바다를 넘어 날아가요. 위에서 전술 도구도 떨어뜨려요.'], ['마을 사건', '증기 누출, 구경꾼, 부품 도둑, 마을 잔치가 가끔 찾아와요.'], ['새로운 시작', '처음 온 모험가는 1분 안에 첫 대폭발, 첫 집, 첫 이웃, 첫눈을 겪어요. (건너뛸 수 있어요)'], ['2층 건물', '2층집, 이끼 집, 증기 성채의 어색하던 모습을 고쳤어요.']]], ['2026-12-31 · 진짜 생존', [['계절과 겨울', '봄 · 여름 · 가을 · 겨울이 돌아와요(한 바퀴 100분, 겨울 20분). 겨울엔 땅이 눈으로 덮이고 물이 얼고 밤마다 무리가 몰려와요. 땔감·식량·물·옷·약·방어를 채울수록 봄에 받는 상이 커져요. 초보와 첫 겨울은 약해요'], ['조합 전투 13가지', '상태를 걸고 알맞은 공격으로 마무리하면 큰 피해! 기름 → 불 = 대폭발, 얼음 → 망치 = 분쇄, 속박 → 총·활 = 급소 사격… 기술, 무기, 함정, 전술 도구를 섞어 찾아보세요. 새로 찾을 때마다 조합 피해가 영구히 올라요'], ['약점', '정예 · 보스 · 약탈단 머리 위 그림 두 개가 약점이에요. 그 순서대로 때리면 약점 격파'], ['전술 도구 10가지', 'C로 던지고 Tab으로 바꿔요. 기름병 · 화염병 · 물주머니 · 얼음 폭탄 · 독병 · 번개 구슬 · 올가미 · 연막탄 · 마름쇠 · 휴대용 덫'], ['진짜 가공', '분쇄기(원석을 씻어 빻으면 주괴 2배) · 압연기 · 훈연대 · 무두질대 · 통조림기. 용광로는 풀무질로 온도를 맞추면 2배 빨라요. 기계는 닳으니 기름칠해 주세요'], ['몸과 소리', '골절 · 감염 · 동상이 생겨요(모두 저절로도 나아요). 밤에 총과 폭발, 기계 소리가 크면 적이 찾아와요'], ['역할 분담', '제철공 · 요리사 · 의사 · 사냥꾼 · 기술자. 부족원끼리 다른 역할을 맡으면 작업이 빨라져요'], ['산업력과 산업 주문', '부족(T) 창의 「산업」에서 봐요. 공장을 키우면 능력이 오르고, 날마다 주문을 납품해 골드를 벌어요'], ['새 모습', '공장·왕국 건물 그림과 조립대·팀 대결·공장 창을 게임 그림체에 맞게 다시 만들었어요']]], ['2026-12-30 · 증기 왕국 · 제작대 로봇 · 전쟁', [['마인크래프트식 조립대', '조립대가 새로 바뀌었어요. 3×3 제작대에 재료를 모양대로 놓아 모터·장갑판·코어·팔·다리를 만들고(조합법을 누르면 「재료 채우기」), 로봇 조립 칸에 부품을 끼워 로봇을 만들어요'], ['로봇 등급', '철·강철·황금·미스릴 부품으로 1~4등급. 등급이 높을수록 크고 세져요. 팔 9종(드릴·톱날·대포·집게·화염·레이저·방패·수리·파성추), 두뇌 4종(전투·수집·경비·공성), 다리 4종(다리·바퀴·무한궤도·부유)'], ['무기도 제작대에서', '금속과 손잡이를 검·도끼·망치·창·증기총 모양으로 놓으면 나만의 무기. 맨 위 금속 자리에 불꽃 결정·얼음 결정·공허 수정·증기 기관을 넣으면 핵이 들어가요'], ['풍차가 바뀌었어요', '접속하지 않아도 경험치가 쌓여요(최대 12시간치). F로 거두기. 다른 부족을 침략해서 풍차를 부수면 쌓여 있던 경험치를 빼앗아요'], ['도로와 다리', '돌길 · 벽돌 대로 · 강철 포장도로 위에서는 더 빨리 걸어요. 나무 다리 · 강철 다리는 강과 호수 위에 깔아서 걸어서 건너요'], ['증기 왕국', '증기 포탑(습격·침략 방어), 증기 시계탑, 증기 성채(부족원 모두 경험치·골드 +15%)'], ['전쟁', '침략 현황판이 생겼어요. 공성 두뇌·파성추 팔 로봇과 공성 전차(제작대)는 적 건물을 순식간에 무너뜨려요'], ['꾸미기 상점은 없앴어요', '이미 산 분께는 산 값을 골드로 돌려드려요. 팀 대결은 부족(T) 창 맨 위 버튼에서 열어요']]], ['2026-12-30 · 로봇 · 공장 · 팀 대결', [['로봇 조립', '조립대(부족 성읍 단계)에서 부품을 만들어 나만의 로봇을 조립해요. 두뇌(전투·수집) + 팔(드릴·톱날·대포·집게) + 증기 코어. 이름도 붙이고 3대까지 데리고 다녀요 · 다른 사람 눈에도 보여요'], ['나만의 무기', '조립대에서 몸체(검·도끼·망치·창·증기총) + 손잡이 + 핵(불꽃·얼음·번개·증기 엔진)을 골라 세상에 하나뿐인 무기를 만들어요'], ['공장 자동화', '컨베이어 벨트(끌어서 깔기) · 분배기 · 분류기 · 수집 상자 · 출하 상자. 용광로·공작대 옆에 바깥쪽 벨트를 깔면 완성품이 혼자 실려 나가요'], ['증기 동력', '물가에 증기 보일러를 짓고 석탄을 때면 증기관으로 이어진 기계 4대가 돌아가요. 자동 드릴(돌·원석) · 자동 벌목기(통나무)'], ['물약 공장', '증류기(약초 3 + 물 1 → 정수) → 병입기: 강철 피부 · 거인 · 투명 · 대회복 물약. 무역소에 비싸게 팔려요'], ['풍차 · 현상금', '풍차는 접속해 있는 동안 골드와 경험치를 벌어요. 보스·정예 머리 위에 잡으면 얼마인지 보여요'], ['팀 대결', '부족(T) 창의 팀 대결: 근처 모험가를 A팀·B팀으로 나눠 초대 → 모두 수락하면 시작. 체력이 바닥나면 탈락, 상대 팀을 다 탈락시키면 승리!']]], ['2026-12-29 · 산업 시대', [['산업 시대 열림', '부족이 「마을」 단계가 되면 기계를 지을 수 있어요. 숯가마 → 용광로 → 기계 공작대 → 증기 기관 순서로 이어져요. 기계는 재료를 올려 두면 자리를 비워도 혼자 일해요.'], ['숯가마 · 용광로', '숯가마는 통나무 3개로 석탄 2개를 구워요. 용광로는 석탄을 때서 원석을 주괴로 자동으로 녹이고, 철 주괴 2 + 석탄 1로 강철을 만들어요.'], ['기계 공작대 · 증기 기관', '톱니바퀴 · 구리 관 · 기계 부품 · 증기 기관을 만들어요. 증기 기관을 채석장·광산·벌목장·약초밭에 달면 2배로 빨리, 2배 많이 쌓여요.'], ['증기 제재소', '「성읍」 단계부터. 석탄으로 돌아가는 큰 톱이 통나무 2개를 판자 2개로 순식간에 켜요.'], ['공장 꾸미기', '컨베이어 벨트 · 구리 배관 · 제어반 · 금속 작업대 · 석탄 더미 · 화물 상자로 공장을 꾸며 보세요. 새 재료는 무역소에서도 팔 수 있어요.'], ['산업 퀘스트', '원래 퀘스트를 다 끝내면 산업 시대 퀘스트 8개가 이어져요.']]], ['2026-12-29 · 하늘 펫 · 어디 갈까?', [['하늘을 나는 펫', '초록 용·푸른 용·숲의 정령·박쥐·부엉이·나비가 생겼어요. 나무와 물 위로 날아서 따라오고, 용은 타고 하늘을 날 수 있어요. 먼 들판에서 찾아 길들여야 해요.'], ['어디 갈까? (P)', '내 레벨에 맞는 사냥터와 재료 얻는 곳을 보여 주고, 「길 안내」를 누르면 화살표로 데려다줘요. 퀘스트 창의 「📍 사냥터·재료 찾기」를 눌러도 돼요.']]], ['2026-12-29 · 더 편하게', [['퀘스트 바로 보상', '퀘스트를 다 하면 촌장에게 돌아가지 않아도 바로 보상을 받고 다음 퀘스트가 시작돼요.'], ['초보 보호', 'Lv.5까지는 몬스터가 덜 아프고, 쓰러져도 가방 물건을 떨어뜨리지 않아요.'], ['몬스터 버벅임 고침', '벽이나 기지에 막힌 몬스터가 덜덜 떨지 않고 그 자리에 서서 기다려요.'], ['기마단·습격 더 자주', '떠돌이 기마단과 기지 습격이 더 자주 와요.']]], ['2026-12-28 · 떠돌이 기마단', [['말 탄 떠돌이 부족', '말과 당나귀를 탄 떠돌이 기마단이 가끔 들판에 몰려와요. 주위를 빙빙 돌다가 들이받고, 창을 던지고, 금화를 훔쳐 달아나요.'], ['훔쳐 간 금화 되찾기', '금화 자루를 든 기마병을 쫓아가 잡으면 훔쳐 간 금화를 1.5배로 돌려받아요. 마을(안전 지대)로 들어가면 물러가요.'], ['기마단 격파 보상', '한 무리를 모두 쓰러뜨리면 금화와 경험치를 더 받고, 가끔 주인 잃은 말이 남아 길들일 수 있어요.']]], ['2026-12-28 · 함정 새 그림', [['함정 다시 그림', '함정을 모두 땅에서 솟아오르는 진짜 함정 그림으로 바꿨어요. 가시·얼음 가시·화염 함정·곰덫·무너지는 바닥·솟는 톱날·솟는 창·덩굴 손·저주받은 책·흙 더미 지뢰가 밟으면 애니메이션으로 터져요. 대부분 2×2칸이에요.'], ['곰덫 추가', '밟으면 철컥! 2초 동안 꼼짝 못 해요. 수리검 발사대와 간헐천은 상점에서 뺐어요.']]], ['2026-12-28 · 함정 9종 추가', [['함정은 상점에서', '함정은 이제 재료로 만들 수 없고 바가지 상점(박씨)에서 금화로만 살 수 있어요. 산 함정은 B 건설에서 「배치」로 깔아요 (부족이 있어야 해요).'], ['새 함정', '압력 발판·구덩이·컨베이어 벨트·연막 함정·덩굴 가시·간헐천·수리검 발사대·회전 칼날·굴러오는 바위가 생겼어요. 함정은 이제 한 사람 24개까지 깔 수 있어요.'], ['연쇄 함정', '압력 발판을 밟으면 근처 5칸의 함정이 한꺼번에 터져요. 컨베이어 벨트로 적을 다른 함정 위로 보내거나, 간헐천으로 구덩이에 날려 보내 보세요.'], ['자연 함정도 다양하게', '숲엔 덩굴 가시와 간헐천, 늪엔 연막, 사막엔 굴러오는 바위와 구덩이, 눈 땅엔 수리검 발사대가 숨어 있어요.']]], ['2026-12-27 · 함정·멀티', [['함정 7종', 'B 건설에 「함정」이 생겼어요. 가시 함정·지뢰·화살 발사대·화염 분사구·얼음 가시·유사(모래 늪)·번개 기둥을 깔 수 있어요. 내 함정은 몬스터와 우리 땅에 쳐들어온 사람을 공격해요 (한 사람 24개까지).'], ['숨은 자연 함정', '마을에서 멀리 갈수록, 유적·협곡·망루 주변에 함정이 숨어 있어요. 남이 깐 함정과 자연 함정은 잘 안 보이니 발밑을 조심하세요. 몬스터를 함정으로 꾀어 잡을 수도 있어요.'], ['멀티 부드럽게', '다른 사람이 순간이동하듯 끊기던 문제를 고쳤어요. 서버가 위치를 묶어서 보내고, 인터넷 상태에 맞춰 움직임을 자동으로 부드럽게 맞춰요.'], ['펫 발 닿게', '개·원숭이·개구리 등 몇몇 동물이 공중에 떠 보이던 걸 고쳤어요.']]], ['2026-12-27 · 무기 내구도', [['쓰면 닳아요', '칼·총·활은 시간이 지나면 녹스는 것에 더해, 적을 때릴 때마다 조금씩 닳아요. 많이 싸울수록 빨리 약해지고 결국 부서져요. 남은 상태는 가방에서 볼 수 있어요.'], ['접속 안 할 땐 멈춰요', '게임을 끄고 있는 동안에는 가방과 집 저장고 물건의 시간이 흐르지 않아요. 나갔다 들어와도 무기와 음식이 그대로예요.']]], ['2026-12-27 · 지형', [['새 장소 7종', '맵 곳곳에 바위 협곡, 돌기둥 고원, 고대 돌 제단, 버려진 마을 터, 거목 쉼터, 버려진 망루, 들꽃 언덕이 생겼어요. 기후마다 나오는 장소가 달라요.'], ['장소 발견', '처음 찾아가면 「새 장소 발견!」과 함께 경험치를 받아요. 협곡·마을 터·망루에는 보물 상자도 있어요.'], ['굽이 오솔길', '들판을 가로지르는 구불구불한 흙길이 생겼어요. 길 따라가다 보면 새 장소를 만날 수도 있어요.'], ['들꽃 언덕', '약초 꽃이 잔뜩 피어 있어요. 약초가 필요하면 들러 보세요.'], ['암상인 새 물건', '암상인에게서만 살 수 있는 무기 6종(독·흡혈·번개가 튀는 무기 등)과 물약 6종(강철·흡혈·매의 눈·지혜·재생·거인)이 생겼어요. 금화와 귀한 재료로 사요. 올 때마다 파는 물건이 바뀌어요.']]], ['2026-12-25 · 모바일', [['폰으로도 플레이', '이제 휴대폰·태블릿에서도 그대로 접속해서 같은 계정으로 이어서 할 수 있어요.'], ['터치 조작', '왼쪽 화면 아무 데나 누르고 끌면 이동, 오른쪽 버튼으로 공격·스킬·구르기·줍기·탈것·먹기·마시기. 공격 버튼은 누르고 있으면 계속 때려요.'], ['메뉴', '위쪽에 가방·지도·건설·채팅, ☰ 메뉴에 부족·시장·도전 과제·설정·이모트가 있어요. 창은 오른쪽 위 ✕로 닫아요.'], ['건설·유적', '건물을 놓을 땐 설치/취소 버튼이 뜨고, 유적 안에서는 힌트 버튼이 생겨요. 지도는 두 손가락으로 확대돼요.']]], ['2026-12-24 · 작은 수정', [['가방이 꽉 찼을 때', '가방에 못 넣는 물건이 계속 따라오던 문제를 고쳤어요. 이제 바닥에 그대로 있고, 칸을 비우면 주울 수 있어요.'], ['바닥 물건 정리', '떨어진 물건끼리 겹치지 않게 살짝 벌어져요.'], ['크리스마스 트리', '마을뿐 아니라 대륙 곳곳의 빈 풀밭에 트리가 서요. 지도(M)에 트리 위치와 가장 가까운 트리까지 거리가 나오고, 어느 트리에 걸어도 같은 선물 목표가 함께 채워져요.']]], ['2026-12-23 · 저장 방식 개편', [['서버에만 저장', '게임 기록을 더 이상 브라우저(쿠키·로컬 저장소)에 두지 않고, 로그인한 계정의 서버(Firebase)에만 저장해요. 어느 컴퓨터에서 로그인해도 같은 기록이에요.'], ['저장 확인', '서버가 「저장됨」이라고 답할 때까지 다시 보내요. 인터넷이 잠깐 끊겨도 다시 연결되면 마저 저장하고, 저장 중에 창을 닫으려 하면 알려 줘요.'], ['예전 기록 옮기기', '예전에 이 브라우저에만 있던 기록은 처음 로그인할 때 한 번 서버로 옮기고 브라우저에서 지워요.']]], ['2026-12-22 · 계정 보호', [['기록이 초기화되던 문제 수정', '닉네임 칸이 비어 있거나 다른 이름을 적으면 새 캐릭터로 시작해서 원래 기록을 덮어쓰던 문제를 고쳤어요. 이제 기록이 있으면 무조건 그 기록으로 이어하고, 서버도 레벨이 낮아진 기록으로 덮어쓰는 저장은 막아요.'], ['선물 우편함', '운영자 선물·보상은 서버 우편함에 보관되다가, 게임이 받았다고 확인해야 지워져요. 접속이 끊기거나 가방이 꽉 차도 사라지지 않고, 자리가 생기면 자동으로 받아요.']]], ['2026-12-22 · 상점 무기', [['박씨 상점 무기 추가', '환장리 상점에서 대장간·고대 무기 몇 가지를 아주 비싼 값(3만 8천~60만 G)에 살 수 있어요. 비취 고대검·모래왕의 사이도 있어요.']]], ['2026-12-22 · 유적 개편 · 새 무기', [['새 퍼즐 5종', 'O/X 석판 · 셈 제단 · 상자 밀기 · 토벌 방 · 짝 맞추기가 추가돼 모두 9종이에요. 방과 장치가 가운데로 깔끔하게 정렬되고, 봉인문은 빛나는 수정으로 바뀌었어요.'], ['힌트 (C)', '퍼즐 방 안에서 C를 누르면 힌트를 볼 수 있어요. 층마다 3번 무료, 그 뒤로는 유적 조각 1개예요. 전체 난이도도 조금 낮췄어요.'], ['펫 동행', '펫이 동굴과 유적 안까지 따라와서 같이 싸워요.'], ['새 무기 13종', '대장간 무기 4종(은빛 레이피어·기사단 창·가시 철퇴·용광 도끼)과 유적에서만 얻는 고대 무기 9종이 생겼어요. 유적 조각 교환, 5층마다 수호자 첫 처치, 유적 황금 상자에서 얻어요. 「고대 왕의 검」은 지하 30층을 처음 돌파해야만 얻어요.']]], ['2026-12-22 · 고대 유적', [['고대 유적 열림', '환장리 서쪽 공동묘지 한가운데에 지하 유적 입구가 생겼어요 (지도 M에 표시). 층마다 방이 이어지고, 수호 석상의 퀴즈·기억의 오브·불 켜기·발판·색 암호 퍼즐을 풀어야 봉인문이 열려요.'], ['끝없는 지하', '깊이 내려갈수록 퍼즐이 어려워지고 10층마다 유적 모습이 바뀌어요. 5층마다 수호자가 지키고, 돌파하면 그 층에 야영지가 생겨 다음엔 거기서 시작해요.'], ['유적 조각', '퍼즐을 풀거나 새 층을 처음 돌파하면 유적 조각이 나와요. 유적 입구에서 보석·미스릴·재해의 핵·무기 강화·보스의 비늘로 바꿀 수 있어요.']]], ['2026-12-22 · 작은 업데이트', [['지도에 암상인', '암상인이 나와 있으면 지도(M)에 위치와 남은 시간이 떠요.'], ['운영자 규칙', '운영자가 죽을 때 가방이 떨어지는지, 치료비, 경험치·골드 배율, 밤·배고픔 등을 바꿀 수 있게 됐어요.']]], ['2026-12-21 · 작은 업데이트', [['새 이벤트', '🎅 산타 도둑단 · 🎁 선물 비 · ❄ 화이트 크리스마스 · 🦌 루돌프 썰매 · 🗿 거인의 날 · 🐜 꼬마의 날 · 🍀 행운의 시간 · 🎣 낚시 대회 · 🐔 닭 대소동이 가끔 열려요.'], ['새 검 8종', '대장간(화로·모루)에서 닌자도 · 쌍갈래 사이 · 기사의 장검 · 화염검 · 서리검 · 번개 카타나 · 그림자 닌자도 · 미스릴 대검을 만들 수 있어요.'], ['보스 보상', '월드 보스 전리품은 바닥에 떨어지지 않고 기여도에 따라 가방으로 바로 들어가요.'], ['물약', '이제 섬 약초 없이 약초·물·지역 재료만으로 양조 솥에서 물약을 만들 수 있어요.'], ['외딴섬', '바다 건너 외딴섬에는 부족 영토와 상관없이 건물을 지을 수 있어요. 다른 부족 땅만 아니면 돼요.'], ['지도', '지도(M)는 땅 모양과 내 위치만 보여요.'], ['물', '바다·호수에서 F로 뜬 물을 끓이지 않고 바로 마실 수 있어요.'], ['보스', '월드 보스 체력이 5만으로 줄고 훨씬 쉬워졌어요. 혼자 와도 박자 맞추기와 기둥이 가능해요.'], ['새 직업', '변신의 신전에서 물닌자(느려지게 하는 물 기술) · 불닌자(불꽃 연타) · 주술사(정령탄과 치유) · 황금기사(무적 방패와 황금 심판)로 변신할 수 있어요.'], ['알림 창', '보스·이벤트 알림은 다른 창이 닫힌 뒤에 하나씩 차례로 떠요.'], ['안전 지대', '환장리 안전 지대(광장·마을 건물 안)에 5분 넘게 있으면 경고 뒤 밖으로 옮겨져요. 나가 있으면 시간이 다시 줄어요.'], ['도망 금지', '싸우는 중(맞거나 플레이어를 때린 지 10초 안)에 F5나 창 닫기로 나가면 치료비 10%를 내고 부활 지점에서 다시 시작해요. 아이템은 잃지 않아요.']]], ['2026-12-20 · 바다와 재해 대형 업데이트', [['새 세상', '땅마다 기후가 달라요: 짙은 숲(꿀) · 벚꽃 땅(열매) · 독 늪(독 결정) · 사막(태양석) · 눈 땅(서리 결정). 그 땅에서만 나는 재료가 있어요.'], ['바다', '헤엄치기, 돛단배(벌목장에서 제작, 속도 2배), 대포전, 해적선, 외딴섬(부족 건물을 지을 수 있어요).'], ['자연재해', '30분마다 20% 확률로 눈보라·태풍·용암·유성우가 5분 동안. 식량을 모아 두고 집이나 바다로 피하세요. 밖에서 싸우면 보상 1.5배.'], ['월드 보스', '매일 밤(게임 시간) 정해진 자리에 나타나요. 박자 맞추기와 기둥 지키기를 함께 하면 쉬워요. 전리품은 기여도에 따라 가방으로 바로 들어가요.'], ['현상범', '저녁 7시 이후 하루 한 번 룰렛으로 뽑아요. 잡으면 암흑 무기, 살아남으면 본인이 보상.'], ['암상인', '10분마다 어딘가에 나타나요. 경비를 쓰러뜨리고 재료로 무기를 바꿔요.'], ['마구간', '탈것의 속도·드리프트·자취를 개조해요. 달리면서 Shift로 드리프트!'], ['작업대', '요리·양조·벌목장이 재료를 칸에 올려 만드는 방식으로 바뀌었어요.'], ['건설', '큰 건물은 벌목장에서 켠 판자가 필요해요. 모든 설치물 위에 남은 수명이 보여요. 나무 난간·울타리·참호는 없앴어요.'], ['강화와 아우라', '성공 확률과 공격력이 그대로 보이고, 단계마다 무기 효과가 달라져요. 레벨 10부터 걸을 때 아우라가 나와요.'], ['그 밖에', '세계 지도(M, 시장은 K로 이동) · 라이터(L) · 창고에 아이템 보관 · 침대에 실제로 눕기 · 더 어두운 밤 · 짤린 그림 수리 · 전쟁에서 진 뒤 새 부족을 세우면 예전 땅 표시가 사라져요.']]]];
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
    const nm = it.kind === 'pet' ? '펫 ' + AN[k].n : k === 'gold' ? '골드' : k === 'enh' ? '무기 강화 +' : k === 'lv' ? '레벨 → Lv.' : k === 'exp' ? '경험치' : it.kind === 'etc' ? (k === 'hp' ? '체력 물약' : '마나 물약') : (IT[k] || {}).n || RESN3(k);
    got.push(`${nm} ${k === 'enh' || k === 'lv' ? g : '×' + g}${g < n ? ` (남은 ${n - g}개는 우편함에서 기다려요)` : ''}`);
    if (!id) continue; if (g < n) { P.st.apart[id] = done + g; ids.push([id, done + g]); pend.push(it); } else { ids.push(id); P.st.agot.push(id); delete P.st.apart[id]; } }
  P.st.agot = P.st.agot.slice(-300);
  if (got.length) { recalc(); popup(mailMsg || '관리자가 보냈어요', got.join('\n'), 'assets/ach/Money.png'); sfx('bonus', .6); }
  if (ids.length) { save(); const N = N3(); if (N && N.saveNow) N.saveNow(); if (N && N.raw) N.raw({ t: 'agiveok', d: ids }); }
  const was = mailPend.length; mailPend = pend;
  if (pend.length && (!was || got.length)) { const names = pend.map(it => { const left = (+it.n || 0) - Math.max(+it.done || 0, +(P.st.apart[it.id] || 0)); return `${it.kind === 'pet' ? '펫 ' + ((AN[it.k] || {}).n || it.k) : (IT[it.k] || {}).n || it.k} ${left}개`; }).join(', ');
    toast(`우편함에 남은 선물: ${names} · ${pend.some(it => it.kind === 'pet') ? '펫은 최대 ' + MAXPET + '마리, ' : ''}무기는 한 칸에 하나라 가방 칸이 비면 자동으로 이어서 받아요`); } }
setInterval(() => { if (!started) return; const N = N3(); if (!N || !N.raw) return; if (!window.__mailAsk) { window.__mailAsk = 1; N.raw({ t: 'mailreq' }); }
  if (mailPend.length) { const fits = mailPend.some(it => it.kind === 'pet' ? P.pets.length < MAXPET : P.inv.length < MAXSLOT || P.inv.some(e => e.k === it.k && !e.u)); if (fits) mailRecv({ l: mailPend }); } }, 3000);
window.__W3 = m => { switch (m.t) { case 'agive': mailRecv(m); break;
  case 'world': W3.off = m.now - Date.now(); W3.ev = Array.isArray(m.ev) ? m.ev : []; W3.rules = m.rules && typeof m.rules === 'object' ? m.rules : {}; W3.dis = m.dis || null; W3.bty = m.bty || null; W3.xg = m.xg | 0; W3.xgoal = m.xgoal | 0; setMer(m.mer); setBoss(m.boss); evPop(); break;
  case 'wb': setBoss(m); break; case 'wbs': wbN[m.b] = m.n; break;
  case 'wbres': { if (!W3.boss || !WB3) break; W3.boss.stun = m.stun; const [x, y] = wbXY(), d = Math.hypot(P.x - x, P.y - y); if (d > 460) break; if (m.ok) { banner0('협동 성공!', '보스가 기절했어요 · 7초 동안 피해 3배'); sfx('levelup', .6); fx('cspark2', x, y - 50, { scale: 5 }); shake(5); } else { banner0('협동 실패…', '보스가 폭발하고 체력을 회복했어요'); for (let i = 0; i < 8; i++) later(i * .05, () => fx('explosion', x + Math.cos(i * .785) * 90, y + Math.sin(i * .785) * 65, { scale: 2.2 })); sfx('boom2', .7); shake(9); if (d < 330) { P.ifr = 0; bossHurt(.45); } } break; }
  case 'wbend': { const bk = W3.boss && BOSSD[W3.boss.k] ? BOSSD[W3.boss.k].k : null; setBoss(null); if (m.win) { P.st.wboss = (P.st.wboss || 0) + 1; popup('월드 보스 처치!', '전리품은 바닥에 떨어지지 않고 준 피해(기여도)에 따라 가방으로 바로 들어가요.\n1등에게는 보스 무기!', bk ? `assets/b/${bk}/Faceset.png` : 'assets/ach/AttackUpgrade.png'); sfx('levelup', .7); } else { log('월드 보스가 아침 햇살에 사라졌어요…', 'sys'); sfx('cancel', .5); } break; }
  case 'btyroll': btyRoll(m); break; case 'btyend': btyEnd(m); break; case 'fire': fireSet(m.x, m.y, m.ms); break; case 'pop': popup(m.ti, m.m, 'assets/it/gift.png'); break; case 'xgoal': popup(`트리 ${m.n}단계 달성!`, '모두가 힘을 모아 트리를 채웠어요. 접속한 모두에게 선물이 도착했어요!', 'assets/it/gift.png'); break;
  case 'healall': if (started && !P.dead) { P.hp = P.mhp; P.mp = P.mmp; P.hun = P.thr = P.slp = 100; P.sick = P.bleed = 0; fx('pillar', P.x, P.y - 18, { add: false }); toast('운영자가 모두를 회복시켰어요!'); } break;
  case 'singe': { const b = P.builds.find(b => b.k === m.k && b.tx === m.x && b.ty === m.y); if (b) { b.born -= m.min * 60000; savePB(); save(); log(`🔥 내 ${bName(b)}이(가) 불에 그을렸어요 (수명 -${m.min}분) · 물로 꺼야 해요!`, 'k'); } break; } } };
if (Array.isArray(window.__W3Q)) { const q = window.__W3Q; window.__W3Q = null; setTimeout(() => q.forEach(m => window.__W3(m)), 0); }
let t3 = 0, first3 = 0; function updExt(dt) { if (!first3) { first3 = 1; if (P.lv > 2 || P.q > 1) openUpd(); /* 처음 온 사람한테는 업데이트 노트 안 띄워요 */ checkClog(); evPop(); if (W3.boss) { const b = W3.boss; wbSeen = 0; setBoss(b); } } if (popOn && (anyWin() || dlgOpen)) { POPQ.unshift(popOn); popOn = false; $('popw').classList.add('hidden'); } tryPop(); updSafe(dt); updEv3(dt); if (INTR && !P.dead && isBty(MYID)) { exitBuilding(); banner3('현상범은 숨을 수 없다!', '건물·동굴 밖으로 쫓겨났어요. 안전 지대도 소용없어요'); sfx('siren', .5); }
  P.swim = !INTR && !P.sail && !P.ride && !P.dead && onWater(P.x, P.y) ? 1 : 0; if (P.swim) { if (P.moving) P.swimT = (P.swimT || 0) + dt; if (P.swimT > 35 && !bf3('p_fish') && NOW > (P.drownT || 0)) { P.drownT = NOW + 1; hurtEnv(.03); hint3('너무 오래 헤엄쳐서 지쳤어요! 땅으로 나가거나 배를 타세요'); } } else P.swimT = Math.max(0, (P.swimT || 0) - dt * 3);
  if (P.sail && (INTR || P.dead)) P.sail = 0; if (P.sail && P.moving) wake(P.x, P.y); if (P.sleep && (NOW > P.sleep.until || P.dead)) P.sleep = null;
  auraTick(P, P.lv, P.moving, P.enh); for (const [, o] of others) { if (o.dead) continue; auraTick(o, o.lv | 0, o.mv, o.enh | 0); if (o.rt && o.rd && o.mv && NOW > (o.rtT || 0)) { o.rtT = NOW + (o.rt[2] ? .06 : .13); trailFx(o.rt[2] ? o.rt[1] : o.rt[0], o.x, o.y, !!o.rt[2]); } if (o.bt && o.mv) wake(o.x, o.y); }
  updDis(dt); updBoss(dt); updMer(); updFires(); if (NOW > t3) { t3 = NOW + .5; P.bio = INTR ? 0 : biomeAt(Math.floor(P.x / TS), Math.floor(P.y / TS)); xmasTick(); if (INTR && INTR.mine && INTR.b && !P.builds.includes(INTR.b)) { const b = P.builds.find(b => b.tx === INTR.b.tx && b.ty === INTR.b.ty); if (b) INTR.b = b; } cards3(); popTick(); const c = $('combo'); c.classList.toggle('hidden', combo < 3 || NOW - comboT > 2.2); if (!$('bmw').classList.contains('hidden') && (!MERN || Math.hypot(P.x - MERN.x, P.y - MERN.y) > 70)) $('bmw').classList.add('hidden'); } if (combo >= 3 && NOW - comboT < .1) $('combo').textContent = `${combo} 연타!`;
  if (punch > 0) { punch = Math.max(0, punch - dt * 7); cv.style.transform = punch > .02 ? `scale(${1 + punch * .022})` : ''; } }

// ───── 싸우다 나가면(F5·창 닫기) 죽은 걸로 ─────
const FIGHT_MS = 10000; const inFight = () => started && !P.dead && Date.now() - (P.fightT || 0) < FIGHT_MS;
function markClog() { if (!inFight()) return; try { save(); const sv = JSON.parse(localStorage.getItem(SAVE)); sv.clog = 1; localStorage.setItem(SAVE, JSON.stringify(sv)); if (window.__NET) window.__NET.flushSave(); } catch (e) {} }
addEventListener('beforeunload', markClog); addEventListener('pagehide', markClog);
function checkClog() { if (!window.__CLOG) return; window.__CLOG = 0; if (!RU('clog', 1)) { save(); return; } if (P.dead) { save(); return; } // 가방·아이템은 그대로 두고 치료비만 (맞짱이든 아니든)
  const lost = Math.floor(P.gold * .1); P.gold -= lost; P.duel = null; P.st.die = (P.st.die || 0) + 1; if (P.ride) toggleRide(); [P.x, P.y] = spawnPoint(); P.hp = P.mhp; P.ifr = NOW + 3; P.fightT = 0; save(); window.__logA('clog', `치료비 ${lost}G`);
  popup('싸우다 나가서 쓰러진 걸로 처리됐어요', `전투 중(맞거나 다른 플레이어를 때린 지 10초 안)에 새로고침하거나 창을 닫으면\n쓰러진 걸로 처리돼요. 치료비 ${lost}G를 내고 부활 지점에서 다시 시작해요.\n가방 속 아이템은 그대로예요.`, 'assets/ach/Death.png'); }

const RESN3 = k => ({ w: '나무', s: '돌', cu: '구리', fe: '철', ag: '은', au: '금', mi: '미스릴', gem: '보석', pl: '판자' })[k] || k;
// ───── 안전 지대에 너무 오래 있으면 밖으로 ─────
const SAFE_MAX = 300, SAFE_WARN = 240; let safeT = 0, safeW = 0; // 초
function inVillageSafe() { if (!started || P.dead) return false; if (INTR) return !INTR.cave && INTR.back && Math.hypot(INTR.back[0] / TS - VX, INTR.back[1] / TS - VY) < 20; return Math.hypot(P.x / TS - VX, P.y / TS - VY) < 20; }
function safeKick() { if (INTR) exitBuilding(); const a0 = Math.random() * 6.28; for (let k = 0; k < 24; k++) { const a = a0 + k / 24 * 6.28, tx = Math.round(VX + Math.cos(a) * 25), ty = Math.round(VY + Math.sin(a) * 25); if (rawV(tx, ty) === 2 || solidAt(tx, ty) || solidAt(tx, ty - 1)) continue; if (P.ride) toggleRide(); P.x = tx * TS + 8; P.y = ty * TS + 8; break; }
  fx('smoke', P.x, P.y - 6, { scale: 1.5 }); sfx('alert', .5); safeT = 0; safeW = 0; popup('안전 지대 밖으로 이동됐어요', '환장리 안전 지대에 5분 넘게 머물러서 밖으로 옮겨졌어요.\n안전 지대에서는 공격받지 않지만 계속 숨어 있을 수는 없어요.', 'assets/ach/Guard.png'); }
function updSafe(dt) { if (inVillageSafe() && RU('safe', 1)) { safeT += dt; if (safeT >= SAFE_WARN && !safeW) { safeW = 1; banner3('안전 지대 경고', '1분 뒤 안전 지대 밖으로 옮겨져요'); log('⚠ 안전 지대에 너무 오래 있었어요! 1분 안에 나가지 않으면 밖으로 옮겨져요', 'k'); sfx('alert', .5); } if (safeT >= SAFE_MAX) safeKick(); }
  else { safeT = Math.max(0, safeT - dt * 2); if (safeT < SAFE_WARN - 30) safeW = 0; } }

// ───── 소소한 이벤트들 (관리자가 켜요) ─────
let evT3 = 0, evT3b = 0;
const evOut3 = () => started && !P.dead && !INTR && !inVillageSafe();
const spawnNear3 = (type, lv, d0, d1, o = {}) => { for (let k = 0; k < 12; k++) { const a = Math.random() * 6.28, d = rnd(d0, d1), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d * .8; if (blocked(x, y) || rawV(Math.floor(x / TS), Math.floor(y / TS)) === 2) continue; const n0 = mobs.length; spawnMob({ type, x, y, lv, mob: null, respawn: 9e9 }); const m = mobs[n0]; if (m) { Object.assign(m, o); if (o.nm) m.name = o.nm; fx('smoke', x, y - 8, { add: false, scale: 1.2 }); } return m; } return null; };
function updEv3(dt) { if (!started) return; evT3 -= dt; evT3b -= dt;
  if (hasEv('santa') && evT3 <= 0 && evOut3()) { evT3 = 28; if (mobs.filter(m => m.santa && !m.dead).length < 4) { for (let i = 0; i < 2; i++) spawnNear3('Eskimo', clamp(P.lv, 3, 120), 110, 170, { santa: 1, nm: '🎅 산타 도둑', elite: true }); log('🎅 산타 도둑이 선물 자루를 들고 나타났어요! 잡으면 선물 상자!', 'k'); sfx('alert', .4); } }
  if (hasEv('chicken') && evT3b <= 0 && evOut3()) { evT3b = 20; if (mobs.filter(m => m.ckn && !m.dead).length < 10) { for (let i = 0; i < 4; i++) spawnNear3('A_chicken', 3, 50, 140, { ckn: 1 }); log('🐔 꼬꼬댁! 닭이 우르르 몰려왔어요', 'k'); } }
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
IT.relic = { n: '유적 조각', ic: 'it/GemGreen', d: '고대 유적에서 퍼즐을 풀거나 새 층을 돌파하면 나와요 · 유적 입구에서 좋은 물건으로 바꿔요' }; IMGS.ic_relic = IT.relic.ic;
GET.relic = '고대 유적(환장리 공동묘지)에서 퍼즐 풀기 · 새 층 돌파'; USE.relic = '유적 입구에서 보석·미스릴·강화·비늘로 교환';
const DGO = ['dg_or', 'dg_ob', 'dg_ow', 'dg_oo'], DGC = ['빨강', '파랑', '하양', '주황'], DGCC = ['#ff6a5a', '#6ab8ff', '#f4f4ff', '#ffa94a'];
const DGW = [['용암', '딸기', '불꽃', '사과', '피'], ['바다', '하늘', '호수', '물'], ['눈', '구름', '우유', '소금'], ['노을', '귤', '호박', '당근']];
const DGZ = [{ n: '이끼 낀 회랑', fl: [11, 6], co: [16, 13], wr: 0, dec: [[11, 10], [14, 11]], mob: ['Skeleton', 'Spirit', 'Eye', 'Slime2', 'Mole'] },
  { n: '모래빛 신전', fl: [11, 0], co: [5, 13], wr: 5, dec: [[11, 4]], mob: ['Skull', 'SkeletonDemon', 'Spirit', 'Eye', 'NinjaDark'] },
  { n: '붉은 벽돌 지하궁', fl: [0, 6], co: [16, 13], wr: 5, dec: [], mob: ['Cyclope', 'SkeletonDemon', 'NinjaDark', 'Skull', 'Spirit'] }];
const dgZone = dp => DGZ[Math.floor((dp - 1) / 10) % 3];
// 퀴즈: [난이도, 질문, 정답, 오답…]
const DGQ = [
  [1, '무지개 색은 보통 몇 가지라고 할까요?', '7가지', '5가지', '6가지', '8가지'], [1, '윤년이 아닌 해, 1년은 며칠일까요?', '365일', '360일', '364일', '366일'],
  [1, '대한민국의 수도는?', '서울', '부산', '인천', '대전'], [1, '물이 어는 온도는 섭씨 몇 도?', '0도', '10도', '-10도', '4도'],
  [1, '거미의 다리는 몇 개?', '8개', '6개', '10개', '4개'], [1, '곤충의 다리는 몇 개?', '6개', '8개', '4개', '10개'],
  [1, '태양계에서 가장 큰 행성은?', '목성', '토성', '지구', '해왕성'], [1, '지구에서 가장 가까운 별은?', '태양', '북극성', '시리우스', '베가'],
  [1, '1시간은 몇 분?', '60분', '100분', '30분', '120분'], [1, '한글(훈민정음)을 만든 왕은?', '세종대왕', '태조', '정조', '광개토대왕'],
  [1, '세계에서 가장 넓은 바다는?', '태평양', '대서양', '인도양', '북극해'], [1, '7 × 8 = ?', '56', '54', '48', '63'],
  [1, '12 × 12 = ?', '144', '124', '132', '156'], [1, '식물이 햇빛으로 양분을 만드는 일은?', '광합성', '호흡', '증발', '발효'],
  [1, '누에가 뽑는 실로 만드는 천은?', '비단', '면', '양모', '나일론'], [1, '삼각형 세 각의 합은?', '180도', '90도', '270도', '360도'],
  [1, '독도는 어느 바다에 있을까요?', '동해', '서해', '남해', '지중해'], [1, '고래는 어떤 동물일까요?', '포유류', '어류', '양서류', '파충류'],
  [1, '박쥐는 어떤 동물일까요?', '포유류', '조류', '곤충', '파충류'], [1, '개구리는 어떤 동물일까요?', '양서류', '파충류', '어류', '포유류'],
  [1, '땅 위에서 가장 빠른 동물은?', '치타', '사자', '말', '타조'], [1, '북극곰이 사는 곳은?', '북극', '남극', '사막', '열대 우림'],
  [1, '물의 화학식은?', 'H₂O', 'CO₂', 'O₂', 'NaCl'], [1, '컴퓨터에서 계산을 맡는 「두뇌」 부품은?', 'CPU', '모니터', '키보드', '스피커'],
  [1, '자석에 잘 붙는 금속은?', '철', '구리', '알루미늄', '금'], [1, '정육면체의 면은 몇 개?', '6개', '4개', '8개', '12개'],
  [1, '일주일은 며칠?', '7일', '5일', '6일', '10일'], [1, '우리나라 돈의 단위는?', '원', '엔', '위안', '달러'],
  [1, '환장리 촌장의 이름은?', '김환장', '박환장', '이환장', '최환장'], [1, '이 게임에서 지도를 여는 키는?', 'M', 'K', 'T', 'I'],
  [1, '이 게임에서 건설 창을 여는 키는?', 'B', 'T', 'I', 'V'], [1, '원석을 구워 주괴로 만드는 곳은?', '화로', '우물', '밭', '마구간'],
  [1, '바다를 건너려면 무엇을 타야 할까요?', '배', '말', '수레', '썰매'], [1, '월드 보스가 나타나는 때는?', '밤', '아침', '비 올 때', '낚시할 때'],
  [2, '남한에서 가장 높은 산은?', '한라산', '지리산', '설악산', '북한산'], [2, '세계에서 가장 높은 산은?', '에베레스트', 'K2', '킬리만자로', '몽블랑'],
  [2, '세계에서 가장 넓은 나라는?', '러시아', '캐나다', '중국', '미국'], [2, '극지방을 빼고 세계에서 가장 넓은 사막은?', '사하라', '고비', '칼라하리', '아타카마'],
  [2, '빛의 삼원색은?', '빨강·초록·파랑', '빨강·노랑·파랑', '노랑·초록·보라', '하양·검정·회색'], [2, '피를 온몸으로 보내는 기관은?', '심장', '간', '폐', '위'],
  [2, '숨을 쉬어 산소를 받아들이는 기관은?', '폐', '심장', '간', '콩팥'], [2, '사람 몸속 장기 중 가장 큰 것은?', '간', '심장', '폐', '위'],
  [2, '2의 10제곱은?', '1024', '1000', '512', '2048'], [2, '원주율 π에 가장 가까운 값은?', '3.14', '2.71', '1.41', '1.73'],
  [2, '거북선으로 왜군을 물리친 장군은?', '이순신', '강감찬', '을지문덕', '김유신'], [2, '살수대첩에서 수나라를 물리친 장군은?', '을지문덕', '이순신', '강감찬', '권율'],
  [2, '귀주대첩에서 거란을 물리친 장군은?', '강감찬', '을지문덕', '이순신', '최영'], [2, '고려를 세운 사람은?', '왕건', '이성계', '궁예', '견훤'],
  [2, '조선을 세운 사람은?', '이성계', '왕건', '세종', '정도전'], [2, '3·1 운동이 일어난 해는?', '1919년', '1910년', '1945년', '1950년'],
  [2, '광복절은 언제일까요?', '8월 15일', '3월 1일', '10월 9일', '6월 6일'], [2, '한글날은 언제일까요?', '10월 9일', '8월 15일', '10월 3일', '5월 5일'],
  [2, '개천절은 언제일까요?', '10월 3일', '10월 9일', '3월 1일', '6월 25일'], [2, '태양계 행성은 모두 몇 개?', '8개', '9개', '7개', '10개'],
  [2, '「붉은 행성」이라 불리는 행성은?', '화성', '금성', '목성', '수성'], [2, '고리가 가장 뚜렷하게 보이는 행성은?', '토성', '목성', '천왕성', '화성'],
  [2, '태양에서 가장 가까운 행성은?', '수성', '금성', '화성', '지구'], [2, '전기가 잘 통하는 물질은?', '구리', '고무', '나무', '유리'],
  [2, '1기압에서 물이 끓는 온도는?', '섭씨 100도', '섭씨 90도', '섭씨 80도', '섭씨 120도'], [2, '소리가 가장 잘 전달되지 않는 곳은?', '진공(우주)', '물속', '쇠막대', '공기'],
  [2, '『어린 왕자』를 쓴 작가는?', '생텍쥐페리', '안데르센', '톨스토이', '셰익스피어'], [2, '셰익스피어가 쓴 작품은?', '햄릿', '레 미제라블', '돈키호테', '어린 왕자'],
  [2, '보통 피아노 건반은 몇 개?', '88개', '76개', '61개', '100개'], [2, '축구 경기에서 한 팀은 몇 명이 뛸까요?', '11명', '9명', '10명', '12명'],
  [2, '농구 경기에서 한 팀은 몇 명이 뛸까요?', '5명', '6명', '7명', '11명'], [2, '올림픽 오륜기의 고리는 몇 개?', '5개', '4개', '6개', '7개'],
  [2, '0과 1만으로 수를 나타내는 방법은?', '2진법', '10진법', '8진법', '16진법'], [2, '10을 2진수로 쓰면?', '1010', '1001', '1100', '0110'],
  [2, '1바이트는 몇 비트일까요?', '8비트', '4비트', '16비트', '10비트'], [2, '가장 작은 소수(素數)는?', '2', '1', '3', '0'],
  [2, '시계가 정확히 3시일 때 두 바늘 사이 각은?', '90도', '30도', '45도', '180도'], [2, '현상범이 숨어 들어갈 수 없는 곳은?', '건물과 동굴', '바다', '숲', '사막'],
  [2, '팔만대장경이 보관된 절은?', '해인사', '불국사', '송광사', '부석사'], [2, '석굴암이 있는 도시는?', '경주', '부여', '공주', '전주'],
  [3, '훈민정음을 반포한 해는?', '1446년', '1392년', '1592년', '1910년'], [3, '태양계에서 가장 뜨거운 행성은?', '금성', '수성', '화성', '목성'],
  [3, '정육면체의 모서리는 몇 개?', '12개', '6개', '8개', '10개'], [3, '원소 기호 Au는 무엇일까요?', '금', '은', '구리', '알루미늄'],
  [3, '원소 기호 Ag는 무엇일까요?', '은', '금', '수은', '아연'], [3, '원소 기호 Fe는 무엇일까요?', '철', '불소', '납', '주석'],
  [3, '주기율표 1번 원소는?', '수소', '헬륨', '산소', '탄소'], [3, '어른 몸의 뼈는 대략 몇 개?', '206개', '186개', '226개', '300개'],
  [3, '빛의 속도는 대략 얼마일까요?', '초속 30만 km', '초속 3만 km', '초속 300 km', '초속 300만 km'], [3, '지구에서 달까지 거리는 대략?', '38만 km', '3만 8천 km', '380만 km', '3800만 km'],
  [3, 'DNA 이중 나선 구조를 밝힌 사람들은?', '왓슨과 크릭', '뉴턴과 라이프니츠', '퀴리 부부', '다윈과 월리스'], [3, '만유인력의 법칙을 세운 사람은?', '뉴턴', '아인슈타인', '갈릴레이', '케플러'],
  [3, '상대성 이론을 세운 사람은?', '아인슈타인', '뉴턴', '보어', '호킹'], [3, '『종의 기원』을 쓴 사람은?', '다윈', '멘델', '파스퇴르', '뉴턴'],
  [3, '처음으로 남극점에 도착한 탐험가는?', '아문센', '스콧', '콜럼버스', '마젤란'], [3, '삼국 통일을 마무리한 신라의 왕은?', '문무왕', '진흥왕', '법흥왕', '선덕여왕'],
  [3, '조선 시대 최고 교육 기관은?', '성균관', '향교', '서당', '서원'], [3, '6·25 전쟁이 일어난 해는?', '1950년', '1945년', '1953년', '1948년'],
  [3, '2진수 1111을 10진수로 바꾸면?', '15', '16', '14', '11'], [3, '16진수 FF를 10진수로 바꾸면?', '255', '256', '160', '1515'],
  [3, '1, 1, 2, 3, 5, 8 다음 수는?', '13', '11', '12', '16'], [3, '1부터 10까지 모두 더하면?', '55', '45', '50', '100'],
  [3, '2, 3, 5, 7, 11 다음 소수는?', '13', '12', '15', '17'], [3, '정다면체는 모두 몇 종류?', '5가지', '4가지', '6가지', '8가지'],
  [3, '반지름이 r인 원의 넓이는?', 'πr²', '2πr', 'πr', 'r²'], [3, '정렬된 목록을 절반씩 나눠 찾는 방법은?', '이진 탐색', '선형 탐색', '너비 우선 탐색', '깊이 우선 탐색'],
  [3, '먼저 넣은 것이 먼저 나오는 자료 구조는?', '큐', '스택', '트리', '힙'], [3, '나중에 넣은 것이 먼저 나오는 자료 구조는?', '스택', '큐', '그래프', '해시'],
  [3, '세계에서 가장 큰 섬은?', '그린란드', '마다가스카르', '보르네오', '뉴기니'], [3, '화씨 212도는 섭씨 몇 도?', '100도', '90도', '112도', '212도'],
  [3, '공기 중 소리의 속도는 대략 초속 몇 m?', '340m', '34m', '3400m', '34000m'], [3, '지구 대기에서 가장 많은 기체는?', '질소', '산소', '이산화탄소', '아르곤'],
  [3, '식물 세포에만 있고 동물 세포에는 없는 것은?', '엽록체', '핵', '세포막', '미토콘드리아'], [3, 'ABO식 혈액형은 몇 가지?', '4가지', '3가지', '2가지', '8가지'],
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
const DGOX = [['태양은 스스로 빛을 내는 별이다.', 1], ['달은 스스로 빛을 낸다.', 0], ['물은 섭씨 100도에서 언다.', 0], ['고래는 아가미로 숨을 쉰다.', 0], ['박쥐는 포유류다.', 1], ['거미는 곤충이다.', 0],
  ['지구는 태양 둘레를 돈다.', 1], ['소리는 진공 속에서도 들린다.', 0], ['토마토는 식물학적으로 열매(과일)다.', 1], ['펭귄은 날 수 있는 새다.', 0], ['한라산은 제주도에 있다.', 1], ['한글은 세종대왕 때 만들어졌다.', 1],
  ['1킬로미터는 100미터다.', 0], ['삼각형의 세 각을 더하면 180도다.', 1], ['가장 작은 소수는 1이다.', 0], ['얼음은 물에 뜬다.', 1], ['식물은 광합성으로 산소를 만든다.', 1], ['금성은 태양에서 가장 가까운 행성이다.', 0],
  ['피는 심장이 온몸으로 보낸다.', 1], ['번개가 친 뒤에 천둥소리가 들리는 건 빛이 소리보다 빨라서다.', 1], ['독도는 서해에 있다.', 0], ['정사각형은 네 변의 길이가 모두 같다.', 1], ['개미는 다리가 8개다.', 0], ['자석의 같은 극끼리는 서로 끌어당긴다.', 0],
  ['1바이트는 8비트다.', 1], ['이진수 10은 십진수 2다.', 1], ['광복절은 10월 9일이다.', 0], ['사하라는 아프리카에 있는 사막이다.', 1], ['문어의 다리는 10개다.', 0], ['원의 둘레를 지름으로 나누면 약 3.14다.', 1],
  ['환장리 촌장의 이름은 김환장이다.', 1], ['이 게임에서 배를 타려면 V를 누른다.', 1], ['월드 보스는 낮에만 나타난다.', 0], ['원석은 화로에서 주괴로 만든다.', 1], ['현상범은 동굴에 숨을 수 있다.', 0], ['2의 5제곱은 32다.', 1]];
function dgMathQ(dp) { const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); let q, a;
  if (dp < 6) { const x = ri(12, 89), y = ri(11, 59); if (Math.random() < .5) { q = `${x} + ${y}`; a = x + y; } else { const m = Math.max(x, y), n = Math.min(x, y); q = `${m} − ${n}`; a = m - n; } }
  else if (dp < 12) { const x = ri(6, 19), y = ri(3, 12); if (Math.random() < .5) { q = `${x} × ${y}`; a = x * y; } else { const z = ri(10, 60); q = `${x} × ${y} − ${z}`; a = x * y - z; } }
  else { const x = ri(11, 25), y = ri(4, 15), z = ri(2, 9); const t = ri(0, 2); if (t === 0) { q = `${x} × ${y} + ${z * 7}`; a = x * y + z * 7; } else if (t === 1) { q = `${x}²`; a = x * x; } else { q = `(${x} + ${z}) × ${y}`; a = (x + z) * y; } }
  const opts = new Set([a]); while (opts.size < 4) { const d = pick([-10, -2, -1, 1, 2, 10, -9, 9, 11, -11]) * (Math.random() < .5 ? 1 : 2); if (a + d >= 0) opts.add(a + d); } return { q, a, opts: dgShuf([...opts]) }; }
function dgLtog(p, c) { const n = p.n, x = c % n, y = Math.floor(c / n); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = x + a, j = y + b; if (i < 0 || j < 0 || i >= n || j >= n) continue; p.on[j * n + i] ^= 1; } }
function dgLdraw(p) { p.orbs.forEach((o, i) => { if (!o) return; const k = p.on[i] ? 'dg_ob' : 'dg_o0'; o.key = k; o.d = OB[k]; }); }
const dgSet = (o, k) => { if (o) { o.key = k; o.d = OB[k]; } };

// ───── 들어가기 ─────
function dgEnter(dp, up) { const b = TOWN.find(o => o.key === 'dgate'); if (!b) return; if (isBty(MYID)) { toast('현상범은 유적에 숨을 수 없어요!'); sfx('cancel', .4); return; }
  closeDlg(); if (P.ride) toggleRide(); const prev = INTR && INTR.cave ? INTR : null; if (prev) clearCave();
  const fl = dgMake(b, dp); fl.hints = 3; fl.back = prev ? prev.back : doorOf(b); fl.key = 'dg'; fl.skey = 'dg,' + dp; fl.tb = ''; INTR = fl;
  P.x = (IOX + fl.dx + 1) * TS; P.y = (fl.H - 3) * TS + 4; P.dir = 1; cam.x = P.x - VWp / 2; cam.y = P.y - VHp / 2;
  sfx('move', .4, .6); later(.15, () => sfx('impact', .25, .5)); fx('smoke', P.x, P.y - 6, { scale: .8, add: false }); if (window.__NET) window.__NET.cave('', 0);
  window.__logA && window.__logA('cave', `고대 유적 지하 ${dp}층`); P.st.dgmax = Math.max(P.st.dgmax || 0, dp);
  banner0(`고대 유적 · 지하 ${dp}층`, `${fl.zone.n} · 방 ${fl.path.length}개 · 퍼즐 ${fl.puz.length}개${dp % 5 === 0 ? ' · ⚠ 수호자의 방' : ''}`);
  later(1.2, () => hint3('유적 안내: 방마다 장치가 있어요. 퍼즐을 풀면 봉인 수정이 깨지고 다음 방으로 가요 (F 조사 · 막히면 C로 힌트, 층마다 3번 무료)')); save(); }
function dgGateMenu() { const best = P.st.dgclr || 0, opts = [], face = IMG.f_Master;
  const cps = [1]; for (let f = 6; f <= best + 1; f += 5) cps.push(f);
  for (const f of cps.slice(-3)) opts.push([f === 1 ? '지하 1층부터 들어가기' : `지하 ${f}층 야영지에서 시작`, () => dgEnter(f)]);
  opts.push([`유적 조각 바꾸기 (가진 것 ${bag('relic')}개)`, dgShop]); opts.push(['닫기', closeDlg]);
  showDlg({ x: P.x, y: P.y, free: true }, '고대 유적 입구', face, `오래전 무너진 왕국의 지하 유적이에요. 층마다 석상의 질문과 고대 장치 퍼즐이 길을 막고 있어요.\n퍼즐을 풀면 봉인문이 열리고, 끝 방의 계단으로 더 깊이 내려가요. 5층마다 수호자가 지켜요.\n\n내 기록: ${best ? `지하 ${best}층까지 돌파` : '아직 돌파한 층이 없어요'} · 5층마다 야영지가 생겨서 거기서부터 시작할 수 있어요.`, opts); }
const DGSHOP = [['gem', 3, 5, '보석 3개'], ['mi', 2, 8, '미스릴 주괴 2개'], ['dcore', 2, 12, '재해의 핵 2개'], ['enh', 1, 15, '무기 강화 +1 (최대 +30)'], ['scale', 1, 20, '보스의 비늘 1개']];
function dgShop() { const have = bag('relic'), opts = DGSHOP.map(([k, n, c, t]) => [`${t} ← 조각 ${c}개`, () => { if (bag('relic') < c) { toast(`유적 조각이 모자라요 (${bag('relic')}/${c})`); sfx('cancel', .4); return; }
    if (k === 'enh' && P.enh >= 30) { toast('이미 +30이에요'); return; } bagTake('relic', c); if (k === 'enh') P.enh++; else bagAdd(k, n); sfx('bonus', .6); burst('spark', P.x, P.y - 14, 10, { up0: 40, up1: 110 });
    toast(`유적 조각 ${c}개 → ${t}`); window.__logA && window.__logA('craft', `유적 조각 ${c}개 → ${t}`); save(); dgShop(); }]);
  opts.push(['⚔ 고대 무기 보기', dgWShop]);   opts.push(['뒤로', dgGateMenu]); showDlg({ x: P.x, y: P.y, free: true }, '유적 조각 교환', IMG.f_Master, `유적 조각 ${have}개를 가지고 있어요. 무엇으로 바꿀까요?`, opts); }

// ───── 퍼즐 조작 ─────
function dgOpen(p) { if (p.done) return; p.done = true; const r = INTR; if (!r || !r.dg) return; if (p.ped) dgSet(p.ped, 'dg_ped1');
  for (const o of p.gates || []) { const i = r.objs.indexOf(o); if (i >= 0) r.objs.splice(i, 1); r.grid[o.ty * r.W + (o.tx - IOX)] = 0; fx('smoke', (o.tx + .5) * TS, (o.ty + .7) * TS, { scale: .9, add: false }); burst('rockg', (o.tx + .5) * TS, (o.ty + .8) * TS, 4, { up0: 40, up1: 90 }); }
  sfx('accept', .6); later(.25, () => sfx('impact', .4, .5)); shake(3); for (let i = 0; i < 4; i++) later(i * .12, () => fx('pillar', P.x + rnd(-24, 24), P.y - 16 + rnd(-10, 6), { add: false }));
  const gold = Math.round((30 + r.dp * 12) * goldM()); P.gold += gold; gainExp(60 + r.dp * 25); P.st.dgpz = (P.st.dgpz || 0) + 1; const rel = Math.random() < .35 ? 1 : 0; if (rel) bagAdd('relic', 1);
  num(P.x, P.y - 30, `봉인 해제! +${gold}G${rel ? ' · 유적 조각' : ''}`, '#ffe08a', true); toast(`철컥— 봉인문이 열렸어요! +${gold}G${rel ? ' · 유적 조각 1개' : ''}`); window.__logA && window.__logA('cave', `유적 ${r.dp}층 퍼즐 (${DGPN[p.t]})`); save(); }
const DGPN = { pairs: '짝 맞추기', quiz: '석상 퀴즈', ox: 'O/X 석판', math: '셈 제단', simon: '기억의 오브', lights: '불 켜기', plates: '발판', code: '색 암호', push: '상자 밀기', slay: '토벌' };
function dgWrong(p, f = .06) { sfx('cancel', .6); later(.1, () => sfx('hit2', .4, .6)); shake(2); hurtEnv(f + INTR.dp * .004); fx('rockspike', P.x, P.y - 4, { add: false }); }
function dgUse(it) { const p = it.p, r = INTR; if (!r || !r.dg) return;
  if (it.k === 'clue') { showDlg({ x: P.x, y: P.y, free: true }, '낡은 표지판', IMG.f_OldMan3, `먼지를 털어내니 글씨가 보여요.\n\n「봉인의 불꽃은 왼쪽부터 ${p.clue.join(', ')}의 빛으로 타오르리라.」`, [['기억해 둘게', closeDlg]]); sfx('voice2', .3, .7); return; }
  if (p.done) { toast('이미 풀린 장치예요'); return; }
  if (it.k === 'quiz' || it.k === 'ox' || it.k === 'math') { if (NOW < p.cd) { toast(`제단이 잠잠해요… ${Math.ceil(p.cd - NOW)}초 뒤 다시`); return; } (it.k === 'quiz' ? dgQuiz : it.k === 'ox' ? dgOX : dgMath)(p); return; }
  if (it.k === 'slay') { const left = p.sps.filter(s => !s.killed).length; toast(`봉인석: 이 방의 몬스터 ${left}마리를 더 쓰러뜨리면 문이 열려요`); return; }
  if (it.k === 'reset') { p.crates.forEach((o, i) => { const [x, y] = p.home[i]; dgMoveCrate(o, x, y, true); }); toast('상자가 처음 자리로 돌아갔어요'); sfx('magic', .3, .7); return; }
  if (it.k === 'crate') { const ccx = (it.o.tx + .5) * TS, ccy = (it.o.ty + .5) * TS, ddx = ccx - P.x, ddy = ccy - (P.y - 6), [d0, d1] = Math.abs(ddx) > Math.abs(ddy) ? [Math.sign(ddx), 0] : [0, Math.sign(ddy)], nx = it.o.cx + d0, ny = it.o.cy + d1, a = p.area;
    if (nx < a[0] || ny < a[1] || nx > a[2] || ny > a[3] || r.grid[ny * r.W + nx] || p.crates.some(o => o.cx === nx && o.cy === ny)) { toast('그쪽으로는 밀 수 없어요'); sfx('cancel', .3); return; }
    dgMoveCrate(it.o, nx, ny); sfx('impact', .3, .8); burst('rockg', ccx, ccy + 6, 3, { up0: 20, up1: 50 });
    const on = p.goals.filter(g => p.crates.some(o => o.cx === g.x && o.cy === g.y)); for (const g of p.goals) dgSet(g.o, on.includes(g) ? 'dg_pl1' : 'dg_pl0');
    if (on.length === p.goals.length) later(.3, () => dgOpen(p)); return; }
  if (it.k === 'simonst') { if (p.st === 'show') return; p.seq = Array.from({ length: p.len }, () => Math.floor(Math.random() * 4)); p.st = 'show'; p.idx = 0; dgSet(p.ped, 'dg_ped0'); toast(`오브가 빛나는 순서를 기억하세요! (${p.len}번)`);
    p.seq.forEach((c, i) => { later(.8 + i * .7, () => dgFlash(p.orbs[c], c)); }); later(.8 + p.len * .7 + .2, () => { if (p.done) return; p.st = 'input'; dgSet(p.ped, 'dg_ped1'); toast('이제 같은 순서로 오브를 만지세요 (F)'); sfx('magic', .3, 1.3); }); return; }
  if (it.k === 'simon') { if (p.st !== 'input') { toast(p.st === 'show' ? '오브가 빛나는 걸 끝까지 보세요' : '먼저 받침대(F)를 만져 오브를 깨우세요'); return; } dgFlash(it.o, it.oi);
    if (p.seq[p.idx] === it.oi) { p.idx++; if (p.idx >= p.seq.length) { p.st = 'done'; later(.4, () => dgOpen(p)); } } else { p.st = 'idle'; dgSet(p.ped, 'dg_ped0'); toast('틀렸어요! 받침대를 다시 만져 처음부터'); dgWrong(p, .06); } return; }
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
  const ans = v => () => { closeDlg(); if (v === q[1]) { p.got++; sfx('accept', .5); burst('spark', P.x, P.y - 16, 6, { up0: 40, up1: 90 }); if (p.got >= p.need) { toast('석판: 「진실을 아는 자여, 지나가라.」'); dgOpen(p); } else { toast(`맞았어요! (${p.got}/${p.need})`); later(.4, () => dgOX(p)); } }
    else { p.got = 0; p.cd = NOW + 4; toast(`틀렸어요! 「${q[0]}」 는 ${q[1] ? 'O (맞음)' : 'X (틀림)'}`); dgWrong(p, .1); } };
  const h = p.help > 0 && p.help--; showDlg({ x: P.x, y: P.y, free: true }, `O/X 석판 (${p.got + 1}/${p.need})`, face, q[0], [[`O  맞다${h && q[1] ? ' ✔' : ''}`, ans(1)], [`X  틀리다${h && !q[1] ? ' ✔' : ''}`, ans(0)]]); sfx('voice2', .4, .7); }
function dgMath(p) { const q = dgMathQ(INTR.dp), h = p.help > 0 && p.help--; if (h) q.opts = dgShuf([q.a, pick(q.opts.filter(v => v !== q.a))]); const lim = Math.max(9, 15 - INTR.dp * .15) * (h ? 2 : 1), t0 = NOW, face = IMG.f_Master;
  const opts = q.opts.map(v => [String(v), () => { closeDlg(); const slow = NOW - t0 > lim; if (v === q.a && !slow) { p.got++; sfx('accept', .5); if (p.got >= p.need) { toast('제단: 「셈이 빠르구나. 지나가라.」'); dgOpen(p); } else { toast(`정답! (${p.got}/${p.need})`); later(.4, () => dgMath(p)); } }
    else { p.got = 0; p.cd = NOW + 4; toast(slow ? `너무 느려요! ${Math.round(lim)}초 안에 답해야 해요 (정답 ${q.a})` : `틀렸어요! ${q.q} = ${q.a}`); dgWrong(p, .1); } }]);
  showDlg({ x: P.x, y: P.y, free: true }, `셈 제단 (${p.got + 1}/${p.need}) · ${Math.round(lim)}초 안에!`, face, `${q.q} = ?`, opts); sfx('voice2', .4, .9); }
// 힌트 (C 키): 층마다 3번 무료, 그 뒤로는 유적 조각 1개
function dgHint() { const r = INTR; if (!r || !r.dg) return; const ptx = Math.floor(P.x / TS) - IOX, pty = Math.floor(P.y / TS), p = r.puz.find(q => !q.done && ptx >= q.r.x && ptx < q.r.x + q.r.w && pty >= q.r.y && pty < q.r.y + q.r.h);
  if (!p) { toast('힌트를 볼 퍼즐이 없어요 (퍼즐 방 안에서 C)'); return; } if (r.hints <= 0) { if (bag('relic') < 1) { toast('무료 힌트를 다 썼어요 · 유적 조각 1개로 힌트를 볼 수 있어요'); sfx('cancel', .3); return; } bagTake('relic', 1); toast('유적 조각 1개를 써서 힌트를 봤어요'); } else r.hints--;
  sfx('magic', .4, 1.4); const mark = (o, t, c = '#9ff0b8') => { if (!o) return; num((o.tx + .5) * TS, o.ty * TS - 4, t, c, true); burst('spark', (o.tx + .5) * TS, o.ty * TS + 4, 6, { up0: 30, up1: 80 }); }; const say = t => showDlg({ x: P.x, y: P.y, free: true }, '💡 유적의 속삭임', IMG.f_OldMan3, t, [['고마워', closeDlg]]);
  if (p.t === 'quiz' || p.t === 'ox' || p.t === 'math') { p.help = (p.help || 0) + 1; say(p.t === 'quiz' ? '다음 질문에서 틀린 보기 두 개가 지워져요.' : p.t === 'ox' ? '다음 문제의 정답에 ✔ 표시가 붙어요.' : '다음 문제에서 틀린 보기 두 개가 지워지고, 시간도 넉넉해져요.'); }
  else if (p.t === 'simon') { if (p.st !== 'input' || !p.seq) { say('먼저 받침대를 만져 오브를 깨우세요. 빛나는 순서를 외운 뒤, 같은 순서로 오브를 만지면 돼요.'); return; } p.seq.forEach((c, i) => later(i * .6, () => mark(p.orbs[c], i + 1 + '번'))); say(`순서를 다시 보여 줄게요 (${p.idx}번째까지 맞췄어요). 숫자 순서대로 만지세요.`); }
  else if (p.t === 'lights') { const n = p.n, N = n * n; let sol = null; for (let m = 0; m < (1 << N) && !sol; m++) { const on = p.on.slice(); for (let c = 0; c < N; c++) if (m >> c & 1) { const x = c % n, y = Math.floor(c / n); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = x + a, j = y + b; if (i >= 0 && j >= 0 && i < n && j < n) on[j * n + i] ^= 1; } } if (on.every(v => v)) sol = m; }
    if (sol != null) { const cs = []; for (let c = 0; c < N; c++) if (sol >> c & 1) cs.push(c); cs.forEach((c, i) => later(i * .25, () => mark(p.orbs[c], '여기'))); say(`표시된 오브 ${cs.length}개를 한 번씩 만지면 모두 켜져요. 순서는 상관없어요.`); } }
  else if (p.t === 'plates') { p.T += 5; for (const q of p.pl) if (!q.on) num((IOX + q.x + .5) * TS, q.y * TS, '밟기', '#ffe08a', true); say(`안 눌린 발판을 표시했어요. 제한 시간도 5초 늘었어요 (${Math.round(p.T)}초).`); }
  else if (p.t === 'code') { const i = p.cur.findIndex((c, j) => c !== p.ans[j]); if (i >= 0) { mark(p.orbs[i], DGC[p.ans[i]], DGCC[p.ans[i]]); say(`${i + 1}번째 불꽃은 「${DGC[p.ans[i]]}」이에요. 단어와 색: 용암·딸기=빨강, 바다·하늘=파랑, 눈·구름=하양, 노을·귤=주황.`); } }
  else if (p.t === 'pairs') { const k = p.open.findIndex((v, i) => !v && !p.sel.includes(i)); if (k >= 0) { const j = p.col.findIndex((c, i) => i !== k && !p.open[i] && c === p.col[k]); for (const q of [k, j]) if (q >= 0) { dgSet(p.orbs[q], DGO[p.col[q]]); mark(p.orbs[q], '짝'); } later(1.6, () => { for (const q of [k, j]) if (q >= 0 && !p.open[q] && !p.sel.includes(q)) dgSet(p.orbs[q], 'dg_o0'); }); say('짝 하나를 잠깐 보여 줄게요.'); } }
  else if (p.t === 'push') { const st = p.crates.map(o => [o.cx, o.cy]), goals = p.goals.map(g => g.x + ',' + g.y), A = p.area, key = c => c.map(a => a.join(',')).sort().join('|'), okc = (x, y, c) => x >= A[0] && y >= A[1] && x <= A[2] && y <= A[3] && !r.grid[y * r.W + x] || c.some(a => a[0] === x && a[1] === y) && false;
    const free2 = (x, y, c) => x >= A[0] && y >= A[1] && x <= A[2] && y <= A[3] && !c.some(a => a[0] === x && a[1] === y) && (!r.grid[y * r.W + x] || p.crates.some(o => o.cx === x && o.cy === y));
    const q = [[st, null]], seen = new Set([key(st)]); let found = null; for (let qi = 0; qi < q.length && qi < 20000 && !found; qi++) { const [c, first] = q[qi]; if (c.every(a => goals.includes(a.join(',')))) { found = first; break; }
      c.forEach(([x, y], i) => { for (const [d0, d1] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!free2(x + d0, y + d1, c) || !free2(x - d0, y - d1, c)) continue; const nc = c.map(a => a.slice()); nc[i] = [x + d0, y + d1]; const k2 = key(nc); if (seen.has(k2)) continue; seen.add(k2); q.push([nc, first || [i, d0, d1]]); } }); }
    if (found) { const [i, d0, d1] = found; mark(p.crates[i], ['→', '←', '↓', '↑'][[[1, 0], [-1, 0], [0, 1], [0, -1]].findIndex(([a, b]) => a === d0 && b === d1)]); say('표시된 상자를 화살표 방향으로 밀어 보세요. 막히면 위쪽 받침대로 처음 자리로 돌릴 수 있어요.'); }
    else say('상자가 막힌 것 같아요. 위쪽 받침대(F)로 처음 자리로 돌린 뒤 다시 해 보세요.'); }
  else if (p.t === 'slay') { for (const sp of p.sps) if (!sp.killed && sp.mob && !sp.mob.dead) num(sp.mob.x, sp.mob.y - 30, '여기!', '#ff7a6a', true); say(`남은 몬스터 ${p.sps.filter(x => !x.killed).length}마리를 표시했어요.`); } }
function dgFlash(o, c) { if (!o) return; dgSet(o, DGO[c]); sfx('magic', .35, [.8, 1, 1.2, 1.45][c]); burst('spark', (o.tx + .5) * TS, o.ty * TS + 4, 4, { up0: 30, up1: 70 }); later(.45, () => { if (o.key !== 'dg_o0') dgSet(o, 'dg_o0'); }); }
function dgQuiz(p) { const q = dgPickQ(INTR.dp), h = p.help > 0 && p.help--, ans = dgShuf(h ? [q[2], pick(q.slice(3))] : q.slice(2)), face = IMG.f_SkeletonDemon || IMG.f_Skeleton;
  const opts = ans.map(a => [a, () => { closeDlg(); if (a === q[2]) { p.got++; sfx('accept', .5); burst('spark', P.x, P.y - 16, 8, { up0: 40, up1: 100 });
      if (p.got >= p.need) { toast('석상: 「…지혜로운 자여, 지나가라.」'); dgOpen(p); } else { toast(`정답! 석상이 한 번 더 물어요 (${p.got}/${p.need})`); later(.5, () => dgQuiz(p)); } }
    else { p.got = 0; p.cd = NOW + 4; toast(`땡! 정답은 「${q[2]}」 · 석상이 화가 났어요`); dgWrong(p, .12); } }]);
  showDlg({ x: P.x, y: P.y, free: true }, `수호 석상의 질문${p.need > 1 ? ` (${p.got + 1}/${p.need})` : ''}`, face, q[1], opts); sfx('voice2', .4, .6); }
// 매 프레임: 발판·가시
function dgUpd() { const r = INTR; if (!r || !r.dg) return; const ptx = Math.floor(P.x / TS) - IOX, pty = Math.floor((P.y - 2) / TS);
  if (r.arena && !r.bossDead) { const a = r.arena, inA = ptx > a.x && ptx < a.x + a.w - 1 && pty > a.y && pty < a.y + a.h - 1, s = r.boss, dead = s.mob ? s.mob.dead : s.respawn > NOW;
    if (inA && !r.locked && !dead) { r.locked = true; for (const o of r.arenaGates) { if (!r.objs.includes(o)) r.objs.push(o); r.grid[o.ty * r.W + (o.tx - IOX)] = 1; fx('smoke', (o.tx + .5) * TS, (o.ty + .7) * TS, { scale: .8, add: false }); }
      banner0('⚠ 수호자의 방', `${MT.Boss.n}이(가) 깨어났다! 쓰러뜨려야 문과 계단이 열려요`); sfx('alert', .6); later(.2, () => sfx('impact', .5, .4)); shake(6); }
    if (dead && (r.locked || s.mob)) { r.bossDead = true; for (const o of r.arenaGates) { const i = r.objs.indexOf(o); if (i >= 0) r.objs.splice(i, 1); r.grid[o.ty * r.W + (o.tx - IOX)] = 0; fx('smoke', (o.tx + .5) * TS, (o.ty + .7) * TS, { scale: .9, add: false }); }
      const [hx, hy] = r.holeAt, o = mkObj('dgate', IOX + hx, hy, { hole: 1 }); o.forced = false; r.objs.push(o); r.hole = o; for (let y = hy + 1; y < hy + 3; y++) for (let x = hx; x < hx + 3; x++) r.grid[y * r.W + x] = 1;
      shake(8); sfx('boom', .6, .6); later(.4, () => sfx('levelup', .6)); for (let i = 0; i < 8; i++) later(i * .1, () => fx('pillar', (IOX + hx + 1.5) * TS + rnd(-30, 30), (hy + 2) * TS + rnd(-16, 16), { add: false })); fx('explosion', (IOX + hx + 1.5) * TS, (hy + 2) * TS, { add: false });
      banner0('수호자를 쓰러뜨렸다!', '봉인이 풀리고 아래로 내려가는 계단이 드러났어요'); } }
  for (const p of r.puz) { if (p.t !== 'slay' || p.done) continue; let nk = 0; for (const s of p.sps) { if (!s.killed && s.mob && s.mob.dead) { s.killed = true; nk++; } if (s.killed) s.respawn = 9e9; }
    if (nk) { const left = p.sps.filter(s => !s.killed).length; num(P.x, P.y - 34, left ? `남은 적 ${left}` : '토벌 완료!', '#ffe08a'); if (!left) { dgSet(p.ped, 'dg_ped1'); later(.5, () => dgOpen(p)); } }
    if (!p.told && p.sps.some(s => s.mob && !s.mob.dead)) { p.told = true; toast(`봉인된 방! 몬스터 ${p.sps.length}마리를 모두 쓰러뜨려야 문이 열려요`); sfx('alert', .4); } }
  for (const p of r.plates) { if (p.done) continue; let changed = false;
    for (const q of p.pl) if (!q.on && q.x === ptx && q.y === pty && !P.dead) { q.on = 1; dgSet(q.o, 'dg_pl1'); sfx('impact', .3, 1.4); changed = true; if (!p.t0) { p.t0 = NOW; p.last = -1; toast(`발판이 눌렸어요! ${Math.round(p.T)}초 안에 발판 ${p.pl.length}개를 모두 밟으세요`); } }
    if (p.t0) { const left = Math.ceil(p.T - (NOW - p.t0)); if (left !== p.last && left >= 0) { p.last = left; num(P.x, P.y - 34, `⏱ ${left}`, left <= 3 ? '#ff7a6a' : '#ffe08a'); if (left <= 3) sfx('move', .2, 1.6); }
      if (p.pl.every(q => q.on)) { p.t0 = 0; dgOpen(p); } else if (NOW - p.t0 > p.T) { p.t0 = 0; for (const q of p.pl) { q.on = 0; dgSet(q.o, 'dg_pl0'); } toast('시간 초과! 발판이 다시 올라왔어요'); sfx('cancel', .5); } }
    if (changed && p.pl.every(q => q.on)) { p.t0 = 0; dgOpen(p); } }
  for (const s of r.spikes) { const up = ((NOW + s.ph) % 3) < 1.3; if (up !== s.up) { s.up = up; dgSet(s.o, up ? 'dg_sp1' : 'dg_sp0'); if (up && Math.hypot((IOX + s.x + .5) * TS - P.x, (s.y + .5) * TS - P.y) < 120) sfx('slash', .15, 1.6); }
    if (up && s.x === ptx && s.y === pty && !P.dead && NOW > (r.spT || 0)) { r.spT = NOW + .9; hurtEnv(.07 + r.dp * .003); num(P.x, P.y - 24, '가시!', '#ff7a6a'); } } }
// ───── 기존 흐름에 끼우기 ─────
{ const _eb = enterBuilding; enterBuilding = function (b) { if (b && bk(b) === 'dgate') { dgGateMenu(); return; } return _eb(b); };
  const _ec = enterCave; enterCave = function (b, dp, up) { if (b && bk(b) === 'dgate') { dgEnter(dp || 1, up); return; } return _ec(b, dp, up); };
  const _cd = caveDown; caveDown = function () { const r = INTR; if (r && r.dg) { if (r.boss && !r.bossDead) { toast('수호자가 계단을 막고 있어요! 먼저 쓰러뜨리세요'); sfx('cancel', .4); return; }
      if (r.dp > (P.st.dgclr || 0)) { P.st.dgclr = r.dp; const n = 2 + Math.floor(r.dp / 5), g0 = Math.round((150 + r.dp * 60) * goldM()); bagAdd('relic', n); P.gold += g0; gainExp(200 + r.dp * 80);
        const bw = DGBOSSW[r.dp]; if (bw) { bagAdd(bw, 1); later(4.5, () => { banner0(`전설의 무기: ${IT[bw].n}`, `지하 ${r.dp}층 수호자를 처음 쓰러뜨린 보상이에요`); sfx('bonus', .6); }); window.__logA && window.__logA('cave', `유적 ${r.dp}층 보상 무기 ${IT[bw].n}`); }
        const dp0 = r.dp; later(2.2, () => { banner0(`지하 ${dp0}층 첫 돌파!`, `유적 조각 ${n}개 · ${g0}G${dp0 % 5 === 0 ? ` · 지하 ${dp0 + 1}층 야영지가 열렸어요` : ''}`); sfx('levelup', .6); }); toast(`지하 ${r.dp}층 첫 돌파! 유적 조각 ${n}개 · ${g0}G`); window.__logA && window.__logA('cave', `고대 유적 지하 ${r.dp}층 첫 돌파`); }
      sfx('impact', .4, .5); shake(2); dgEnter(r.dp + 1); return; } return _cd(); };
  const _cu = caveUp; caveUp = function () { if (INTR && INTR.dg) { exitBuilding(); return; } return _cu(); };
  const _uc = updCave; updCave = function () { _uc(); if (INTR && INTR.dg) dgUpd(); };
  const _ni = nearestInteract; nearestInteract = function () { const n = _ni(); if (!INTR || !INTR.dg || (n && (n.exit || n.hole || n.chest || n.gd || n.player))) return n; let best = null, bd = 21;
    for (const it of INTR.dgi) { const d = Math.hypot(it.ix - P.x, it.iy - P.y); if (d < bd) { bd = d; best = it; } } if (!best) return n;
    const p = best.p, K = best.k; best.pr = K === 'clue' ? 'F  표지판 읽기 (불꽃의 순서)' : p.done ? '이미 풀린 장치' : K === 'quiz' ? `F  수호 석상의 질문 (연속 ${p.need}문제)` : K === 'ox' ? `F  O/X 석판 (연속 ${p.need}문제)` : K === 'math' ? `F  셈 제단 (연속 ${p.need}문제 · 시간 제한)` :
      K === 'simonst' ? 'F  받침대 만지기 (오브가 빛나는 순서 기억하기)' : K === 'simon' ? 'F  오브 만지기 (순서대로)' : K === 'lights' ? 'F  오브 만지기 (자기와 위아래양옆이 바뀌어요 · 모두 켜기)' : K === 'code' ? 'F  불꽃 색 바꾸기 (표지판의 단서대로)' :
      K === 'crate' ? 'F  상자 밀기 (발판 위에 모두 올리기)' : K === 'reset' ? 'F  상자를 처음 자리로' : K === 'slay' ? 'F  봉인석 살펴보기' : K === 'pairs' ? 'F  오브 뒤집기 (같은 색 짝 맞추기)' : ''; if (!p.done && K !== 'clue') best.pr += `   ·   C  힌트 (${INTR.hints > 0 ? INTR.hints + '번 남음' : '유적 조각 1개'})`; return { dgo: best }; };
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
  c_rapier2: { n: '은빛 레이피어', ic: 'w/RapierSilver', wp: 'RapierSilver', pow: 1.75, crit: .14, d: '가볍게 찌르는 은빛 칼 · 치명타 +14%' },
  c_lance3: { n: '기사단 창', ic: 'w/LanceKnight', wp: 'LanceKnight', pow: 1.9, d: '길고 단단한 기사의 창' },
  c_club2: { n: '가시 철퇴', ic: 'w/ClubSpike', wp: 'ClubSpike', pow: 1.7, hfx: 'claw', d: '가시가 박힌 붉은 철퇴' },
  c_axe2: { n: '용광 도끼', ic: 'w/AxeSun', wp: 'AxeSun', pow: 2.1, hfx: 'flam', d: '태양석을 녹여 벼린 도끼 · 불꽃이 튀어요' },
  c_r1: { n: '비취 고대검', ic: 'w/SwordJade', wp: 'SwordJade', pow: 2.4, hfx: 'mspark', relic: 1, d: '고대 유적 무기 · 비취로 깎은 왕국의 검' },
  c_r2: { n: '모래왕의 사이', ic: 'w/SaiSand', wp: 'SaiSand', pow: 2.3, crit: .22, relic: 1, d: '고대 유적 무기 · 치명타 +22%' },
  c_r3: { n: '수호자의 창', ic: 'w/LanceBronze', wp: 'LanceBronze', pow: 2.6, slow: 1, relic: 1, d: '고대 유적 무기 · 맞은 적이 느려져요' },
  c_r4: { n: '봉인의 지팡이', ic: 'w/WandSeal', wp: 'WandSeal', pow: 2.5, hfx: 'spirit', relic: 1, d: '고대 유적 무기 · 푸른 혼이 터져요' },
  c_r5: { n: '망령의 채찍', ic: 'w/WhipGhost', wp: 'WhipGhost', pow: 2.7, crit: .1, hfx: 'spirit2', relic: 1, d: '고대 유적 무기 · 치명타 +10%' },
  c_r6: { n: '심연의 카타나', ic: 'w/KatanaAbyss', wp: 'KatanaAbyss', pow: 2.9, crit: .15, hfx: 'spirit2', relic: 1, d: '고대 유적 무기 · 지하 10층 수호자의 칼 · 치명타 +15%' },
  c_r7: { n: '거신의 망치', ic: 'w/HammerTitan', wp: 'HammerTitan', pow: 3.2, hfx: 'rockspike', relic: 1, d: '고대 유적 무기 · 땅이 솟아올라요' },
  c_r8: { n: '태양의 대검', ic: 'w/BigSwordSun', wp: 'BigSwordSun', pow: 3.5, crit: .1, hfx: 'explosion', relic: 1, d: '고대 유적 무기 · 지하 20층의 전설 · 폭발해요' },
  c_r9: { n: '고대 왕의 검', ic: 'w/SwordKing', wp: 'SwordKing', pow: 3.9, crit: .12, hfx: 'pillar', relic: 1, d: '고대 유적 무기 · 지하 30층을 처음 돌파한 자만 얻어요 · 가장 강한 검' } });
const DGWPN = ['c_rapier2', 'c_lance3', 'c_club2', 'c_axe2', 'c_r1', 'c_r2', 'c_r3', 'c_r4', 'c_r5', 'c_r6', 'c_r7', 'c_r8', 'c_r9'];
for (const k of DGWPN) { const w = IT[k].wp; IMGS['w_' + w] = 'i/w_' + w; WNAMES.add(w); IMGS['ic_' + k] = IT[k].ic; Object.assign(IT[k], { life: 720 * MIN, rot: 1440 * MIN, deg: 1 }); GET[k] = IT[k].relic ? '고대 유적에서만 얻어요 (유적 조각 교환 · 수호자 첫 처치 · 황금 상자)' : '대장간(화로·모루)에서 만들기'; }
for (const w of ['SwordFire', 'SwordIce', 'KatanaThunder', 'NinjakuShadow', 'BigSwordMithril']) WNAMES.add(w);
RECIPES.push(['c_rapier2', { ag: 5, fe: 2 }, 1], ['c_lance3', { fe: 6, ag: 1, w: 3 }, 1], ['c_club2', { fe: 5, s: 6 }, 1], ['c_axe2', { fe: 5, au: 2, sunst: 3 }, 1]);
const DGWSHOP = [['c_r1', 40], ['c_r2', 45], ['c_r3', 55], ['c_r4', 60], ['c_r5', 70], ['c_r6', 90], ['c_r7', 110], ['c_r8', 150]];
const DGBOSSW = { 5: 'c_r1', 10: 'c_r6', 15: 'c_r7', 20: 'c_r8', 25: 'c_r5', 30: 'c_r9' };
function dgWShop() { const opts = DGWSHOP.map(([k, c]) => [`${IT[k].n} (공격 ×${IT[k].pow}) ← 조각 ${c}개`, () => { if (bag('relic') < c) { toast(`유적 조각이 모자라요 (${bag('relic')}/${c})`); sfx('cancel', .4); return; }
    bagTake('relic', c); bagAdd(k, 1); sfx('levelup', .5); burst('spark', P.x, P.y - 14, 14, { up0: 50, up1: 130 }); toast(`고대 무기 「${IT[k].n}」을(를) 얻었어요!`); window.__logA && window.__logA('craft', `유적 조각 ${c}개 → ${IT[k].n}`); save(); dgWShop(); }]);
  opts.push(['뒤로', dgShop]); showDlg({ x: P.x, y: P.y, free: true }, '고대 무기 교환', IMG.f_Master, `유적 조각 ${bag('relic')}개 · 고대 무기는 유적에서만 얻을 수 있어요.\n「고대 왕의 검」은 지하 30층을 처음 돌파해야만 얻어요.`, opts); }
{ const _oc = openChest; openChest = function (c) { _oc(c); if (INTR && INTR.dg && c.tier >= 1 && Math.random() < (c.tier === 2 ? .08 : .03)) { const k = pick(['c_r1', 'c_r2', 'c_r3', 'c_r4', 'c_r5']); dropLocal(k, 1, c.x, c.y + 2); banner0('고대 무기 발견!', `상자 안에 「${IT[k].n}」이(가) 들어 있었어요`); sfx('levelup', .5); } }; }
// 마을 상점(박씨)에서도 아주 비싸게 무기 몇 가지
SHOPW.push(['c_club2', 1, 38000], ['c_rapier2', 1, 40000], ['c_lance3', 1, 45000], ['c_axe2', 1, 70000], ['c_fire', 1, 90000], ['c_ice', 1, 90000], ['c_thunder', 1, 150000], ['c_shadow', 1, 160000], ['c_mithril', 1, 220000], ['c_r1', 1, 500000], ['c_r2', 1, 600000]);
GET.c_r1 = GET.c_r2 = '고대 유적 (유적 조각 교환 · 수호자 첫 처치 · 황금 상자) · 환장리 상점에서 아주 비싸게';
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
    const t = { id: 'xtree' + k, n: '크리스마스 트리', ch: '', x: (p[0] + .5) * TS, y: (p[1] + 1) * TS, dir: 0, act: 'xtree', ok: true }; XTREES.push(t); } }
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
const LMN = { canyon: '바위 협곡', mesa: '돌기둥 고원', circle: '고대 돌 제단', ruins: '버려진 마을 터', grove: '거목 쉼터', tower: '버려진 망루', meadow: '들꽃 언덕' };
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
  const e = 40 + Math.round(Math.hypot(s.x - VX, s.y - VY) / 4); gainExp(e); toast(`새 장소 발견! 「${LMN[s.t]}」 · 경험치 +${e}`); }, 800);
window.__dbgLM = () => ({ siteCell, siteAt, VX, VY, TS, openBM, bagAdd, useItem3, eqD, mer: () => MERN });

// ───── 암상인 전용 무기 · 물약 ─────
Object.assign(IT, {
  c_bm1: { n: '독사의 삼지창', ic: 'w/ForkVenom', wp: 'ForkVenom', pow: 2.7, psn: 1, hfx: 'claw', bm: 1, d: '암시장 전용 · 찌르면 독이 퍼져 3초 동안 피해' },
  c_bm2: { n: '피의 해골 몽둥이', ic: 'w/BoneBlood', wp: 'BoneBlood', pow: 2.8, ls: .06, hfx: 'spirit2', bm: 1, d: '암시장 전용 · 때린 피해의 6%만큼 체력 회복' },
  c_bm3: { n: '금지된 마도서', ic: 'w/BookAbyss', wp: 'BookAbyss', pow: 3.0, chain: .45, hfx: 'spirit', bm: 1, d: '암시장 전용 · 옆에 있는 적에게 번개가 튀어요 (45%)' },
  c_bm4: { n: '자정의 검', ic: 'w/SwordMidnight', wp: 'SwordMidnight', pow: 3.1, crit: .18, hfx: 'spirit2', bm: 1, d: '암시장 전용 · 치명타 +18%' },
  c_bm5: { n: '폭풍의 창', ic: 'w/LanceStorm', wp: 'LanceStorm', pow: 3.2, chain: .35, slow: 1, hfx: 'thunder', bm: 1, d: '암시장 전용 · 번개가 튀고 맞은 적이 느려져요' },
  c_bm6: { n: '황금 탐욕 망치', ic: 'w/HammerGold', wp: 'HammerGold', pow: 3.4, ls: .03, hfx: 'explosion', bm: 1, d: '암시장 전용 · 폭발하는 한 방 · 피해의 3% 회복' },
  p_iron: { n: '강철 물약', ic: 'i/PotIron', use: '마시기', d: '3분 동안 받는 피해 -30% · 암시장 전용' },
  p_vamp: { n: '흡혈 물약', ic: 'i/PotVamp', use: '마시기', d: '3분 동안 때린 피해의 8% 회복 · 암시장 전용' },
  p_hawk: { n: '매의 눈 물약', ic: 'i/PotHawk', use: '마시기', d: '3분 동안 치명타 +15% · 암시장 전용' },
  p_wise: { n: '지혜의 물약', ic: 'i/PotWise', use: '마시기', d: '10분 동안 경험치 +50% · 암시장 전용' },
  p_regen: { n: '재생 물약', ic: 'i/PotRegen', use: '마시기', d: '2분 동안 매초 체력 2% 회복 · 암시장 전용' },
  p_giant: { n: '거인의 물약', ic: 'i/PotGiant', use: '마시기', d: '체력·마력 모두 회복 + 5초 무적 · 암시장 전용' } });
const BMWPN = ['c_bm1', 'c_bm2', 'c_bm3', 'c_bm4', 'c_bm5', 'c_bm6'], BMPOT = { p_iron: 180, p_vamp: 180, p_hawk: 180, p_wise: 600, p_regen: 120, p_giant: 0 };
for (const k of BMWPN) { const w = IT[k].wp; IMGS['w_' + w] = 'i/w_' + w; WNAMES.add(w); IMGS['ic_' + k] = IT[k].ic; Object.assign(IT[k], { life: 720 * MIN, rot: 1440 * MIN, deg: 1 }); GET[k] = '암상인에게서만 살 수 있어요'; USE[k] = '무기 (장착)'; }
for (const k in BMPOT) { IMGS['ic_' + k] = IT[k].ic; GET[k] = '암상인에게서만 살 수 있어요'; USE[k] = '마시기'; }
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
    const x = document.createElement('button'); x.type = 'button'; x.className = 'wx cx'; x.textContent = '✕'; x.setAttribute('aria-label', '채팅 기록 닫기'); C.prepend(x);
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
      if (c === 'place') { if (placing) interact(); return; } if (c === 'cancel') { if (placing) { placing = null; toast('건설 취소'); } return; }
      mpress(c); b.classList.add('dn'); if (hold) { clearInterval(rep); rep = setInterval(() => mpress('j'), 260); } });
    const up = () => { b.classList.remove('dn'); clearInterval(rep); rep = null; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); b.addEventListener('contextmenu', e => e.preventDefault()); });
  // 채팅은 키보드가 떠야 하니 click 으로
  $('mchat').addEventListener('click', e => { e.preventDefault(); if (!started || chatting) return; window.__chatOpen && window.__chatOpen(); const L1 = $('log'); L1.scrollTop = L1.scrollHeight; mkey('Enter', 'Enter'); });
  // 메뉴 시트
  $('mmenu').querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); $('mmenu').classList.add('hidden'); if (b.dataset.m !== 'close') mpress(b.dataset.m); }));
  // 아래 스킬바도 터치로
  $('bar').addEventListener('pointerdown', e => { const s = e.target.closest('.sk'); if (!s) return; e.preventDefault(); const k = s.dataset.k; if (k === 'php') mpress('1'); else if (k === 'pmp') mpress('2'); else if (k === 'atk') mpress('j'); else if (k) mpress(k); });
  // 창마다 닫기 버튼
  for (const id of WINS) { const w = $(id); if (!w || w.querySelector('.wx')) continue; const x = document.createElement('button'); x.type = 'button'; x.className = 'wx'; x.textContent = '✕'; x.setAttribute('aria-label', '닫기');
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
  tr_spike: { n: '가시 함정', w: 2, h: 2, r: 13, cd: 2.2, pd: .11, md: .16, d: '밟으면 바닥에서 가시가 솟아요 (2초마다)' },
  tr_mine: { n: '지뢰', w: 2, h: 2, r: 12, cd: 25, pd: .32, md: .45, aoe: 38, fuse: .45, d: '흙 더미를 밟으면 0.5초 뒤 쾅! 주변을 한꺼번에 날려요 · 25초 뒤 다시 장전' },
  tr_fire: { n: '화염 함정', w: 2, h: 2, r: 15, cd: 3.2, pd: .045, md: .07, tick: 5, d: '구멍에서 불길이 치솟아 1초 동안 계속 태워요' },
  tr_ice: { n: '얼음 가시', w: 2, h: 2, r: 13, cd: 3, pd: .08, md: .12, slow: 2.5, d: '얼음 가시가 솟아 2.5초 동안 크게 느려져요' },
  tr_bolt: { n: '번개 기둥', sx: 4, sy: 2, r: 30, cd: 4.2, pd: .16, md: .22, d: '가까이 오면 하늘에서 벼락이 내리꽂혀요' },
  tr_arrow: { n: '솟는 창', w: 2, h: 2, r: 13, cd: 2, pd: .12, md: .18, d: '땅에서 창이 한꺼번에 솟구쳐요' },
  tr_sand: { n: '유사(모래 늪)', sand: 1, w: 2, h: 2, r: 15, cd: .5, pd: .015, md: .02, slow: .8, d: '빠지면 아주 느려지고 조금씩 빨려 들어가요' },
  tr_belt: { n: '컨베이어 벨트', img: 'tr_beltimg', r: 9, cont: 1, d: '올라선 것을 오른쪽으로 쭉 밀어내요 · 다른 함정 쪽으로 보내는 데 딱' },
  tr_blade: { n: '솟는 톱날', w: 2, h: 2, r: 14, cd: 1.2, pd: .08, md: .12, d: '땅속에서 톱날이 솟아 베고 튕겨내요' },
  tr_cannon: { n: '굴러오는 바위', r: 150, cd: 3.5, pd: .2, md: .3, shoot: 'cannon', d: '다가오는 적에게 커다란 바위를 굴려 보내요' },
  tr_shuri: { n: '수리검 발사대', sx: 4, sy: 3, r: 70, cd: 2.2, pd: .06, md: .1, shoot: 'cross', d: '누가 다가오면 사방으로 수리검을 날려요' },
  tr_geyser: { n: '간헐천', sx: 0, sy: 2, r: 10, cd: 2.5, pd: .05, md: .08, d: '밟으면 물기둥이 솟아 멀리 튕겨 내요' },
  tr_thorn: { n: '덩굴 손', w: 2, h: 2, r: 13, cd: 3, pd: .035, md: .06, d: '땅에서 덩굴 손이 튀어나와 1초 붙잡고 독으로 계속 아파요' },
  tr_smoke: { n: '저주받은 책', w: 2, h: 2, r: 14, cd: 6, pd: 0, md: 0, d: '다가가면 책이 펼쳐지며 먹물을 뿜어 4초 동안 앞이 안 보여요 · 몬스터는 길을 잃어요' },
  tr_pit: { n: '무너지는 바닥', w: 2, h: 2, r: 12, cd: 3, pd: .14, md: .2, d: '밟으면 바닥이 꺼져 다치고 1초 넘게 기어 나와야 해요' },
  tr_plate: { n: '압력 발판', sx: 0, sy: 1, ux: 1, uy: 1, r: 8, cd: 1.5, pd: 0, md: 0, d: '밟으면 근처(5칸) 함정이 한꺼번에 발동해요 · 연쇄 함정용' },
  tr_bear: { n: '곰덫', w: 2, h: 2, r: 11, cd: 6, pd: .1, md: .16, root: 2, d: '밟으면 철컥! 2초 동안 꼼짝 못 해요' },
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
{ const _cp = canPlace; canPlace = function (k, tx, ty) { if (TRAPK[k] && !P.tribe) return '함정은 부족(첫 건물)을 만든 뒤에 깔 수 있어요'; if (TRAPK[k] && P.builds.filter(b => TRAPK[b.k]).length >= TRAP_MAX) return `함정은 ${TRAP_MAX}개까지 깔 수 있어요`; return _cp(k, tx, ty); }; }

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
  else if (k === 'tr_bear') { sfx('impact2', .5, 1.6); shake(1.5); if (hitsMe && inR(P.x, P.y, T.r + 2)) { trapHurtMe(t, T); P.moveLock = NOW + T.root; trapHold('곰덫에 걸렸어요! 연타해서 빠져나와요'); } if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.passive && inR(m.x, m.y, T.r + 2)) { trapHurtMob(m, T); m.slow = NOW + T.root; } }
  else if (k === 'tr_geyser') { const im = IMG.tr_ripple; if (im) { g.save(); g.beginPath(); g.ellipse(X + 8, Y + 9, 7, 5.5, 0, 0, 6.29); g.clip(); g.drawImage(im, (Math.floor(NOW * 6 + (o.tx | 0)) % 4) * 16, 0, 16, 16, X, Y, 16, 16); g.restore(); } }
  g.globalAlpha = 1; }
// 상점·건설 창 아이콘
function trapIcon(k) { const T = TRAPK[k], c = document.createElement('canvas'), w = (T.w || 1) * 16, h = (T.h || 1) * 16; c.width = c.height = Math.max(24, w, h); const icoOn = { tr_spike: .4, tr_ice: .4, tr_fire: .45, tr_arrow: .45, tr_blade: .4, tr_thorn: .35, tr_smoke: .45, tr_pit: .5 }[k]; /* 위로 솟는 부분(화살·수리검)까지 안 잘리게 아래쪽 맞춤 */ const g = c.getContext('2d'); g.imageSmoothingEnabled = false; const old = TG; TG = g; try { const X = (c.width - w) / 2, Y = c.height - h - (h < 24 ? 1 : 0); drawTrap({ key: k, tx: 0, ty: 0, trT: icoOn ? NOW + .8 - icoOn : 0 }, T, 1, X, Y); } finally { TG = old; } c.className = 'rico'; c.style.imageRendering = 'pixelated'; return c; }
{ const _pv = previewCanvas; previewCanvas = function (k) { return TRAPK[k] ? trapIcon(k) : _pv(k); }; }
{ const _cb = craftB; craftB = function (b) { if (TRAPK[b.k]) { toast('함정은 바가지 상점(박씨)에서만 살 수 있어요'); return; } return _cb(b); }; }
{ const _ob = openBuild; openBuild = function () { for (const b of BUILD) if (b.trap) b.hide = !kitN(b.k); _ob();
  for (const row of $('buildl').querySelectorAll('.row')) { const t = row.querySelector('div'); if (!t) continue; const nm = t.firstChild && t.firstChild.textContent; const tb = BUILD.find(b => b.trap && b.n === nm); if (!tb) continue; const btns = row.querySelectorAll('button'); if (btns.length > 1) btns[0].remove(); const sm = t.querySelector('small'); if (sm) sm.textContent = `산 함정 · ${tb.d}`; } }; }
// 바가지 상점에 함정 칸
{ const _os = openShop; openShop = function () { _os(); const box = $('shop'), fr = box.querySelector('.opts2'); const sub = document.createElement('b'); sub.className = 'sub'; sub.textContent = '함정 (산 함정은 B 건설에서 「배치」로 깔아요 · 부족이 있어야 해요)'; box.insertBefore(sub, fr);
  for (const k in TRAP_PRICE) { const cost = TRAP_PRICE[k], row = document.createElement('div'); row.className = 'row'; const t = document.createElement('div'); t.textContent = `${TRAPK[k].n}${kitN(k) ? ` (보유 ${kitN(k)})` : ''}`; const sm = document.createElement('small'); sm.textContent = TRAPK[k].d; t.appendChild(sm);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = cost.toLocaleString() + 'G';
    b.addEventListener('click', () => { if (P.gold < cost) { toast('골드 부족. 박씨가 비웃습니다.'); sfx('cancel', .3); return; } P.gold -= cost; P.kit[k] = kitN(k) + 1; sfx('coin', .4); toast(`${TRAPK[k].n} 구입! B 건설 → 「배치」로 깔아요`); save(); openShop(); });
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
    if (hitsMe && inR(P.x, P.y, T.r + 2)) { P.moveLock = NOW + 1; trapHold('덩굴 손에 붙잡혔어요! 연타해서 뿌리쳐요'); trapHurtMe(t, T); tick(P); } if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.passive && inR(m.x, m.y, T.r + 2)) { m.slow = NOW + 1.5; trapHurtMob(m, T); tick(m); } }
  else if (k === 'tr_smoke') { later(.35, () => { for (let i = 0; i < 5; i++) fx('smoke', x + rnd(-12, 12), y - 8 - rnd(0, 14), { add: false, alpha: .9, scale: rnd(1.1, 1.6) }); }); sfx('whoosh', .4, .7);
    if (hitsMe && inR(P.x, P.y, 26)) fogOn(4); if (hitMobs) for (const m of mobs) if (!m.dead && inR(m.x, m.y, 40)) { m.slow = NOW + 3; m.tgt = null; m.aggro = 0; } }
  else if (k === 'tr_pit') { later(.3, () => fx('smoke', x, y - 4, { add: false, alpha: .6, scale: 1 })); sfx('impact2', .45, .7); if (hitsMe && inR(P.x, P.y, T.r + 2)) { trapHurtMe(t, T); P.moveLock = NOW + 1.2; trapHold('바닥이 꺼졌어요! 연타해서 기어 나와요'); } if (hitMobs) for (const m of mobs) if (!m.dead && !m.t.fly && inR(m.x, m.y, T.r + 2)) { trapHurtMob(m, T); m.slow = NOW + 1.5; } }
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
  d.style.opacity = '1'; clearTimeout(fogOn.t); fogOn.t = setTimeout(() => { d.style.opacity = '0'; }, sec * 1000); toast('연막! 앞이 안 보여요'); }
// 묶이는 함정(곰덫·덩굴 손·무너지는 바닥)은 이동·공격 키를 연타하면 빨리 빠져나와요 (폰은 조이스틱·버튼 연타)
function trapHold(msg) { P.trapHold = true; toast(msg); }
window.addEventListener('keydown', e => { if (!P || !P.trapHold || e.repeat) return; if (!(NOW < P.moveLock)) { P.trapHold = false; return; }
  const k = (e.key || '').toLowerCase(); if (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'j'].includes(k)) return;
  P.moveLock -= .22; fx('dust', P.x, P.y - 2, { scale: .6 }); sfx('impact', .15, 1.8);
  if (P.moveLock <= NOW) { P.moveLock = 0; P.trapHold = false; toast('탈출!'); sfx('jump', .3); } });
window.__dbgTrap = () => ({ now: () => NOW, hostile, trapList, TRAPK, trapChunk, mk: (k, tx, ty) => { const b = mkBuild(k, tx, ty); P.builds.push(b); rebuildSets(); return b; } });
try { for (const k in TRAPK) GROUNDK.add(k); } catch (e) {}

// ───── 떠돌이 기마단: 말 탄 떠돌이 부족이 대륙을 휘젓고 다녀요 ─────
// 빙빙 돌다가 들이받고, 창을 던지고, 금화를 훔쳐 달아나요 · 쫓아가서 잡으면 훔친 금화를 더 얹어 돌려받아요
MT.HR_Ninja = { n: '떠돌이 기마병', s: 'hr', ch: 'NinjaRed', mount: 'horse', spd: 84, r: 7, h: 36, hpM: 2.6 };
MT.HR_Gray = { n: '떠돌이 창기병', s: 'hr', ch: 'NinjaGray', mount: 'horseb', spd: 92, r: 7, h: 36, hpM: 2.4, spear: 1 };
MT.HR_Cave = { n: '떠돌이 몽둥이 기마병', s: 'hr', ch: 'Caveman', mount: 'donkey', spd: 74, r: 7, h: 34, hpM: 3.6 };
MT.HR_Chief = { n: '떠돌이 기마 족장', s: 'hr', ch: 'Samurai', mount: 'horseb', spd: 88, r: 8, h: 38, hpM: 6.5, spear: 1 };
var HRB = null, hrNext = 0, hrChk = 0;
const HR_SAY = ['이랴!', '히히힝!', '금화 내놔!', '우하하!', '비켜라!'];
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
  banner('떠돌이 기마단 출현!', '말 탄 떠돌이 부족이 금화를 노리고 달려와요'); sfx('alert', .6); shake(2);
  log('🐎 떠돌이 기마단이 나타났어요! 금화를 훔쳐 달아나는 놈은 쫓아가서 잡아요', 'k'); }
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
  if (h.st !== 'flee' && h.st !== 'leave' && (P.dead || inSafe(P.x, P.y) || INTR || NOW > HRB.until)) { h.st = 'leave'; if (Math.random() < .5) hrSay(m, '다음에 보자!'); }
  if (h.st === 'leave' || h.st === 'flee') { hrGo(m, -dx, -dy, h.st === 'leave' ? sp0 * 1.1 : Math.min(sp0 * .78, 66), dt);
    if (h.st === 'flee' && NOW > h.say) { h.say = NOW + rnd(1.6, 2.6); hrSay(m, pick(['약 오르지?', '메롱~', '잡아 봐라!', '내 금화다!'])); }
    if (h.st === 'leave' && !h.lt) h.lt = NOW + 12;
    if (d > (h.st === 'flee' ? 380 : 340) || (h.st === 'leave' && NOW > h.lt)) { const i = mobs.indexOf(m); if (i >= 0) mobs.splice(i, 1); m.sp.mob = null; m.gone = true; fx('smoke', m.x, m.y - 6, { add: false });
      if (h.loot) { toast(`기마병이 ${h.loot}G를 들고 달아났어요…`); log(`💸 떠돌이 기마병이 ${h.loot}G를 들고 사라졌어요`, 'k'); } }
    return; }
  if (NOW > h.say) { h.say = NOW + rnd(3, 6); if (d < 220) hrSay(m, pick(HR_SAY)); }
  if (h.st === 'in') { hrGo(m, dx, dy, sp0, dt); if (d < 140) h.st = 'ring'; return; }
  if (h.st === 'ring') { h.ang += h.cw * dt * .95; const R = 92 + (m.t.spear ? 30 : 0), tx = P.x + Math.cos(h.ang) * R, ty = P.y + Math.sin(h.ang) * R * .8;
    hrGo(m, tx - m.x, ty - m.y, sp0, dt);
    if (NOW > h.act && d < 200 && !P.dead) {
      if (m.t.spear && d < 170 && Math.random() < .6) { h.act = NOW + rnd(2.2, 4); const a = Math.atan2(dy, dx), dmg = (6 + m.lv * 4.2) * 1.25;
        projs.push({ name: 'arrow', x: m.x, y: m.y - 14, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, t: 0, life: 1.3, mult: 0, o: {}, remote: true, hit: new Set(), rot: a, enemy: true, dmg, c: { remote: true } }); sfx('launch', .25); hrSay(m, '받아라!'); }
      else { h.st = 'charge'; h.cx = dx / d; h.cy = dy / d; h.until = NOW + (d + 80) / (sp0 * 1.9); h.hit = false; hrSay(m, '이랴!'); sfx('whoosh', .35); } }
    return; }
  if (h.st === 'charge') { hrGo(m, h.cx, h.cy, sp0 * 1.9, dt);
    if (!h.hit && !P.dead && d < m.r + 16) { h.hit = true; const dmg = (6 + m.lv * 4.2) * 1.8 * (m.t === MT.HR_Chief ? 1.5 : 1) * (1 + .25 * nightK());
      const got = hurtPlayer(dmg); fx('claw', P.x, P.y - 8, { fps: 20 }); shake(2.5); sfx('impact2', .45);
      for (let k = 0; k < 4; k++) moveEnt(P, h.cx * 4, h.cy * 4); /* 말에 치여 밀려나요 */
      const nf = HRB.mobs.some(o => o.hr && o.hr.st === 'flee');
      if (got !== 0 && !nf && P.gold > 30 && Math.random() < .5) { const s = Math.max(5, Math.min(Math.round(P.gold * .06), 60 + m.lv * 15)); P.gold -= s; h.loot = s; h.st = 'flee'; h.say = NOW + .6;
        num(P.x, P.y - 26, `-${s}G 훔쳐감!`, '#ffcf40', true); sfx('coin', .5); log(`💰 떠돌이 기마병이 ${s}G를 훔쳐 달아나요! 쫓아가서 잡으면 더 얹어서 돌려받아요`, 'k'); return; } }
    if (NOW > h.until) { h.st = 'ring'; h.ang = Math.atan2(m.y - P.y, m.x - P.x); h.act = NOW + rnd(2.5, 5); } } }
{ const _u = updMobs; updMobs = function (dt) {
    if (HRB) for (const m of HRB.mobs) if (!m.dead && !m.gone) { m.atk = Math.max(m.atk || 0, NOW + .2); m.aggro = true; m.sp.x = m.x; m.sp.y = m.y; } /* 기본 몬스터 머리는 끄고 아래에서 직접 몰아요 */
    _u(dt);
    if (NOW > hrChk) { hrChk = NOW + 1; if (!hrNext) hrNext = NOW + rnd(45, 90);
      if (!HRB && NOW > hrNext) { if (hrOk()) hrSpawn(); else hrNext = NOW + 20; } }
    if (!HRB) return;
    for (const m of HRB.mobs) if (!m.dead && !m.gone && mobs.includes(m)) hrStep(m, dt);
    if (HRB.mobs.every(m => m.dead || m.gone || !mobs.includes(m))) {
      if (HRB.killed >= HRB.n) { const g = 150 + P.lv * 40; P.gold += g; gainExp(60 + P.lv * 12); banner('기마단 격파!', `떠돌이 기마단을 모두 쓰러뜨렸어요 · +${g}G`); sfx('bonus', .55); save(); }
      HRB = null; hrNext = NOW + rnd(150, 260) * (nightK() > .5 ? .6 : 1); } }; }
{ const _k = killMob; killMob = function (m) { _k(m); if (!m.hr) return; if (HRB && HRB.mobs.includes(m)) HRB.killed++;
    if (m.hr.loot) { const g = Math.round(m.hr.loot * 1.5); P.gold += g; num(m.x, m.y - m.h - 16, `+${g}G 되찾음!`, '#ffcf40', true); log(`💰 훔쳐 간 금화를 되찾았어요! (+${g}G)`, 'k'); m.hr.loot = 0; }
    if (Math.random() < .3) { const w = spawnMob({ type: 'A_' + m.t.mount, x: m.x, y: m.y, lv: Math.max(1, m.lv - 2), mob: null, respawn: 9e9 }); w.name = '주인 잃은 ' + AN[m.t.mount].n; toast(`주인 잃은 ${AN[m.t.mount].n} 한 마리가 남았어요 · 길들여 볼까요?`); } }; }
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
  setTimeout(() => { const t = questTarget(); banner('다음 퀘스트 · ' + q.t, t && t.how ? (t.n ? '화살표를 따라가요 · ' : '') + t.how : ''); }, 2600); }
setInterval(() => { if (!started || P.dead || P.q >= QUESTS.length) return; const q = questDef(); if (!q) return;
  if (P.qs === 2) { const r = q.rew, ex = r.exp || Math.round(need(P.lv) * .25), g = r.gold || P.lv * 30; gainExp(ex); P.gold += g;
    log(`퀘스트 보상: ${ex} EXP, ${g}G`, 'sys'); if (q.d) log('촌장 김환장: ' + q.d.split('\n')[0], 'sys'); banner('퀘스트 완료!', `${q.t} · +${ex} EXP · +${g}G`); sfx('bonus', .55);
    if (q.id && !P.qdone.includes(q.id)) P.qdone.push(q.id); window.__logA && window.__logA('quest', q.t); P.q++; questSkip(); P.qs = 0; P.qc = 0;
    if (P.q < QUESTS.length) qAccept(questDef()); save(); }
  else if (P.qs === 0 && P.q > 0) { qAccept(q); save(); } }, 700);
{ const _dp = dropPack; dropPack = function () { if (P.lv <= 5) { log('🛡 초보 보호: Lv.5까지는 쓰러져도 가방 물건을 떨어뜨리지 않아요', 'sys'); return; } return _dp(); }; }

// ───── 어디 갈까? (P): 내 레벨에 맞는 사냥터 · 재료 얻는 곳 · 화살표 길 안내 ─────
var GT = null;
const HUNTZ = [
  { n: '환장리 들판', m: '말랑 슬라임 · 버섯', a: 1, b: 4, x: VX - 14, y: VY - 10 },
  { n: '대나무 숲', m: '죽순 요괴 · 뱀 · 너구리 도둑', a: 5, b: 9, x: ZONES.bamboo.x - 9, y: ZONES.bamboo.y },
  { n: '멀미 호수', m: '도마뱀 · 두더지 · 부엉이', a: 8, b: 11, x: ZONES.lake.x, y: ZONES.lake.y - 12 },
  { n: '빨간맛 산적단', m: '산적 닌자 · 산적 몽둥이', a: 10, b: 14, x: ZONES.bandit.x, y: ZONES.bandit.y + 8 },
  { n: '김뼈다귀 공동묘지', m: '해골 · 유령 · 눈알 (대마왕 Lv.30)', a: 17, b: 22, x: ZONES.grave.x + 8, y: ZONES.grave.y }];
const REGN = { honey: 1, nut: 2, vcrystal: 3, sunst: 4, frost: 5, sherb: 6 };
function wildPt(lv) { const D = Math.max(20, (lv - 6) * 6); for (let y = 0; y > -4000; y -= 2) { const x = Math.round(hwX(y)); if (Math.hypot(x - VX, y - VY) >= D) return [x, y]; } return [VX, VY - D]; }
function mineLv() { return clamp(Math.round(6 + Math.hypot(PUBMINE[0] + OX - VX, PUBMINE[1] + OY - VY) / 6), 4, 199); }
function bioPt(bi) { const tx = Math.round(P.x / TS), ty = Math.round(P.y / TS); let best = null, bd = 1e9;
  for (let r = 6; r < 420 && !best; r += 6) for (let k = 0, n = Math.ceil(r * .9); k < n; k++) { const a = k / n * 6.283, x = Math.round(tx + Math.cos(a) * r), y = Math.round(ty + Math.sin(a) * r);
    if (biomeAt(x, y) === bi && !solidAt(x, y)) { const d = Math.hypot(x - tx, y - ty); if (d < bd) { bd = d; best = [x, y]; } } }
  return best; }
function goTo(tx, ty, n, how) { GT = { x: tx * TS + 8, y: ty * TS + 8, n, how: how || '' }; qtT = 0; $('wherew').classList.add('hidden'); banner('길 안내 · ' + n, '화살표를 따라가요'); sfx('accept', .4); }
function goNPC(id, how) { const c = NPCS.find(e => e.id === id); if (c) { GT = { x: c.x, y: c.y, n: c.n, how: how || '' }; qtT = 0; $('wherew').classList.add('hidden'); banner('길 안내 · ' + c.n, '화살표를 따라가요'); sfx('accept', .4); } }
function wherePlace(k) { if (k.startsWith('o_') || k === 's' || k === 'gem') return ['환장 폐광', () => goTo(PUBMINE[0] + OX + 1, PUBMINE[1] + OY + 3, '환장 폐광', '입구에서 F로 들어가요')];
  if (['cu', 'fe', 'ag', 'au', 'mi'].includes(k)) return ['대장장이', () => goNPC('smith', 'F로 말 걸어 굽기')];
  if (k === 'water' || k === 'fish') return ['멀미 호수', () => goTo(ZONES.lake.x, ZONES.lake.y - 12, '멀미 호수', '물가에서 F')];
  if (k === 'seed' || k === 'grain') return ['감자 할매', () => goNPC('farmer', 'F로 말 걸기')];
  if (k === 'herb' || k === 'grass') return ['환장리 들판', () => goTo(VX - 14, VY - 10, '환장리 들판', '풀숲에서 F')];
  if (REGN[k]) return [BN[REGN[k]], () => { const p = bioPt(REGN[k]); if (p) goTo(p[0], p[1], BN[REGN[k]], `${(IT[k] || {}).n || k} 찾기`); else toast('가까운 곳에 없어요 · 더 멀리 나가 봐요'); }];
  return null; }
function whereRow(L, title, sub, btn, fn, star) { const d = document.createElement('div'); d.className = 'note'; d.style.cssText = 'display:flex;align-items:center;gap:8px;text-align:left' + (star ? ';background:#ffd36b55' : '');
  const t = document.createElement('div'); t.style.flex = '1'; const b = document.createElement('b'); b.textContent = (star ? '★ ' : '') + title; t.appendChild(b); t.appendChild(document.createElement('br')); t.appendChild(document.createTextNode(sub)); d.appendChild(t);
  if (fn) { const k = document.createElement('button'); k.className = 'btn'; k.style.cssText = 'flex:0 0 auto;padding:0 10px'; k.textContent = btn; k.addEventListener('click', fn); d.appendChild(k); } L.appendChild(d); }
function openWhere() { const L = $('wherel'); L.textContent = ''; const lv = P.lv, h = t => { const e = document.createElement('h3'); e.textContent = t; L.appendChild(e); };
  if (GT) whereRow(L, '지금 길 안내 중: ' + GT.n, '끄면 다시 퀘스트 화살표가 나와요', '안내 끄기', () => { GT = null; qtT = 0; openWhere(); });
  h(`⚔ 사냥터 (지금 Lv.${lv})`);
  for (const z of HUNTZ) { const ok = lv >= z.a - 1 && lv <= z.b + 3; whereRow(L, `${z.n} · Lv.${z.a}~${z.b}`, z.m + (lv < z.a - 2 ? ' · 아직 위험해요' : lv > z.b + 6 ? ' · 너무 약해요 (경험치 적음)' : ''), '길 안내', () => goTo(Math.round(z.x), Math.round(z.y), z.n, z.m), ok); }
  { const ml = mineLv(), fl = Math.max(1, Math.floor((lv - ml) / 4) + 1); whereRow(L, `환장 폐광 · Lv.${ml}부터, 한 층 내려갈 때마다 +4`, `내 레벨엔 지하 ${fl}층쯤 · 깊을수록 좋은 광물`, '길 안내', () => goTo(PUBMINE[0] + OX + 1, PUBMINE[1] + OY + 3, '환장 폐광', `지하 ${fl}층쯤이 알맞아요`), lv >= ml - 1); }
  { const p = wildPt(Math.max(lv, 15)); whereRow(L, `북쪽 끝없는 땅 · 멀리 갈수록 강해요`, `큰길을 따라 북쪽으로 · 내 레벨(Lv.${Math.max(lv, 15)})에 맞는 곳까지 안내`, '길 안내', () => goTo(p[0], p[1], `끝없는 땅 Lv.${Math.max(lv, 15)}`, '여기쯤 몬스터가 내 레벨이에요'), lv >= 20); }
  h('🪵 재료 얻는 곳');
  const keys = [...Object.keys(GET).filter(k => !DGWPN.includes(k)), ...Object.keys(REGN)];
  for (const k of keys) { if (!IT[k] && k !== 'g') continue; const pl = wherePlace(k), tx = GET[k] || (REGN[k] ? `${BN[REGN[k]]} 땅에서 채집 · 가까운 ${BN[REGN[k]]}까지 안내해요` : '');
    whereRow(L, (IT[k] || {}).n || '골드', tx, pl ? '→ ' + pl[0] : '', pl && pl[1]); }
  $('wherew').classList.remove('hidden'); }
{ const w = document.createElement('div'); w.id = 'wherew'; w.className = 'win pn hidden'; w.innerHTML = '<h2><img src="assets/ach/Scroll.png" alt="">어디 갈까?</h2><div id="wherel" style="overflow:auto;width:100%"></div>'; document.body.appendChild(w);
  WINS.push('wherew');
  const st = document.createElement('style'); st.textContent = '#wherel h3{margin:8px 0 6px;font-size:16px;color:#7a2a10}#wherel .note{padding:6px 10px;margin:4px 0;background:#0000000d;font-size:13px;line-height:1.5;color:#3a2412}#wherel .note b{color:#9a2a10}#qwhere{display:block;margin-top:4px;font-size:12px;color:#9a2a10;text-decoration:underline;cursor:pointer}'; document.head.appendChild(st);
  const q = $('quest'); if (q) { const a = document.createElement('button'); a.id = 'qwhere'; a.textContent = '📍 사냥터·재료 찾기 (P)'; a.addEventListener('click', e => { e.stopPropagation(); toggleWin('wherew', openWhere); }); q.appendChild(a); }
  window.addEventListener('keydown', e => { if (!started || e.repeat || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; if (e.key === 'p' || e.key === 'P') toggleWin('wherew', openWhere); }); }
{ const _g = updQuestGuide; updQuestGuide = function () { _g(); if (!GT) return; if (Math.hypot(GT.x - P.x, GT.y - P.y) < 48) { toast('도착! ' + GT.n); GT = null; qtT = 0; return; } QT = { ...GT }; const h = $('qh'); if (h) { const t = `→ ${GT.n} ${far(GT.x, GT.y)} · ${GT.how}`; if (h.textContent !== t) h.textContent = t; } }; }

// ───── 하늘을 나는 펫: 용·황금 용·정령·박쥐·부엉이·나비 (나무·물 위로 날아다녀요) ─────
Object.assign(AN, {
  dragon: { n: '아기 용', ms: 'Dragon', food: ['meat', 'rawmeat'], spd: 60, hp: 4, tame: 6, atk: 2.2, fly: 1, ride: 2.4, big: 1.6, weak: 1, meat: 2 },
  dragony: { n: '황금 용', ms: 'DragonYellow', food: ['meat', 'rawmeat'], spd: 64, hp: 5, tame: 8, atk: 2.6, fly: 1, ride: 2.7, big: 1.8, weak: 1, meat: 2 },
  spirit: { n: '숲의 정령', ms: 'Spirit', food: ['herb', 'grain'], spd: 56, hp: 1.6, tame: 4, atk: 1.5, fly: 1, neu: 1, meat: 0 },
  bat: { n: '박쥐', ms: 'Bat', food: ['rawmeat', 'meat'], spd: 62, hp: .9, tame: 2, atk: .9, fly: 1, neu: 1, meat: 1 },
  bat2: { n: '흡혈 박쥐', ms: 'Bat2', food: ['rawmeat', 'meat'], spd: 64, hp: 1.1, tame: 3, atk: 1.2, fly: 1, neu: 1, meat: 1 },
  owl: { n: '부엉이', ms: 'Owl', food: ['rawmeat', 'fish'], spd: 54, hp: 1.1, tame: 3, atk: 1, fly: 1, neu: 1, meat: 1 },
  butterfly: { n: '나비', ms: 'Butterfly', food: ['herb', 'seed'], spd: 44, hp: .4, tame: 1, pass: 1, fly: 1, meat: 0 } });
const FLYK = ['dragon', 'dragony', 'spirit', 'bat', 'bat2', 'owl', 'butterfly'];
for (const k of FLYK) { const a = AN[k]; a.im = a.ms; IMGS['m_' + a.ms] = 'm/' + a.ms; IMGS['anf_' + k] = 'm/' + a.ms + '_f';
  MT['A_' + k] = { n: (a.pass ? '' : '야생 ') + a.n, s: 'a', sp: k, spd: a.spd, r: 6, h: 13, hpM: a.hp, passive: !!a.pass, neutral: !!a.neu, fly: true, swim: false, aqua: false }; }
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
{ const _os = openShop; openShop = function () { _os(); if (!Object.keys(EGG).length) return; const box = $('shop'), fr = box.querySelector('.opts2'); const sub = document.createElement('b'); sub.className = 'sub'; sub.textContent = '펫 알 (사면 바로 부화)'; box.insertBefore(sub, fr);
  for (const k in EGG) { const a = AN[k], cost = EGG[k], row = document.createElement('div'); row.className = 'row'; const ic = document.createElement('img'); ic.src = 'assets/' + (a.face || 'm/' + a.ms + '_f') + '.png'; ic.style.cssText = 'width:28px;height:28px;image-rendering:pixelated';
    const t = document.createElement('div'); t.textContent = a.n + ' 알'; const sm = document.createElement('small'); sm.textContent = (a.ride ? (a.fly ? '타고 날 수 있어요 · ' : '탈 수 있어요 · ') : '') + (a.fly ? '' : '땅 · ') + (a.atk ? '같이 싸워요' : '귀여워요') + ' · 먹이: ' + a.food.map(f => IT[f].n).join('·'); t.appendChild(sm);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = cost.toLocaleString() + 'G';
    b.addEventListener('click', () => { if (P.pets.length >= MAXPET) { toast(`동물은 ${MAXPET}마리까지 데리고 다닐 수 있어요 (풀어주기로 자리 만들기)`); return; } if (P.gold < cost) { toast('골드 부족. 박씨가 비웃습니다.'); sfx('cancel', .3); return; }
      P.gold -= cost; P.pets.push({ u: ++uidSeq, sp: k, x: P.x - 10, y: P.y + 4, hun: 100, thr: 100, zero: 0, stay: 0, dir: 0, walk: 0, moving: false, hf: 1, cd: 0, atk: 0, nm: a.n });
      burst('spark', P.x, P.y - 12, 14); fx('circle', P.x, P.y - 8, { scale: 1.4 }); sfx('bonus', .5); banner(`${a.n} 부화!`, a.ride ? '가까이 가서 V로 타고 하늘을 날아요' : '하늘을 날며 따라와요'); save(); openShop(); });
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
AN.dragon.n = '초록 용'; AN.dragon.dsc = .5; AN.dragony.n = '푸른 용'; AN.dragony.dsc = .58; MT.A_dragon.n = '야생 초록 용'; MT.A_dragony.n = '야생 푸른 용';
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
AN.trex = { n: '티라노', ms: 'TRex', food: ['meat', 'rawmeat'], spd: 58, hp: 4.5, tame: 6, atk: 2.4, ride: 2.3, weak: 1, big: 1.6, meat: 3 };
AN.trexg = { n: '회색 티라노', ms: 'TRexGrey', food: ['meat', 'rawmeat'], spd: 60, hp: 5, tame: 7, atk: 2.6, ride: 2.4, weak: 1, big: 1.7, meat: 3 };
for (const k of ['trex', 'trexg']) { const a = AN[k]; a.im = a.ms; IMGS['m_' + a.ms] = 'm/' + a.ms; IMGS['anf_' + k] = 'm/' + a.ms + '_f';
  MT['A_' + k] = { n: '야생 ' + a.n, s: 'a', sp: k, spd: a.spd, r: 8, h: 30, hpM: a.hp, passive: false, neutral: false, fly: false, swim: false, aqua: false }; }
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
  adminBtn(L, '💰 금화 +100만', () => { P.gold += 1000000; save(); toast('금화 +1,000,000'); });
  adminBtn(L, '🪨 모든 재료 999', () => { for (const k of RESK) P.res[k] = 999; save(); toast('재료 전부 999'); });
  adminBtn(L, '⭐ 레벨 +10', () => { for (let i = 0; i < 10 && P.lv < 200; i++) gainExp(need(P.lv) * 2); save(); });
  adminBtn(L, '🐉 모든 펫 받기', () => { const have = new Set(P.pets.map(p => p.sp)); for (const k in AN) { const a = AN[k]; if (a.notame || have.has(k)) continue;
      P.pets.push({ u: ++uidSeq, sp: k, x: P.x + rnd(-20, 20), y: P.y + rnd(-10, 14), hun: 100, thr: 100, zero: 0, stay: 0, dir: 0, walk: 0, moving: false, hf: 1, cd: 0, atk: 0, nm: a.n }); } save(); toast(`펫 ${P.pets.length}마리`); });
  adminBtn(L, '🧹 펫 3마리만 남기기', () => { if (P.ride && !P.pets.slice(0, 3).includes(P.ride)) P.ride = null; P.pets.length = Math.min(3, P.pets.length); save(); });
  adminBtn(L, '⏭ 퀘스트 하나 넘기기', () => { if (P.qs === 1) P.qs = 2; else { P.qs = 1; P.qc = 0; } });
  adminBtn(L, '🐎 기마단 부르기', () => { hrNext = 0; HRB = null; hrSpawn(); });
  adminBtn(L, '⚔ 기지 습격 부르기', () => { raidNext = NOW; });
  adminBtn(L, '🔴 테스트 계정 끄기', () => { window.__NET && window.__NET.raw({ t: 'admin', s: 'off' }); $('admw').classList.add('hidden'); });
  $('admw').classList.remove('hidden'); }
{ const w = document.createElement('div'); w.id = 'admw'; w.className = 'win pn hidden'; w.innerHTML = '<h2><img src="assets/ach/Scroll.png" alt="">관리자 테스트 도구</h2><small>무적 · 배고픔 없음 · 다른 사람에게 안 보여요 · 채팅·거래·바닥에 버리기·건물/부족 공개 기록은 막혀요</small><div id="adml" style="display:flex;flex-wrap:wrap;gap:6px;width:100%;overflow:auto"></div>'; document.body.appendChild(w); WINS.push('admw'); }
window.__onAdmin = (on, err) => { if (err) { toast(err); sfx('cancel', .4); }
  const was = P.admin; P.admin = on; if (on && !was) { banner('관리자 테스트 계정', '무적 · 다른 사람에게 안 보여요 · 채팅창에 /admin 으로 도구 열기'); log('🛠 관리자 테스트 계정이 켜졌어요 · 이 계정은 다른 사람과 주고받기·공개 기록이 막혀요', 'sys'); }
  if (!on && was) { toast('관리자 테스트 계정 꺼짐'); $('admw').classList.add('hidden'); } };
if (window.__adminPend) { window.__onAdmin(...window.__adminPend); window.__adminPend = null; }
{ const _sc = sendChat; sendChat = function (t) { const s = (t || '').trim(); if (/^\/admin\b/i.test(s)) { const k = s.slice(6).trim(); if (!k) { if (P.admin) openAdmin(); else toast('「/admin 관리자키」로 켜요'); } else if (window.__NET) window.__NET.raw({ t: 'admin', s: k }); return; } return _sc(t); }; }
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
  coal: { n: '석탄', ic: 'ind/i_coal', res: 1, d: '숯가마에서 통나무를 구워 만들어요 · 용광로·증기 제재소를 돌리는 연료' },
  steel: { n: '강철 주괴', ic: 'ind/i_steel', res: 1, d: '용광로에서 철 주괴 2 + 석탄 1로 만들어요 · 아주 단단한 금속' },
  gear: { n: '톱니바퀴', ic: 'ind/i_gear', res: 1, d: '기계 공작대에서 철 주괴 1 → 톱니바퀴 2' },
  pipe: { n: '구리 관', ic: 'ind/i_pipe', res: 1, d: '기계 공작대에서 구리 주괴 1 → 구리 관 2' },
  part: { n: '기계 부품', ic: 'ind/i_part', res: 1, d: '기계 공작대에서 톱니바퀴 2 + 구리 관 1 + 판자 1' },
  engine: { n: '증기 기관', ic: 'ind/i_engine', res: 1, d: '기계 공작대에서 강철 2 + 기계 부품 2 + 구리 관 2 · 채석장·광산·벌목장·약초밭에 달면 2배로 일해요' },
});
const INDI = ['coal', 'steel', 'gear', 'pipe', 'part', 'engine'];
for (const k of INDI) { IMGS['ic_' + k] = IT[k].ic; RESK.push(k); P.res[k] = P.res[k] || 0; RESL.push([k, IT[k].n, null]); ORN[k] = IT[k].n; }
Object.assign(GET, { coal: '숯가마(B 건설)에 통나무 3개를 올리면 석탄 2개', steel: '용광로에 철 주괴 2 + 석탄 1', gear: '기계 공작대에 철 주괴 1', pipe: '기계 공작대에 구리 주괴 1', part: '기계 공작대에 톱니바퀴 2 + 구리 관 1 + 판자 1', engine: '기계 공작대에 강철 2 + 기계 부품 2 + 구리 관 2' });
Object.assign(USE, { coal: '용광로·증기 제재소 연료 · 강철', steel: '증기 기관 · 증기 제재소 · 금속 작업대', gear: '기계 부품 · 컨베이어 벨트 · 증기 제재소', pipe: '기계 부품 · 증기 기관 · 배관', part: '증기 기관', engine: '채석장·광산·벌목장·약초밭 2배 · 무역소에 비싸게' });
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
  char: { n: '숯가마', t: 6, fuel: 0, ic: 'ind/i_coal', r: [[{ w: 3 }, 'coal', 2]] },
  blast: { n: '용광로', t: 3, fuel: 1, coal: 1, ic: 'ind/i_steel', r: [[{ o_cu: 2 }, 'cu', 1], [{ o_fe: 2 }, 'fe', 1], [{ o_ag: 2 }, 'ag', 1], [{ o_au: 2 }, 'au', 1], [{ o_mi: 2 }, 'mi', 1], [{ fe: 2, coal: 1 }, 'steel', 1]] },
  smill: { n: '증기 제재소', t: .8, fuel: 1, coal: 1, ic: 'icon/ToolAxe', r: [[{ w: 2 }, 'pl', 2]] },
  mach: { n: '기계 공작대', t: 4, fuel: 0, ic: 'ind/i_gear', r: [[{ fe: 1 }, 'gear', 2], [{ cu: 1 }, 'pipe', 2], [{ gear: 2, pipe: 1, pl: 1 }, 'part', 1], [{ steel: 2, part: 2, pipe: 2 }, 'engine', 1]] },
});
const IND_T0 = { blast: STNK.blast.t, smill: STNK.smill.t };
const INDB = [
  { k: 'ind_char', n: '숯가마', w: 20, s: 30, f: 'ichar', lv: 2, d: '산업 · F: 통나무 3 → 석탄 2. 올려 두면 자리를 비워도 혼자 구워요' },
  { k: 'ind_blast', o: { fe: 4, coal: 10 }, n: '용광로', w: 10, s: 60, g: 200, f: 'iblast', lv: 3, d: '산업 · F: 석탄을 때서 원석 2 → 주괴 1을 자동으로 · 철 주괴 2 + 석탄 1 → 강철 (대장간 마을은 2배 빨라요)' },
  { k: 'ind_mach', o: { fe: 6, cu: 4 }, n: '기계 공작대', w: 30, s: 20, g: 200, f: 'imach', lv: 3, d: '산업 · F: 톱니바퀴 · 구리 관 · 기계 부품 · 증기 기관 만들기, 가까운 채석장·광산·벌목장에 증기 기관 달기' },
  { k: 'ind_smill', o: { steel: 3, gear: 6, pipe: 4, pl: 20 }, n: '증기 제재소', w: 40, s: 20, g: 500, f: 'ismill', lv: 4, d: '산업 · F: 석탄으로 돌아가는 큰 톱 — 통나무 2 → 판자 2 (손 톱질의 2배, 아주 빨라요 · 벌목 마을은 4배)' },
  { k: 'ind_belt', o: { fe: 1, gear: 1 }, n: '컨베이어 벨트', w: 0, s: 0, lv: 3, d: '산업 장식 · 공장 바닥에 까는 가로 벨트 (밟고 지나갈 수 있어요)' },
  { k: 'ind_beltv', o: { fe: 1, gear: 1 }, n: '컨베이어 벨트 (세로)', w: 0, s: 0, lv: 3, d: '산업 장식 · 세로 벨트' },
  { k: 'ind_pipe', o: { pipe: 3 }, n: '구리 배관', w: 0, s: 2, lv: 3, d: '산업 장식 · 밸브 달린 배관' },
  { k: 'ind_panel', o: { fe: 2, gear: 2, pipe: 1 }, n: '제어반', w: 0, s: 4, lv: 3, d: '산업 장식 · 버튼이 반짝이는 기계 세 대' },
  { k: 'ind_mbench', o: { fe: 3, steel: 1 }, n: '금속 작업대', w: 6, s: 0, lv: 3, d: '산업 장식 · 공구가 잔뜩 걸린 쇠 작업대' },
  { k: 'ind_hazard', o: { fe: 1 }, n: '공장 경계 표지', w: 2, s: 0, lv: 2, d: '산업 장식 · 노랑·검정 줄무늬 경계' },
  { k: 'ind_crates', n: '화물 상자', w: 6, s: 0, lv: 2, d: '산업 장식 · 차곡차곡 쌓은 상자' },
  { k: 'ind_coalpile', o: { coal: 6 }, n: '석탄 더미', w: 0, s: 0, lv: 2, d: '산업 장식 · 새까만 석탄 더미' },
  { k: 'ind_coalcart', o: { coal: 3 }, n: '석탄 수레', w: 6, s: 0, lv: 2, d: '산업 장식 · 석탄을 가득 실은 수레' }];
// 기계 넷은 대장간·야외 화로 바로 뒤에, 장식은 맨 끝에
{ const i = BUILD.findIndex(b => b.k === 'smelter'); BUILD.splice(i < 0 ? BUILD.length : i + 1, 0, ...INDB.slice(0, 4)); BUILD.push(...INDB.slice(4)); }
Object.assign(USEN, { ichar: '숯가마 (통나무 → 석탄)', iblast: '용광로 (원석 → 주괴 · 강철)', ismill: '증기 제재소 (통나무 → 판자)', imach: '기계 공작대 (부품 · 증기 기관)' });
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
  if (S && S.coal && !stnO.free && F && !(F.firstChild && F.firstChild.dataset.coal)) { const s = stnGet(stnO.key); F.textContent = ''; const b = slotEl('assets/ind/i_coal.png', s.fw || '', '연료(석탄) · 눌러서 5개 넣기 · 석탄 1개로 5번 돌아가요', () => { const n = Math.min(5, P.res.coal || 0); if (!n) { toast('석탄이 없어요 · 숯가마에서 통나무를 구워요'); sfx('cancel', .3); return; } P.res.coal -= n; s.fw += n; sfx('fire', .4); drawStn(true); save(); }); b.dataset.coal = 1; F.appendChild(b);
    const g = $('stng'); if (g) g.textContent = g.textContent.replace('땔감이 없어요!', '석탄이 없어요! 아래 칸에 석탄을 넣어요'); }
  if (stnO.kind === 'mach') { const X = $('stnx'); if (X && !X.firstChild) indEngBtns(X); } }; }
function indNearB(fs, r) { return P.builds.filter(b => fs[(bdef(b.k) || {}).f] && Math.hypot((b.tx + b.w / 2) * TS - P.x, (b.ty + b.h) * TS - P.y) < r * TS); }
function indEngBtns(X) { const L = indNearB(ENGF, 14); const btn = (t, fn, off) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; if (off) b.style.opacity = .6; b.addEventListener('click', fn); X.appendChild(b); };
  if (!L.length) { const d = document.createElement('div'); d.className = 'stnh2'; d.textContent = '근처(14칸)에 채석장·광산·벌목장·약초밭이 있으면 여기서 증기 기관을 달 수 있어요 · 달면 2배로 빨리, 2배 많이 쌓여요'; X.appendChild(d); return; }
  for (const b of L.slice(0, 6)) { if (engOn(b)) { btn(`✓ ${bName(b)} · 증기 기관 돌아가는 중 (2배)`, () => toast('이미 증기 기관이 달려 있어요'), 1); continue; }
    btn(`${bName(b)}에 증기 기관 달기 (증기 기관 1)`, () => { if (!bag('engine')) { toast('증기 기관이 없어요 · 강철 2 + 기계 부품 2 + 구리 관 2'); sfx('cancel', .3); return; } bagTake('engine', 1); P.prod[engKey(b)] = 1; P.st.engup++; questTick(); sfx('levelup', .45); banner3('증기 기관 설치!', `${bName(b)}이(가) 이제 2배로 일해요`); fx('smoke', (b.tx + b.w - .5) * TS, (b.ty + b.h - 1) * TS, { scale: 1.2, alpha: .6 }); save(); X.textContent = ''; indEngBtns(X); }, !bag('engine')); } }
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
  for (const f in INDF) Object.defineProperty(USEN, f, { configurable: true, get() { const b = lastNI && lastNI.build, s = b && P.stn[indKey(b)], base = { ichar: '숯가마 (통나무 → 석탄)', iblast: '용광로 (원석 → 주괴 · 강철)', ismill: '증기 제재소 (통나무 → 판자)', imach: '기계 공작대 (부품 · 증기 기관)' }[f];
    return s && s.o ? `${base} · ${outN(s.o[0])} ${s.o[1]}개 다 됐어요!` : s && s.s.some(e => e) ? `${base} · 돌아가는 중…` : base; } }); }
// 산업 시대 개막 알림
setInterval(() => { if (!started || P.st.indEra) return; if (P.st.b_ind_char || P.builds.some(b => /^ind_(char|blast|mach|smill)$/.test(b.k))) { P.st.indEra = 1; sfx('levelup', .55); banner3('산업 시대 개막!', '석탄 → 용광로 → 기계 공작대 → 증기 기관. 기계가 대신 일하는 마을을 만들어 봐요'); save(); } }, 2000);
// 산업 시대 퀘스트 (원래 퀘스트를 다 끝낸 뒤 이어져요)
const IQ = [
  { id: 'i_char', t: '산업 시대의 불씨', goal: { k: 'st', s: 'b_ind_char', n: 1, abs: 1, t: '숯가마 짓기 (B 건설)' }, rew: { exp: 900, gold: 300 }, a: '마을이 제법 커졌구먼! 이제 손으로 하던 일을 기계가 대신하는 「산업 시대」를 열 때라네.\n먼저 B 건설에서 「숯가마」를 짓게. 부족이 「마을」 단계(건물 12채)가 되면 지을 수 있다네.', p: 'B 건설 → 숯가마! 부족이 「마을」 단계면 돼.', d: '오오, 굴뚝이 그럴싸하구먼. 이게 다 시작이라네.' },
  { id: 'i_coal', t: '새까만 석탄', goal: { k: 'st', s: 'coal', n: 10, t: '숯가마에서 석탄 가져가기' }, rew: { exp: 1000, gold: 350 }, a: '숯가마에서 F를 눌러 통나무를 올려 두게. 통나무 3개가 석탄 2개로 구워진다네.\n자리를 비워도 혼자 계속 굽는다네. 다 되면 오른쪽 칸을 눌러 가져가게. 석탄 10개!', p: '숯가마(F)에 통나무를 올리고, 다 구워지면 가져가게. 석탄 10개!', d: '손이 시커멓구먼! 그 석탄이 용광로를 돌릴 거라네.' },
  { id: 'i_blast', t: '용광로 불 지피기', goal: { k: 'st', s: 'b_ind_blast', n: 1, abs: 1, t: '용광로 짓기 (B 건설)' }, rew: { exp: 1300, gold: 450 }, a: '이제 「용광로」를 지을 차례라네. 철 주괴 4개와 석탄 10개가 필요하지. 부족이 「큰 마을」(건물 25채)이 되어야 하고.\n용광로는 석탄만 넣어 주면 원석을 혼자서 주괴로 녹인다네.', p: 'B 건설 → 용광로! 철 주괴 4 + 석탄 10.', d: '이야, 불길 좀 보게! 대장장이 영감이 울겠구먼.' },
  { id: 'i_steel', t: '강철의 시대', goal: { k: 'st', s: 'steel', n: 3, t: '용광로에서 강철 가져가기' }, rew: { exp: 1600, gold: 550 }, a: '용광로에 철 주괴 2개와 석탄 1개를 함께 올리면 「강철 주괴」가 된다네.\n아래 연료 칸에도 석탄을 넣어 줘야 불이 안 꺼지지. 강철 3개!', p: '용광로: 철 주괴 2 + 석탄 1 → 강철. 연료 칸에도 석탄! 강철 3개.', d: '반짝반짝 푸른빛이 도는구먼. 이게 진짜 강철이지.' },
  { id: 'i_mach', t: '기계 공작대', goal: { k: 'st', s: 'b_ind_mach', n: 1, abs: 1, t: '기계 공작대 짓기 (B 건설)' }, rew: { exp: 1600, gold: 550 }, a: '이제 기계를 만들 「기계 공작대」를 짓게. 철 주괴 6 + 구리 주괴 4가 든다네.\n공작대에서 톱니바퀴·구리 관·기계 부품을 만들 수 있지.', p: 'B 건설 → 기계 공작대! 철 6 + 구리 4.', d: '딸깍딸깍, 불꽃이 튀는구먼! 이제 뭐든 만들 수 있겠어.' },
  { id: 'i_engine', t: '칙칙폭폭 증기 기관', goal: { k: 'st', s: 'engine', n: 1, t: '기계 공작대에서 증기 기관 가져가기' }, rew: { exp: 2400, gold: 800, hp: 3 }, a: '공작대에서 철 주괴 → 톱니바퀴, 구리 주괴 → 구리 관을 만들고,\n톱니바퀴 2 + 구리 관 1 + 판자 1 → 기계 부품, 그리고 강철 2 + 기계 부품 2 + 구리 관 2 → 「증기 기관」!', p: '톱니바퀴 → 기계 부품 → 증기 기관 순서로! 「만드는 법」을 누르면 재료가 저절로 올라가요.', d: '드디어 증기 기관이로구먼! 이걸 달면 일꾼 열 명 몫을 한다네.' },
  { id: 'i_engup', t: '기계가 일하는 마을', goal: { k: 'st', s: 'engup', n: 1, t: '채석장·광산·벌목장·약초밭에 증기 기관 달기' }, rew: { exp: 2400, gold: 800 }, a: '기계 공작대 근처(14칸)에 채석장·광산·벌목장·약초밭이 있으면, 공작대 창에서 「증기 기관 달기」를 누를 수 있다네.\n달면 2배로 빨리, 2배 많이 쌓인다네!', p: '기계 공작대 창 → 「증기 기관 달기」! 근처에 채석장·광산·벌목장·약초밭이 있어야 해.', d: '굴뚝에서 연기가 퐁퐁! 이제 자네 마을은 산업 마을일세.' },
  { id: 'i_smill', t: '증기 제재소', goal: { k: 'st', s: 'b_ind_smill', n: 1, abs: 1, t: '증기 제재소 짓기 (B 건설)' }, rew: { exp: 3000, gold: 1200, mp: 3 }, a: '마지막으로 「증기 제재소」를 지어 보게. 부족이 「성읍」(건물 45채)이 되어야 하지.\n강철 3 · 톱니바퀴 6 · 구리 관 4 · 판자 20이 들지만, 통나무 2개로 판자 2개를 순식간에 켜 준다네.', p: 'B 건설 → 증기 제재소! 강철 3 · 톱니 6 · 구리 관 4 · 판자 20.', d: '쿵쾅쿵쾅! 이제 판자 걱정은 끝이로구먼. 자네가 이 대륙 최고의 공장장일세!' }];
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
  const x = document.createElement('button'); x.type = 'button'; x.className = 'wx'; x.textContent = '✕'; x.addEventListener('click', () => w.classList.add('hidden')); h.appendChild(x);
  const b = document.createElement('div'); b.className = 'xbody'; w.append(h, b); document.body.appendChild(w); WINS.push(id); return w; }
const xBody = id => $(id).querySelector('.xbody');
function xBtn(p, t, fn, cls) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = t; b.addEventListener('click', fn); p.appendChild(b); return b; }
function xEl(p, tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; p.appendChild(e); return e; }
{ const st = document.createElement('style'); st.textContent = `.xwin h2 span{flex:1}
.xbody{overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:2px}.xrow{display:flex;align-items:center;gap:10px;padding:2px 8px;border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_panel_interior.png) 5 fill/8px/0 stretch;image-rendering:pixelated;color:#fff4dc}.xrow img{width:30px;height:30px;object-fit:contain;image-rendering:pixelated;flex:0 0 30px}.xrow .xt{flex:1;min-width:0;text-align:left;font-size:12px;line-height:1.4;color:#ffe9c8}.xrow .xt b{font-size:13px;color:#fff}.xrow .btn{flex:0 0 auto;min-width:74px}
.xrow.on{box-shadow:0 0 0 3px #ffd66b inset}.xtabs{display:flex;gap:6px}.xtabs .btn.sel{filter:brightness(1.2);outline:3px solid #ffd66b}.xsub{font-size:12px;line-height:1.55;padding:3px 8px;color:#fff4dc;text-align:left;border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_bg_2.png) 5 fill/8px/0 stretch;image-rendering:pixelated}.xgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:4px}
#tmhud{position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:20;padding:2px 12px;font-size:14px;font-weight:bold;pointer-events:none;color:#fff4dc;text-shadow:1px 1px 0 #000;white-space:nowrap;border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_bg_2.png) 5 fill/8px/0 stretch;image-rendering:pixelated}
#tmhud .a{color:#8fd0ff}#tmhud .b{color:#ff9a8a}#tmhud.hidden{display:none}`; document.head.appendChild(st); }
// HUD 버튼(PC) · 메뉴 버튼(모바일)
function xHud(key, label, fn) { const hb = $('hbtn'); if (hb) { const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.dataset.xo = key; if (key) { const bb = document.createElement('b'); bb.textContent = key.toUpperCase(); b.append(bb); } b.append(label); b.addEventListener('click', () => { if (started) fn(); }); hb.appendChild(b); }
  const mm = document.querySelector('#mmenu .mmg'); if (mm) { const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.textContent = label; b.addEventListener('click', e => { e.preventDefault(); $('mmenu').classList.add('hidden'); if (started) fn(); }); mm.insertBefore(b, mm.firstChild); } }
const XKEYS = {}; addEventListener('keydown', e => { if (!started || chatting || (e.target && e.target.tagName === 'INPUT')) return; const k = keyOf(e); if (XKEYS[k] && !dlgOpen) { XKEYS[k](); e.preventDefault(); } });

// ── 현상금: 잡으면 얼마인지 머리 위에 ──
const btyG = m => Math.round((2.5 + m.lv * 1.9) * (m.elite ? 3 : 1) * (m.boss ? 30 : 1) * (m.chief ? 5 : 1) * goldM());
window.__BTY = (m, x, y) => { if (m.t && m.t.s === 'a') return; if (!(m.boss || m.chief || m.elite || m.wb)) return; const t = m.wb ? '현상금 · 월드 보스 큰 보상' : `현상금 ${btyG(m).toLocaleString()}G`; const p = (NOW * 2) % 2 < 1 ? '#ffe066' : '#ffc23a'; xT(t, x, y - 16 * DPR, p, 4); };
{ const _km = killMob; killMob = function (m) { const g0 = P.gold; _km(m); const d = P.gold - g0; if (d <= 0) return;
  if (m.boss || m.chief || m.elite) { num(m.x, m.y - m.h - 22, `+${d.toLocaleString()}G`, '#ffd66b', true); for (let i = 0; i < (m.boss ? 18 : 8); i++) coins.push({ x: m.x, y: m.y - 4, vx: rnd(-90, 90), vy: rnd(-160, -60), z: 0, t: 0 }); later(.15, () => sfx('coin', .55, 1.2)); if (m.boss) { banner0('현상금 획득!', `${m.name} · +${d.toLocaleString()}G`); shake(5); later(.3, () => sfx('bonus', .6)); } }
}; }

// 꾸미기 상점은 없앴어요: 이미 산 사람은 산 값을 돌려받아요
const OLDHAT = { miner: 1500, lumber: 1500, thief: 3000, samurai: 4500, tank: 4500, crown: 14000, turtle: 5000, monkey: 5000, vamp: 8000, luck: 6000, thorn: 7000, berserk: 9000 };
EXTLH.push(E => { if (!Array.isArray(E.own)) return; const g = E.own.reduce((a, k) => a + (OLDHAT[k] || 0), 0); delete E.own; delete E.hat; delete E.acc; if (g > 0) { P.gold += g; setTimeout(() => { toast(`꾸미기 상점이 없어져서 산 값 ${g.toLocaleString()}G를 돌려드렸어요`); save(); }, 4000); } });
window.__OHS = () => {}; window.__OHD = () => {};
// ── 공장 건물 공용 ──
const FACI = 'fac/';
function facOB(k, img, w, h, colR, c0, c1, frames, fps, fw, fh) { IMGS['FAC_' + img] = FACI + img; OB[k] = ['FAC_' + img, 0, 0, w, h, colR, c0, c1]; if (frames) ANIM[k] = [fw || w * TS, fh || h * TS, frames, fps]; }
// ── 풍차: 바람으로 경험치가 쌓여요 (최대 12시간) · F로 거두기 · 침략해서 부수면 쌓인 걸 빼앗아요 ──
facOB('fmill', 'mill', 4, 5, 1, 1, 2, 4, 6, 64, 80);
BUILD.push({ k: 'fmill', o: { pl: 30, fe: 4 }, n: '풍차', w: 10, s: 20, g: 600, f: 'fmill', lv: 2, d: '자동 · 접속하지 않아도 바람으로 경험치가 쌓여요 (최대 12시간치) · F: 거두기 · 3채까지 · 다른 부족이 침략해서 부수면 쌓인 경험치를 빼앗겨요' });
USEN.fmill = '풍차 (F: 쌓인 경험치 거두기)';
P.st.mill = 0; P.st.millsteal = 0;
const MILLCAP = 720, nowMin = () => Math.floor(Date.now() / 60000);
const millPts = b => clamp(nowMin() - Math.max(b.wc || 0, bornMin(b)), 0, MILLCAP);
const millExp = (pts, lv) => Math.round(pts * need(lv) * .0004), millGold = pts => Math.round(pts * .25);
{ const _ub = useBuild; useBuild = function (b) { if (b.k !== 'fmill') return _ub(b); const pts = millPts(b); if (pts < 5) { toast(`아직 바람이 덜 모였어요 · ${12 - Math.floor(pts / 60)}시간 뒤 가득 차요`); return; }
  const ex = millExp(pts, P.lv), g = millGold(pts); b.wc = nowMin(); P.gold += g; gainExp(ex); P.st.mill += ex; savePB(); save();
  const cx = (b.tx + 2) * TS, cy = b.ty * TS + 16; num(cx, cy, `+${ex.toLocaleString()} EXP`, '#b6f05a', true); later(.2, () => num(cx, cy + 10, `+${g}G`, '#ffd66b', true)); for (let i = 0; i < 8; i++) coins.push({ x: cx, y: cy + 30, vx: rnd(-60, 60), vy: rnd(-120, -40), z: 0, t: 0 });
  sfx('bonus', .5); later(.1, () => sfx('coin', .5)); fx('aura', P.x, P.y - 8); toast(`풍차에 쌓인 바람 ${Math.floor(pts / 60)}시간 ${pts % 60}분치를 거뒀어요`); }; }
{ const _cp = canPlace; canPlace = function (k, tx, ty) { if (k === 'fmill' && P.builds.filter(b => b.k === 'fmill').length >= 3) return '풍차는 3채까지 지을 수 있어요'; return _cp(k, tx, ty); }; }
// 침략해서 적 풍차를 부수면 쌓인 경험치를 빼앗아요
{ const _rz = razeB; razeB = function (b, tb, mine) { const was = RUIN.has(K2(b.tx, b.ty)); const pts = b.k === 'fmill' && mine && INV && !was ? millPts(b) : 0; const r = _rz(b, tb, mine);
  if (pts > 0) { const ex = Math.round(millExp(pts, P.lv) * 1.25), g = millGold(pts); gainExp(ex); P.gold += g; INV.wexp = (INV.wexp || 0) + ex; P.st.millsteal += ex; const cx = (b.tx + 2) * TS, cy = b.ty * TS + 16; num(cx, cy, `+${ex.toLocaleString()} EXP 약탈`, '#b6f05a', true); banner0('풍차 약탈!', `쌓여 있던 바람 ${Math.floor(pts / 60)}시간치 · 경험치 +${ex.toLocaleString()} · +${g}G`); sfx('levelup', .55); save(); } return r; }; }
// 풍차 위에 쌓인 양 (내 것 · 다른 부족 것 모두)
{ const _oh = window.__OHS; window.__OHS = () => { if (_oh) _oh(); if (INTR) return; const one = (b, mine) => { const cx = (b.tx + 2) * TS, cy = b.ty * TS; if (Math.abs(cx - P.x) > VWp * .6 || Math.abs(cy - P.y) > VHp * .65) return; const pts = millPts(b), [x, y0] = xSC(cx, cy + 2), y = y0 - 22 * DPR, w = 40 * Z / 2, h = Math.max(3, 3 * Z / 2);
    ctx.fillStyle = '#000a'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2); ctx.fillStyle = pts >= MILLCAP ? '#ffd66b' : '#7ed957'; ctx.fillRect(x - w / 2, y, w * pts / MILLCAP, h);
    xT(mine ? (pts >= MILLCAP ? '가득 참 · F로 거두기' : `경험치 ${millExp(pts, P.lv).toLocaleString()} 쌓임`) : `빼앗을 수 있는 경험치 ${Math.round(millExp(pts, P.lv) * 1.25).toLocaleString()}`, x, y - 4 * DPR, mine ? '#d8ffd0' : '#ffb27a'); };
  for (const b of P.builds) if (b.k === 'fmill') one(b, true); for (const [, w] of WB) for (const b of w.list) if (b.k === 'fmill' && !RUIN.has(K2(b.tx, b.ty))) one(b, false); }; }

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
  ess: { n: '약초 정수', ic: 'fac/i_ess', d: '증류기에서 약초 3 + 물 1 → 정수 2 · 병입기에서 물약으로' },
  p_skin: { n: '강철 피부 물약', ic: 'fac/i_pskin', use: '마시기', d: '3분 동안 받는 피해 -40%' },
  p_giant: { n: '거인 물약', ic: 'fac/i_pgiant', use: '마시기', d: '3분 동안 공격력 +40% · 몸이 커져요' },
  p_invis: { n: '투명 물약', ic: 'fac/i_pinvis', use: '마시기', d: '8초 동안 무적 · 쫓아오던 몬스터가 나를 놓쳐요' },
  p_heal2: { n: '대회복 물약', ic: 'fac/i_pheal', use: '마시기', d: '체력을 가득 채우고 30초 동안 계속 회복' } });
const FPOT = ['ess', 'p_skin', 'p_giant', 'p_invis', 'p_heal2'];
for (const k of FPOT) IMGS['ic_' + k] = IT[k].ic;
Object.assign(GET, { ess: '증류기에 약초 3 + 물 1', p_skin: '병입기: 정수 1 + 강철 주괴 1', p_giant: '병입기: 정수 1 + 고기 2', p_invis: '병입기: 정수 2 + 공허 수정 1', p_heal2: '병입기: 정수 1 + 꿀 1 → 2병' });
Object.assign(USE, { ess: '병입기 재료', p_skin: '마시기 · 무역소에 팔기', p_giant: '마시기 · 무역소에 팔기', p_invis: '마시기 · 무역소에 팔기', p_heal2: '마시기 · 무역소에 팔기' });
setTimeout(() => { for (const k of FPOT) if (!TRK.includes(k)) TRK.push(k); for (const k of FPOT.slice(1)) if (!TSPEC.brew.includes(k)) TSPEC.brew.push(k); }, 0);
Object.assign(STNK, {
  still: { n: '증류기', t: 10, fuel: 0, ic: 'fac/i_ess', r: [[{ herb: 3, water: 1 }, 'ess', 2]] },
  bottle: { n: '병입기', t: 6, fuel: 0, ic: 'fac/i_pheal', r: [[{ ess: 1, steel: 1 }, 'p_skin', 1], [{ ess: 1, meat: 2 }, 'p_giant', 1], [{ ess: 2, vcrystal: 1 }, 'p_invis', 1], [{ ess: 1, honey: 1 }, 'p_heal2', 2]] } });
{ const _ui = useItem3; useItem3 = function (k) { if (!FPOT.includes(k) || k === 'ess' || !bag(k)) return _ui(k); bagTake(k, 1);
  if (k === 'p_skin' || k === 'p_giant') { P.buff[k] = NOW + 180; fx('aura', P.x, P.y - 8, { follow: P, loop: 1 }); }
  if (k === 'p_invis') { P.ifr = NOW + 8; P.buff.p_invis = NOW + 8; for (const m of mobs) if (m.aggro) { m.aggro = false; m.tgt = null; } }
  if (k === 'p_heal2') { P.hp = P.mhp; P.buff.p_heal2 = NOW + 30; num(P.x, P.y - 26, 'MAX', '#7dff8a', true); }
  fx('boost', P.x, P.y - 8, { scale: 1.4 }); burst('spark', P.x, P.y - 12, 16, { up0: 40, up1: 120 }); sfx('heal', .55, 1.1); banner0(`${IT[k].n}!`, IT[k].d); save(); }; }
{ const _pd = playerDmg; playerDmg = function (mult) { const r = _pd(mult); if (Array.isArray(r) && P.buff.p_giant > NOW) r[0] *= 1.4; return r; }; }
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { if (P.buff.p_skin > NOW) d *= .6; return _hp(d, pvp); }; }
setInterval(() => { if (started && !P.dead && P.buff.p_heal2 > NOW && P.hp < P.mhp) P.hp = Math.min(P.mhp, P.hp + P.mhp * .02); if (started && P.buff.p_invis > NOW) for (const m of mobs) if (m.aggro) m.aggro = false; }, 500);
// 건설 목록
const FACB = [
  { k: 'fb_r', o: { fe: 1 }, n: '컨베이어 벨트 →', w: 0, s: 0, lv: 3, d: '공장 · 꾹 눌러 끌면 쭉 깔려요. 물건을 화살표 쪽으로 실어 날라요 (기계 → 벨트 → 기계·상자)' },
  { k: 'fb_l', o: { fe: 1 }, n: '컨베이어 벨트 ←', w: 0, s: 0, lv: 3, d: '공장 · 왼쪽으로 나르는 벨트' },
  { k: 'fb_u', o: { fe: 1 }, n: '컨베이어 벨트 ↑', w: 0, s: 0, lv: 3, d: '공장 · 위로 나르는 벨트' },
  { k: 'fb_d', o: { fe: 1 }, n: '컨베이어 벨트 ↓', w: 0, s: 0, lv: 3, d: '공장 · 아래로 나르는 벨트' },
  { k: 'fsplit', o: { fe: 2, gear: 2 }, n: '분배기', w: 0, s: 0, lv: 3, d: '공장 · 들어온 물건을 앞·왼쪽·오른쪽 벨트에 번갈아 나눠요' },
  { k: 'fsort', o: { fe: 2, gear: 2, part: 1 }, n: '분류기', w: 0, s: 0, lv: 3, d: '공장 · F로 고른 물건만 앞으로, 나머지는 옆으로 보내요' },
  { k: 'fchest', o: { pl: 6, fe: 2 }, n: '수집 상자', w: 0, s: 0, lv: 3, d: '공장 · 벨트로 들어온 물건을 모아 둬요 (최대 500개) · F: 가방에 담기' },
  { k: 'fsell', o: { pl: 10, steel: 2 }, n: '출하 상자', w: 0, s: 0, lv: 3, d: '공장 · 벨트로 들어온 물건을 F 한 번에 무역소로 팔아요 (시장까지 안 가도 돼요)' },
  { k: 'fpipe', o: { pipe: 1 }, n: '증기관', w: 0, s: 0, lv: 3, d: '공장 · 꾹 눌러 끌어 깔면 자동으로 이어져요. 보일러의 증기를 기계까지 보내요' },
  { k: 'fboiler', o: { steel: 4, pipe: 4 }, n: '증기 보일러', w: 10, s: 50, g: 400, f: 'fboiler', lv: 3, d: '공장 · 물가(5칸 안)에 지어요. 석탄을 때면 증기관으로 이어진 기계 4대를 돌려요' },
  { k: 'fdrill', o: { steel: 3, gear: 4, part: 2 }, n: '자동 드릴', w: 0, s: 0, g: 500, f: 'fdrill', lv: 3, d: '공장 · 증기 필요 · 12초마다 돌·원석을 캐서 옆 벨트로 내보내요 (최대 4대)' },
  { k: 'flogger', o: { steel: 2, gear: 4, part: 1, pl: 10 }, n: '자동 벌목기', w: 0, s: 0, g: 400, f: 'flogger', lv: 3, d: '공장 · 증기 필요 · 12초마다 통나무를 만들어 옆 벨트로 (최대 4대)' },
  { k: 'fstill', o: { steel: 3, pipe: 6, cu: 6 }, n: '증류기', w: 10, s: 0, g: 600, f: 'fstill', lv: 4, d: '물약 공장 · 증기 필요 · 약초 3 + 물 1 → 약초 정수 2' },
  { k: 'fbottle', o: { steel: 4, pipe: 4, part: 2, pl: 10 }, n: '병입기', w: 10, s: 0, g: 800, f: 'fbottle', lv: 4, d: '물약 공장 · 증기 필요 · 정수로 강철 피부·거인·투명·대회복 물약을 만들어요' }];
BUILD.push(...FACB);
Object.assign(USEN, { fboiler: '증기 보일러', fdrill: '자동 드릴', flogger: '자동 벌목기', fstill: '증류기 (정수)', fbottle: '병입기 (물약)', fchest: '수집 상자', fsell: '출하 상자', fsort: '분류기 (F: 고르기)' });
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
  if (FMACH[b.k]) { const s = stnGet('x' + pkey(b)); Object.defineProperty(s, '__bk', { value: fkey(b), enumerable: false, configurable: true, writable: true }); openStn(FMACH[b.k], 'x' + pkey(b), { b }); if (!powered(b)) later(.05, () => toast('증기가 없어요! 석탄을 땐 보일러와 증기관으로 이어 주세요')); return; }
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
function openBoiler(b) { const draw = () => { const B = facWin('증기 보일러', 'fac/i_p_tank'); B.textContent = ''; const E = FX(), st = E.bo[fkey(b)] || (E.bo[fkey(b)] = { c: 0, t: 0 }), bi = BOIL.get(fkey(b)) || {}, water = b._w ?? facNearWater(b);
    xEl(B, 'div', 'xsub', water ? (st.c > 0 ? `불타는 중 · 증기를 보내고 있어요 (돌리는 기계 ${bi.use || 0}/4대)` : '석탄이 없어 꺼졌어요') : '물가(5칸 안)가 아니라서 증기를 못 만들어요! 강·호수 옆에 지어 주세요');
    const r = xEl(B, 'div', 'xrow'); const im = document.createElement('img'); im.src = 'assets/ind/i_coal.png'; r.appendChild(im); const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', `석탄 ${st.c} / 99`); xEl(t, 'div', '', '기계가 돌 때 40초에 1개씩 타요 · 벨트로 석탄을 실어 와도 들어가요');
    const add = n => { n = Math.min(n, P.res.coal || 0, 99 - st.c); if (n <= 0) { toast(P.res.coal ? '보일러가 가득 찼어요' : '석탄이 없어요 · 숯가마에서 구워요'); return; } P.res.coal -= n; st.c += n; sfx('fire', .4); fx('smoke', (b.tx + 1.5) * TS, b.ty * TS + 6, { add: false }); save(); draw(); };
    const o = xEl(B, 'div', 'opts2'); xBtn(o, '석탄 10개 넣기', () => add(10)); xBtn(o, '석탄 전부 넣기', () => add(99));
    xEl(B, 'div', 'xsub', '증기관을 보일러에 붙여서 자동 드릴·자동 벌목기·증류기·병입기까지 이어 주세요. 기계가 보일러에 바로 붙어 있어도 돼요. 보일러 하나 = 기계 4대.'); };
  facOpen = draw; draw(); }
// ── 창: 수집 상자 · 출하 상자 ──
function openBox(b) { const sell = b.k === 'fsell'; const draw = () => { const B = facWin(sell ? '출하 상자' : '수집 상자', sell ? 'ach/Money' : 'it/chest'); B.textContent = ''; const E = FX(), g = sell ? 'sb' : 'ch', o = E[g][fkey(b)] || (E[g][fkey(b)] = {});
    const ks = Object.keys(o).filter(k => o[k] > 0); xEl(B, 'div', 'xsub', ks.length ? `들어 있는 물건 ${sumOf(o)} / 500` : '비어 있어요 · 벨트 끝에 붙이면 물건이 쌓여요');
    const gr = xEl(B, 'div', 'xgrid'); for (const k of ks) { const r = xEl(gr, 'div', 'xrow'); const im = document.createElement('img'); im.src = 'assets/' + IT[k].ic + '.png'; r.appendChild(im); const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', IT[k].n); xEl(t, 'div', '', `× ${o[k]}${sell && TRK.includes(k) ? ` · 약 ${Math.round((tpOf(k)[0] || 0) * o[k]).toLocaleString()}G` : sell ? ' · 무역소에서 안 사요' : ''}`); }
    const op = xEl(B, 'div', 'opts2');
    xBtn(op, '가방에 모두 담기', () => { let n = 0; for (const k of ks) { if (bagAdd(k, o[k])) { n += o[k]; delete o[k]; } } if (n) { num(P.x, P.y - 26, `+${n}개`, '#ffe08a', true); sfx('coin', .4, 1.2); } save(); draw(); });
    if (sell) xBtn(op, '무역소로 모두 팔기', async () => { const L = ks.filter(k => TRK.includes(k)); if (!L.length) { toast('무역소가 사는 물건이 없어요'); return; } let tot = 0;
      for (const k of L) { const n = o[k]; delete o[k]; bagAdd(k, n); const got = bagTake(k, n); save(); const r = await mkReq({ t: 'mk_tsell', k, n: got.n, s: myVT() }); if (!r || !r.ok) { bagAdd(k, got.n, got.t); toast((r && r.m) || '팔지 못했어요'); continue; } P.gold += r.g; tot += r.g; P.st.sold = (P.st.sold || 0) + r.g; P.st.fsold += r.g; MK.tp = r.tp || MK.tp; }
      if (tot) { num(P.x, P.y - 28, `+${tot.toLocaleString()}G`, '#ffd66b', true); for (let i = 0; i < 10; i++) coins.push({ x: (b.tx + .5) * TS, y: (b.ty + .5) * TS, vx: rnd(-60, 60), vy: rnd(-120, -50), z: 0, t: 0 }); sfx('coin', .6); later(.2, () => sfx('bonus', .5)); banner0('출하 완료!', `공장 물건을 ${tot.toLocaleString()}G에 팔았어요`); questTick(); }
      save(); draw(); }); };
  if (sell && !(MK.tp && Object.keys(MK.tp).length)) mkReq({ t: 'mk_open' }).then(r => { if (r && r.tp) MK.tp = r.tp; if (facOpen === draw) draw(); }).catch(() => {});
  facOpen = draw; draw(); }
// ── 창: 드릴·벌목기 ──
function openDrill(b) { const draw = () => { const dr = b.k === 'fdrill'; const B = facWin(dr ? '자동 드릴' : '자동 벌목기', dr ? 'icon/Rock' : 'icon/ToolAxe'); B.textContent = ''; const E = FX(), o = E.mb[fkey(b)] || (E.mb[fkey(b)] = {});
    xEl(B, 'div', 'xsub', b._over ? (dr ? '자동 드릴은 4대까지만 돌아가요' : '자동 벌목기는 4대까지만 돌아가요') : powered(b) ? `증기로 돌아가는 중 · ${DRILLT}초마다 하나씩 · 옆에 바깥쪽으로 나가는 벨트를 붙이면 자동으로 실어 보내요` : '증기가 없어요 · 석탄을 땐 보일러와 증기관으로 이어 주세요');
    const ks = Object.keys(o).filter(k => o[k] > 0); const gr = xEl(B, 'div', 'xgrid'); for (const k of ks) { const r = xEl(gr, 'div', 'xrow'); const im = document.createElement('img'); im.src = 'assets/' + IT[k].ic + '.png'; r.appendChild(im); const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', IT[k].n); xEl(t, 'div', '', `× ${o[k]}`); }
    if (!ks.length) xEl(B, 'div', 'xsub', '쌓인 게 없어요 (최대 30개까지 쌓여요)');
    const op = xEl(B, 'div', 'opts2'); xBtn(op, '가방에 담기', () => { let n = 0; for (const k of ks) if (bagAdd(k, o[k])) { n += o[k]; delete o[k]; } if (n) { num(P.x, P.y - 26, `+${n}개`, '#ffe08a', true); sfx('coin', .4, 1.2); } save(); draw(); }); };
  facOpen = draw; draw(); }
// ── 창: 분류기 ──
function openSorter(b) { const B = facWin('분류기 · 앞으로 보낼 물건 고르기', 'ach/Permutation'); B.textContent = ''; const E = FX(), cur = E.srt[fkey(b)];
  xEl(B, 'div', 'xsub', `지금: ${cur ? IT[cur].n + '만 앞으로, 나머지는 옆으로' : '안 골랐어요 (분배기처럼 번갈아 나눠요)'}`); const gr = xEl(B, 'div', 'xgrid');
  const L = [...new Set(['s', 'w', 'o_cu', 'o_fe', 'o_ag', 'o_au', 'cu', 'fe', 'ag', 'au', 'coal', 'steel', 'gear', 'pipe', 'part', 'pl', 'ess', 'p_skin', 'p_giant', 'p_invis', 'p_heal2'])].filter(k => IT[k]);
  for (const k of [null, ...L]) { const r = xEl(gr, 'div', 'xrow' + (cur === k ? ' on' : '')); if (k) { const im = document.createElement('img'); im.src = 'assets/' + IT[k].ic + '.png'; r.appendChild(im); } const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', k ? IT[k].n : '고르지 않기'); r.style.cursor = 'pointer'; r.addEventListener('click', () => { if (k) E.srt[fkey(b)] = k; else delete E.srt[fkey(b)]; sfx('accept', .3); save(); openSorter(b); }); } }
// 공장 퀘스트 (산업 시대 다음)
QUESTS.push(
  { id: 'f_boiler', t: '증기의 힘', goal: { k: 'st', s: 'b_fboiler', n: 1, abs: 1, t: '증기 보일러 짓기 (물가에)' }, rew: { exp: 3200, gold: 900 }, a: '이제 진짜 공장을 세울 때라네! 「증기 보일러」를 강이나 호수 옆에 짓게.\n석탄을 때면 증기가 나와서 증기관으로 이어진 기계 4대를 돌린다네.', p: 'B 건설 → 증기 보일러 (물가 5칸 안). 강철 4 · 구리 관 4 · 돌 30' },
  { id: 'f_drill', t: '혼자 캐는 드릴', goal: { k: 'st', s: 'b_fdrill', n: 1, abs: 1, t: '자동 드릴 짓고 증기관으로 잇기' }, rew: { exp: 3500, gold: 1000 }, a: '「자동 드릴」을 짓고 보일러와 증기관으로 이어 보게. 12초마다 돌과 원석을 혼자 캔다네.\n옆에 바깥으로 나가는 컨베이어 벨트를 깔면 알아서 실어 보내지.', p: 'B 건설 → 자동 드릴 · 증기관(끌어서 깔기)으로 보일러와 이어요' },
  { id: 'f_items', t: '돌아가는 컨베이어', goal: { k: 'st', s: 'fitems', n: 20, t: '기계가 벨트로 내보낸 물건 20개' }, rew: { exp: 4000, gold: 1200 }, a: '이제 기계끼리 벨트로 이어 보게. 용광로나 공작대 옆에 바깥쪽 벨트를 깔면 완성품이 혼자 실려 나간다네.\n벨트 끝에 「수집 상자」를 두면 차곡차곡 쌓이지. 20개!', p: '작업대(용광로·공작대 등) 옆에 바깥으로 향하는 벨트 → 수집 상자' },
  { id: 'f_potion', t: '물약 공장', goal: { k: 'st', s: 'potion', n: 5, t: '병입기로 물약 5병 만들기' }, rew: { exp: 5000, gold: 1600 }, a: '증류기에서 약초 3 + 물 1로 정수를 뽑고, 병입기에서 강철 피부·거인·투명·대회복 물약을 만들게.\n물약은 무역소에 비싸게 팔린다네. 5병!', p: '증류기(약초 3 + 물 1) → 병입기(정수 + 재료) · 둘 다 증기 필요' },
  { id: 'f_sell', t: '공장 사장님', goal: { k: 'st', s: 'fsold', n: 3000, t: '출하 상자로 3,000G 벌기' }, rew: { exp: 6000, gold: 2000, hp: 3 }, a: '벨트 끝에 「출하 상자」를 두면 F 한 번에 무역소로 판다네. 시장까지 안 가도 되지!\n공장으로 3,000G를 벌어 보게.', p: '출하 상자에 물건을 모아 F → 무역소로 모두 팔기' });

// ───── 조립대: 마인크래프트식 제작대(3×3) · 로봇 조립 칸 · 나만의 무기 · 공성 전차 ─────
facOB('fasm', 'asm', 5, 5, 2, 0, 4, 12, 10, 80, 80);
BUILD.push({ k: 'fasm', o: { steel: 6, part: 4, gear: 6 }, n: '조립대', w: 20, s: 0, g: 1500, f: 'fasm', lv: 4, d: '공장 · F: 3×3 제작대에 재료를 놓아 모터·장갑판·코어·팔을 만들고, 로봇 조립 칸에 부품을 끼워 로봇을 만들어요. 무기·공성 전차도 여기서' });
USEN.fasm = '조립대 (제작 · 로봇 조립)'; P.st.b_fasm = 0; P.st.robot = 0; P.st.cweap = 0; P.st.mccraft = 0; P.st.rbtier = 0;
// ── 부품: 종류(c)와 등급(t) ──
const PART = {
  rp_frame: { n: '로봇 몸통', ic: 'fac/i_p_frame', c: 'plate', t: 1 },
  r_pl1: { n: '철 장갑판', ic: 'fac/i_pl1', c: 'plate', t: 1 }, r_pl2: { n: '강철 장갑판', ic: 'fac/i_pl2', c: 'plate', t: 2 }, r_pl3: { n: '황금 장갑판', ic: 'fac/i_pl3', c: 'plate', t: 3 }, r_pl4: { n: '미스릴 장갑판', ic: 'fac/i_pl4', c: 'plate', t: 4 },
  r_mo1: { n: '구리 모터', ic: 'fac/i_mo1', c: 'motor', t: 1 }, r_mo2: { n: '강철 모터', ic: 'fac/i_mo2', c: 'motor', t: 2 }, r_mo3: { n: '황금 모터', ic: 'fac/i_mo3', c: 'motor', t: 3 }, r_mo4: { n: '미스릴 모터', ic: 'fac/i_mo4', c: 'motor', t: 4 },
  rp_core: { n: '증기 코어', ic: 'fac/i_core1', c: 'core', t: 1 }, r_core2: { n: '수정 코어', ic: 'fac/i_core2', c: 'core', t: 2 }, r_core3: { n: '용암 코어', ic: 'fac/i_core3', c: 'core', t: 3 }, r_core4: { n: '용의 심장', ic: 'fac/i_core4', c: 'core', t: 4 },
  rp_head: { n: '전투 두뇌', ic: 'fac/i_p_head', c: 'head', d: '내 주변 몬스터를 찾아 싸워요' }, rp_head2: { n: '수집 두뇌', ic: 'fac/i_p_head2', c: 'head', d: '떨어진 물건을 주워 나에게 가져와요' },
  r_hguard: { n: '경비 두뇌', ic: 'fac/i_hguard', c: 'head', d: '우리 기지에 남아 습격해 온 적을 막아요' }, r_hsiege: { n: '공성 두뇌', ic: 'fac/i_hsiege', c: 'head', d: '침략할 때 적 건물부터 부숴요 (건물 피해 2배)' },
  rp_drill: { n: '드릴 팔', ic: 'fac/i_p_drill', c: 'arm', d: '빠르게 연속으로 찔러요' }, rp_saw: { n: '회전 톱날 팔', ic: 'fac/i_p_saw', c: 'arm', d: '주변 적을 한꺼번에 베어요' },
  rp_cannon: { n: '증기 대포 팔', ic: 'fac/i_p_cannon', c: 'arm', d: '멀리서 포탄 · 주변까지 폭발 · 건물에 강해요' }, rp_claw: { n: '자석 집게 팔', ic: 'fac/i_p_arm', c: 'arm', d: '주변 물건을 끌어당기고 집게로 꽉' },
  r_flame: { n: '화염 방사기 팔', ic: 'fac/i_flame', c: 'arm', d: '앞쪽을 불바다로 · 계속 타는 피해' }, r_laser: { n: '레이저 포 팔', ic: 'fac/i_laser', c: 'arm', d: '아주 멀리 · 한 줄로 꿰뚫는 광선' },
  r_shield: { n: '방패 팔', ic: 'fac/i_shield', c: 'arm', d: '곁에 있으면 내가 받는 피해 -20%' }, r_heal: { n: '수리 팔', ic: 'fac/i_heal', c: 'arm', d: '3초마다 내 체력 회복' }, r_ram: { n: '파성추 팔', ic: 'fac/i_ram', c: 'arm', d: '건물 피해 4배 · 침략의 주인공' },
  rp_leg: { n: '로봇 다리', ic: 'fac/i_p_leg', c: 'leg', d: '보통 속도' }, r_wheel: { n: '바퀴', ic: 'fac/i_wheel', c: 'leg', d: '아주 빨라요' }, r_tread: { n: '무한궤도', ic: 'fac/i_tread', c: 'leg', d: '느리지만 힘 +30%' }, r_hover: { n: '부유 장치', ic: 'fac/i_hover', c: 'leg', d: '물·벽 위로 떠다녀요' } };
Object.assign(PART, {
  g_titan: { n: '타이탄 뼈대', ic: 'mech/i_titan', c: 'plate', t: 2, g: 'titan', d: '거신 · 균형형 · 몸통 칸에 끼우면 직접 타는 거대 로봇이 돼요' },
  g_golem: { n: '골렘 뼈대', ic: 'mech/i_golem', c: 'plate', t: 2, g: 'golem', d: '거신 · 중장갑 · 느리지만 단단하고 건물을 잘 부숴요' },
  g_stinger: { n: '스팅어 뼈대', ic: 'mech/i_stinger', c: 'plate', t: 2, g: 'stinger', d: '거신 · 고속형 · 빠르고 기술을 자주 써요' } });
const PCAT = { plate: '장갑판', motor: '모터', core: '코어', head: '두뇌', arm: '팔', leg: '다리' };
for (const k in PART) { const p = PART[k]; IT[k] = { n: p.n, ic: p.ic, res: 1, d: `로봇 부품 · ${PCAT[p.c]}${p.t ? ` · ${p.t}등급` : ''}${p.d ? ' · ' + p.d : ''}` }; IMGS['ic_' + k] = p.ic; if (!RESK.includes(k)) { RESK.push(k); RESL.push([k, p.n, null]); } ORN[k] = p.n; P.res[k] = P.res[k] || 0; USE[k] = '조립대 로봇 조립 칸에 끼워요'; }
IT.r_tank = { n: '공성 전차', ic: 'fac/i_tank', use: '출동', d: '침략 중에 쓰면 증기 전차가 나와서 75초 동안 적 건물을 포격해요' }; IMGS.ic_r_tank = 'fac/i_tank'; USE.r_tank = '침략 중에 사용 (가방에서)'; GET.r_tank = '조립대 제작대';
for (const c of ['grey', 'green', 'blue', 'red', 'orange']) IMGS['FAC_tank_' + c] = 'fac/tank_' + c;
for (const c of ['RobotGreen', 'RobotGrey', 'RobotCamouflage']) { IMGS['c_' + c] = 'c/' + c; IMGS['f_' + c] = 'c/' + c + '_f'; }
IMGS.ic__rball = 'it/CanonBall';
// ── 제작대 조합법 (3×3 · 모양대로 · 어느 자리에 놓아도 돼요) ──
window.__GIANT = false; /* 거신은 보류 (true로 바꾸면 다시 켜져요) */ const MCR = [];
const R = (o, n, rows, m, g) => (g !== '거신' || window.__GIANT) && MCR.push({ o, n, rows, m, g });
const MET = [['fe', 1], ['steel', 2], ['au', 3], ['mi', 4]];
for (const [k, t] of MET) R('r_pl' + t, 2, ['XX', 'XX'], { X: k }, '부품');
for (const [k, t] of MET) R('r_mo' + t, 1, ['.X.', 'PGP', '.X.'], { X: k, P: 'pipe', G: 'gear' }, '부품');
R('rp_core', 1, ['PEP'], { P: 'pipe', E: 'engine' }, '부품'); R('r_core2', 1, ['.G.', 'GCG', '.G.'], { G: 'gem', C: 'rp_core' }, '부품');
R('r_core3', 1, ['.S.', 'TCT', '.S.'], { S: 'sunst', T: 'steel', C: 'r_core2' }, '부품'); R('r_core4', 1, ['MDM', 'MCM'], { M: 'mi', D: 'dcore', C: 'r_core3' }, '부품');
R('rp_frame', 1, ['SSS', '.P.'], { S: 'steel', P: 'part' }, '부품');
R('rp_head', 1, ['PGP'], { P: 'part', G: 'gem' }, '두뇌'); R('rp_head2', 1, ['PAP'], { P: 'part', A: 'au' }, '두뇌');
R('r_hguard', 1, ['SPS', '.G.'], { S: 'steel', P: 'part', G: 'gem' }, '두뇌'); R('r_hsiege', 1, ['SES', '.P.'], { S: 'steel', E: 'engine', P: 'part' }, '두뇌');
R('rp_drill', 1, ['S', 'S', 'G'], { S: 'steel', G: 'gear' }, '팔'); R('rp_saw', 1, ['GSG', '.F.'], { G: 'gear', S: 'steel', F: 'fe' }, '팔');
R('rp_cannon', 1, ['PPP', 'SCS'], { P: 'pipe', S: 'steel', C: 'coal' }, '팔'); R('rp_claw', 1, ['F.F', '.C.', '.G.'], { F: 'fe', C: 'cu', G: 'gear' }, '팔');
R('r_flame', 1, ['CCC', 'PSP'], { C: 'coal', P: 'pipe', S: 'steel' }, '팔'); R('r_laser', 1, ['GGG', '.P.'], { G: 'gem', P: 'part' }, '팔');
R('r_shield', 1, ['SSS', 'SSS', '.S.'], { S: 'steel' }, '팔'); R('r_heal', 1, ['HNH', '.P.'], { H: 'herb', N: 'honey', P: 'part' }, '팔'); R('r_ram', 1, ['SS.', 'SES'], { S: 'steel', E: 'engine' }, '팔');
R('rp_leg', 1, ['S.S', 'G.G'], { S: 'steel', G: 'gear' }, '다리'); R('r_wheel', 1, ['G.G', 'FFF'], { G: 'gear', F: 'fe' }, '다리'); R('r_tread', 1, ['SSS', 'GGG'], { S: 'steel', G: 'gear' }, '다리'); R('r_hover', 1, ['.V.', 'PEP'], { V: 'vcrystal', P: 'pipe', E: 'engine' }, '다리');
R('r_tank', 1, ['SSS', 'MEM', 'W.W'], { S: 'steel', M: 'r_mo2', E: 'engine', W: 'r_wheel' }, '전쟁');
R('g_titan', 1, ['PEP', 'MCM', 'PEP'], { P: 'r_pl2', E: 'engine', M: 'r_mo2', C: 'rp_core' }, '거신'); R('g_golem', 1, ['PPP', 'ECE', 'MPM'], { P: 'r_pl2', E: 'engine', M: 'r_mo2', C: 'rp_core' }, '거신'); R('g_stinger', 1, ['.P.', 'MCM', 'PEP'], { P: 'r_pl2', E: 'engine', M: 'r_mo2', C: 'rp_core' }, '거신');
// 무기 모양 (X = 금속 · G = 손잡이 · 맨 위 X 자리에 불꽃·얼음·번개·엔진을 넣으면 핵)
const CWSH = { blade: ['X', 'X', 'G'], axe: ['XX', 'XG', '.G'], hammer: ['XXX', '.G.', '.G.'], lance: ['..X', '.G.', 'G..'], gun: ['XXX', '.PG'] };
const CWMET = { fe: -.2, steel: 0, au: .15, mi: .4 }, CWGRIP = { pl: 'wood', steel: 'steel', au: 'gold', mi: 'mith' }, CWENH = { sunst: 'fire', frost: 'ice', vcrystal: 'bolt', engine: 'eng' };
const CWB = { blade: { n: '검', pow: 1.6 }, axe: { n: '도끼', pow: 1.7, chop: 2 }, hammer: { n: '망치', pow: 2.05 }, lance: { n: '창', pow: 1.5, crit: .12 }, gun: { n: '증기총', pow: 3.0, gun: 1 } };
const CWG = { wood: { n: '나무 손잡이' }, steel: { n: '강철 손잡이', pow: .2 }, gold: { n: '황금 손잡이', pow: .1, crit: .06 }, mith: { n: '미스릴 손잡이', pow: .35 } };
const CWC = { none: { n: '맨 쇠' }, fire: { n: '불꽃 핵', pow: .3 }, ice: { n: '얼음 핵', pow: .25 }, bolt: { n: '번개 핵', pow: .2, crit: .1 }, eng: { n: '증기 엔진', pow: .6 } };
const CWMN = { fe: '철', steel: '강철', au: '황금', mi: '미스릴' };
const CWS = { blade: { none: 'Sword', fire: 'SwordFire', ice: 'SwordIce', bolt: 'KatanaThunder', eng: 'BigSwordMithril' }, axe: { none: 'Axe', fire: 'AxeSun', ice: 'Axe', bolt: 'Axe', eng: 'AxeTool' }, hammer: { none: 'Hammer', fire: 'HammerGold', ice: 'Hammer', bolt: 'Hammer', eng: 'HammerTitan' }, lance: { none: 'Lance', fire: 'LanceBronze', ice: 'LanceKnight', bolt: 'LanceStorm', eng: 'Lance2' },
  gun: { none: 'Rifle', fire: 'Shotgun', ice: 'Sniper', bolt: 'Smg', eng: 'Auto' } };
for (const b in CWS) for (const c in CWS[b]) { const w = CWS[b][c]; if (!GUNS.has(w)) { IMGS['w_' + w] = 'i/w_' + w; WNAMES.add(w); } }
function cwDef(sp) { const B = CWB[sp.b], G = CWG[sp.g], C = CWC[sp.c]; if (!B || !G || !C) return null; const w = CWS[sp.b][sp.c], mt = sp.m && CWMET[sp.m] != null ? sp.m : 'steel';
  const pow = +(B.pow + (G.pow || 0) + (C.pow || 0) + CWMET[mt]).toFixed(2), crit = (B.crit || 0) + (G.crit || 0) + (C.crit || 0);
  const d = { n: String(sp.n || `${CWMN[mt]} ${B.n}`).slice(0, 14), wp: w, pow, cw: 1, life: 30 * 1440 * MIN, rot: 7 * 1440 * MIN, deg: 1 };
  if (crit) d.crit = +crit.toFixed(2); if (B.chop) d.chop = B.chop;
  if (B.gun) { Object.assign(d, { gun: 'bullet', proj: 'bullet', bang: 1, spd: 360, cd: .75, ic: 'it/Rifle' }); if (sp.c === 'fire') Object.assign(d, { pow: +(pow * .45).toFixed(2), pellets: 5, spread: .13, cost: 2, range: .3, cd: 1.2 }); if (sp.c === 'bolt') Object.assign(d, { pow: +(pow * .5).toFixed(2), cd: .17, ic: 'it/Smg' }); if (sp.c === 'ice') Object.assign(d, { pow: +(pow * 1.5).toFixed(2), cd: 1.5, spd: 500, pierce: 1 }); if (sp.c === 'eng') Object.assign(d, { pow: +(pow * 1.2).toFixed(2), cd: 1.0, pierce: 1 }); }
  else d.ic = 'w/' + w;
  d.d = `직접 만든 무기 · ${CWMN[mt]} ${B.n} + ${G.n} + ${C.n} · 힘 ${d.pow}${d.crit ? ` · 치명 +${Math.round(d.crit * 100)}%` : ''}${d.chop ? ' · 나무 2배' : ''}${d.pellets ? ' · 산탄' : ''}${d.pierce ? ' · 관통' : ''}`; return d; }
function cwReg(sp) { const d = cwDef(sp); if (!d) return null; const k = 'cw_' + sp.id; IT[k] = d; if (!IMG['ic_' + k]) { const im = new Image(); im.src = 'assets/' + d.ic + '.png'; IMG['ic_' + k] = im; } IMGS['ic_' + k] = d.ic; USE[k] = '무기 (장착)'; GET[k] = '조립대에서 직접 만든 무기'; return k; }
EXTLH.push(E => { for (const sp of (E.cw || [])) cwReg(sp); });
// 격자 모양 맞추기: 빈 줄·칸을 잘라 내고 비교
function gridTrim(g) { const cells = []; for (let i = 0; i < 9; i++) if (g[i]) cells.push([i % 3, Math.floor(i / 3)]); if (!cells.length) return null; const x0 = Math.min(...cells.map(c => c[0])), x1 = Math.max(...cells.map(c => c[0])), y0 = Math.min(...cells.map(c => c[1])), y1 = Math.max(...cells.map(c => c[1]));
  const rows = []; for (let y = y0; y <= y1; y++) { const r = []; for (let x = x0; x <= x1; x++) r.push(g[y * 3 + x] ? g[y * 3 + x][0] : null); rows.push(r); } return rows; }
function mcMatch(g) { const T = gridTrim(g); if (!T) return null; const h = T.length, w = T[0].length;
  for (const r of MCR) { if (r.rows.length !== h || r.rows[0].length !== w) continue; let ok = true; for (let y = 0; y < h && ok; y++) for (let x = 0; x < w && ok; x++) { const ch = r.rows[y][x], k = T[y][x]; if (ch === '.') { if (k) ok = false; } else if (k !== r.m[ch]) ok = false; } if (ok) return { r, o: r.o, n: r.n }; }
  for (const b in CWSH) { const S = CWSH[b]; if (S.length !== h || S[0].length !== w) continue; let metal = null, grip = null, enh = 'none', ok = true, firstX = true;
    for (let y = 0; y < h && ok; y++) for (let x = 0; x < w && ok; x++) { const ch = S[y][x], k = T[y][x];
      if (ch === '.') { if (k) ok = false; continue; } if (!k) { ok = false; continue; }
      if (ch === 'X') { if (firstX && CWENH[k]) { enh = CWENH[k]; firstX = false; continue; } firstX = false; if (CWMET[k] == null || (metal && metal !== k)) ok = false; else metal = k; }
      else if (ch === 'G') { if (!CWGRIP[k] || (grip && grip !== k)) ok = false; else grip = k; } else if (ch === 'P') { if (k !== 'part') ok = false; } }
    if (ok && metal && grip) { const sp = { b, g: CWGRIP[grip], c: enh, m: metal }; return { w: sp, d: cwDef(sp) }; } }
  return null; }
// ── 로봇 ──
const RARM = { rp_drill: { n: '드릴', cd: .5, m: 1.2, r: 16, bld: 1 }, rp_saw: { n: '톱날', cd: 1, m: 1.05, r: 30, aoe: 1, bld: 1 }, rp_cannon: { n: '대포', cd: 1.7, m: 2.3, r: 150, gun: 1, bld: 1.6 }, rp_claw: { n: '집게', cd: .9, m: 1, r: 18, mag: 1, bld: .8 },
  r_flame: { n: '화염', cd: .3, m: .4, r: 42, flame: 1, bld: .8 }, r_laser: { n: '레이저', cd: 1.2, m: 1.8, r: 175, laser: 1, bld: 1.2 }, r_shield: { n: '방패', cd: .8, m: .8, r: 16, shield: 1, bld: .6 }, r_heal: { n: '수리', cd: .9, m: .7, r: 16, heal: 1, bld: .5 }, r_ram: { n: '파성추', cd: 1.1, m: 1.3, r: 18, bld: 4 } };
const RLEG = { rp_leg: { n: '다리', sp: 1 }, r_wheel: { n: '바퀴', sp: 1.45 }, r_tread: { n: '무한궤도', sp: .85, pw: 1.3 }, r_hover: { n: '부유', sp: 1.25, fly: 1 } };
const RHEADN = { rp_head: '전투', rp_head2: '수집', r_hguard: '경비', r_hsiege: '공성' };
// 예전(첫 버전) 로봇도 그대로 돌아가게
function rbSpec(r) { if (r.v === 2) return r; return { v: 2, h: r.h || 'rp_head', c: 'rp_core', lg: 'rp_leg', arms: [r.a || 'rp_drill'], plates: ['rp_frame'], motors: [], old: r.core || 0 }; }
function rbStats(r) { const s = rbSpec(r), ts = [PART[s.c] ? PART[s.c].t : 1, ...s.plates.map(k => (PART[k] || {}).t || 1), ...s.motors.map(k => (PART[k] || {}).t || 1)], tier = clamp(Math.round(ts.reduce((a, b) => a + b, 0) / ts.length), 1, 4), leg = RLEG[s.lg] || RLEG.rp_leg;
  const pow = (6 + P.lv * 3.6) * (1 + .7 * (tier - 1)) * (1 + .12 * Math.max(0, s.plates.length - 1)) * (1 + .15 * Math.max(0, s.motors.length - 1)) * (leg.pw || 1) * (1 + .4 * (s.old || 0)) * (s.arms.length === 2 && s.arms[0] === s.arms[1] ? 1.3 : 1);
  const scale = .95 + .3 * (tier - 1) + .07 * Math.max(0, s.plates.length - 1), spd = (66 + 10 * s.motors.length) * leg.sp; return { s, tier, pow, scale, spd, leg }; }
P.st.giant = 0; const RB = []; let rbSeq = 0;
function rbSync() { const E = EXT(); const on = (E.rb || []).filter(r => r.on && !r.g).slice(0, 3); for (let i = RB.length - 1; i >= 0; i--) if (!on.includes(RB[i].rec)) RB.splice(i, 1);
  for (const r of on) { let a = RB.find(x => x.rec === r); if (!a) { a = { rec: r, x: P.x + rnd(-10, 10), y: P.y + rnd(4, 10), dir: 0, walk: 0, moving: false, atk: 0, cd: [0, 0], tg: null, __rb: 1, h: 0 }; RB.push(a); } const st = rbStats(r); Object.assign(a, { ch: r.ch || 'RobotGrey', name: r.n, st, tier: st.tier, scale: st.scale }); }
  RB.forEach((a, i) => a.slot = i); }
EXTLH.push(() => setTimeout(rbSync, 0));
// 등급 색: 1 그대로 · 2 강철(푸른빛) · 3 황금 · 4 미스릴(청록 광채)
const RTF = [null, 'hue-rotate(185deg) saturate(1.4)', 'sepia(1) saturate(3.2) hue-rotate(-12deg) brightness(1.12)', 'hue-rotate(140deg) saturate(2.2) brightness(1.25)'], RTC = new Map();
function rbSheet(ch, tier) { const im = IMG['c_' + ch]; if (!im || tier <= 1) return im; const key = ch + tier; let c = RTC.get(key); if (c) return c; c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.filter = RTF[tier - 1]; g.drawImage(im, 0, 0); RTC.set(key, c); return c; }
function drawRobot(a) { const im = rbSheet(a.ch, a.tier || 1); if (!im) return; const s = a.scale || 1, w = 16 * s, row = NOW < a.atk ? 4 : a.moving ? Math.floor(a.walk * 8) % 4 : 0, x = Math.round(a.x - w / 2 - cam.x), y = Math.round(a.y - 15 * s - cam.y);
  if (IMG.shadow) { ctx.globalAlpha = .5; ctx.drawImage(IMG.shadow, Math.round(a.x - 6 * s - cam.x), Math.round(a.y - 4 - cam.y), 12 * s, 6 * s); ctx.globalAlpha = 1; }
  ctx.drawImage(im, (a.dir | 0) * 16, row * 16, 16, 16, x, y, w, w);
  if ((a.tier || 1) >= 4) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .25 + .15 * Math.sin(NOW * 5); ctx.drawImage(im, (a.dir | 0) * 16, row * 16, 16, 16, x, y, w, w); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; } }
function drawTank(t) { const im = IMG['FAC_tank_' + (t.col || 'red')]; if (!im) return; const x = Math.round(t.x - 16 - cam.x), y = Math.round(t.y - 26 - cam.y); if (IMG.shadow) { ctx.globalAlpha = .5; ctx.drawImage(IMG.shadow, Math.round(t.x - 14 - cam.x), Math.round(t.y - 6 - cam.y), 28, 10); ctx.globalAlpha = 1; }
  ctx.save(); if (t.fl) { ctx.translate(x + 32, y); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0); } else ctx.drawImage(im, x, y); ctx.restore(); }
{ const _do = drawObj; drawObj = function (o, alpha = 1) { if (o && o.__rb) { drawRobot(o); return; } if (o && o.__tank) { drawTank(o); return; } return _do(o, alpha); }; }
// 건물 피해 (침략 중 · 내 근처 12칸 안의 적 건물만)
function rbHitB(b, d) { if (!INV) return; if (b.hp == null) b.hp = bMaxHp(b); b.hp -= d; b.shake = NOW + .25; const cx = (b.tx + b.w / 2) * TS, cy = (b.ty + b.h - .5) * TS; num(cx + rnd(-6, 6), cy - 10, Math.round(d), '#ffb27a'); burst('spark', cx, cy - 6, 3); if (b.hp < bMaxHp(b) * .5 && Math.random() < .4) fx('flam', cx + rnd(-6, 6), cy - 6, { scale: .8 }); if (b.hp <= 0) razeB(b, INV.T.id, true); }
function nearEnemyB(x, y, r) { if (!INV) return null; let best = null, bd = r; for (const b of warTargets()) { const cx = (b.tx + b.w / 2) * TS, cy = (b.ty + b.h - .5) * TS; if (Math.hypot(cx - P.x, cy - P.y) > 12 * TS) continue; const d = Math.hypot(cx - x, cy - y) - b.w * 6; if (d < bd) { bd = d; best = b; } } return best; }
const RBALL = [];
function rbFire(a, tx, ty, dmg, tgt, bld) { RBALL.push({ x: a.x, y: a.y - 10 * (a.scale || 1), tx, ty, t: 0, d: Math.hypot(tx - a.x, ty - a.y), dmg, m: tgt && tgt.tx == null ? tgt : null, b: tgt && tgt.tx != null ? tgt : null, bld }); sfx('boom2', .25, 1.4); fx('smoke', a.x, a.y - 10, { add: false, alpha: .5, scale: .5 }); }
function rbAttack(a, arm, dmg, tg, isB) { const tx = isB ? (tg.tx + tg.w / 2) * TS : tg.x, ty = isB ? (tg.ty + tg.h - .5) * TS : tg.y - 6, bm = arm.bld * (rbSpec(a.rec).h === 'r_hsiege' ? 2 : 1);
  if (arm.gun) { rbFire(a, tx, ty, dmg, tg, isB ? dmg * bm : 0); return; }
  if (arm.laser) { const n = 7; for (let i = 1; i <= n; i++) { const px = a.x + (tx - a.x) * i / n, py = a.y - 8 + (ty - a.y + 8) * i / n; later(i * .015, () => burst('spark', px, py, 2, { up0: 4, up1: 14, z0: 0 })); } fx('energy', tx, ty, { scale: 1.6 }); sfx('fireball', .25, 1.6);
    if (isB) rbHitB(tg, dmg * bm); else for (const m of mobs) { if (!hostile(m) || m.wb) continue; const t = ((m.x - a.x) * (tx - a.x) + (m.y - a.y) * (ty - a.y)) / Math.max(1, (tx - a.x) ** 2 + (ty - a.y) ** 2); if (t < 0 || t > 1.2) continue; const px = a.x + (tx - a.x) * t, py = a.y + (ty - a.y) * t; if (Math.hypot(m.x - px, m.y - py) < 14) damageMob(m, Math.round(dmg), false, a.x, a.y, 1); } return; }
  if (arm.flame) { for (let i = 0; i < 2; i++) fx('flam', tx + rnd(-8, 8), ty + rnd(-6, 6), { scale: .9 }); if (isB) rbHitB(tg, dmg * bm); else for (const m of mobs) if (hostile(m) && !m.wb && Math.hypot(m.x - tx, m.y - ty) < 22) damageMob(m, Math.round(dmg), false, a.x, a.y, 0); if (Math.random() < .3) sfx('fire', .2, 1.3); return; }
  later(.12, () => { if (isB) { fx(arm.bld >= 4 ? 'explosion' : 'cut', tx, ty, { scale: arm.bld >= 4 ? 1 : .9 }); rbHitB(tg, dmg * bm); if (arm.bld >= 4) { shake(2); sfx('boom', .35, 1.2); } else sfx('impact', .3, 1.3); return; }
    if (arm.aoe) { fx('bigspin', a.x, a.y - 8, { fps: 20, scale: .8 * (a.scale || 1) }); for (const m of mobs) if (hostile(m) && !m.wb && Math.hypot(m.x - a.x, m.y - a.y) < arm.r * (a.scale || 1) + 8) damageMob(m, Math.round(dmg), false, a.x, a.y, 1); sfx('slash2', .3, 1.3); }
    else if (!tg.dead) { fx(arm.mag ? 'claw' : 'cut', tg.x, tg.y - 8, { fps: 24 }); damageMob(tg, Math.round(dmg), Math.random() < .12, a.x, a.y, 1); burst('spark', tg.x, tg.y - 8, 4); sfx('hit', .25, 1.5); } }); }
const homeXY = () => { const b = P.home && P.home.b; return b && !homeLost() ? [(b.tx + b.w / 2) * TS, (b.ty + b.h + 1) * TS] : null; };
let rbHealT = 0;
function rbUpd(dt) { if (!started) return; for (const a of RB) { const st = a.st || rbStats(a.rec), s = st.s, head = s.h; a.moving = false;
    const guard = head === 'r_hguard' && homeXY(), base = guard ? homeXY() : [P.x, P.y];
    if (!guard && (P.dead || INTR)) { a.x = P.x; a.y = P.y + 6; continue; }
    const reachMul = a.scale || 1, arms = s.arms.map(k => RARM[k]).filter(Boolean);
    let tg = null, bd = head === 'rp_head2' ? 70 : guard ? 200 : 155; for (const m of mobs) { if (!hostile(m) || m.wb) continue; const d = Math.hypot(m.x - a.x, m.y - a.y); if (d < bd && Math.hypot(m.x - base[0], m.y - base[1]) < (guard ? 240 : 220)) { bd = d; tg = m; } }
    let tb = null; if (INV && !guard) { const b = nearEnemyB(a.x, a.y, head === 'r_hsiege' ? 400 : tg ? 0 : 300); if (b && (head === 'r_hsiege' || !tg)) { tb = b; tg = null; } }
    let goal = null; if ((head === 'rp_head2' || arms.some(x => x.mag)) && !tb) { let gb = head === 'rp_head2' ? 170 : 90; for (const g of GI) { if (g.z < -2) continue; const d = Math.hypot(g.x - a.x, g.y - a.y); if (d < gb && Math.hypot(g.x - P.x, g.y - P.y) > 14) { gb = d; goal = g; } } if (goal && head === 'rp_head2') tg = null; }
    const move = (tx, ty, sp) => { const d = Math.hypot(tx - a.x, ty - a.y); if (d < 1) return; a.dir = dirOf(tx - a.x, ty - a.y); const vx = (tx - a.x) / d * sp * dt, vy = (ty - a.y) / d * sp * dt; if (st.leg.fly) { a.x += vx; a.y += vy; a.moving = true; } else a.moving = moveEnt(a, vx, vy); };
    if (tg || tb) { const tx = tb ? (tb.tx + tb.w / 2) * TS : tg.x, ty = tb ? (tb.ty + tb.h) * TS + 4 : tg.y, d = Math.hypot(tx - a.x, ty - a.y) - (tb ? tb.w * 6 : (tg.r || 6)); a.dir = dirOf(tx - a.x, ty - a.y);
      let acted = false; arms.forEach((arm, i) => { if (NOW < (a.cd[i] || 0) || arm.heal) return; if (d > arm.r * reachMul + 4) return; a.cd[i] = NOW + arm.cd; a.atk = NOW + .3; acted = true; rbAttack(a, arm, st.pow * arm.m * rnd(.9, 1.1), tb || tg, !!tb); });
      const minR = Math.min(...arms.filter(x => !x.heal).map(x => x.r), 999) * reachMul; if (d > minR && !acted) move(tx, ty, st.spd); }
    else if (goal) { const d = Math.hypot(goal.x - a.x, goal.y - a.y); if (d > 8) move(goal.x, goal.y, st.spd * 1.3); else { goal.x = P.x; goal.y = P.y; goal.vx = goal.vy = 0; burst('spark', a.x, a.y - 8, 3); a.atk = NOW + .25; } }
    else { const ang = [2.6, .55, 1.57][a.slot % 3], tx = base[0] + Math.cos(ang) * (30 + 10 * reachMul), ty = base[1] + 6 + Math.sin(ang) * 16, d = Math.hypot(tx - a.x, ty - a.y);
      if (d > 260 && !guard) { a.x = P.x; a.y = P.y; } else if (d > 10) move(tx, ty, d > 60 ? st.spd * 1.6 : st.spd); }
    if (arms.some(x => x.mag)) for (const g of GI) { const d = Math.hypot(g.x - a.x, g.y - a.y); if (d < 70 && d > 4 && g.z >= -2) { g.x += (P.x - g.x) * Math.min(1, dt * 2); g.y += (P.y - g.y) * Math.min(1, dt * 2); } }
    if (a.moving) a.walk += dt * (st.leg.sp || 1); }
  if (NOW > rbHealT) { rbHealT = NOW + 3; let h = 0; for (const a of RB) for (const k of rbSpec(a.rec).arms) if (RARM[k] && RARM[k].heal && Math.hypot(a.x - P.x, a.y - P.y) < 80) h += .04 * (a.tier || 1); if (h && !P.dead && P.hp < P.mhp) { const v = Math.round(P.mhp * Math.min(.2, h)); P.hp = Math.min(P.mhp, P.hp + v); num(P.x, P.y - 26, '+' + v, '#7dff8a'); fx('aura', P.x, P.y - 8, { scale: .8 }); } }
  for (let i = RBALL.length - 1; i >= 0; i--) { const b = RBALL[i]; b.t += dt * 260 / Math.max(20, b.d); if (b.t >= 1) { RBALL.splice(i, 1); fx('explosion', b.tx, b.ty, { scale: b.bld ? 1.1 : .8 }); sfx('boom', .25, 1.3); shake(1); if (b.b && INV) rbHitB(b.b, b.bld); else for (const m of mobs) if (hostile(m) && !m.wb && Math.hypot(m.x - b.tx, m.y - b.ty) < 26) damageMob(m, Math.round(m === b.m ? b.dmg : b.dmg * .5), false, b.x, b.y, 1); } } }
// 방패 팔: 곁에 있으면 받는 피해 감소
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { let n = 0; for (const a of RB) for (const k of rbSpec(a.rec).arms) if (k === 'r_shield' && Math.hypot(a.x - P.x, a.y - P.y) < 70) n++; if (n) { d *= Math.max(.6, 1 - .2 * n); if (Math.random() < .3) fx('circle', P.x, P.y - 8, { scale: .8 }); } return _hp(d, pvp); }; }
// ── 공성 전차 ──
const TANKS = [];
{ const _ui = useItem3; useItem3 = function (k) { if (k !== 'r_tank') return _ui(k); if (!bag(k)) return; if (!INV) { toast('공성 전차는 다른 부족을 침략하는 중에만 출동시킬 수 있어요'); sfx('cancel', .3); return; } if (TANKS.length >= 2) { toast('전차는 한 번에 2대까지예요'); return; }
  bagTake(k, 1); TANKS.push({ __tank: 1, x: P.x - 20, y: P.y + 10, until: NOW + 75, cd: NOW + 1, col: ['grey', 'green', 'blue', 'red', 'orange'][(P.col | 0) % 5], fl: 0, h: 0 }); fx('smoke', P.x - 20, P.y, { add: false, scale: 2 }); sfx('boom', .5, .7); shake(4); banner0('공성 전차 출동!', '75초 동안 가까운 적 건물을 포격해요'); save(); }; }
function tankUpd(dt) { for (let i = TANKS.length - 1; i >= 0; i--) { const t = TANKS[i]; if (!INV || NOW > t.until) { fx('smoke', t.x, t.y - 10, { add: false, scale: 2 }); TANKS.splice(i, 1); if (INV) toast('공성 전차가 연료를 다 써서 돌아갔어요'); continue; }
    const b = nearEnemyB(t.x, t.y, 600), m = !b && INV ? INV.mobs.find(m => !m.dead && Math.hypot(m.x - t.x, m.y - t.y) < 160) : null; const tx = b ? (b.tx + b.w / 2) * TS : m ? m.x : P.x - 24, ty = b ? (b.ty + b.h) * TS + 8 : m ? m.y : P.y + 12, d = Math.hypot(tx - t.x, ty - t.y);
    t.fl = tx < t.x ? 1 : 0; if (d > (b || m ? 110 : 30)) { t.x += (tx - t.x) / d * 55 * dt; t.y += (ty - t.y) / d * 55 * dt; if (Math.random() < .1) fx('smoke', t.x + (t.fl ? 12 : -12), t.y - 14, { add: false, alpha: .5, scale: .5 }); }
    else if ((b || m) && NOW > t.cd) { t.cd = NOW + 2; const dmg = (60 + INV.lv * 8); RBALL.push({ x: t.x, y: t.y - 20, tx, ty: ty - 10, t: 0, d, dmg, m, b, bld: b ? dmg * 1.5 : 0 }); fx('explosion', t.x + (t.fl ? -14 : 14), t.y - 20, { scale: .6 }); sfx('boom', .5, .9); shake(2); } } }
// 그리기·움직이기: 매 프레임
let rbLast = performance.now();
{ const _fd = drawFarmDemo; drawFarmDemo = function () { const now = performance.now(), dt = Math.min(.1, (now - rbLast) / 1000); rbLast = now; try { rbUpd(dt); tankUpd(dt); } catch (e) { console.error(e); } const r = _fd(); const out = Array.isArray(r) ? r : [];
  for (const a of RB) out.push([a.y, 0, a]); for (const t of TANKS) out.push([t.y, 0, t]); for (const b of RBALL) { const x = b.x + (b.tx - b.x) * b.t, y = b.y + (b.ty - b.y) * b.t - Math.sin(b.t * Math.PI) * Math.min(40, b.d * .3); out.push([y + 20, 12, { k: '_rball', x, y, z: 0 }]); } return out; }; }
{ const _oh = window.__OHS; window.__OHS = () => { if (_oh) _oh(); for (const a of RB) { if (INTR) continue; const [x, y] = xSC(a.x, a.y - 18 * (a.scale || 1) - 2); xT(`${a.name} · ${a.tier || 1}등급`, x, y, ['#d8e4ec', '#9fd0ff', '#ffd66b', '#8ff8ff'][(a.tier || 1) - 1]); } }; }
// 다른 사람 화면에도 (모양·크기·등급·이름)
X2.rb = () => RB.length && !INTR ? RB.map(a => [a.ch, Math.round(a.x), Math.round(a.y), a.dir, a.moving ? 1 : 0, String(a.name).slice(0, 12), Math.round((a.scale || 1) * 10), a.tier || 1]) : null;
{ const _fd = drawFarmDemo; drawFarmDemo = function () { const r = _fd(); const out = Array.isArray(r) ? r : []; for (const [, o] of others) { const L = o.x2 && Array.isArray(o.x2.rb) ? o.x2.rb.slice(0, 3) : null; if (!L) { o.rbe = null; continue; } o.rbe = o.rbe || []; o.rbe.length = L.length;
    L.forEach((v, i) => { if (!Array.isArray(v) || !/^Robot(Green|Grey|Camouflage)$/.test(v[0])) return; const e = o.rbe[i] || (o.rbe[i] = { x: v[1], y: v[2], walk: 0, atk: 0, __rb: 1, h: 0 }); e.ch = v[0]; e.x += (v[1] - e.x) * .25; e.y += (v[2] - e.y) * .25; e.dir = v[3] | 0; e.moving = !!v[4]; if (e.moving) e.walk += .016; e.name = censor(String(v[5] || '')); e.scale = clamp((+v[6] || 10) / 10, .8, 2.4); e.tier = clamp(v[7] | 0, 1, 4); out.push([e.y, 0, e]); }); } return out; }; }
{ const _od = window.__OHD; window.__OHD = (o, x, y) => { if (_od) _od(o, x, y); for (const e of (o.rbe || [])) if (e && e.ch) { const [ex, ey] = xSC(e.x, e.y - 18 * (e.scale || 1) - 2); xT(`${e.name} · ${e.tier}등급`, ex, ey, '#bfe6ff'); } }; }
// ───── 조립대 창 (마인크래프트식) ─────
{ const st = document.createElement('style'); st.textContent = `.win.mcw{width:min(900px,98vw);max-width:98vw}.mcw .xbody{gap:8px}
.mcmain{display:flex;gap:8px;align-items:stretch}.mcpanel{border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_bg_2.png) 5 fill/8px/0 stretch;image-rendering:pixelated;padding:4px 6px;color:#fff4dc}
.mcpanel h5{margin:0 0 6px;font-size:13px;color:#ffd66b;text-align:left;font-weight:bold}.mcgrid{display:grid;gap:3px}
.mcs{width:44px;height:44px;box-sizing:border-box;border:6px solid transparent;border-image:url(assets/ui/wood/inventory_cell.png) 4 fill/6px/0 stretch;image-rendering:pixelated;position:relative;cursor:pointer;display:grid;place-items:center;user-select:none;-webkit-user-select:none}
.mcs:hover{filter:brightness(1.12)}.mcs img{width:28px;height:28px;object-fit:contain;image-rendering:pixelated;pointer-events:none;grid-area:1/1}.mcs i{position:absolute;right:-3px;bottom:-4px;font-style:normal;font-size:11px;color:#fff;text-shadow:1px 1px 0 #000,-1px 0 0 #000,0 -1px 0 #000;pointer-events:none}
.mcs.ghost img{opacity:.35}.mcs .ph{opacity:.25;filter:grayscale(1)}.mcs.big{width:64px;height:64px}.mcs.big img{width:42px;height:42px}.mcs.ok,.mcs.mcsel{box-shadow:0 0 0 3px #ffd66b}
.mcs small{position:absolute;left:-6px;right:-6px;top:-7px;font-size:10px;color:#fff4dc;text-shadow:1px 1px 0 #000,-1px 0 0 #000,0 -1px 0 #000;text-align:center;pointer-events:none}
.mcarrow{width:32px;height:32px;background:url(assets/ui/wood/arrow_right.png) center/contain no-repeat;image-rendering:pixelated;font-size:0}.mcrow{display:flex;align-items:center;gap:10px}.mcinv{display:grid;grid-template-columns:repeat(auto-fill,44px);gap:3px;max-height:150px;overflow-y:auto;padding:3px}
.mcbook{display:grid;grid-template-columns:repeat(auto-fill,44px);gap:3px;margin-bottom:6px;padding:3px}.mcbook .mcs.no{filter:grayscale(.7) brightness(.7)}.mcbookw{max-height:270px;overflow-y:auto}.mcpanel:has(.mcbookw){flex:1;min-width:0}
.mcinfo{font-size:12px;line-height:1.55;text-align:left;color:#ffe9c8;max-width:300px}.mcinfo b{color:#fff}.mcname{font-size:14px;font-weight:bold;color:#ffd66b;min-height:18px;text-align:left}.mcgh{font-size:12px;font-weight:bold;color:#ffc98a;text-align:left;margin:4px 0 0}
.mctabs{display:flex;gap:6px;align-items:center}.mctabs .btn{flex:0 0 auto;padding:0 12px}.mcw .btn.sel{filter:brightness(1.2);outline:3px solid #ffd66b}.mcbtns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.mcbtns .btn{flex:0 0 auto;padding:0 10px}
#mchold{position:fixed;pointer-events:none;z-index:99;width:32px;height:32px;display:none}#mchold img{width:32px;height:32px;image-rendering:pixelated}#mchold i{position:absolute;right:-2px;bottom:-4px;font-style:normal;font-size:13px;color:#fff;text-shadow:1px 1px 0 #000,-1px 0 0 #000;font-weight:bold}
.mcrb{display:flex;gap:10px;align-items:flex-start}.mcrb canvas{image-rendering:pixelated;border:8px solid transparent;border-image:url(assets/ui/wood/inventory_cell.png) 4 fill/8px/0 stretch;flex:0 0 auto}
.mclist{display:flex;flex-direction:column;gap:2px}.mcrbrow{display:flex;align-items:center;gap:10px;border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_panel_interior.png) 5 fill/8px/0 stretch;image-rendering:pixelated;padding:2px 8px;color:#fff4dc}
.mcrbrow.on{box-shadow:0 0 0 3px #ffd66b inset}.mcrbrow .t{flex:1;text-align:left;font-size:12px;line-height:1.45;color:#ffe9c8}.mcrbrow .t b{font-size:14px;color:#fff}.mcrbrow .btn{flex:0 0 auto;padding:0 10px}.mcrbrow canvas{width:64px;height:64px;image-rendering:pixelated}
.mcone{font-size:12px;display:flex;align-items:center;gap:4px;margin-left:auto;color:#3a2412}.mcpanel input[type=text],.mcpanel input:not([type]){}
@media(max-width:760px){.mcmain{flex-direction:column}.mcrb{flex-wrap:wrap}}`; document.head.appendChild(st); }
const MCH = document.createElement('div'); MCH.id = 'mchold'; document.body.appendChild(MCH); addEventListener('pointermove', e => { MCH.style.left = (e.clientX + 6) + 'px'; MCH.style.top = (e.clientY + 6) + 'px'; });
let MH = null, mcTab = 'craft', mcBook = null, mcBookLast = null, mcOne = false;
const mcG = () => { const E = EXT(); if (!Array.isArray(E.mcg) || E.mcg.length !== 9) E.mcg = Array(9).fill(null); return E.mcg; };
const RBSLOT = [['pl', 'plate', '장갑'], ['h', 'head', '두뇌'], ['pr', 'plate', '장갑'], ['al', 'arm', '팔'], ['c', 'core', '코어'], ['ar', 'arm', '팔'], ['ml', 'motor', '모터'], ['b', 'plate', '몸통'], ['mr', 'motor', '모터'], null, ['lg', 'leg', '다리'], null];
const RBPH = { plate: 'fac/i_pl1', head: 'fac/i_p_head', arm: 'fac/i_p_drill', core: 'fac/i_core1', motor: 'fac/i_mo1', leg: 'fac/i_p_leg' };
const rbG = () => { const E = EXT(); if (!E.rbg || typeof E.rbg !== 'object') E.rbg = {}; return E.rbg; };
EXTSH.push(E => { const add = (k, n) => { if (!k || !(n > 0)) return; const e = (E.it || (E.it = [])).find(x => x[0] === k); if (e) e[1] += n; else E.it.push([k, n]); }; for (const c of (E.mcg || [])) if (c) add(c[0], c[1]); for (const s in (E.rbg || {})) if (E.rbg[s]) add(E.rbg[s][0], 1); if (MH) add(MH.k, MH.n); });
function mcHoldDraw() { MCH.textContent = ''; if (!MH) { MCH.style.display = 'none'; return; } MCH.style.display = 'block'; const im = document.createElement('img'); im.src = 'assets/' + IT[MH.k].ic + '.png'; MCH.appendChild(im); if (MH.n > 1) { const i = document.createElement('i'); i.textContent = MH.n; MCH.appendChild(i); } }
function mcReturn() { if (MH) { bagAdd(MH.k, MH.n, MH.t); MH = null; mcHoldDraw(); save(); } }
setInterval(() => { const w = $('asmw'); if (MH && (!w || w.classList.contains('hidden'))) mcReturn(); }, 300);
function mcSlot(p, k, n, opt = {}) { const s = document.createElement('div'); s.className = 'mcs' + (opt.cls ? ' ' + opt.cls : ''); if (k && IT[k]) { const im = document.createElement('img'); im.src = 'assets/' + IT[k].ic + '.png'; s.appendChild(im); s.title = IT[k].n + (opt.tip ? ' · ' + opt.tip : ''); } if (n > 1) { const i = document.createElement('i'); i.textContent = n; s.appendChild(i); } if (opt.label) { const l = document.createElement('small'); l.textContent = opt.label; s.appendChild(l); }
  if (opt.click) { s.addEventListener('click', e => { e.preventDefault(); opt.click(false, e); }); s.addEventListener('contextmenu', e => { e.preventDefault(); opt.click(true, e); }); } p.appendChild(s); return s; }
const mcHave = () => { const out = {}; for (const k of RESK) if ((P.res[k] || 0) > 0) out[k] = P.res[k]; for (const e of P.inv) if (IT[e.k] && !IT[e.k].deg && e.k !== 'pack' && itQ(e) > 0) out[e.k] = (out[e.k] || 0) + e.n; return out; };
const MCUSE = new Set(); for (const r of MCR) for (const c in r.m) MCUSE.add(r.m[c]); for (const k of [...Object.keys(CWMET), ...Object.keys(CWGRIP), ...Object.keys(CWENH), 'part']) MCUSE.add(k); for (const k in PART) MCUSE.add(k);
function mcPick(k, right) { if (MH) { mcReturn(); return; } const have = bag(k); if (!have) return; const n = right || mcOne ? 1 : Math.min(have, 64); const got = bagTake(k, n); if (!got || !got.n) return; MH = { k, n: got.n, t: got.t }; mcHoldDraw(); sfx('move', .15, 1.6); }
function mcCell(arr, i, right, only) { const c = arr[i]; if (MH) { if (only && !only(MH.k)) { toast(`이 칸에는 ${only.lb}만 들어가요`); sfx('cancel', .2); return; }
    const cap = only ? 1 : 64; if (!c) { const n = right || mcOne || only ? 1 : Math.min(MH.n, cap); arr[i] = [MH.k, n]; MH.n -= n; } else if (c[0] === MH.k && !only) { const n = right || mcOne ? 1 : Math.min(MH.n, cap - c[1]); c[1] += n; MH.n -= n; } else { const sw = { k: c[0], n: c[1], t: Date.now() }; arr[i] = [MH.k, only ? 1 : MH.n]; MH.n -= only ? 1 : MH.n; if (MH.n > 0) bagAdd(MH.k, MH.n, MH.t); MH = sw; }
    if (MH && MH.n <= 0) MH = null; sfx('move', .15, 1.3); }
  else if (c) { const n = right ? Math.ceil(c[1] / 2) : c[1]; MH = { k: c[0], n, t: Date.now() }; c[1] -= n; if (c[1] <= 0) arr[i] = null; sfx('move', .15, 1.6); }
  mcHoldDraw(); save(); }
function openAsm() { const w = xWin('asmw', '조립대', 'ach/Repair'); w.classList.add('mcw'); WINS.forEach(id => id !== 'asmw' && $(id).classList.add('hidden')); w.classList.remove('hidden'); drawAsm(); }
function drawAsm() { const B = xBody('asmw'); B.textContent = ''; const E = EXT(); E.rb = E.rb || []; E.cw = E.cw || [];
  const tb = xEl(B, 'div', 'mctabs'); for (const [k, t] of [['craft', '제작대 3×3'], ['robot', '로봇 조립'], ['mine', `내 로봇 ${E.rb.length}`]]) xBtn(tb, t, () => { mcTab = k; drawAsm(); }, mcTab === k ? 'sel' : '');
  const one = xEl(tb, 'label', 'mcone'); const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = mcOne; cb.addEventListener('change', () => mcOne = cb.checked); one.append(cb, '한 개씩 옮기기');
  if (mcTab === 'craft') drawCraft(B); else if (mcTab === 'robot') drawRbAsm(B); else drawRbList(B);
  if (mcTab !== 'mine') drawInv(B); }
function drawInv(B) { const pn = xEl(B, 'div', 'mcpanel'); xEl(pn, 'h5', '', '가방 · 누르면 집어요 (오른쪽 클릭: 1개) · 손에 든 걸 여기 누르면 가방으로 돌아가요'); const g = xEl(pn, 'div', 'mcinv'); const H = mcHave();
  const ks = Object.keys(H).filter(k => MCUSE.has(k)).sort((a, b) => (PART[a] ? 1 : 0) - (PART[b] ? 1 : 0) || RESK.indexOf(a) - RESK.indexOf(b));
  for (const k of ks) mcSlot(g, k, H[k], { click: right => { mcPick(k, right); drawAsm(); } }); for (let i = ks.length; i < Math.max(18, Math.ceil(ks.length / 9) * 9); i++) mcSlot(g, null, 0, { click: () => { mcReturn(); drawAsm(); } }); }
function mcCraft(all) { let made = 0; for (let g = 0; g < (all ? 64 : 1); g++) { const G = mcG(), m = mcMatch(G); if (!m) break;
    if (m.w) { if (P.inv.length >= MAXSLOT) { toast('가방이 꽉 찼어요'); break; } const E = EXT(); E.cw = E.cw || []; if (E.cw.length >= 40) E.cw.shift(); const sp = { id: Date.now().toString(36) + (rbSeq++), ...m.w, n: null }; E.cw.push(sp); const k = cwReg(sp); bagAdd(k, 1); P.st.cweap++; } else bagAdd(m.o, m.n);
    for (let i = 0; i < 9; i++) if (G[i]) { G[i][1]--; if (G[i][1] <= 0) G[i] = null; } made++; if (m.w) { later(.1, () => celebrate(`${IT['cw_' + EXT().cw[EXT().cw.length - 1].id].n} 완성!`, '가방(I)에서 장착해요')); break; } }
  if (!made) return; P.st.mccraft += made; questTick(); save(); sfx('impact', .4, 1.5); later(.08, () => sfx('coin', .3, 1.6)); burst('spark', P.x, P.y - 12, 6 + made); num(P.x, P.y - 26, `제작 +${made}`, '#ffe08a', true); }
function drawCraft(B) { const main = xEl(B, 'div', 'mcmain'); const pn = xEl(main, 'div', 'mcpanel'); xEl(pn, 'h5', '', '제작'); const row = xEl(pn, 'div', 'mcrow'); const g = xEl(row, 'div', 'mcgrid'); g.style.gridTemplateColumns = 'repeat(3,44px)'; const G = mcG(), ghost = mcBook && G.every(c => !c) ? mcBook : null;
  for (let i = 0; i < 9; i++) { const c = G[i]; if (c) mcSlot(g, c[0], c[1], { click: right => { mcCell(G, i, right); drawAsm(); } }); else { const gk = ghost ? ghost[i] : null; mcSlot(g, gk, 0, { cls: gk ? 'ghost' : '', click: right => { mcCell(G, i, right); drawAsm(); } }); } }
  xEl(row, 'div', 'mcarrow', '→'); const m = mcMatch(G); const outK = m && !m.w ? m.o : null;
  const rs = mcSlot(row, outK, m && !m.w ? m.n : 0, { cls: 'big' + (m ? ' ok' : ''), click: (right, e) => { mcCraft(e && e.shiftKey); drawAsm(); } });
  if (m && m.w) { const im = document.createElement('img'); im.src = 'assets/' + m.d.ic + '.png'; rs.appendChild(im); rs.title = m.d.n; }
  const info = xEl(pn, 'div', 'mcinfo'); if (m) { xEl(info, 'div', 'mcname', m.w ? m.d.n : IT[m.o].n); xEl(info, 'div', '', m.w ? m.d.d : (IT[m.o].d || '')); xEl(info, 'div', '', '결과 칸을 누르면 만들어요 · Shift+클릭: 있는 만큼 전부'); } else xEl(info, 'div', '', '재료를 모양대로 놓으면 오른쪽에 결과가 나와요. 옆의 조합법을 누르면 모양이 흐리게 보이고, 「재료 채우기」로 한 번에 놓을 수 있어요.');
  const bt = xEl(pn, 'div', 'mcbtns'); xBtn(bt, '격자 비우기', () => { for (let i = 0; i < 9; i++) if (G[i]) { bagAdd(G[i][0], G[i][1]); G[i] = null; } save(); drawAsm(); });
  if (mcBook) xBtn(bt, '재료 채우기', () => { for (let i = 0; i < 9; i++) if (G[i]) { bagAdd(G[i][0], G[i][1]); G[i] = null; } const need = {}; for (const k of mcBook) if (k) need[k] = (need[k] || 0) + 1; const lack = Object.keys(need).filter(k => bag(k) < need[k]); if (lack.length) { toast('모자라요: ' + lack.map(k => `${IT[k].n} ${need[k] - bag(k)}개`).join(', ')); sfx('cancel', .3); drawAsm(); return; } for (let i = 0; i < 9; i++) if (mcBook[i]) { bagTake(mcBook[i], 1); G[i] = [mcBook[i], 1]; } sfx('move', .3, 1.4); save(); drawAsm(); });
  const bk = xEl(main, 'div', 'mcpanel'); xEl(bk, 'h5', '', '조합법 (누르면 모양 보기 · 흐린 건 재료가 모자란 것)'); const bw = xEl(bk, 'div', 'mcbookw'); const H = mcHave();
  const groups = {}; for (const r of MCR) (groups[r.g] = groups[r.g] || []).push(r);
  const wp = [['blade', '검'], ['axe', '도끼'], ['hammer', '망치'], ['lance', '창'], ['gun', '증기총']];
  for (const gname of [...(window.__GIANT ? ['거신'] : []), '부품', '팔', '두뇌', '다리', '전쟁', '무기']) { xEl(bw, 'div', 'mcgh', gname); const gg = xEl(bw, 'div', 'mcbook');
    const list = gname === '무기' ? wp.map(([b, n]) => ({ wb: b, n })) : groups[gname] || [];
    for (const r of list) { const cells = Array(9).fill(null); let ok = true; const rows = r.wb ? CWSH[r.wb].map(s => s.replace(/X/g, 'S').replace(/G/g, 'L')) : r.rows, map = r.wb ? { S: 'steel', L: 'pl', P: 'part' } : r.m;
      rows.forEach((s, y) => [...s].forEach((ch, x) => { if (ch !== '.') cells[y * 3 + x] = map[ch]; })); const need = {}; for (const k of cells) if (k) need[k] = (need[k] || 0) + 1; for (const k in need) if ((H[k] || 0) < need[k]) ok = false;
      const k = r.wb ? null : r.o; const s = mcSlot(gg, k, r.n > 1 ? r.n : 0, { cls: (ok ? '' : 'no') + (mcBookLast === r || (r.wb && mcBookLast && mcBookLast.wb === r.wb) ? ' mcsel' : ''), tip: Object.entries(need).map(([a, b]) => `${IT[a].n} ${b}`).join(' + '), click: () => { mcBook = cells; mcBookLast = r; drawAsm(); } });
      if (r.wb) { const im = document.createElement('img'); im.src = r.wb === 'gun' ? 'assets/it/Rifle.png' : 'assets/w/' + CWS[r.wb].none + '.png'; s.appendChild(im); s.title = `${r.n} · 금속(철·강철·황금·미스릴) + 손잡이(판자·강철·황금·미스릴) · 맨 위 금속 대신 불꽃 결정·얼음 결정·공허 수정·증기 기관을 넣으면 핵`; } } } }
function rbFromGrid() { const g = rbG(), k = s => g[s] ? g[s][0] : null; return { g: k('b') && PART[k('b')].g || null, v: 2, h: k('h'), c: k('c'), lg: k('lg'), arms: [k('al'), k('ar')].filter(Boolean), plates: [k('pl'), k('b'), k('pr')].filter(Boolean), motors: [k('ml'), k('mr')].filter(Boolean), okBody: !!k('b') }; }
let rbPrevT = 0;
function drawRbAsm(B) { const main = xEl(B, 'div', 'mcmain'); const pn = xEl(main, 'div', 'mcpanel'); xEl(pn, 'h5', '', '로봇 조립 칸 · 부품을 맞는 자리에 끼워요'); const g = xEl(pn, 'div', 'mcgrid'); g.style.gridTemplateColumns = 'repeat(3,50px)'; const G = rbG();
  for (const sl of RBSLOT) { if (!sl) { const e = xEl(g, 'div', ''); e.style.width = e.style.height = '50px'; continue; } const [key, cat, lb] = sl; const c = G[key], only = k => PART[k] && PART[k].c === cat && (key === 'b' || !PART[k].g); only.lb = key === 'b' ? '장갑판이나 거신 뼈대' : PCAT[cat];
    const s = mcSlot(g, c ? c[0] : null, 0, { label: lb, click: right => { const proxy = [G[key] || null]; mcCell(proxy, 0, right, only); G[key] = proxy[0]; if (!G[key]) delete G[key]; drawAsm(); } }); s.style.width = s.style.height = '50px';
    if (!c) { const im = document.createElement('img'); im.src = 'assets/' + RBPH[cat] + '.png'; im.className = 'ph'; s.appendChild(im); } }
  const spec = rbFromGrid(), miss = []; if (!spec.h) miss.push('두뇌'); if (!spec.c) miss.push('코어'); if (!spec.lg) miss.push('다리'); if (!spec.okBody) miss.push('몸통 장갑'); if (!spec.arms.length) miss.push('팔 1개 이상'); if (!spec.motors.length) miss.push('모터 1개 이상');
  const side = xEl(main, 'div', 'mcpanel'); side.style.flex = '1'; xEl(side, 'h5', '', '미리 보기'); const rb = xEl(side, 'div', 'mcrb'); const cv = document.createElement('canvas'); cv.width = cv.height = 128; cv.style.width = cv.style.height = '128px'; rb.appendChild(cv); const info = xEl(rb, 'div', 'mcinfo');
  const E = EXT(); E.rbch = E.rbch || 'RobotGrey';
  if (!miss.length) { const st = rbStats(spec); xEl(info, 'div', 'mcname', spec.g ? `거신 ${GCH[spec.g].n} · ${st.tier}등급` : `${RHEADN[spec.h]} 로봇 · ${st.tier}등급`); if (spec.g) { xEl(info, 'div', '', '직접 타고 조종해요 · V 부르기'); xEl(info, 'div', '', `장갑 ${gmMax(spec).toLocaleString()} · 공격력 ${Math.round(gmDmgOf(spec))}`); xEl(info, 'div', '', `Q 기술: ${GQ[gmArm(spec)][0]} (팔 부품에 따라 달라져요)`); xEl(info, 'div', '', 'R 차량 변신 · E 점프 강타 · 석탄으로 움직여요'); } else { xEl(info, 'div', '', `힘 ${Math.round(st.pow)} · 속도 ${Math.round(st.spd)} · 크기 ×${st.scale.toFixed(2)}`); xEl(info, 'div', '', `팔: ${spec.arms.map(k => RARM[k].n).join(' + ')}${spec.arms.length === 2 && spec.arms[0] === spec.arms[1] ? ' (쌍둥이 팔 +30%)' : ''} · 다리: ${RLEG[spec.lg].n}`); xEl(info, 'div', '', `두뇌: ${PART[spec.h].d}`); for (const k of new Set(spec.arms)) xEl(info, 'div', '', `${PART[k].n}: ${PART[k].d}`); } }
  else xEl(info, 'div', '', `더 끼워야 해요: ${miss.join(', ')}`);
  xEl(info, 'div', '', '등급은 코어·장갑판·모터 등급의 평균이에요. 높을수록 크고 세져요.');
  const cr = xEl(side, 'div', 'mcbtns'); if (spec.g) cr.style.display = 'none'; for (const [c, n] of [['RobotGrey', '회색'], ['RobotGreen', '초록'], ['RobotCamouflage', '위장']]) xBtn(cr, n, () => { E.rbch = c; drawAsm(); }, E.rbch === c ? 'sel' : '');
  const nm = document.createElement('input'); nm.maxLength = 10; nm.placeholder = '로봇 이름 (예: 깡통이)'; nm.value = E.rbnm || ''; nm.className = 'inp'; nm.style.cssText = 'width:100%;margin-top:8px;box-sizing:border-box'; nm.addEventListener('keydown', e => e.stopPropagation()); nm.addEventListener('input', () => E.rbnm = nm.value); side.appendChild(nm);
  const bt = xEl(side, 'div', 'mcbtns');
  xBtn(bt, '조립하기', () => { if (miss.length) { toast('더 끼워야 해요: ' + miss.join(', ')); sfx('cancel', .3); return; } if (E.rb.length >= 6) { toast('로봇은 6대까지 보관할 수 있어요 · 내 로봇 탭에서 분해해요'); return; }
    const n = censor((E.rbnm || '').trim().slice(0, 10)) || pick(['깡통이', '볼트', '너트', '칙칙이', '쇳덩이', '덜컹이', '삐빅이']); const st = rbStats(spec); const r = { id: Date.now().toString(36) + (rbSeq++), n, v: 2, h: spec.h, c: spec.c, lg: spec.lg, arms: spec.arms, plates: spec.plates, motors: spec.motors, ch: E.rbch, on: spec.g ? (E.rb.some(x => x.g && x.on) ? 0 : 1) : E.rb.filter(x => x.on && !x.g).length < 3 ? 1 : 0 }; if (spec.g) { r.g = spec.g; P.st.giant++; }
    E.rb.push(r); E.rbg = {}; E.rbnm = ''; P.st.robot++; P.st.rbtier = Math.max(P.st.rbtier, st.tier); rbSync(); save(); questTick(); $('asmw').classList.add('hidden');
    if (r.g) { celebrate(`거신 ${n} 완성!`, `${GCH[r.g].n} · ${st.tier}등급 · V를 누르면 하늘에서 내려와요 (석탄 필요)`); shake(12); return; }
    celebrate(`${n} 탄생! (${st.tier}등급)`, `${RHEADN[spec.h]} 두뇌 · ${spec.arms.map(k => RARM[k].n).join(' + ')} 팔 · ${RLEG[spec.lg].n} — ${r.on ? '지금부터 같이 다녀요' : '내 로봇 탭에서 출동시켜요'}`); if (st.tier >= 3) later(.5, () => { fx('pillar', P.x + 20, P.y - 18, { add: false, scale: 1.5 }); shake(8); }); });
  xBtn(bt, '칸 비우기', () => { for (const s in G) if (G[s]) bagAdd(G[s][0], 1); E.rbg = {}; save(); drawAsm(); });
  const t0 = ++rbPrevT; const anim = () => { if (t0 !== rbPrevT || !cv.isConnected) return; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 128, 128);
    if (!miss.length && spec.g) { gmBlit(c, spec.g, 'bot', Math.floor(performance.now() / 1400) % 8, 'walk', performance.now() / 1000, 64, 100, rbStats(spec).tier); requestAnimationFrame(anim); return; }
    if (!miss.length) { const st = rbStats(spec), im = rbSheet(E.rbch, st.tier); if (im) { const s = 2.6 * st.scale, w = 16 * s, fr = Math.floor(performance.now() / 160) % 4; c.drawImage(im, 0, fr * 16, 16, 16, 64 - w / 2, 118 - w, w, w); } }
    else { const im = IMG['c_' + E.rbch]; if (im) { c.globalAlpha = .25; c.drawImage(im, 0, 0, 16, 16, 32, 48, 64, 64); c.globalAlpha = 1; } } requestAnimationFrame(anim); }; anim(); }
function drawRbList(B) { const E = EXT(), L = xEl(B, 'div', 'mclist'); if (!E.rb.length) xEl(L, 'div', 'mcinfo', '아직 로봇이 없어요. 제작대에서 부품을 만들고 로봇 조립 칸에서 조립해요');
  for (const r of E.rb) { if (r.g) { gmRow(L, r); continue; } const st = rbStats(r), s = st.s; const row = xEl(L, 'div', 'mcrbrow' + (r.on ? ' on' : '')); const im = document.createElement('img'); im.src = `assets/c/${r.ch || 'RobotGrey'}_f.png`; im.style.cssText = 'width:40px;height:40px;image-rendering:pixelated'; row.appendChild(im);
    const t = xEl(row, 'div', 't'); xEl(t, 'b', '', `${r.n} · ${st.tier}등급`); xEl(t, 'div', '', `${RHEADN[s.h] || '전투'} · ${s.arms.map(k => (RARM[k] || {}).n || '').join(' + ')} · ${(RLEG[s.lg] || RLEG.rp_leg).n} · 힘 ${Math.round(st.pow)} · 크기 ×${st.scale.toFixed(2)}`);
    xBtn(row, r.on ? '쉬게 하기' : '출동', () => { if (!r.on && E.rb.filter(x => x.on && !x.g).length >= 3) { toast('같이 다니는 로봇은 3대까지예요'); return; } r.on = r.on ? 0 : 1; rbSync(); save(); drawAsm(); sfx(r.on ? 'accept' : 'move', .4); if (r.on) fx('smoke', P.x, P.y - 6, { add: false }); });
    xBtn(row, '분해', () => { if (!confirm(`${r.n}을(를) 분해할까요? 부품이 모두 돌아와요`)) return; E.rb.splice(E.rb.indexOf(r), 1); for (const k of [s.h, s.c, s.lg, ...s.arms, ...s.plates, ...s.motors]) if (k && IT[k]) bagAdd(k, 1); rbSync(); save(); drawAsm(); fx('explosion', P.x, P.y - 10, { scale: .7 }); sfx('boom2', .4); }); } }
function celebrate(title, sub) { sfx('levelup', .6); later(.15, () => sfx('boom', .45)); later(.35, () => sfx('bonus', .6)); fx('pillar', P.x, P.y - 18, { add: false, scale: 1.4 }); later(.1, () => fx('explosion', P.x, P.y - 10, { scale: 1.3 })); burst('spark', P.x, P.y - 14, 40, { up0: 90, up1: 240 }); shake(6); P.cheer = NOW + 1.6; banner0(title, sub); log(`${title} — ${sub}`, 'sys'); }
{ const _ub = useBuild; useBuild = function (b) { if (b.k === 'fasm') { openAsm(); return; } return _ub(b); }; }
QUESTS.push(
  { id: 'f_asm', t: '조립대', goal: { k: 'st', s: 'b_fasm', n: 1, abs: 1, t: '조립대 짓기 (B 건설)' }, rew: { exp: 5000, gold: 1500 }, a: '이제 기계로 「로봇」과 「나만의 무기」를 만들 수 있다네!\n조립대를 지으면 3×3 제작대에서 부품을 만들고, 로봇 조립 칸에 끼워 로봇을 조립할 수 있지. 강철 6 · 기계 부품 4 · 톱니바퀴 6.', p: 'B 건설 → 조립대 (부족이 성읍 단계)' },
  { id: 'f_motor', t: '첫 모터', goal: { k: 'st', s: 'mccraft', n: 3, t: '제작대에서 부품 3개 만들기' }, rew: { exp: 5000, gold: 1500 }, a: '조립대 제작대에 재료를 모양대로 놓아 보게. 「구리 모터」는 가운데에 톱니바퀴, 양옆에 구리 관, 위아래에 철 주괴라네.\n조합법을 누르면 모양이 흐리게 보이고 「재료 채우기」를 누르면 한 번에 놓인다네.', p: '조립대 → 제작대 3×3 → 조합법 누르고 재료 채우기 → 결과 칸 누르기' },
  { id: 'f_robot', t: '나의 첫 로봇', goal: { k: 'st', s: 'robot', n: 1, t: '로봇 조립하기' }, rew: { exp: 7000, gold: 2500, hp: 3 }, a: '로봇 조립 칸에 두뇌·코어·몸통 장갑·팔·모터·다리를 끼우면 로봇이 된다네.\n좋은 부품(강철·황금·미스릴)일수록 등급이 올라가 크고 세지지. 이름도 붙여 주게!', p: '조립대 → 로봇 조립 → 부품 끼우고 조립하기' },
  { id: 'f_robot3', t: '황금 거인', goal: { k: 'st', s: 'rbtier', n: 3, abs: 1, t: '3등급 이상 로봇 만들기' }, rew: { exp: 12000, gold: 5000 }, a: '황금 장갑판·황금 모터·용암 코어로 3등급 로봇을 만들어 보게. 몸집부터 다르다네!', p: '코어·장갑판·모터 등급 평균이 3 이상' },
  { id: 'f_cweap', t: '세상에 하나뿐인 무기', goal: { k: 'st', s: 'cweap', n: 1, t: '제작대에서 무기 만들기' }, rew: { exp: 7000, gold: 2500, mp: 3 }, a: '제작대에 금속과 손잡이를 무기 모양대로 놓아 보게. 검은 금속 두 개 아래 손잡이 하나.\n맨 위 금속 자리에 불꽃 결정이나 증기 기관을 넣으면 특별한 핵이 들어간다네!', p: '조립대 → 제작대 → 조합법의 「무기」' });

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
{ const _pw = pvpWhy; pvpWhy = function (o) { const t = tmCur(); if (t && t.st === 'live' && o && !o.dead) { const me = tmSide(t, MYID), it = tmSide(t, o.id); if (me && it && tmJoined(t, o.id)) { if (tmOut(t, MYID)) return '탈락해서 구경만 할 수 있어요'; if (tmOut(t, o.id)) return '이미 탈락한 사람이에요'; return me === it ? '같은 팀이에요' : ''; } } return _pw(o); }; }
// 대결 중 체력이 바닥나면 죽지 않고 「탈락」
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { const t = tmCur(); if (!(t && t.st === 'live' && tmSide(t, MYID) && !tmOut(t, MYID))) return _hp(d, pvp);
  const sv = P.duel, svl = P.lost, svt = P.lostT; P.duel = { id: '__tm', key: '__tm', until: 1e12 }; const _bn = banner, _lg = log, Q = []; banner = (...a) => Q.push([_bn, a]); log = (...a) => Q.push([_lg, a]); try { _hp(d, pvp); } finally { banner = _bn; log = _lg; if (P.lost !== '__tm') for (const [f, a] of Q) f(...a); const died = P.lost === '__tm'; if (P.duel && P.duel.id === '__tm') P.duel = sv; else if (died) P.duel = sv; if (died) { P.lost = svl; P.lostT = svt; TMOUT = t.id; P.hp = Math.round(P.mhp * .5); P.ifr = NOW + 3; banner0('탈락!', '팀원들을 응원해요! (대결이 끝날 때까지 공격할 수 없어요)'); sfx('cancel', .5); log('팀 대결에서 탈락했습니다', 'k'); fx('smoke', P.x, P.y - 8, { add: false, scale: 1.4 }); } } }; }
// 초대 받기 · 결과 받기
{ const _hr = handleReq; handleReq = function (o, s) { const r = _hr(o, s); const t = o.x2 && o.x2.tm; if (t && typeof t.id === 'string') {
    if ((t.A || []).concat(t.B || []).includes(MYID) && t.st === 'wait' && !TMASK.has(t.id) && !TM && !(TJ && TJ.ok) && !dlgOpen) { TMASK.add(t.id); const side = tmSide(t, MYID); sfx('alert', .5);
      showDlg({ x: P.x, y: P.y, free: true }, `${o.tb} 모험가`, IMG['f_' + (JOBS[o.job] || JOBS.none).ch], `팀 대결 초대가 왔어요! 나는 ${side === 'A' ? 'A팀' : 'B팀'} · A팀 ${t.A.length}명 vs B팀 ${t.B.length}명\n체력이 바닥나면 죽지 않고 탈락해요. 상대 팀을 모두 탈락시키면 승리! (3분)`, [
        ['수락', () => { TJ = { id: t.id, lead: o.id, ok: 1 }; TMOUT = null; closeDlg(); toast('수락했어요! 팀장이 시작하면 바로 대결이에요'); sfx('accept', .4); }], ['거절', () => { TJ = { id: t.id, lead: o.id, ok: 0, exp: NOW + 20 }; closeDlg(); }]]); }
    if (TJ && TJ.ok && TJ.id === t.id && TJ.lead === o.id) { if (t.st === 'live' && TJ.st !== 'live') { TJ.st = 'live'; tmStartFx(t); } if (t.st === 'end' && !TMDONE.has(t.id)) { TMDONE.add(t.id); tmEndFx(t); } if (t.st === 'cancel' && !TMDONE.has(t.id)) { TMDONE.add(t.id); toast('팀장이 대결을 취소했어요'); TJ = null; TMOUT = null; } } }
  if (TJ && TJ.ok && TJ.lead === o.id && !t && TJ.st === 'live') { if (!TMDONE.has(TJ.id)) toast('팀장이 대결을 끝냈어요'); TJ = null; TMOUT = null; }
  return r; }; }
{ const _dr = dropOther; dropOther = function (id) { const o = others.get(id); const r = _dr(id); if (o && TJ && TJ.lead === o.id) { if (TJ.ok) toast('팀장이 떠나서 팀 대결이 끝났어요'); TJ = null; TMOUT = null; } return r; }; }
function tmStartFx(t) { const me = tmSide(t, MYID); P.hp = P.mhp; P.ifr = NOW + 2; TMOUT = null; sfx('alert', .6); later(.2, () => sfx('boom', .4)); shake(4); fx('pillar', P.x, P.y - 18, { add: false }); banner0('팀 대결 시작!', `나는 ${me === 'A' ? 'A팀' : 'B팀'} · 상대 팀을 모두 탈락시키면 승리!`); log('팀 대결 시작 (3분)', 'k'); }
function tmEndFx(t) { const me = tmSide(t, MYID); TMOUT = null; if (!me) return; if (t.win === 'D') { banner0('무승부!', '둘 다 대단했어요 · +100G'); P.gold += 100; sfx('bonus', .4); }
  else if (t.win === me) { const g = 300 + P.lv * 6; P.gold += g; gainExp(Math.round(need(P.lv) * .06)); P.st.tmwin = (P.st.tmwin || 0) + 1; banner0('팀 승리!!', `${me === 'A' ? 'A팀' : 'B팀'} 승리 · +${g}G`); sfx('bonus', .6); later(.25, () => sfx('levelup', .5)); P.cheer = NOW + 2; fx('pillar', P.x, P.y - 18, { add: false, scale: 1.3 }); burst('spark', P.x, P.y - 14, 36, { up0: 80, up1: 220 }); shake(4); for (let i = 0; i < 14; i++) coins.push({ x: P.x, y: P.y - 4, vx: rnd(-80, 80), vy: rnd(-150, -60), z: 0, t: 0 }); }
  else { P.gold += 50; banner0('팀 패배…', '다음엔 이긴다! · 참가비 +50G'); sfx('cancel', .5); } P.hp = P.mhp; save(); }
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
  const sa = document.createElement('span'); sa.className = 'a'; sa.textContent = `A팀 ${a}`; const sb = document.createElement('span'); sb.className = 'b'; sb.textContent = `${b} B팀 `;
  el.append(sa, ` : `, sb, t.st === 'end' ? ` · ${t.win === 'D' ? '무승부' : (t.win === 'A' ? 'A팀' : 'B팀') + ' 승리!'}` : ` · ${Math.floor(L / 60)}:${String(L % 60).padStart(2, '0')}${me && tmOut(t, MYID) ? ' · 탈락' : ''}`); }, 250);
// 머리 위 [우리 팀]·[상대 팀]
window.__TML = (o, x, y) => { const t = tmCur(); if (!t || t.st === 'cancel') return false; const me = tmSide(t, MYID), it = tmSide(t, o.id); if (!me || !it || !tmJoined(t, o.id)) return false; const out = tmOut(t, o.id); xT(out ? '[탈락]' : me === it ? '[우리 팀]' : '[상대 팀]', x, y, out ? '#aaa' : me === it ? '#7ec8ff' : '#ff6a5a'); return true; };
// ── 팀 짜기 창 ──
function openTeam() { const w = xWin('teamw', '팀 대결', 'ach/Punch'); w.classList.add('tmw'); WINS.forEach(id => id !== 'teamw' && $(id).classList.add('hidden')); w.classList.remove('hidden'); drawTeam(); }
{ const st = document.createElement('style'); st.textContent = `.tmw{width:min(720px,96vw)}
.tmcols{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tmcol{border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_bg_2.png) 5 fill/8px/0 stretch;image-rendering:pixelated;padding:2px 4px;min-height:96px;display:flex;flex-direction:column;gap:3px}
.tmcol h4{margin:0 0 3px;font-size:15px;display:flex;justify-content:space-between;align-items:center}.tmcol.a h4{color:#8fd0ff;border-bottom:3px solid #4a90c8;padding-bottom:3px}.tmcol.b h4{color:#ff9a8a;border-bottom:3px solid #d8574a;padding-bottom:3px}
.tmp{display:flex;align-items:center;gap:8px;border:6px solid transparent;border-image:url(assets/ui/wood/nine_path_panel_interior.png) 5 fill/6px/0 stretch;image-rendering:pixelated;padding:1px 6px;font-size:12px;color:#fff4dc}.tmp .nm{flex:1;min-width:0;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tmp .chip{font-size:11px;color:#ffe0b0;white-space:nowrap}.tmp .chip.ok{color:#b6f05a}.tmp .chip.no{color:#ff9a8a}.tmp .chip.lead{color:#ffd66b}
.tmp button{border:6px solid transparent;border-image:url(assets/ui/wood/button_normal.png) 3 fill/6px/0 stretch;image-rendering:pixelated;background:none;font:bold 11px Galmuri11,sans-serif;color:#fff4dc;text-shadow:1px 1px 0 #4a1c08;padding:0 4px;cursor:pointer}.tmp button:hover{filter:brightness(1.15)}
.tmempty{font-size:12px;color:#ffd9a8;padding:4px 6px}.tmsec{font-size:14px;font-weight:bold;color:#7a2a10;text-align:left}
.tmnear{display:flex;flex-direction:column;gap:3px;max-height:200px;overflow-y:auto;border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_bg_2.png) 5 fill/8px/0 stretch;image-rendering:pixelated}.tmbar{display:flex;gap:6px;margin-top:4px}.tmbar .btn{flex:1}.tmbig{font-size:15px;font-weight:bold;text-align:center;padding:10px;color:#7a2a10}`; document.head.appendChild(st); }
let tmDraft = null;
function drawTeam() { const B = xBody('teamw'); B.textContent = ''; if (!room) { xEl(B, 'div', 'tmempty', '실시간 연결이 없어요'); return; }
  const cur = tmCur();
  if (cur && !TM) { xEl(B, 'div', 'tmbig', cur.st === 'wait' ? '팀장이 시작하길 기다리는 중이에요' : cur.st === 'live' ? '대결 진행 중! 화면 위 점수판을 봐요' : '대결이 끝났어요'); tmCols(B, cur, null); const op = xEl(B, 'div', 'tmbar'); xBtn(op, '대결에서 나가기', () => { TJ = null; TMOUT = null; drawTeam(); }); return; }
  if (TM && TM.st !== 'wait') { xEl(B, 'div', 'tmbig', TM.st === 'live' ? '대결 진행 중! 화면 위 점수판을 봐요' : '대결이 끝났어요'); tmCols(B, { ...TM, lead: MYID }, null); const op = xEl(B, 'div', 'tmbar'); if (TM.st === 'live') xBtn(op, '대결 취소', () => { TM.st = 'cancel'; TM.endT = NOW; TMOUT = null; drawTeam(); }); return; }
  const D = TM || tmDraft || (tmDraft = { A: [MYID], B: [] });
  xEl(B, 'div', 'xsub', '근처 모험가를 A팀·B팀에 넣고 초대를 보내요. 모두 수락하면 대결 시작. 체력이 바닥나면 죽지 않고 탈락하고, 상대 팀을 다 탈락시키면 승리예요 (3분). 이긴 팀 모두 골드·경험치를 받아요.');
  const set = (id, s) => { D.A = D.A.filter(x => x !== id); D.B = D.B.filter(x => x !== id); if (s) D[s].push(id); drawTeam(); };
  tmCols(B, { ...D, lead: MYID, id: TM ? TM.id : '' }, set);
  const L = [...others.values()].filter(o => !o.dead && !D.A.includes(o.id) && !D.B.includes(o.id)).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)).slice(0, 20);
  xEl(B, 'div', 'tmsec', `근처 모험가 ${L.length}명`); const N = xEl(B, 'div', 'tmnear');
  if (!L.length) xEl(N, 'div', 'tmempty', '근처에 다른 모험가가 없어요. 같이 하고 싶은 사람과 가까이 모여요');
  for (const o of L) { const r = xEl(N, 'div', 'tmp'); xEl(r, 'span', 'nm', `${o.tb} 모험가 · Lv.${o.lv}`); xEl(r, 'span', 'chip', far(o.x, o.y)); const a = xEl(r, 'button', '', 'A팀에'); a.type = 'button'; a.addEventListener('click', () => set(o.id, 'A')); const b = xEl(r, 'button', '', 'B팀에'); b.type = 'button'; b.addEventListener('click', () => set(o.id, 'B')); }
  const op = xEl(B, 'div', 'tmbar');
  if (!TM) xBtn(op, '초대 보내기', () => { if (!D.A.length || !D.B.length) { toast('A팀·B팀에 한 명 이상씩 넣어요'); return; } if (P.duel) { toast('맞짱 중에는 못 해요'); return; } TM = { id: MYID.slice(0, 6) + (Date.now() % 1e7).toString(36) + (tmSeq++), A: [...D.A], B: [...D.B], st: 'wait', until: 0 }; TMOUT = null; tmDraft = null; sfx('accept', .4); toast('초대를 보냈어요! 수락하면 초록색으로 바뀌어요'); drawTeam(); });
  else { const t = { ...TM, lead: MYID }, ok = [...TM.A, ...TM.B].filter(id => id !== MYID && tmJoined(t, id)).length, all = TM.A.length + TM.B.length - 1;
    xBtn(op, `대결 시작 (${ok}/${all} 수락)`, () => { for (const s of ['A', 'B']) TM[s] = TM[s].filter(id => id === MYID || tmJoined(t, id)); if (!TM.A.length || !TM.B.length) { toast('양쪽 팀에 수락한 사람이 있어야 해요'); return; } TM.st = 'live'; TM.until = Date.now() + TMLEN; $('teamw').classList.add('hidden'); tmStartFx(TM); });
    xBtn(op, '취소', () => { TM.st = 'cancel'; TM.endT = NOW; drawTeam(); }); } }
function tmCols(B, t, set) { const C = xEl(B, 'div', 'tmcols');
  for (const s of ['A', 'B']) { const col = xEl(C, 'div', 'tmcol ' + s.toLowerCase()); const h = xEl(col, 'h4', '', `${s}팀`); xEl(h, 'span', '', `${(t[s] || []).length}명`);
    if (!(t[s] || []).length) xEl(col, 'div', 'tmempty', '비어 있어요');
    for (const id of (t[s] || [])) { const r = xEl(col, 'div', 'tmp'); const o = id === MYID ? null : otherById(id); xEl(r, 'span', 'nm', id === MYID ? `나 (${tribeName()}) · Lv.${P.lv}` : o ? `${o.tb} 모험가 · Lv.${o.lv}` : '떠난 모험가');
      if (id === t.lead) xEl(r, 'span', 'chip lead', '팀장'); else if (t.id) { const j = o && o.x2 && o.x2.tj; const st = j && j.id === t.id ? (j.ok ? 'ok' : 'no') : ''; xEl(r, 'span', 'chip ' + st, st === 'ok' ? (t.st === 'live' && tmOut(t, id) ? '탈락' : '수락') : st === 'no' ? '거절' : '대답 기다리는 중'); }
      if (set) { const sw = xEl(r, 'button', '', s === 'A' ? 'B팀으로' : 'A팀으로'); sw.type = 'button'; sw.addEventListener('click', () => set(id, s === 'A' ? 'B' : 'A')); if (id !== MYID) { const x = xEl(r, 'button', '', '빼기'); x.type = 'button'; x.addEventListener('click', () => set(id, null)); } } } } }
// 팀 대결은 부족(T) 창 맨 위 버튼과 모바일 메뉴에서 열어요
{ const _ot = openTribes; openTribes = function () { const r = _ot.apply(this, arguments); try { const box = $('tribel'); if (box && !box.querySelector('.tmopen')) { const d = document.createElement('div'); d.className = 'opts2 tmopen'; xBtn(d, '팀 대결 (근처 모험가와 팀 PvP)', () => openTeam()); xBtn(d, '산업 (주문·산업력)', () => openInd()); box.insertBefore(d, box.firstChild); } } catch (e) {} return r; }; }
{ const mm = document.querySelector('#mmenu .mmg'); if (mm) { const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.textContent = '팀 대결'; b.addEventListener('click', e => { e.preventDefault(); $('mmenu').classList.add('hidden'); if (started) openTeam(); }); mm.insertBefore(b, mm.firstChild); } }
window.__x = () => ({ get P() { return P; }, gmCall, gmSkill, rustSpawn, openInd, indPow, WB, OB, TOWERS, startInvasion, foundTribe, razeB, warTargets, savePB, getINV: () => INV, TANKS, mobs, hp0: (d, p) => hurtPlayer0(d, p), others, pvpWhy, otherById, isWaterT, FT, FI, OCC, POW, BOIL, facPower, facMap, RB, rbSync, openAsm, openTeam, openBoiler, openBox, TM: () => TM, TJ: () => TJ, tmCur, EXT, powered, fkey });
window.__TRBF = id => TRB.get(id); window.__USE = k => useItem3(k); window.__UB = b => useBuild(b);

// ───── 증기 왕국: 포장도로 · 다리 · 증기 포탑 · 시계탑 · 증기 성채 · 침략 현황판 ─────
/* 그림: Pixel Crawler (Anokolisa) · Kenney Tiny Town / Tiny Factory / Tiny Battle (CC0) */
facOB('rd_cob', 'road_cob', 1, 1, 0, 0, 0); facOB('rd_brick', 'road_brick', 1, 1, 0, 0, 0); facOB('rd_steel', 'road_steel', 1, 1, 0, 0, 0);
facOB('br_wood', 'bridge_wood', 1, 1, 0, 0, 0); facOB('br_steel', 'bridge_steel', 1, 1, 0, 0, 0);
facOB('fturret', 'turret', 3, 3, 1, 1, 1); facOB('fclock', 'clock', 3, 6, 2, 0, 2, 4, 6, 48, 96); facOB('fkeep', 'keep', 9, 9, 4, 0, 8, 4, 6, 144, 144);
const ROADK = { rd_cob: 1.15, rd_brick: 1.25, rd_steel: 1.4 }, BRIDK = { br_wood: 1.1, br_steel: 1.3 };
for (const k of [...Object.keys(ROADK), ...Object.keys(BRIDK)]) { window.__PAINTK.add(k); window.__FLATK.add(k); GROUNDK.add(k); }
TOWERS.fturret = ['rock', 2.6, 210, 1.4];
BUILD.push(
  { k: 'rd_cob', n: '돌길', w: 0, s: 2, lv: 1, d: '도로 · 끌어서 깔아요 · 위를 걸으면 이동 +15%' },
  { k: 'rd_brick', o: { coal: 1 }, n: '벽돌 대로', w: 0, s: 3, lv: 2, d: '도로 · 구운 벽돌 길 · 이동 +25%' },
  { k: 'rd_steel', o: { steel: 1 }, n: '강철 포장도로', w: 0, s: 1, lv: 3, d: '도로 · 산업 시대의 강철 길 · 이동 +40%' },
  { k: 'br_wood', n: '나무 다리', w: 4, s: 0, lv: 1, d: '다리 · 강·호수 위에만 깔 수 있어요 · 헤엄치지 않고 걸어서 건너요 (부족 땅 밖에도 OK)' },
  { k: 'br_steel', o: { steel: 1, gear: 1 }, n: '강철 다리', w: 0, s: 2, lv: 3, d: '다리 · 튼튼한 철교 · 물 위를 빠르게 건너요 (이동 +30%)' },
  { k: 'fturret', o: { steel: 6, pipe: 4, part: 2 }, n: '증기 포탑', w: 0, s: 40, g: 800, f: 'fturret', lv: 3, d: '방어 · 210 거리 안의 습격 몬스터에게 포탄을 쏴요 · 다른 부족이 침략해 오면 침략자를 포격해요' },
  { k: 'fclock', o: { steel: 8, gear: 12, part: 4 }, n: '증기 시계탑', w: 40, s: 80, g: 2000, f: 'fclock', lv: 4, d: '왕국 · 우리 마을의 상징 · 근처(20칸)에서 이동 +10% · 정각마다 종이 울려요' },
  { k: 'fkeep', o: { steel: 25, engine: 4, part: 12, gear: 20 }, n: '증기 성채', w: 120, s: 250, g: 6000, f: 'fkeep', lv: 5, d: '왕국 · 증기 왕국을 선포하는 거대한 성 · 부족원 모두 경험치·골드 +15% · 한 사람에 하나' });
Object.assign(USEN, { fturret: '증기 포탑', fclock: '증기 시계탑', fkeep: '증기 성채' });
for (const k of ['rd_cob', 'rd_brick', 'rd_steel', 'br_wood', 'br_steel', 'fturret', 'fclock', 'fkeep']) P.st['b_' + k] = 0;
P.st.kingdom = 0; P.st.loot = P.st.loot || 0;
// 도로·다리 칸 지도 (내 것 + 보이는 모든 부족)
const ROADM = new Map(); window.__BRG = new Set();
function roadMap() { ROADM.clear(); window.__BRG.clear(); const add = b => { if (ROADK[b.k] || BRIDK[b.k]) { ROADM.set(K2(b.tx, b.ty), ROADK[b.k] || BRIDK[b.k]); if (BRIDK[b.k]) window.__BRG.add(K2(b.tx, b.ty)); } }; for (const b of P.builds) add(b); for (const [, w] of WB) for (const b of w.list) add(b); }
{ const _rs = rebuildSets; rebuildSets = function () { const r = _rs.apply(this, arguments); try { roadMap(); } catch (e) {} return r; }; }
// 걷는 속도: 도로·다리 위 · 시계탑 근처
setInterval(() => { if (!started || INTR) { window.__HSP = window.__ISP || 1; return; } let m = ROADM.get(K2(Math.floor(P.x / TS), Math.floor((P.y - 2) / TS))) || 1;
  if (!P.ride) for (const b of P.builds) if (b.k === 'fclock' && Math.hypot((b.tx + 1.5) * TS - P.x, (b.ty + 6) * TS - P.y) < 20 * TS) { m *= 1.1; break; } window.__HSP = m * (window.__ISP || 1); }, 120);
// 다리: 물 위에만 · 부족 땅 밖도 OK
{ const _cp = canPlace; canPlace = function (k, tx, ty) { if (!BRIDK[k]) { if (k === 'fkeep' && P.builds.some(b => b.k === 'fkeep')) return '증기 성채는 한 사람에 하나예요'; return _cp(k, tx, ty); }
  if (Math.hypot((tx + .5) * TS - P.x, (ty + .5) * TS - P.y) > 240) return '너무 멀어요'; if (P.builds.length >= MAXB) return `건물은 ${MAXB}개까지`; const lvNeed = (bdef(k) || {}).lv || 0; if (lvNeed > myLv()) return `부족이 ${TLV[lvNeed][1]} 단계가 되면 지을 수 있어요`;
  const key = K2(tx, ty); if (window.__BRG.has(key) || BO.has(key)) return '이미 다리가 있어요'; const c = tAt(tx, ty), i = li(tx, ty); if (!(c.wm[i] === 15 || (c.wm[i] > 0 && c.solid[i] === 1))) return '다리는 물 위에만 깔 수 있어요'; return ''; }; }
{ const _rs = rebuildSoon; rebuildSoon = function () { try { roadMap(); } catch (e) {} return _rs.apply(this, arguments); }; }
// 증기 포탑·시계탑·성채 F
{ const _ub = useBuild; useBuild = function (b) { if (b.k === 'fturret') { toast('증기 포탑: 습격 몬스터와 침략자를 자동으로 포격해요 (사거리 210)'); return; } if (b.k === 'fclock') { const d = new Date(); toast(`지금 ${d.getHours()}시 ${String(d.getMinutes()).padStart(2, '0')}분 · 시계탑 근처에서는 이동 +10%`); sfx('alert', .3, 1.6); return; }
  if (b.k === 'fkeep') { toast(`증기 왕국 · 부족원 모두 경험치·골드 +15% · ${kingdomOn() ? '선포됨' : ''}`); return; } return _ub(b); }; }
// 증기 왕국: 부족 안에 성채가 있으면 경험치·골드 +15%
const kingdomOn = () => { if (P.builds.some(b => b.k === 'fkeep')) return true; if (!P.tribe) return false; for (const [, w] of WB) if (w.tb === P.tribe && w.list.some(b => b.k === 'fkeep' && !RUIN.has(K2(b.tx, b.ty)))) return true; return false; };
setInterval(() => { if (!started) return; const on = kingdomOn(); window.__HEX = (on ? 1.15 : 1) * (window.__IEX || 1) * (window.__FEX || 1); window.__HGD = (on ? 1.15 : 1) * (window.__IEX || 1) * (window.__FEX || 1);
  if (on && !P.st.kingdom) { P.st.kingdom = 1; sfx('levelup', .6); later(.3, () => sfx('alert', .6, .8)); later(.6, () => sfx('boom', .4, .7)); shake(6); banner3('증기 왕국 선포!', `${tribeName()} — 부족원 모두 경험치·골드 +15%`); save(); } }, 2000);
// 정각 종소리 · 성채 굴뚝 연기
let lastHour = new Date().getHours();
setInterval(() => { if (!started || INTR || document.hidden) return; const h = new Date().getHours(); const near = P.builds.find(b => b.k === 'fclock' && Math.hypot((b.tx + 1.5) * TS - P.x, (b.ty + 6) * TS - P.y) < 30 * TS);
  if (h !== lastHour) { lastHour = h; if (near) { for (let i = 0; i < Math.min(12, (h % 12) || 12); i++) later(i * .7, () => sfx('alert', .35, .55)); log(`시계탑이 ${h}시를 알려요`, 'sys'); } }
  const all = [...P.builds]; for (const [, w] of WB) all.push(...w.list); for (const b of all) { if (b.k !== 'fkeep' || RUIN.has(K2(b.tx, b.ty))) continue; if (Math.abs((b.tx + 4.5) * TS - P.x) > 420 || Math.abs((b.ty + 3) * TS - P.y) > 320) continue; for (const x of [1.6, 7.4]) if (Math.random() < .5) fx('smoke', (b.tx + x) * TS, b.ty * TS + 20, { add: false, alpha: .6, scale: .8 }); } }, 400);
// ── 침략 현황판 ──
{ const h = document.createElement('div'); h.id = 'warhud'; h.className = 'hidden'; document.body.appendChild(h); const st = document.createElement('style'); st.textContent = `#warhud{position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:20;color:#fff4dc;border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_bg_2.png) 5 fill/8px/0 stretch;image-rendering:pixelated;padding:2px 10px;font-size:13px;pointer-events:none;text-shadow:1px 1px 0 #000;white-space:nowrap;text-align:center}
#warhud b{display:block;font-size:15px;color:#ffd66b;letter-spacing:1px}#warhud .bar{height:5px;background:#000;border-radius:3px;margin-top:3px;overflow:hidden}#warhud .bar i{display:block;height:100%;background:linear-gradient(90deg,#ff3a1a,#ffd66b)}#warhud.hidden{display:none}`; document.head.appendChild(st); }
setInterval(() => { const el = $('warhud'); if (!el) return; if (!started || !INV) { el.classList.add('hidden'); return; } el.classList.remove('hidden'); const L = Math.max(0, Math.ceil(INV.until - NOW)), alive = INV.mobs.filter(m => !m.dead && mobs.includes(m)).length, left = warTargets().filter(b => !isFlat(b.k)).length, done = INV.razed || 0;
  const loot = Object.values(INV.taken || {}).reduce((a, b) => a + b, 0); el.textContent = ''; const t = document.createElement('b'); t.textContent = `${INV.T.name} 침략 중`; el.appendChild(t);
  el.append(`남은 시간 ${Math.floor(L / 60)}:${String(L % 60).padStart(2, '0')} · 수비대 ${alive}명 · 부순 건물 ${done}채 (남은 ${left}채) · 전리품 ${loot.toLocaleString()}${INV.bonus ? ` + ${INV.bonus}G` : ''}${INV.wexp ? ` · 풍차 경험치 ${INV.wexp.toLocaleString()}` : ''}${TANKS.length ? ` · 전차 ${TANKS.length}대` : ''}`);
  const bar = document.createElement('div'); bar.className = 'bar'; const i = document.createElement('i'); i.style.width = Math.round(100 * done / Math.max(1, done + left)) + '%'; bar.appendChild(i); el.appendChild(bar); }, 250);
// 침략 효과음: 큰 건물이 무너질 때 전쟁 북
{ const _rz = razeB; razeB = function (b, tb, mine) { const r = _rz(b, tb, mine); if (mine && INV && !isWallB(b.k) && !isFlat(b.k)) { later(.4, () => sfx('boom2', .5, .6)); later(.7, () => sfx('boom2', .45, .55)); } return r; }; }
QUESTS.push(
  { id: 'k_road', t: '길을 닦자', goal: { k: 'st', s: 'b_rd_steel', n: 20, t: '강철 포장도로 20칸 깔기' }, rew: { exp: 6000, gold: 2000 }, a: '왕국에는 길이 필요하다네! 강철 포장도로를 깔면 그 위에서 40%나 빨리 달릴 수 있지.\n강 건너엔 다리를 놓게. 나무 다리·강철 다리는 물 위에만 깔린다네.', p: 'B 건설 → 강철 포장도로 (끌어서 깔기) 20칸' },
  { id: 'k_turret', t: '증기 포탑', goal: { k: 'st', s: 'b_fturret', n: 2, t: '증기 포탑 2개 짓기' }, rew: { exp: 6000, gold: 2000 }, a: '습격과 침략에 대비하게. 증기 포탑은 습격 몬스터에게, 침략해 온 적에게 포탄을 퍼붓는다네.', p: 'B 건설 → 증기 포탑 2개' },
  { id: 'k_clock', t: '시계탑', goal: { k: 'st', s: 'b_fclock', n: 1, abs: 1, t: '증기 시계탑 짓기' }, rew: { exp: 9000, gold: 3000 }, a: '마을 한가운데 시계탑을 세우게. 정각마다 종이 울리고 근처에서는 발걸음이 가벼워진다네.', p: 'B 건설 → 증기 시계탑 (부족 성읍 단계)' },
  { id: 'k_keep', t: '증기 왕국', goal: { k: 'st', s: 'b_fkeep', n: 1, abs: 1, t: '증기 성채 짓고 왕국 선포' }, rew: { exp: 20000, gold: 8000, hp: 5 }, a: '이제 거대한 「증기 성채」를 세워 증기 왕국을 선포하게! 부족원 모두 경험치와 골드를 15% 더 받는다네.\n부족이 도시 단계가 되어야 하고 강철 25 · 증기 기관 4 · 기계 부품 12 · 톱니바퀴 20이 든다네.', p: 'B 건설 → 증기 성채 (부족 도시 단계)' },
  { id: 'k_war', t: '정복 전쟁', goal: { k: 'st', s: 'loot', n: 1, t: '다른 부족 침략해서 약탈하기' }, rew: { exp: 15000, gold: 5000 }, a: '로봇과 공성 전차를 이끌고 다른 부족을 침략하게! 공성 두뇌·파성추 팔 로봇은 건물을 순식간에 무너뜨린다네.\n적의 풍차를 부수면 쌓여 있던 경험치를 빼앗을 수 있지.', p: 'T 부족 → 다른 부족 침략 · 조립대에서 공성 전차 만들기' });

// ───── 변신 거신: 직접 타고 조종하는 거대 로봇 · 산업력 · 산업 주문 · 녹슨 거신 ─────
/* 그림: Animated Mech Pack · Steampunk Turrets by Quaternius (CC0), 차량 Kenney (CC0) 모델을 도트로 뽑았어요 */
const GCH = { titan: { n: '타이탄', hp: 5, sp: 1.15, pw: 1, cd: 1, bld: 1.2, d: '균형형' }, golem: { n: '골렘', hp: 8, sp: .95, pw: 1.3, cd: 1.15, bld: 2, d: '중장갑' }, stinger: { n: '스팅어', hp: 3.6, sp: 1.45, pw: .9, cd: .7, bld: 1, d: '고속형' } };
for (const k in GCH) { IMGS['GM_' + k] = 'mech/' + k; IMGS['GV_' + k] = 'mech/' + k + '_v'; }
IMGS.GM_shadow = 'mech/shadow';
const GACT = { idle: [0, 4, 4], walk: [4, 8, 11], punch: [12, 4, 11], slash: [16, 4, 10], shoot: [20, 3, 9], jump: [23, 3, 4], hit: [26, 1, 1] };
const D8 = [[0, 1], [.7, .7], [1, 0], [.7, -.7], [0, -1], [-.7, -.7], [-1, 0], [-.7, .7]], dir8 = (x, y) => ((Math.round(Math.atan2(x, y) / (Math.PI / 4)) % 8) + 8) % 8;
// 등급 색: 2 그대로 · 1 빛바랜 · 3 황금 테 · 4 미스릴 광채 · rust 녹슨 적
const GFL = { 1: 'saturate(.55) brightness(.92)', 3: 'saturate(1.25) brightness(1.12) sepia(.18)', 4: 'brightness(1.18) saturate(1.35) hue-rotate(-14deg)', rust: 'sepia(.85) saturate(1.7) hue-rotate(-22deg) brightness(.72)' }, GSH = new Map();
function gmSheet(ch, tier, car) { const im = IMG[(car ? 'GV_' : 'GM_') + ch]; if (!im || !GFL[tier]) return im; const key = ch + tier + (car ? 'v' : ''); let c = GSH.get(key); if (c) return c; c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = GFL[tier]; g.drawImage(im, 0, 0); GSH.set(key, c); return c; }
function gmBlit(g, ch, mode, d8, act, t, x, y, tier, sx = 1, sy = 1) { const car = mode === 'car', im = gmSheet(ch, tier, car); if (!im) return; const fl = d8 > 4, row = fl ? 8 - d8 : d8, n = car ? 96 : 128, fy = car ? 62 : 99; const A = GACT[act] || GACT.idle; let f = Math.floor(t * (car ? 12 : A[2])); f = car ? (act === 'walk' ? f % 2 : 0) : act === 'idle' || act === 'walk' ? A[0] + f % A[1] : A[0] + Math.min(A[1] - 1, f);
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale((fl ? -1 : 1) * sx, sy); g.imageSmoothingEnabled = false; g.drawImage(im, f * n, row * n, n, n, -n / 2, -fy, n, n); g.restore(); }
function drawGiant(e) { const x = e.x - cam.x, y = e.y - cam.y, z = e.z || 0; if (IMG.GM_shadow) { const k = 1 / (1 + z / 90), w = (e.mode === 'car' ? 62 : 66) * k; ctx.globalAlpha = .4 * k; ctx.drawImage(IMG.GM_shadow, Math.round(x - w / 2), Math.round(y - w * .2), Math.round(w), Math.round(w * .4)); ctx.globalAlpha = 1; }
  let mode = e.mode, d = e.d8, sx = 1, sy = 1; const tr = e.trT ? (NOW - e.trT) / .7 : 2; if (tr < 1) { const k = tr < .5 ? tr * 2 : (1 - tr) * 2; sy = 1 - k * .55; sx = 1 + k * .25; d = (d + Math.floor(tr * 16)) % 8; if (tr < .5) mode = e.mode === 'car' ? 'bot' : 'car'; }
  if (e.alpha != null) ctx.globalAlpha = e.alpha; gmBlit(ctx, e.ch, mode, d, e.act, NOW - (e.at || 0), x, y - z, e.tier, sx, sy); if (e.flash > NOW) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .5; gmBlit(ctx, e.ch, mode, d, e.act, NOW - (e.at || 0), x, y - z, e.tier, sx, sy); ctx.globalCompositeOperation = 'source-over'; } ctx.globalAlpha = 1; }
// ── 타기 · 내리기 ──
P.gm = null; let gmTick0 = performance.now();
const gmRec = () => !window.__GIANT ? null : (EXT().rb || []).find(r => r.g && r.on), gmDmgOf = r => { const s = rbStats(r); return s.pow * 1.9 * GCH[r.g].pw * (window.__IGP || 1); }, gmMax = r => Math.round(P.mhp * GCH[r.g].hp * (1 + .3 * (rbStats(r).tier - 1)));
const gmBusy = () => P.duel || (tmCur() && tmCur().st === 'live');
function gmCall() { const r = gmRec(); if (!started || P.dead) return false; if (P.gm) { gmOff(); return true; } if (!r) return false;
  if (INTR) { toast('거신은 건물·동굴 안에 들어갈 수 없어요'); return true; } if (gmBusy()) { toast('맞짱·팀 대결 중에는 거신을 탈 수 없어요'); return true; } if (P.sail) { toast('배에서는 부를 수 없어요'); return true; }
  const E = EXT(); if (r.brk > Date.now()) { toast(`${r.n} 수리 중 · ${Math.ceil((r.brk - Date.now()) / 1000)}초 남음 (조립대에서 강철로 바로 고칠 수 있어요)`); sfx('cancel', .3); return true; }
  if (!(E.gfuel > 0) && !bag('coal')) { toast('석탄이 있어야 거신을 움직일 수 있어요 · 숯가마에서 구워요'); sfx('cancel', .3); return true; }
  if (P.ride) toggleRide(); const mhp = gmMax(r); P.gm = { rec: r, ch: r.g, mode: 'bot', d8: 0, act: 'jump', at: NOW, z: 300, dropT: NOW, mhp, hp: Math.max(1, Math.round(mhp * (r.hpk == null ? 1 : r.hpk))), tier: rbStats(r).tier, trT: 0, combo: 0 };
  P.moveLock = NOW + .75; P.ifr = NOW + 1.2; sfx('alert', .4, .7); banner0(`${r.n}, 기동!`, `J 주먹 · Q ${GQ[gmArm(r)][0]} · E 점프 강타 · R 차량 변신 · V 내리기`); later(.55, () => { if (!P.gm) return; P.gm.z = 0; gmShock(P.x, P.y, 62, .8); shake(12); sfx('boom', .7, .6); sfx('boom2', .5, .5); });
  P.st.gride = (P.st.gride || 0) + 1; gmBar(); return true; }
function gmOff(why) { const g = P.gm; if (!g) return; g.rec.hpk = clamp(g.hp / g.mhp, .05, 1); P.gm = null; window.__GSP = 1; fx('smoke', P.x - 14, P.y - 20, { add: false, scale: 1.6 }); fx('smoke', P.x + 14, P.y - 30, { add: false, scale: 1.6 }); sfx('jump', .4, .7); if (why) toast(why); buildBar(); gmBar(); save(); }
function gmBreak() { const g = P.gm; g.rec.hpk = .5; g.rec.brk = Date.now() + 180000; P.gm = null; window.__GSP = 1; for (let i = 0; i < 6; i++) later(i * .09, () => fx('explosion', P.x + rnd(-30, 30), P.y - rnd(0, 70), { scale: rnd(.8, 1.6) })); burst('spark', P.x, P.y - 30, 50, { up0: 90, up1: 260 }); shake(14); sfx('boom', .8, .6); P.ifr = NOW + 2.5; banner0(`${g.rec.n} 파괴!`, '3분 뒤 자동 수리 · 조립대에서 강철 8개로 바로 수리'); buildBar(); gmBar(); save(); }
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { const g = P.gm; if (!g || gmBusy()) return _hp(d, pvp); if (P.dead || NOW < P.ifr) return; g.hp -= d; g.flash = NOW + .09; P.combat = NOW; num(P.x + rnd(-14, 14), P.y - 60, Math.round(d), '#ffb27a'); sfx('impact', .3, .7); burst('spark', P.x + rnd(-14, 14), P.y - rnd(20, 60), 4); if (g.hp <= 0) gmBreak(); }; }
// ── 부수기: 지나가는 나무·바위 ──
let gmDrop = 0;
function gmCrush(x, y, r) { if (INTR) return 0; const ax = Math.floor(x / TS), ay = Math.floor(y / TS); let n = 0; for (let cy = (ay - 8) >> 5; cy <= (ay + 8) >> 5; cy++) for (let cx = (ax - 8) >> 5; cx <= (ax + 8) >> 5; cx++) { const c = TCH.get(K2(cx, cy)); if (!c) continue;
    for (const o of c.objs.slice()) { if (!o.nat || !CHOP[o.key]) continue; const ox = (o.tx + o.w / 2) * TS, oy = (o.ty + o.h) * TS - 6; if (Math.hypot(ox - x, oy - y) > r + o.w * 4) continue; n++;
      if (NOW > gmDrop) { gmDrop = NOW + 1.1; o.hp = 1; o.hcd = 0; hitObj(c, o, ox, oy); } // 재료는 1.1초에 하나만 (나머지는 그냥 짓밟아요)
      else { CUT.set(o.tx + ',' + o.ty, Date.now()); const i = c.objs.indexOf(o); if (i >= 0) c.objs.splice(i, 1); markNat(c, o, 0); burst(CHOP[o.key][0] === 'w' ? 'wood' : 'rock', ox, oy - 6, 5, { up0: 40, up1: 120 }); sfx('impact', .3, .9); } } } return n; }
{ const _mv = moveEnt; moveEnt = function (e, dx, dy) { if (e !== P || !P.gm) return _mv(e, dx, dy); if (_mv(e, dx, dy)) { return true; } gmCrush(P.x + dx * 6, P.y + dy * 6, 20); return _mv(e, dx, dy); }; }
// ── 피해 주기 ──
let GMH = 0;
function gmHit(x, y, r, dmg, kb = 2, bm = 1) { let n = 0; GMH = NOW; for (const m of mobs) { if (!hostile(m)) continue; if (Math.hypot(m.x - x, (m.y - y) * 1.2) < r + (m.r || 6)) { damageMob(m, Math.round(dmg * rnd(.9, 1.1)), Math.random() < .15, P.x, P.y, kb); n++; } }
  if (INV && P.gm) for (const b of warTargets()) { const cx = (b.tx + b.w / 2) * TS, cy = (b.ty + b.h - .5) * TS; if (Math.hypot(cx - x, cy - y) < r + b.w * 7) { rbHitB(b, dmg * bm * GCH[P.gm.ch].bld); n++; } } return n; }
function gmShock(x, y, r, k) { const g = P.gm; fx('explosion', x, y - 4, { scale: r / 34 }); fx('circle', x, y, { scale: r / 18, fps: 12 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; fx('smoke', x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .45, { add: false, alpha: .7, scale: .9 }); } burst('rock', x, y, 14, { up0: 80, up1: 200, rx: r * .6 }); if (g) gmHit(x, y, r, gmDmgOf(g.rec) * k, 4, 1); for (const m of mobs) if (hostile(m) && !m.wb && !m.t.gm && Math.hypot(m.x - x, m.y - y) < r) m.stun = Math.max(m.stun, NOW + 1.2); gmCrush(x, y, r * .7); }
const GQ = { shell: ['미사일 난사', 'fac/i_p_cannon', 5], beam: ['거신 광선', 'fac/i_laser', 6], fire: ['화염 방사', 'fac/i_flame', 6], dash: ['돌격', 'fac/i_ram', 4.5] }, gmArm = r => { const a = rbSpec(r).arms; return a.includes('r_laser') ? 'beam' : a.includes('r_flame') ? 'fire' : a.includes('r_ram') || a.includes('rp_drill') || a.includes('rp_saw') ? 'dash' : 'shell'; };
const gmAim = (R) => { let b = null, bd = R; for (const m of mobs) { if (!hostile(m)) continue; const d = Math.hypot(m.x - P.x, m.y - P.y); if (d < bd) { bd = d; b = m; } } if (!b && INV) { const t = nearEnemyB(P.x, P.y, R); if (t) b = { x: (t.tx + t.w / 2) * TS, y: (t.ty + t.h - .5) * TS, tx: t.tx, b: t }; } return b; };
function gmSkill(k) { const g = P.gm; if (P.dead || !started || placing || NOW < (P.cds[k] || 0) || NOW < P.moveLock || (g.trT && NOW - g.trT < .7)) return; const C = GCH[g.ch], dmg = gmDmgOf(g.rec);
  if (k === 'r') { P.cds.r = NOW + 1.5; g.trT = NOW; g.mode = g.mode === 'car' ? 'bot' : 'car'; g.act = 'idle'; P.moveLock = NOW + .5; sfx('impact', .5, 1.4); later(.12, () => sfx('impact', .5, .9)); later(.24, () => sfx('slash2', .4, .7)); later(.4, () => { sfx('boom2', .5, 1.1); shake(4); fx('smoke', P.x - 16, P.y, { add: false, scale: 1.2 }); fx('smoke', P.x + 16, P.y, { add: false, scale: 1.2 }); }); burst('spark', P.x, P.y - 24, 26, { up0: 40, up1: 200, rx: 24 }); $('skname').textContent = g.mode === 'car' ? '변신: 질주 모드' : '변신: 전투 모드'; skT = NOW + 1; return; }
  if (g.mode === 'car') { if (k === 'atk' || k === 'q') { if (NOW < (P.cds.q || 0)) return; P.cds.q = NOW + 4; g.boost = NOW + 1.2; sfx('boom2', .5, 1.4); shake(3); for (let i = 0; i < 5; i++) later(i * .12, () => { const v = D8[g.d8]; fx('flam', P.x - v[0] * 34, P.y - v[1] * 24 - 6, { scale: 1.2 }); }); $('skname').textContent = '부스터!'; skT = NOW + 1; } else toast('질주 모드에서는 J 부스터 · R 변신'); return; }
  const t = gmAim(k === 'q' ? 220 : 90); if (t && !moveVec()) g.d8 = dir8(t.x - P.x, t.y - P.y); const v = D8[g.d8]; P.combat = NOW;
  if (k === 'atk') { P.cds.atk = NOW + .5 * C.cd; g.act = g.combo++ % 3 === 2 ? 'slash' : 'punch'; g.at = NOW; P.atk = NOW + .3; const big = g.act === 'slash'; sfx('launch', .35, .6); later(.2, () => { if (!P.gm) return; const x = P.x + v[0] * 36, y = P.y + v[1] * 28; const n = gmHit(x, y, big ? 46 : 32, dmg * (big ? 1.5 : 1), big ? 4 : 2, 1); fx(big ? 'bigspin' : 'cut', x, y - 18, { scale: big ? 2 : 1.8, fps: 20 }); gmCrush(x, y, 22); shake(n ? 4 : 1.5); sfx(n ? 'boom2' : 'slash2', n ? .5 : .3, .8); }); return; }
  if (k === 'e') { P.cds.e = NOW + 7 * C.cd; g.act = 'jump'; g.at = NOW; g.jT = NOW; g.jv = moveVec() || (t ? v : [0, 0]); P.moveLock = NOW + .8; P.ifr = NOW + .9; sfx('jump', .6, .5); fx('smoke', P.x, P.y, { add: false, scale: 1.8 }); later(.78, () => { if (!P.gm) return; g.z = 0; g.jT = 0; shake(13); sfx('boom', .8, .55); gmShock(P.x, P.y, 86, 2.6); }); $('skname').textContent = '점프 강타!'; skT = NOW + 1; return; }
  const q = gmArm(g.rec); P.cds.q = NOW + GQ[q][2] * C.cd; g.act = 'shoot'; g.at = NOW; $('skname').textContent = GQ[q][0]; skT = NOW + 1; const src = { x: P.x, y: P.y - 30, scale: 2, rec: g.rec };
  if (q === 'shell') { for (let i = 0; i < 6; i++) later(i * .1, () => { if (!P.gm) return; const a = gmAim(230), tx = a ? a.x + rnd(-14, 14) : P.x + v[0] * rnd(110, 170) + rnd(-24, 24), ty = a ? a.y + rnd(-10, 10) : P.y + v[1] * rnd(90, 140) + rnd(-20, 20); GMH = NOW + 2; rbFire({ x: P.x + (i % 2 ? 26 : -26), y: P.y - 34, scale: 1 }, tx, ty, dmg * .8, a && a.b ? a.b : a && a.t ? a : { x: tx, y: ty, none: 1 }, a && a.b ? dmg * .8 * C.bld : 0); shake(1.5); }); }
  else if (q === 'beam') { sfx('fireball', .6, .6); for (let i = 0; i < 9; i++) later(i * .07, () => { if (!P.gm) return; for (let s = 1; s <= 7; s++) { const x = P.x + v[0] * (24 + s * 26), y = P.y + v[1] * (18 + s * 24); fx('energy', x, y - 26, { scale: 1.5, fps: 24 }); if (i % 3 === 0) gmHit(x, y, 16, dmg * .55, 1, 1); } shake(2); }); }
  else if (q === 'fire') { sfx('fire', .6, .7); for (let i = 0; i < 10; i++) later(i * .08, () => { if (!P.gm) return; const a = Math.atan2(v[1], v[0]) + (i / 9 - .5) * 1.5; for (let s = 1; s <= 3; s++) { const x = P.x + Math.cos(a) * s * 30, y = P.y + Math.sin(a) * s * 26; fx('flam', x, y - 6, { scale: 1.6 }); if (i % 2 === 0) gmHit(x, y, 18, dmg * .4, 0, 1); } }); }
  else { g.dash = NOW + .45; g.dv = v; P.ifr = NOW + .5; P.moveLock = NOW + .45; g.act = 'punch'; sfx('boom2', .5, 1.2); } }
{ const _us = useSkill; useSkill = function (k) { if (P.gm && !P.sleep) { gmSkill(k); return; } return _us(k); }; }
{ const _dg = dodge; dodge = function () { if (P.gm) return; return _dg(); }; }
{ const _pt = toggleRide; toggleRide = function (p) { if (P.gm && !P.ride) gmOff(); return _pt(p); }; }
addEventListener('keydown', e => { if (!started || chatting || e.repeat || (e.target && e.target.tagName === 'INPUT') || dlgOpen || anyWin()) return; if (keyOf(e) !== 'v') return; if (P.gm || (gmRec() && !P.ride && !P.sail)) { if (gmCall()) { e.preventDefault(); e.stopImmediatePropagation(); } } }, true);
// ── 매 프레임 ──
function gmUpd() { const now = performance.now(), dt = Math.min(.05, (now - gmTick0) / 1000); gmTick0 = now; const g = P.gm; if (!g) { window.__GSP = P.air ? 2.4 : 1; return; }
  if (P.dead) { gmOff(); return; } if (INTR) { gmOff('건물 안에서는 거신에서 내려요'); return; } if (gmBusy()) { gmOff('대결은 맨몸으로! 거신에서 내렸어요'); return; }
  const car = g.mode === 'car', boost = car && NOW < (g.boost || 0); window.__GSP = GCH[g.ch].sp * (car ? boost ? 3.6 : 2.3 : 1); P.swimT = 0;
  if (NOW - g.dropT < .55) g.z = 300 * (1 - (NOW - g.dropT) / .55); else if (g.jT) { const k = clamp((NOW - g.jT) / .78, 0, 1); g.z = Math.sin(k * Math.PI) * 74; const s = 105 * dt; moveEnt(P, g.jv[0] * s, g.jv[1] * s); } else g.z = 0;
  if (NOW < (g.dash || 0)) { moveEnt(P, g.dv[0] * 330 * dt, g.dv[1] * 330 * dt); if (NOW > (g.dhT || 0)) { g.dhT = NOW + .12; gmHit(P.x + g.dv[0] * 20, P.y + g.dv[1] * 16, 34, gmDmgOf(g.rec) * .7, 4, 1.4); gmCrush(P.x, P.y, 28); fx('smoke', P.x, P.y, { add: false, scale: 1 }); shake(2); } }
  const mv = moveVec(); if (P.moving && mv) g.d8 = dir8(mv[0], mv[1]); const busy = g.act !== 'idle' && g.act !== 'walk' && NOW - g.at < (g.act === 'jump' ? .8 : .42); if (!busy) { const a = P.moving ? 'walk' : 'idle'; if (g.act !== a) { g.act = a; g.at = NOW; } }
  if (P.moving && !car && NOW > (g.stT || 0) && !g.z) { g.stT = NOW + .36 / GCH[g.ch].sp; sfx('impact', .22, .5); shake(.9); fx('smoke', P.x + rnd(-12, 12), P.y, { add: false, alpha: .45, scale: .6 }); gmCrush(P.x, P.y, 14); }
  if (car && P.moving) { if (Math.random() < .35) { const v = D8[g.d8]; fx('smoke', P.x - v[0] * 30, P.y - v[1] * 20, { add: false, alpha: .4, scale: .6 }); } if (NOW > (g.rmT || 0)) { g.rmT = NOW + .3; const v = D8[g.d8]; if (gmHit(P.x + v[0] * 20, P.y + v[1] * 14, 24, gmDmgOf(g.rec) * (boost ? 1.6 : .7), 5, .8)) { shake(4); sfx('boom2', .5, 1); } gmCrush(P.x + v[0] * 22, P.y + v[1] * 16, 20); } }
  const E = EXT(); E.gfuel = (E.gfuel || 0) - dt * (car ? .7 : 1) * (P.moving || P.combat > NOW - 3 ? 1 : .25); if (E.gfuel <= 0) { if (bag('coal')) { bagTake('coal', 1); E.gfuel = 25; } else { E.gfuel = 0; gmOff('석탄이 떨어져서 거신이 멈췄어요'); return; } } }
{ const _fd = drawFarmDemo; drawFarmDemo = function () { try { gmUpd(); } catch (e) { console.error(e); } return _fd(); }; }
// ── 그리기 ──
{ const _dp = drawPlayerLike; drawPlayerLike = function (e, job, moving, alpha) { if (e === P) { if (P.gm) { const g = P.gm; drawGiant({ x: P.x, y: P.y, ch: g.ch, mode: g.mode, d8: g.d8, act: g.act, at: g.at, z: g.z, tier: g.tier, trT: g.trT, flash: g.flash }); return; } } else { const v = e.x2 && Array.isArray(e.x2.gm) ? e.x2.gm : null; if (v && GCH[v[0]]) { const q = e.gmv || (e.gmv = {}); if (q.mode && q.mode !== (v[1] ? 'car' : 'bot')) q.trT = NOW; if (q.act !== v[3]) { q.act = v[3]; q.at = NOW; } q.mode = v[1] ? 'car' : 'bot'; drawGiant({ x: e.x, y: e.y, ch: v[0], mode: q.mode, d8: clamp(v[2] | 0, 0, 7), act: GACT[v[3]] ? v[3] : 'idle', at: q.at, z: clamp(+v[4] || 0, 0, 300), tier: clamp(v[5] | 0, 1, 4), trT: q.trT, flash: e.flash }); return; } e.gmv = null; } return _dp(e, job, moving, alpha); }; }
X2.gm = () => P.gm ? [P.gm.ch, P.gm.mode === 'car' ? 1 : 0, P.gm.d8, P.gm.act, Math.round(P.gm.z), P.gm.tier, Math.round(P.gm.hp / P.gm.mhp * 100), String(P.gm.rec.n).slice(0, 10)] : null;
{ const _oh = window.__OHS; window.__OHS = () => { if (_oh) _oh(); const g = P.gm; if (g && !g.z) { const [x, y] = xSC(P.x, P.y - (g.mode === 'car' ? 44 : 92)); xT(`${g.rec.n}`, x, y, '#ffd66b'); gmHpBar(x, y + 4 * DPR, g.hp / g.mhp); } }; }
{ const _od = window.__OHD; window.__OHD = (o, x, y) => { if (_od) _od(o, x, y); const v = o.x2 && Array.isArray(o.x2.gm) ? o.x2.gm : null; if (v && GCH[v[0]]) { const [gx, gy] = xSC(o.x, o.y - (v[1] ? 44 : 92)); xT(`거신 ${censor(String(v[7] || ''))}`, gx, gy, '#ffd66b'); gmHpBar(gx, gy + 4 * DPR, clamp((+v[6] || 0) / 100, 0, 1)); } }; }
function gmHpBar(x, y, k, w0 = 60) { const w = w0 * DPR, h = 4 * DPR; ctx.fillStyle = '#141b1b'; ctx.fillRect(x - w / 2 - DPR, y - DPR, w + 2 * DPR, h + 2 * DPR); ctx.fillStyle = k > .5 ? '#7ed957' : k > .25 ? '#ffc23a' : '#e0394c'; ctx.fillRect(x - w / 2, y, w * clamp(k, 0, 1), h); }
// ── 아래 기술 칸 · 장갑/연료 · 부르기 버튼 ──
{ const st = document.createElement('style'); st.textContent = `#gmhud{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:12;display:flex;gap:10px;align-items:center;padding:0 8px;font-size:12px;color:#fff4dc;pointer-events:none;white-space:nowrap;border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_bg_2.png) 5 fill/8px/0 stretch;image-rendering:pixelated}#gmhud.hidden,#gmcall.hidden{display:none}#gmhud b{color:#ffd66b}#gmhud img{width:18px;height:18px;image-rendering:pixelated;vertical-align:-4px}
#gmcall{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:12;flex:none;padding:0 10px;height:34px}html.mob #gmhud,html.mob #gmcall{bottom:auto;top:46px}`; document.head.appendChild(st);
  const h = document.createElement('div'); h.id = 'gmhud'; h.className = 'hidden'; document.body.appendChild(h); const b = document.createElement('button'); b.type = 'button'; b.id = 'gmcall'; b.className = 'btn hidden'; b.addEventListener('click', () => gmCall()); document.body.appendChild(b); }
function gmBar() { const g = P.gm; if (!g) return; const q = GQ[gmArm(g.rec)], S = { atk: ['거신 주먹 (차량: 부스터)', 'assets/ui/sk_Punch.png'], q: [q[0], 'assets/' + q[1] + '.png'], e: ['점프 강타', 'assets/ui/sk_RockSpike.png'], r: ['변신 (로봇·차량)', 'assets/fac/i_wheel.png'] }; for (const k in S) { const d = document.querySelector(`#bar [data-k=${k}]`); if (!d) continue; d.title = S[k][0]; const im = d.querySelector('img'); if (im) { im.src = S[k][1]; im.style.objectFit = 'contain'; } } }
{ const _bb = buildBar; buildBar = function () { const r = _bb.apply(this, arguments); gmBar(); return r; }; }
setInterval(() => { const h = $('gmhud'), b = $('gmcall'); if (!started) return; const g = P.gm, r = gmRec(); h.classList.toggle('hidden', !g); b.classList.toggle('hidden', !!g || !r || P.dead || !!INTR || !!P.ride || !!P.sail || placing || anyWin());
  if (g) { h.textContent = ''; const a = document.createElement('span'); a.append('장갑 '); const x = document.createElement('b'); x.textContent = `${Math.max(0, Math.round(g.hp)).toLocaleString()} / ${g.mhp.toLocaleString()}`; a.appendChild(x); const f = document.createElement('span'); const im = document.createElement('img'); im.src = 'assets/ind/i_coal.png'; f.append(im, ' 석탄 '); const y = document.createElement('b'); y.textContent = bag('coal'); f.appendChild(y); const v = document.createElement('span'); v.textContent = g.mode === 'car' ? 'J 부스터 · R 변신 · V 내리기' : 'V 내리기'; h.append(a, f, v); }
  else if (r) { const w = r.brk > Date.now() ? Math.ceil((r.brk - Date.now()) / 1000) : 0; const t = w ? `${r.n} 수리 중 ${w}초` : `${r.n} 부르기 (V)`; if (b.textContent !== t) b.textContent = t; b.classList.toggle('off', !!w); } }, 250);
// 조립대 「내 로봇」 줄
function gmRow(L, r) { const st = rbStats(r), E = EXT(); const row = xEl(L, 'div', 'mcrbrow' + (r.on ? ' on' : '')); const cv = document.createElement('canvas'); cv.width = cv.height = 100; row.appendChild(cv); setTimeout(() => gmBlit(cv.getContext('2d'), r.g, 'bot', 0, 'idle', 0, 50, 96, st.tier), 0); const t = xEl(row, 'div', 't'), mhp = gmMax(r), hp = Math.round(mhp * (r.hpk == null ? 1 : r.hpk)), brk = r.brk > Date.now();
  xEl(t, 'b', '', `거신 ${r.n} · ${GCH[r.g].n} ${st.tier}등급`); xEl(t, 'div', '', `${GCH[r.g].d} · 공격력 ${Math.round(gmDmgOf(r))} · 장갑 ${hp.toLocaleString()}/${mhp.toLocaleString()} · ${GQ[gmArm(r)][0]}`); xEl(t, 'div', '', brk ? `수리 중 · ${Math.ceil((r.brk - Date.now()) / 1000)}초 남음` : r.on ? 'V를 누르면 내려와요' : '격납고에서 쉬는 중');
  if (brk || hp < mhp) xBtn(row, brk ? '바로 수리 (강철 8)' : '수리 (강철 4)', () => { const n = brk ? 8 : 4; if (P.gm) { toast('거신에서 내린 뒤에 수리해요'); return; } if (bag('steel') < n) { toast(`강철 주괴가 ${n}개 필요해요`); sfx('cancel', .3); return; } bagTake('steel', n); r.brk = 0; r.hpk = 1; sfx('impact', .5, 1.3); burst('spark', P.x, P.y - 12, 12); save(); drawAsm(); });
  xBtn(row, r.on ? '격납고로' : '대기시키기', () => { if (P.gm) { toast('거신에서 내린 뒤에 바꿔요'); return; } const on = !r.on; for (const x of E.rb) if (x.g) x.on = 0; r.on = on ? 1 : 0; save(); drawAsm(); sfx('accept', .4); });
  xBtn(row, '분해', () => { if (P.gm) { toast('거신에서 내린 뒤에 분해해요'); return; } if (!confirm(`${r.n}을(를) 분해할까요? 부품이 모두 돌아와요`)) return; E.rb.splice(E.rb.indexOf(r), 1); const s = st.s; for (const k of [s.h, s.c, s.lg, ...s.arms, ...s.plates, ...s.motors]) if (k && IT[k]) bagAdd(k, 1); save(); drawAsm(); sfx('boom2', .4); }); }
// ───── 산업력: 공장을 키울수록 나도 강해져요 ─────
const IPW = { fboiler: 5, fdrill: 4, flogger: 4, fstill: 5, fbottle: 5, fasm: 8, ind_char: 2, ind_blast: 4, ind_smill: 4, ind_mach: 5, fmill: 3, fturret: 2, fclock: 6, fkeep: 18, fsell: 2, fchest: 1 };
const ILV = [[0, '손으로 만드는 마을', ''], [12, '작은 공방', '이동 속도 +5%'], [30, '공장 마을', '공격력 +8%'], [55, '산업 도시', '받는 피해 -8%'], [85, '증기 도시', '경험치·골드 +10%'], [120, '강철 왕국', '공격력 +8% 더']];
let IPOW = 0; function indPow() { let s = 0, bl = 0; const c = {}; for (const b of P.builds) { if (FBELT.has(b.k) || b.k === 'fpipe') { bl++; continue; } const w = IPW[b.k]; if (!w) continue; c[b.k] = (c[b.k] || 0) + 1; if (c[b.k] > 4) continue; s += FSTEAM[b.k] && !powered(b) ? w * .4 : w; } return Math.round(s + Math.min(10, bl * .1)); }
const indLv = p => { let l = 0; for (let i = 0; i < ILV.length; i++) if (p >= ILV[i][0]) l = i; return l; };
setInterval(() => { if (!started) return; const l0 = EXT().ilv || 0; IPOW = indPow(); const l = indLv(IPOW); window.__ISP = l >= 1 ? 1.05 : 1; window.__IDM = l >= 5 ? 1.16 : l >= 2 ? 1.08 : 1; window.__IDF = l >= 3 ? .92 : 1; window.__IEX = l >= 4 ? 1.1 : 1; window.__IGP = l >= 5 ? 1.25 : 1; if (l > l0) { EXT().ilv = l; banner0(`산업력 ${l}단계 · ${ILV[l][1]}`, ILV[l][2]); sfx('levelup', .5); save(); } }, 3000);
{ const _pd = playerDmg; playerDmg = function (mult) { const r = _pd(mult); if (Array.isArray(r)) r[0] *= window.__IDM || 1; PDT = NOW; return r; }; }
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { return _hp(pvp ? d : d * (window.__IDF || 1), pvp); }; }
// ───── 산업 주문: 날마다 왕국이 공장 물건을 비싸게 사 가요 ─────
const IOP = { coal: 6, steel: 90, gear: 24, pipe: 18, part: 110, engine: 520, ess: 14, p_skin: 150, p_giant: 75, p_heal2: 45 }, IOWHO = [['대장장이 조합', 'ach/Upgrade'], ['왕국 군수부', 'ach/Guard'], ['여행 약사회', 'ach/Cook'], ['항구 조선소', 'ach/Mine'], ['다리 놓는 사람들', 'ach/Repair']];
P.st.iorder = 0; const ioDay = () => Math.floor(Date.now() / 864e5);
function ioList() { const E = EXT(), d = ioDay(); if (!E.io || E.io.d !== d) E.io = { d, done: [] }; let s = d * 7919 + [...String(MYID || 'x')].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7); const rn = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296); const l = Math.max(1, indLv(IPOW)); const pool = ['coal', 'gear', 'pipe', 'steel', ...(l > 1 ? ['part', 'ess'] : []), ...(l > 2 ? ['p_skin', 'p_giant', 'p_heal2', 'engine'] : [])], out = [];
  for (let i = 0; i < 3; i++) { const k = pool.splice(Math.floor(rn() * pool.length), 1)[0], val = (350 + l * 260) * (.8 + rn() * .5) * (1 + i * .35), n = Math.max(1, Math.min(99, Math.round(val / IOP[k]))), k2 = i === 2 ? pool.splice(Math.floor(rn() * pool.length), 1)[0] : null, n2 = k2 ? Math.max(1, Math.min(60, Math.round(val * .5 / IOP[k2]))) : 0; const need = { [k]: n }; if (k2) need[k2] = n2; const w = IOWHO[Math.floor(rn() * IOWHO.length)]; const g = Math.min(3500, Math.round((IOP[k] * n + (k2 ? IOP[k2] * n2 : 0)) * 1.7 / 10) * 10); out.push({ need, g, w }); } return out; }
function openInd() { const w = xWin('indw', '산업', 'ach/Upgrade'); WINS.forEach(id => id !== 'indw' && $(id).classList.add('hidden')); w.classList.remove('hidden'); drawInd(); }
function drawInd() { const B = xBody('indw'); B.textContent = ''; IPOW = indPow(); const l = indLv(IPOW), nx = ILV[l + 1]; xEl(B, 'div', 'xsub', `산업력 ${IPOW} · ${l}단계 「${ILV[l][1]}」${nx ? ` · 다음 단계까지 ${nx[0] - IPOW}` : ' · 최고 단계!'} — 공장 건물을 짓고 증기를 이을수록 올라가요 (같은 건물은 4채까지)`);
  const g = xEl(B, 'div', 'xgrid'); for (let i = 1; i < ILV.length; i++) { const r = xEl(g, 'div', 'xrow' + (l >= i ? ' on' : '')); r.style.opacity = l >= i ? 1 : .7; const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', `${i}단계 ${ILV[i][1]}`); xEl(t, 'div', '', `${ILV[i][2]} · 산업력 ${ILV[i][0]}`); }
  xEl(B, 'h3', 'sth', '오늘의 주문 (매일 아침 9시에 바뀌어요)'); const E = EXT();
  ioList().forEach((o, i) => { const done = E.io.done.includes(i), r = xEl(B, 'div', 'xrow' + (done ? ' on' : '')); const im = document.createElement('img'); im.src = 'assets/' + o.w[1] + '.png'; r.appendChild(im); const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', o.w[0]); xEl(t, 'div', '', Object.entries(o.need).map(([k, n]) => `${IT[k].n} ${Math.min(bag(k), n)}/${n}`).join(' · ')); xEl(t, 'div', '', `보상 ${o.g.toLocaleString()}G + 경험치`);
    if (done) { xEl(r, 'b', '', '납품 완료'); return; } xBtn(r, '납품', () => { const lk = Object.entries(o.need).filter(([k, n]) => bag(k) < n); if (lk.length) { toast('모자라요: ' + lk.map(([k, n]) => `${IT[k].n} ${n - bag(k)}개`).join(', ')); sfx('cancel', .3); return; } for (const [k, n] of Object.entries(o.need)) bagTake(k, n); ioList(); E.io.done.push(i); P.gold += o.g; gainExp(Math.round(need(P.lv) * (.05 + i * .03))); P.st.iorder++; num(P.x, P.y - 28, `+${o.g.toLocaleString()}G`, '#ffd66b', true); sfx('bonus', .6); later(.15, () => sfx('coin', .6)); banner0('주문 납품 완료!', `${o.w[0]} · +${o.g.toLocaleString()}G`); questTick(); save(); drawInd(); }); }); }
// ───── 녹슨 거신: 산업의 힘이 있어야 잡을 수 있는 적 ─────
MT.RustGiant = { n: '녹슨 거신', s: 'gm', gm: 1, spd: 40, r: 18, h: 78, hpM: 9 }; let PDT = -1, RUST = null, rustT = 0; P.st.rust = 0;
{ const _dm = drawMob; drawMob = function (m) { if (!m.t.gm) return _dm(m); mobFace(m); const dx = m.moving ? m.x - (m.gx == null ? m.x : m.gx) : 0, dy = m.moving ? m.y - (m.gy == null ? m.y : m.gy) : 0; if (Math.abs(dx) + Math.abs(dy) > .15) m.d8 = dir8(dx, dy); m.gx = m.x; m.gy = m.y; const act = NOW < (m.jT || 0) ? 'jump' : NOW < m.atk ? 'punch' : m.moving ? 'walk' : 'idle'; if (m.act !== act) { m.act = act; m.actT = NOW; } const k = m.jT && NOW < m.jT ? 1 - (m.jT - NOW) / .8 : 0; drawGiant({ x: m.x, y: m.y, ch: m.gch, mode: 'bot', d8: m.d8 || 0, act, at: m.actT, z: k ? Math.sin(k * Math.PI) * 70 : 0, tier: 'rust', flash: m.flash, alpha: m.dead ? Math.max(0, 1 - (NOW - m.deadAt) / .6) : 1 }); }; }
// 철갑: 맨 무기는 잘 안 통해요 (거신·로봇·포탑·전차·조립대 무기는 그대로)
{ const _da = damageMob; damageMob = function (m, d, crit, sx, sy, kb) { if (m.t && m.t.gm) { kb = 0; if (PDT === NOW && !P.gm && !(eqD() && eqD().cw)) { d *= .3; if (NOW > (m.arT || 0)) { m.arT = NOW + 4; num(m.x, m.y - 90, '철갑! 거신·로봇·조립대 무기로', '#ffd66b', true); } } } return _da(m, d, crit, sx, sy, kb); }; }
{ const _km = killMob; killMob = function (m) { const g = m.t && m.t.gm; _km(m); if (!g) return; RUST = null; P.st.rust++; for (let i = 0; i < 8; i++) later(i * .08, () => fx('explosion', m.x + rnd(-34, 34), m.y - rnd(0, 80), { scale: rnd(1, 1.8) })); shake(14); sfx('boom', .8, .5); const lt = { steel: 8, gear: 10, pipe: 6, part: 4, coal: 12 }; if (Math.random() < .5) lt.engine = 1; if (Math.random() < .25) lt.r_core2 = 1; for (const k in lt) dropLocal(k, lt[k], m.x + rnd(-30, 30), m.y + rnd(-10, 16)); banner0('녹슨 거신 격파!', '강철과 기계 부품이 쏟아졌어요'); questTick(); }; }
function rustSpawn(x, y, lv) { const ch = pick(['titan', 'golem', 'stinger']); const m = spawnMob({ type: 'RustGiant', x, y, lv, elite: true, respawn: 9e9 }); m.gch = ch; m.name = '녹슨 거신'; m.sc = 1; m.r = 18; m.h = 78; m.aggro = false; m.until = NOW + 300; m.spT = NOW + 6; RUST = m; return m; }
setInterval(() => { if (!started || INTR || P.dead) return; const m = RUST;
  if (m) { if (!mobs.includes(m)) { RUST = null; return; } if (NOW > m.until && Math.hypot(m.x - P.x, m.y - P.y) > 200) { mobs.splice(mobs.indexOf(m), 1); RUST = null; log('녹슨 거신이 멀리 사라졌어요', 'sys'); return; } m.sp.x = m.x; m.sp.y = m.y; const d = Math.hypot(m.x - P.x, m.y - P.y); if (d < 170) m.aggro = true; if (m.moving && d < 260) { sfx('impact', .2, .45); shake(d < 120 ? 1.4 : .6); }
    if (m.aggro && !m.dead && NOW > m.spT && d < 130) { m.spT = NOW + 8; const x = P.x, y = P.y; m.stun = NOW + 1.6; fx('circle', x, y, { scale: 4, fps: 5, add: true }); sfx('alert', .5, .7); toast('녹슨 거신이 뛰어올라요! 피해요!'); later(.8, () => { if (!m.dead) m.jT = NOW + .8; }); later(1.55, () => { if (m.dead) return; m.x = x; m.y = y; shake(11); sfx('boom', .7, .5); fx('explosion', x, y, { scale: 2.4 }); if (Math.hypot(P.x - x, P.y - y) < 56) hurtPlayer((14 + m.lv * 7)); }); } return; }
  if (!rustT) rustT = NOW + 420 + Math.random() * 300; if (!window.__GIANT || NOW < rustT || P.lv < 12 || IPOW < 12 || INV || gmBusy()) return; if (hasTown()) { rustT = NOW + 60; return; }
  for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28, x = P.x + Math.cos(a) * 250, y = P.y + Math.sin(a) * 250; if (blocked(x, y) || isWaterT(Math.floor(x / TS), Math.floor(y / TS)) || terrAt(Math.floor(x / TS), Math.floor(y / TS))) continue; rustT = NOW + 900 + Math.random() * 600; rustSpawn(x, y, clamp(P.lv, 12, 300)); banner0('녹슨 거신이 깨어났다!', `${far(x, y)} · 철갑이라 거신·로봇·조립대 무기가 잘 통해요`); sfx('alert', .7, .6); later(.5, () => sfx('boom', .4, .5)); return; } rustT = NOW + 20; }, 700);
const hasTown = () => Math.hypot(P.x / TS - VX, P.y / TS - VY) < 45;
QUESTS.push(
  { id: 'g_make', t: '거신', goal: { k: 'st', s: 'giant', n: 1, t: '거신 조립하기' }, rew: { exp: 15000, gold: 5000, hp: 5 }, a: '드디어 때가 왔네! 제작대에서 「거신 뼈대」를 만들어 로봇 조립 칸의 몸통 자리에 끼우게.\n직접 올라타서 조종하는 거대한 로봇이 된다네. 차로 변신도 하지!', p: '조립대 → 제작대 「거신」 조합법 → 로봇 조립 칸의 몸통에 뼈대 끼우기' },
  { id: 'g_ride', t: '거신, 기동!', goal: { k: 'st', s: 'gride', n: 1, t: '거신 부르기 (V)' }, rew: { exp: 8000, gold: 2000 }, a: 'V를 누르면 거신이 하늘에서 내려온다네. J 주먹, Q 팔 무기, E 점프 강타, R 차량 변신!\n석탄을 때서 움직이니 숯가마를 쉬지 말고 돌리게.', p: 'V로 부르기 (석탄 필요)' },
  { id: 'g_order', t: '왕국의 주문', goal: { k: 'st', s: 'iorder', n: 3, t: '산업 주문 3건 납품' }, rew: { exp: 9000, gold: 3000 }, a: '왕국 곳곳에서 공장 물건을 찾는다네. 부족(T) 창의 「산업」에서 오늘의 주문을 보고 납품하게.', p: 'T 부족 → 산업 → 납품' },
  { id: 'g_rust', t: '녹슨 거신', goal: { k: 'st', s: 'rust', n: 1, t: '녹슨 거신 쓰러뜨리기' }, rew: { exp: 25000, gold: 9000, mp: 5 }, a: '옛 왕국이 버린 거신들이 깨어나고 있다네! 철갑이라 칼로는 잘 안 되지.\n자네의 거신과 로봇으로 쓰러뜨리게.', p: '산업력 1단계부터 마을 밖에서 가끔 나타나요' });
if (!window.__GIANT) for (let i = QUESTS.length - 1; i >= 0; i--) if (['g_make', 'g_ride', 'g_rust'].includes(QUESTS[i].id)) QUESTS.splice(i, 1);

// ═════ 진짜 생존: 계절·겨울 · 기계 가공 · 부상 · 소음 · 조합 전투 · 전술 도구 · 역할 분담 ═════
/* 그림: Ninja Adventure (Pixel-boy & AAA, CC0) 조각 · 톱니 Quaternius (CC0) */
const SVI = (n, ic, d, o = {}) => ({ n, ic: 'sv/' + ic, d, ...o });
Object.assign(IT, {
  d_cu: SVI('구리 가루', 'd_cu', '분쇄기에서 구리 원석을 물로 씻으며 빻은 것 · 2개로 주괴 1개'), d_fe: SVI('철 가루', 'd_fe', '분쇄기에서 철광석을 빻은 것 · 2개로 주괴 1개'), d_ag: SVI('은 가루', 'd_ag', '분쇄기에서 은 원석을 빻은 것 · 2개로 주괴 1개'), d_au: SVI('금 가루', 'd_au', '분쇄기에서 금 원석을 빻은 것 · 2개로 주괴 1개'), d_mi: SVI('미스릴 가루', 'd_mi', '분쇄기에서 미스릴 원석을 빻은 것 · 2개로 주괴 1개'),
  sheet: SVI('철판', 'sheet', '압연기에서 철 주괴를 납작하게 누른 것 · 통조림·덫 재료'), nail: SVI('못', 'nail', '압연기에서 강철로 뽑아요 · 덫·마름쇠·올가미 재료'),
  hide: SVI('가죽 원피', 'hide', '동물을 사냥하면 나와요 · 무두질대에서 가죽으로'), leather: SVI('가죽', 'leather', '무두질한 가죽 · 겨울옷 재료'), fat: SVI('기름 덩이', 'fat', '동물을 사냥하면 나와요 · 기름병·화염병·기계 기름칠'),
  flour: SVI('밀가루', 'flour', '분쇄기에서 곡식 3개를 빻은 것 · 요리 솥에서 빵으로'),
  bread: SVI('빵', 'bread', '갓 구운 빵 · 밥보다 오래가요', { life: 90 * MIN, rot: 40 * MIN, food: [34, 0], warm: 1 }), smeat: SVI('훈제 고기', 'smeat', '연기로 말린 고기 · 4시간 동안 안 상해요', { life: 240 * MIN, rot: 90 * MIN, food: [42, 0], heal: .12, warm: 1 }), can: SVI('통조림', 'can', '절대 안 상하는 음식 · 겨울 준비의 끝판왕', { food: [50, 15], heal: .1, warm: 1 }),
  antisep: SVI('소독약', 'antisep', '감염을 바로 낫게 하고 체력 15% 회복', { use: '바르기' }), splint: SVI('부목', 'splint', '부러진 뼈를 바로 고정해요', { use: '대기' }), coat: SVI('겨울옷', 'coat', '입으면 추위를 크게 막아요 · 겨울 두 번쯤 입으면 해져요', { use: '입기' }),
  g_oil: SVI('기름병', 'g_oil', '던지면 바닥과 적이 기름투성이 · 불과 만나면 대폭발', { gad: 1 }), g_fire: SVI('화염병', 'g_fire', '던지면 불길이 번져요 · 기름·독과 상극', { gad: 1 }), g_wet: SVI('물주머니', 'g_wet', '던지면 흠뻑 젖어요 · 번개·얼음과 짝꿍', { gad: 1 }), g_ice: SVI('얼음 폭탄', 'g_ice', '던지면 꽁꽁 · 묵직한 무기로 분쇄', { gad: 1 }), g_psn: SVI('독병', 'g_psn', '던지면 독이 퍼져요 · 불과 만나면 폭발', { gad: 1 }), g_elec: SVI('번개 구슬', 'g_elec', '던지면 벼락 · 젖은 적에게 연쇄', { gad: 1 }),
  g_net: SVI('올가미', 'g_net', '던지면 3초 동안 묶여요 · 총·활이 급소에 꽂혀요', { gad: 1 }), g_smoke: SVI('연막탄', 'g_smoke', '적이 나를 놓쳐요 · 연막 속 칼질은 암습', { gad: 1 }), g_nail: SVI('마름쇠', 'g_nail', '바닥에 뿌리면 밟은 적이 피를 흘리며 느려져요', { gad: 1 }), g_bear: SVI('휴대용 덫', 'g_bear', '발밑에 놓으면 밟은 적이 3초 붙잡혀요', { gad: 1 }) });
const SVK = ['d_cu', 'd_fe', 'd_ag', 'd_au', 'd_mi', 'sheet', 'nail', 'hide', 'leather', 'fat', 'flour', 'bread', 'smeat', 'can', 'antisep', 'splint', 'coat'], GADK = ['g_oil', 'g_fire', 'g_wet', 'g_ice', 'g_psn', 'g_elec', 'g_net', 'g_smoke', 'g_nail', 'g_bear'];
for (const k of [...SVK, ...GADK]) IMGS['ic_' + k] = IT[k].ic; for (const k of GADK) IT[k].use = '손에 들기';
const ORE5 = ['cu', 'fe', 'ag', 'au', 'mi']; for (const m of ORE5) { GET['d_' + m] = '분쇄기: 원석 2 + 물 1 → 가루 4 (그냥 녹이는 것의 2배)'; USE['d_' + m] = '화로·용광로 대신 용광로에서 주괴로'; }
Object.assign(GET, { sheet: '압연기: 철 주괴 1 → 철판 2', nail: '압연기: 강철 1 → 못 6', hide: '동물·곰·야수 사냥', leather: '무두질대: 원피 1 + 약초 1', fat: '동물·곰·야수 사냥', flour: '분쇄기: 곡식 3 → 밀가루 2', bread: '요리 솥: 밀가루 1 + 물 1 → 빵 2', smeat: '훈연대: 날고기나 생선 2 + 통나무 1', can: '통조림기: 철판 1 + 훈제 고기 2, 또는 철판 1 + 밥 2', antisep: '양조 솥: 약초 1 + 꿀 1 → 2개', splint: '화로·모루: 판자 1 + 꼴 2', coat: '무두질대: 가죽 3 + 꼴 4' });
Object.assign(USE, { sheet: '통조림 · 휴대용 덫', nail: '올가미 · 마름쇠 · 휴대용 덫', hide: '가죽 · 물주머니', leather: '겨울옷 · 무역소', fat: '기름병 · 화염병 · 기계 기름칠', flour: '빵', bread: '먹기 (몸이 따뜻)', smeat: '먹기 (몸이 따뜻) · 통조림', can: '먹기 (안 상함) · 겨울 준비', antisep: '감염 치료', splint: '골절 치료', coat: '입기' });
for (const k of ORE5) USE['d_' + k] = '용광로에서 주괴로'; for (const k of GADK) { USE[k] = 'C 키로 던지기 (전술 도구)'; GET[k] = '전술 도구 창에서 바로 만들기'; }
// ── 기계 다섯 ──
const SVM = { xcrush: 'crush', xpress: 'press', xsmoke: 'smk', xtan: 'tan', xcan: 'canr' };
for (const [k, im] of [['sv_crush', 'crush'], ['sv_press', 'press'], ['sv_smoke', 'smoke'], ['sv_tan', 'tan'], ['sv_can', 'canner']]) { facOB(k, im, 3, 3, 1, 0, 2, 4, 6, 48, 48); IMGS['FAC_' + im] = 'sv/' + im; }
Object.assign(INDF, SVM);
Object.assign(STNK, {
  crush: { n: '분쇄기', t: 4, fuel: 0, ic: 'sv/d_fe', r: [...ORE5.map(m => [{ ['o_' + m]: 2, water: 1 }, 'd_' + m, 4]), [{ grain: 3 }, 'flour', 2]] },
  press: { n: '압연기', t: 4, fuel: 0, ic: 'sv/sheet', r: [[{ fe: 1 }, 'sheet', 2], [{ steel: 1 }, 'nail', 6]] },
  smk: { n: '훈연대', t: 8, fuel: 0, ic: 'sv/smeat', r: [[{ rawmeat: 2, w: 1 }, 'smeat', 2], [{ fish: 2, w: 1 }, 'smeat', 2]] },
  tan: { n: '무두질대', t: 8, fuel: 0, ic: 'sv/leather', r: [[{ hide: 1, herb: 1 }, 'leather', 1], [{ leather: 3, grass: 4 }, 'coat', 1]] },
  canr: { n: '통조림기', t: 6, fuel: 0, ic: 'sv/can', r: [[{ sheet: 1, smeat: 2 }, 'can', 3], [{ sheet: 1, meal: 2 }, 'can', 3], [{ sheet: 1, bread: 2 }, 'can', 3]] } });
STNK.blast.r.push(...ORE5.map(m => [{ ['d_' + m]: 2 }, m, 1])); STNK.cook.r.push([{ flour: 1, water: 1 }, 'bread', 2], [{ ice: 1 }, 'water', 1]); STNK.brew.r.push([{ herb: 1, honey: 1 }, 'antisep', 2]); RECIPES.push(['splint', { pl: 1, grass: 2 }, 1]);
const SVB = [
  { k: 'sv_smoke', n: '훈연대', w: 16, s: 14, f: 'xsmoke', lv: 1, d: '생존 · F: 날고기·생선 2 + 통나무 1 → 훈제 고기 2 (4시간 동안 안 상해요)' },
  { k: 'sv_tan', n: '무두질대', w: 20, s: 6, f: 'xtan', lv: 1, d: '생존 · F: 원피 → 가죽 → 겨울옷. 겨울이 오기 전에 한 벌!' },
  { k: 'sv_crush', o: { fe: 4 }, n: '분쇄기', w: 16, s: 30, f: 'xcrush', lv: 2, d: '생존 · F: 원석 2 + 물 1 → 가루 4 (주괴가 2배로 나와요) · 곡식 3 → 밀가루 2' },
  { k: 'sv_press', o: { fe: 8, coal: 6 }, n: '압연기', w: 10, s: 30, g: 200, f: 'xpress', lv: 3, d: '산업 · F: 철 → 철판, 강철 → 못. 통조림과 덫의 재료' },
  { k: 'sv_can', o: { fe: 6, gear: 4 }, n: '통조림기', w: 10, s: 10, g: 300, f: 'xcan', lv: 3, d: '산업 · F: 철판 1 + 훈제 고기·밥·빵 2 → 통조림 3 (절대 안 상해요)' }];
{ const i = BUILD.findIndex(b => b.k === 'smelter'); BUILD.splice(i < 0 ? BUILD.length : i + 1, 0, ...SVB); } for (const b of SVB) P.st['b_' + b.k] = 0;
Object.assign(USEN, { xcrush: '분쇄기 (원석 → 가루 · 밀가루)', xpress: '압연기 (철판 · 못)', xsmoke: '훈연대 (훈제 고기)', xtan: '무두질대 (가죽 · 겨울옷)', xcan: '통조림기' });
Object.assign(IPW, { sv_crush: 4, sv_press: 5, sv_smoke: 2, sv_tan: 2, sv_can: 5 });
setTimeout(() => { for (const k of ['bread', 'smeat', 'can', 'leather', 'sheet', 'antisep']) if (!TRK.includes(k)) TRK.push(k); }, 0);
for (const k of ['winter', 'cbo', 'cbon', 'canmade', 'gadn', 'brkn', 'coatw']) P.st[k] = P.st[k] || 0;
// ── 역할 ──
const ROLES = { smith: ['제철공', 'icon/Anvil', '분쇄기·압연기·용광로가 1.5배 빨라요'], cook: ['요리사', 'ach/Cook', '요리 솥·훈연대·통조림기에서 4번 중 1번은 하나 더'], doc: ['의사', 'sv/antisep', '붕대·소독약·부목 효과 2배 (체력도 더 회복)'], hunt: ['사냥꾼', 'ach/Kunai', '원피·기름이 하나 더 · 조합 피해 +10%'], eng: ['기술자', 'ach/Repair', '기계가 절반만 닳고 · 함정과 덫 피해 +25%'] };
const role = () => EXT().role || ''; X2.role = () => role() || null;
function mates() { const s = new Set(); if (P.tribe) for (const [, o] of others) if (o.tribe === P.tribe && Math.hypot(o.x - P.x, o.y - P.y) < 320 && o.x2 && ROLES[o.x2.role] && o.x2.role !== role()) s.add(o.x2.role); return s.size; }
// ── 계절 (서버 시계 기준, 모두 같아요): 봄 2일 · 여름 1일 · 가을 1일 · 겨울 1일 = 100분 ──
const SEAN = ['봄', '봄', '여름', '가을', '겨울'], SEAIC = ['ach/Harvest', 'ach/Harvest', 'ach/Sun', 'ui/st_Rain', 'ach/Snow'], WTYPE = [['늑대의 겨울', '굶주린 짐승 떼가 몰려와요 · 불과 덫에 약해요', ['Beast', 'Bear', 'Beast']], ['망령의 겨울', '눈보라 속에서 망령이 일어나요 · 물 + 번개에 약해요', ['Spirit', 'Skull', 'Skeleton']], ['약탈의 겨울', '굶은 약탈자들이 창고를 노려요 · 묶고 쏘기에 약해요', ['NinjaRed', 'Caveman', 'NinjaGray']]];
const DAYMS = DAYLEN * 1000, seaDay = (t = Date.now()) => Math.floor(t / DAYMS), seaI = (t = Date.now()) => ((window.__SEA != null ? window.__SEA : seaDay(t) % 5) + 5) % 5, seaY = (t = Date.now()) => Math.floor(seaDay(t) / 5), isWin = () => seaI() === 4, toWin = () => { const i = seaI(); return i === 4 ? 0 : (4 - i) * DAYMS - Date.now() % DAYMS; }, winL = () => DAYMS - Date.now() % DAYMS, wType = () => WTYPE[seaY() % 3];
const easyW = () => P.lv < 8 ? .3 : (P.st.winter || 0) < 1 ? .6 : 1; // 초보·첫 겨울은 약하게
const coatOn = () => (EXT().coat || 0) > 0;
window.__SCOLD = () => INTR || !isWin() ? (coatOn() && !INTR && P.bio === 5 ? 20 : 0) : (P.bio === 5 ? -14 : -44) * easyW() + (coatOn() ? 32 : 0) + (window.__CLX ? window.__CLX() : 0);
{ const _cb = chunkBio; chunkBio = function (c) { const a = _cb(c); if (!isWin()) return a; if (!c.bmw) { c.bmw = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) c.bmw[i] = a[i] === 4 ? 4 : 5; } return c.bmw; }; }
{ const _ct = cropTick; cropTick = function (c, now, fu = 0) { const g0 = c.g; _ct(c, now, fu); if (isWin() && !(fu > now)) c.g = g0 + (c.g - g0) * .4; }; }
{ const _fw = fetchWater; fetchWater = function (src) { if (!isWin() || /우물/.test(src)) return _fw(src); if (bag('ice') >= 6) { toast('얼음을 충분히 캤어요 · 요리 솥에서 녹이면 물이 돼요'); return; } bagAdd('ice', 3); num(P.x, P.y - 24, '얼음 +3', '#9fe0ff', true); sfx('impact', .4, 1.6); burst('rock', P.x, P.y - 6, 6); toast('물이 꽁꽁 얼었어요! 얼음을 깼어요 · 솥에서 녹이거나 우물을 써요'); save(); }; }
// 겨울 준비 점수: 여섯 가지 0~2점
const cnt = (...k) => k.reduce((a, x) => a + bag(x), 0);
const PREP = [['땔감', 'it/log', () => bag('w') + bag('coal') * 2, 40, 90, '통나무 · 석탄(2배로 쳐요)', '숯가마·벌목장'], ['식량', 'sv/can', () => cnt('smeat', 'bread', 'can', 'ration'), 5, 12, '훈제 고기 · 빵 · 통조림 · 전투식량', '훈연대·통조림기'], ['물', 'it/Water', () => cnt('water', 'btea', 'htea', 'sikhye'), 6, 14, '물 · 차 · 식혜', '우물·요리 솥'], ['옷', 'sv/coat', () => (coatOn() ? 2 : 0) + bag('coat'), 1, 2, '겨울옷 입기', '무두질대'], ['약', 'sv/antisep', () => cnt('band', 'splint', 'antisep', 'p_heal2'), 3, 7, '붕대 · 부목 · 소독약 · 대회복 물약', '양조 솥·화로'], ['방어', 'sv/g_bear', () => P.builds.filter(b => TRAPK[b.k] || b.k === 'fturret').length + Math.floor(GADK.reduce((a, k) => a + bag(k), 0) / 2), 4, 9, '함정 · 포탑 · 전술 도구(2개당 1)', '박씨 상점·전술 도구']];
const prepOf = () => PREP.map(p => { const v = p[2](); return v >= p[4] ? 2 : v >= p[3] ? 1 : 0; }), prepSum = () => prepOf().reduce((a, b) => a + b, 0);
let seaLast = -1, wWave = 0, wMob = [], coldT = 0;
function winWave() { const n = Math.min(7, 2 + Math.round(P.lv / 25) + (easyW() < 1 ? 0 : 1)) - (nearFire() ? 1 : 0), ty = wType()[2]; let k = 0; const a0 = rnd(0, 6.28); for (let i = 0; i < n; i++) for (let t = 0; t < 12; t++) { const a = a0 + rnd(-.6, .6), r = rnd(170, 220), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (blocked(x, y) || blocked(x, y - 6)) continue; const m = spawnMob({ type: ty[i % ty.length], x, y, lv: Math.max(3, Math.round(P.lv * (easyW() < 1 ? .75 : .95))), mob: null, respawn: 9e9, raider: true, elite: i === 0 && easyW() === 1 }); m.aggro = true; m.wmob = 1; wMob.push(m); k++; break; } if (k) { banner0(`${wType()[0]} · ${wWave}번째 무리`, wType()[1]); sfx('alert', .6, .7); shake(3); } }
function winEnd(y) { const E = EXT(), w = E.wn; if (!w || w.y !== y || w.rw) return; w.rw = 1; if (w.t < 180) return; const s = clamp(w.sc | 0, 0, 12), k = w.dn ? .5 : 1, g = Math.round((400 + s * 220) * k); P.st.winter++; P.gold += g; gainExp(Math.round(need(P.lv) * (.08 + s * .015) * k)); bagAdd('frost', 2 + Math.floor(s / 3)); if (s >= 8) bagAdd('gem', 1); celebrate(`${P.st.winter}번째 겨울을 버텼다!`, `준비 점수 ${s}/12 · +${g.toLocaleString()}G · 서리 결정 ${2 + Math.floor(s / 3)}${s >= 8 ? ' · 보석 1' : ''}${w.dn ? ' (쓰러져서 절반)' : ''}`); questTick(); save(); }
setInterval(() => { if (!started) return; const i = seaI(), E = EXT(); if (seaLast !== i) { const was = seaLast; seaLast = i; for (const [, c] of TCH) c.cv = null; if (was >= 0 && !(EXT().ob < 9) && NOW > (window.__OBE || 0)) { if (i === 4) { banner0(`겨울이 왔다 · ${wType()[0]}`, '20분만 버텨요! 불 곁, 따뜻한 음식, 겨울옷'); sfx('storm', .5, .8); } else if (was === 4) banner0('봄이 왔다', '얼음이 녹고 싹이 터요'); else banner0(`${SEAN[i]}이 왔다`, i === 3 ? '다음은 겨울이에요. 지금 준비해요!' : ''); } if (i !== 4 && E.wn && E.wn.y < seaY() + (i === 4 ? 0 : 1)) winEnd(E.wn.y); }
  const tw = toWin(); if (i === 3 && tw < 300000 && E.wa !== seaY()) { E.wa = seaY(); const p = prepOf(), low = PREP.filter((_, j) => !p[j]).map(x => x[0]); banner0(`${Math.ceil(tw / 60000)}분 뒤 겨울!`, low.length ? `아직 모자란 것: ${low.join(' · ')}` : '준비가 든든해요!'); sfx('siren', .3); }
  if (i !== 4) { wWave = 0; return; } if (!E.wn || E.wn.y !== seaY()) E.wn = { y: seaY(), t: 0, sc: 0, dn: 0, wv: 0 }; const w = E.wn; if (P.dead) { w.dn = 1; return; } w.t++; w.sc = Math.max(w.sc, prepSum()); if (coatOn() && !INTR) { E.coat = Math.max(0, E.coat - 1); if (!E.coat) toast('겨울옷이 다 해졌어요 · 무두질대에서 새로 만들어요'); }
  const T = [.64, .74, .84], d = dayT(); if (w.wv < 3 && d >= T[w.wv] && d < .93 && P.lv >= 5 && !INTR && !inSafe(P.x, P.y) && !P.duel && !P.sail && !INV && !(tmCur() && tmCur().st === 'live')) { while (w.wv < 3 && d >= T[w.wv]) w.wv++; wWave = w.wv; winWave(); } }, 1000);
// 눈발: 게임에 있던 눈송이 효과를 화면 위에 솔솔
setInterval(() => { if (!started || !isWin() || INTR || document.hidden) return; const n = nightK() > .5 ? 3 : 1; for (let i = 0; i < n; i++) fx('flake', cam.x + rnd(0, VWp), cam.y + rnd(0, VHp), { scale: rnd(.35, .7), fps: 7, alpha: .8 }); }, 160);
// ── 부상 ──
const INJ = P.inj = { frac: 0, inf: 0, fros: 0 };
window.__INJS = () => (INJ.frac > 0 ? .82 : 1); window.__INJC = () => (INJ.fros > 0 ? 1.18 : 1); window.__INJR = () => (INJ.inf > 0 ? .35 : 1);
window.__SADD = add => { if (INJ.frac > 0) add('sv/splint', '골절', '느려져요 · 부목', INJ.frac, 'bad'); if (INJ.inf > 0) add('sv/antisep', '감염', '회복이 느려요 · 소독약', INJ.inf, 'bad'); if (INJ.fros > 0) add('ach/Snow', '동상', '손이 굳었어요 · 불 곁으로', INJ.fros, 'bad'); if (coatOn() && isWin()) add('sv/coat', '겨울옷', '추위 막기', 0, ''); };
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { const r = _hp(d, pvp); if (!pvp && !P.duel && P.lv >= 8 && lastHurt > P.mhp * .16 && !(INJ.frac > 0) && Math.random() < .2) { INJ.frac = 150; num(P.x, P.y - 34, '골절!', '#ffb27a', true); toast('뼈가 부러졌어요! 부목을 대거나 2분 반 쉬면 나아요'); sfx('impact2', .5, 1.3); } return r; }; }
let bleedW = 0; setInterval(() => { if (!started || P.dead) { if (P.dead) INJ.frac = INJ.inf = INJ.fros = 0; bleedW = 0; return; } if (bleedW > 0 && P.bleed <= 0) { if (!INJ.healed && P.lv >= 8 && Math.random() < .25) { INJ.inf = 150; toast('상처가 덧났어요 (감염) · 다음엔 피가 나면 붕대를 감아요'); num(P.x, P.y - 34, '감염!', '#c0e060', true); } } INJ.healed = 0; bleedW = P.bleed; for (const k of ['frac', 'inf']) if (INJ[k] > 0) { INJ[k]--; if (!INJ[k]) toast(k === 'frac' ? '뼈가 붙었어요' : '감염이 가라앉았어요'); }
  coldT = P.tmp < 8 && !INTR ? coldT + 1 : 0; if (coldT > 20) INJ.fros = 60; if (INJ.fros > 0) INJ.fros = Math.max(0, INJ.fros - (nearFire() || INTR && !INTR.cave ? 6 : 1)); }, 1000);
{ const _cs = consume; consume = function (k) { if (k === 'band' && bag(k)) { INJ.healed = 1; bleedW = 0; if (role() === 'doc') heal(.12); } return _cs(k); }; }
{ const _ui = useItem3; useItem3 = function (k) { if (GADK.includes(k)) { EXT().gad = k; buildBar(); toast(`${IT[k].n}을(를) 들었어요 · C로 던져요`); save(); return; } if (!['antisep', 'splint', 'coat'].includes(k) || !bag(k)) return _ui(k);
  if (k === 'coat') { if (EXT().coat > 1200) { toast('이미 따뜻하게 입고 있어요'); return; } bagTake(k, 1); EXT().coat = 2400; P.st.coatw++; toast('겨울옷을 입었어요 · 추위를 크게 막아요'); } else { bagTake(k, 1); if (k === 'antisep') INJ.inf = 0; else INJ.frac = 0; heal((k === 'antisep' ? .15 : .05) * (role() === 'doc' ? 2 : 1)); toast(k === 'antisep' ? '소독했어요 · 감염이 나았어요' : '부목을 댔어요 · 이제 걸을 만해요'); } sfx('heal', .45); fx('aura', P.x, P.y - 8, { follow: P, loop: .6 }); questTick(); save(); }; }
// ── 기계: 불 조절(풀무) · 닳기 · 기름칠 ──
const HEAT = {}, WEARK = new Set(['blast', 'mach', 'smill', 'crush', 'press', 'canr']); // 한 일마다 닳고, 80이 넘으면 느려져요 (멈추지는 않아요)
const wearOf = key => (EXT().mw || (EXT().mw = {}))[key] || 0;
{ const _tk = stnTick; stnTick = function (kind, s, free) { const key = stnO && P.stn[stnO.key] === s ? stnO.key : Object.keys(P.stn).find(k => P.stn[k] === s), now = Date.now(); let sp = 1; const h = HEAT[key]; if (kind === 'blast' && h && now - h.at < 1500 && h.t >= 60 && h.t <= 84) sp *= 2; if (role() === 'smith' && (kind === 'crush' || kind === 'press' || kind === 'blast')) sp *= 1.5; sp *= (1 + .06 * mates()) * (window.__STSP ? window.__STSP() : 1); if (WEARK.has(kind) && wearOf(key) >= 80) sp *= .5; const lt = s.__lt || now; Object.defineProperty(s, '__lt', { value: now, writable: true, configurable: true, enumerable: false }); if (s.p && sp !== 1) s.p -= Math.min(now - lt, 6000) * (sp - 1);
  const o0 = s.o ? s.o[1] : 0, n = _tk(kind, s, free); if (n && s.o) { if (role() === 'cook' && (kind === 'cook' || kind === 'smk' || kind === 'canr')) for (let i = 0; i < n; i++) if (Math.random() < .25) s.o[1]++; if (s.o[0] === 'can') P.st.canmade += s.o[1] - o0; if (WEARK.has(kind)) { const E = EXT(); E.mw = E.mw || {}; E.mw[key] = Math.min(100, Math.round((wearOf(key) + n * (role() === 'eng' ? .4 : .8) * (window.__WRM ? window.__WRM() : 1)) * 10) / 10); } } return n; }; }
{ const _ds = drawStn; drawStn = function (force) { _ds(force); if (!stnO) return; const kind = stnO.kind, key = stnO.key; let H = $('svheat'); if (!H) { H = document.createElement('div'); H.id = 'svheat'; $('stns').closest('.stnm').after(H); } const sig = kind + key; if (H.dataset.k !== sig) { H.dataset.k = sig; H.textContent = ''; if (kind === 'blast') { const r = xEl(H, 'div', 'svrow'); xEl(r, 'b', '', '불 온도'); const g = xEl(r, 'div', 'svg'); xEl(g, 'i', 'z'); xEl(g, 'i', 'n'); xBtn(r, '풀무질', () => { const h = HEAT[key] || (HEAT[key] = { t: 30, at: Date.now() }); h.t = Math.min(100, h.t + 13); sfx('fire', .35, 1.2); fx('flam', P.x + rnd(-6, 6), P.y - 18, { scale: .6 }); }); xEl(r, 'small', '', ''); } if (WEARK.has(kind)) { const r = xEl(H, 'div', 'svrow w'); xEl(r, 'b', '', '기계 상태'); const g = xEl(r, 'div', 'svg'); xEl(g, 'i', 'n'); xBtn(r, '기름칠 (기름 1)', () => { if (wearOf(key) < 5) { toast('아직 쌩쌩해요'); return; } if (!bag('fat')) { toast('기름 덩이가 필요해요 · 동물을 사냥하면 나와요'); sfx('cancel', .3); return; } bagTake('fat', 1); EXT().mw[key] = Math.max(0, wearOf(key) - 60); sfx('impact', .35, 1.6); burst('spark', P.x, P.y - 12, 6); save(); }); xEl(r, 'small', '', ''); } }
  if (kind === 'blast') { const h = HEAT[key] || (HEAT[key] = { t: 30, at: Date.now() }), now = Date.now(); h.t = Math.max(20, h.t - (now - h.at) / 1000 * 4.5); h.at = now; const r = H.firstChild, n = r.querySelector('.n'); n.style.left = h.t + '%'; r.querySelector('small').textContent = h.t > 84 ? '너무 뜨거워요!' : h.t >= 60 ? '딱 좋아요 · 2배 속도' : '차가워요 · 풀무질!'; if (h.t > 92 && Math.random() < .12) { EXT().mw = EXT().mw || {}; EXT().mw[key] = Math.min(100, wearOf(key) + 2); burst('spark', P.x, P.y - 16, 4); } }
  if (WEARK.has(kind)) { const r = H.querySelector('.w'), v = wearOf(key); r.querySelector('.n').style.width = (100 - v) + '%'; r.querySelector('.n').style.background = v >= 80 ? '#e0394c' : v > 50 ? '#ffc23a' : '#7ed957'; r.querySelector('small').textContent = v >= 80 ? '삐걱거려요 · 절반 속도' : `${Math.round(100 - v)}%`; } }; }
// ── 소음: 밤에 총·폭발·기계 소리가 크면 약탈자가 찾아와요 ──
let NOI = 0, noiCd = 0; const noise = v => { if (nightK() > .5 && !INTR) NOI = Math.min(100, NOI + v * (window.__NOX ? window.__NOX() : 1)); };
setInterval(() => { if (!started) return; if (nightK() < .5 || INTR || P.dead) { NOI = Math.max(0, NOI - 6); return; } let m = 0; for (const b of P.builds) if (m < 3 && INDF[(bdef(b.k) || {}).f] && P.stn[indKey(b)] && P.stn[indKey(b)].p && Math.hypot((b.tx + 1) * TS - P.x, (b.ty + 2) * TS - P.y) < 260) m++; NOI = clamp(NOI + m * .7 - 1.3, 0, 100);
  if (NOI >= 100 && NOW > noiCd && P.lv >= 10 && !inSafe(P.x, P.y) && !P.duel && !INV && !P.sail && !raid) { NOI = 0; noiCd = NOW + 360; const n = Math.min(6, 3 + Math.floor(P.lv / 40)), a0 = rnd(0, 6.28); for (let i = 0; i < n; i++) for (let t = 0; t < 10; t++) { const a = a0 + rnd(-.5, .5), x = P.x + Math.cos(a) * 200, y = P.y + Math.sin(a) * 200; if (blocked(x, y)) continue; const q = spawnMob({ type: ['NinjaRed', 'Caveman', 'NinjaGray'][i % 3], x, y, lv: Math.round(P.lv * .9), mob: null, respawn: 9e9, raider: true }); q.aggro = true; break; } banner0('소리를 듣고 몰려온다!', '밤에는 총·폭발·기계 소리를 줄여요'); sfx('alert', .6); } }, 1000);
// ═════ 조합 전투 ═════
const CST = { oil: ['기름', 'sv/g_oil'], wet: ['젖음', 'ui/sk_OrbWater'], burn: ['불', 'ui/sk_Fireball'], ice: ['얼음', 'ui/sk_BookIce'], psn: ['독', 'sv/g_psn'], bleed: ['출혈', 'ui/sk_Cut'], hold: ['속박', 'sv/g_net'], crack: ['깨진 갑옷', 'ui/sk_RockSpike'], smoke: ['연막', 'ui/sk_Mist'], shock: ['감전', 'ui/sk_BookThunder'] };
const CEL = { fire: ['불', 'ui/sk_Fireball', 'burn', 4], ice: ['얼음', 'ui/sk_BookIce', 'ice', 4], elec: ['번개', 'ui/sk_BookThunder', 'shock', 2.5], wet: ['물', 'ui/sk_OrbWater', 'wet', 7], oil: ['기름', 'sv/g_oil', 'oil', 9], psn: ['독', 'sv/g_psn', 'psn', 6], blade: ['베기', 'ui/sk_Cut', 'bleed', 5], heavy: ['묵직한 타격', 'ui/sk_RockSpike', 'crack', 5], pierce: ['총·활·창', 'ach/Kunai', null, 0], hold: ['덫·올가미', 'sv/g_net', 'hold', 3], smoke: ['연막', 'ui/sk_Mist', 'smoke', 4] };
for (const o of [CST, CEL]) for (const k in o) IMGS['cs_' + o[k][1].replace(/\//g, '_')] = o[k][1]; const csImg = p => IMG['cs_' + p.replace(/\//g, '_')];
// [id, 이름, 먼저 걸린 상태, 마무리, 배수, 범위, 효과, 설명]
const RX = [['boom', '대폭발', 'oil', 'fire', 2.4, 46, 'explosion', '주변까지 한꺼번에 터져요'], ['chain', '감전 폭주', 'wet', 'elec', 2.0, 70, 'thunder', '젖은 적에서 옆 적으로 번개가 튀어요'], ['shat', '분쇄', 'ice', 'heavy', 2.6, 0, 'iceb', '언 몸이 산산조각'], ['gas', '독가스 폭발', 'psn', 'fire', 1.9, 40, 'explosion', '독이 불붙어 터져요'], ['vital', '급소 사격', 'hold', 'pierce', 2.4, 0, 'cspark', '묶인 적의 급소에 명중'], ['steam', '수증기 폭발', 'ice', 'fire', 1.7, 34, 'smoke', '1초 기절'], ['freeze', '급속 냉동', 'wet', 'ice', 1.5, 0, 'ice', '2초 동안 완전히 얼어요'], ['crush', '내려찍기', 'hold', 'heavy', 2.2, 0, 'rockspike', '도망 못 가는 적을 박살'], ['rip', '상처 벌리기', 'crack', 'blade', 1.9, 0, 'cutx', '깨진 갑옷 틈을 베어요'], ['rod', '피뢰침', 'hold', 'elec', 2.0, 0, 'thunder', '쇠덫이 번개를 불러요'], ['shade', '암습', 'smoke', 'blade', 2.4, 0, 'spirit2', '연막 속의 한 칼'], ['venom', '독혈', 'bleed', 'psn', 1.8, 0, 'claw', '상처로 독이 스며요'], ['slip', '미끄덩', 'oil', 'heavy', 1.6, 0, 'smoke', '기름에 넘어져 1.5초 기절']];
const RXM = {}; for (const r of RX) RXM[r[0]] = r;
const SKEL = { none: { q: 'heavy', e: 'oil' }, knight: { q: 'heavy', e: 'blade', r: 'elec' }, barb: { q: 'heavy', e: 'blade' }, mage: { q: 'fire', e: 'ice', r: 'fire' }, rogue: { e: 'blade', r: 'blade' }, wninja: { q: 'wet', e: 'wet', r: 'wet' }, fninja: { q: 'fire', e: 'fire', r: 'fire' }, shaman: { q: 'psn', r: 'elec' }, gknight: { q: 'heavy', e: 'blade', r: 'elec' } };
const TREL = { tr_fire: 'fire', tr_mine: 'fire', tr_ice: 'ice', tr_bolt: 'elec', tr_geyser: 'wet', tr_thorn: 'psn', tr_bear: 'hold', tr_pit: 'hold', tr_sand: 'hold', tr_spike: 'blade', tr_blade: 'blade', tr_arrow: 'blade', tr_shuri: 'pierce', tr_cannon: 'heavy' };
const HFXE = { flam: 'fire', explosion: 'fire', iceb: 'ice', thunder: 'elec', cspark: 'elec' };
let TRX = null, NORX = false, RXN = 0, rxTip = 0;
function wpEl() { const d = eqD(), out = []; let w = d ? d.wp : ((WPN[P.job] || [])[P.wt[P.job] || 0] || [])[0]; if (d && d.gun) out.push('pierce'); else if (w) out.push(/Hammer|Club|Axe|BigSword|Bone/.test(w) ? 'heavy' : /Lance|Fork/.test(w) ? 'pierce' : /Wand|Book|Stick/.test(w) ? '' : 'blade'); if (P.job === 'none' && !d) return ['heavy']; if (d && d.psn) out.push('psn'); if (d && HFXE[d.hfx]) out.push(HFXE[d.hfx]); if (!d && P.job === 'fninja') out.push('fire'); return out.filter(Boolean); }
const setSt = (m, el, k = 1) => { const c = CEL[el]; if (!c || !c[2]) return; (m.cs || (m.cs = {}))[c[2]] = NOW + c[3] * k; if (c[2] === 'ice') m.slow = Math.max(m.slow || 0, NOW + 2.5); if (c[2] === 'hold') { m.stun = Math.max(m.stun || 0, NOW + (m.boss || m.elite ? 1.2 : 2.6)); m.slow = Math.max(m.slow || 0, NOW + 3); } if (c[2] === 'smoke') { m.aggro = false; m.tgt = null; } };
const hasSt = (m, s) => m.cs && m.cs[s] > NOW;
const rxBon = () => 1 + Object.keys(EXT().cb || {}).length * .01 + (role() === 'hunt' ? .1 : 0) + (window.__CBX ? window.__CBX() : 0);
function rxFind(o, els) { let best = null; for (const r of RX) if (els.includes(r[3]) && hasSt(o, r[2]) && (!best || r[4] > best[4])) best = r; return best; }
function rxShow(x, y, r) { RXN++; num(x, y - 34, r[1] + '!', '#ffd66b', true); fx(r[6], x, y - 10, { scale: r[5] ? r[5] / 24 : 1.6 }); shake(r[5] ? 5 : 3); sfx(r[5] ? 'boom2' : 'hit3', .5, r[5] ? 1 : 1.2); if (r[5]) noise(6); const E = EXT(); E.cb = E.cb || {}; if (!E.cb[r[0]]) { E.cb[r[0]] = 1; P.st.cbon = Object.keys(E.cb).length; gainExp(Math.round(need(P.lv) * .02)); banner0(`새 조합 발견 · ${r[1]}`, `${CST[r[2]][0]} + ${CEL[r[3]][0]} · 조합 피해가 영구히 +1% (${P.st.cbon}/${RX.length})`); sfx('bonus', .6); save(); } else E.cb[r[0]]++; P.st.cbo++; if (P.st.cbo % 5 === 0) questTick(); }
// 약점: 정예·보스·습격대는 한 가지 조합에 특히 약해요
const WKP = { Beast: ['boom', 'vital', 'gas'], Bear: ['boom', 'crush', 'vital'], Spirit: ['chain', 'freeze'], Skull: ['chain', 'freeze'], Skeleton: ['shat', 'chain'], NinjaRed: ['vital', 'shade'], NinjaGray: ['crush', 'vital'], Caveman: ['slip', 'boom'] };
function wkOf(m) { if (m.wk !== undefined) return m.wk; if (m.wb || m.t.gm || m.t.passive || !(m.elite || m.boss || m.chief || (m.sp && m.sp.raider)) || m.lv < 8) return m.wk = null; const p = WKP[m.type] || ['boom', 'shat', 'vital', 'rip', 'chain', 'crush'], i = Math.floor(hash2(Math.round(m.x), Math.round(m.y), 77) * p.length); return m.wk = p[i]; }
{ const _da = damageMob; damageMob = function (m, d, crit, sx, sy, kb) { if (NORX || m.wb || m.dead || (!ACTX && !TRX)) return _da(m, m.brk > NOW ? Math.round(d * 1.5) : d, crit, sx, sy, kb);
  const strong = !!TRX || ACTX !== 'atk', els = TRX ? [].concat(TRX) : strong ? [].concat((SKEL[P.job] || {})[ACTX] || []) : wpEl(), wk = wkOf(m); let mul = 1; if (TRX && role() === 'eng') mul *= 1.25; const r = NOW > (m.rxT || 0) ? rxFind(m, els) : null; let hitR = false;
  if (r) { m.rxT = NOW + .7; m.cs[r[2]] = 0; if (r[2] === 'oil') m.cs.oil = 0; mul *= 1 + (r[4] - 1) * (m.boss ? .5 : 1) * rxBon(); rxShow(m.x, m.y - (m.h || 14) * .4, r); if (wk === r[0] && !(m.brk > NOW)) { hitR = true; m.brk = NOW + 5; m.stun = Math.max(m.stun || 0, NOW + (m.boss ? .8 : 2)); P.st.brkn++; num(m.x, m.y - (m.h || 14) - 26, '약점 격파!', '#ff9a5a', true); for (const [k, n] of [['nail', 1], ['fat', 1], ['coal', 2]]) if (Math.random() < .5) dropLocal(k, n, m.x, m.y); questTick(); } }
  if (wk && !(m.brk > NOW)) { mul *= .8; if (!rxTip) { rxTip = 1; const q = RXM[wk]; toast(`머리 위 그림이 약점이에요: ${CST[q[2]][0]} → ${CEL[q[3]][0]}`); } } else if (m.brk > NOW && !hitR) mul *= 1.5;
  const dd = Math.max(1, Math.round(d * mul)); _da(m, dd, crit || !!r, sx, sy, kb);
  if (r) { if (r[5]) { const el = r[3]; NORX = true; try { let n = 0; for (const o of mobs) { if (o === m || o.dead || NOW < (o.aoT || 0) || !hostile(o) || Math.hypot(o.x - m.x, o.y - m.y) > r[5]) continue; if (r[0] === 'chain' && ++n > 4) break; o.aoT = NOW + .35; damageMob(o, Math.round(dd * .6), false, m.x, m.y, 2); if (o.dead) continue; setSt(o, el); if (r[0] === 'chain') fx('thunder', o.x, o.y - 12, { scale: 1.1, fps: 18 }); } } finally { NORX = false; } } if (r[0] === 'steam') m.stun = NOW + 1; if (r[0] === 'freeze') { m.stun = NOW + (m.boss ? .7 : 2); setSt(m, 'ice'); } if (r[0] === 'slip') m.stun = NOW + (m.boss ? .5 : 1.5); }
  if (!m.dead) for (const e of els) { if (r && r[3] === e && r[0] !== 'freeze') continue; if (strong || Math.random() < (e === 'blade' ? .14 : e === 'heavy' ? .18 : .35)) { setSt(m, e); m.cdd = Math.max(1, Math.round(d * .1)); } } }; }
setInterval(() => { if (!started) return; NORX = true; try { for (const m of mobs) { if (m.dead || !m.cs) continue; if ((m.cs.burn > NOW || m.cs.psn > NOW || m.cs.bleed > NOW) && m.cdd && !m.boss) { m.hp > m.cdd ? damageMob(m, m.cdd, false) : 0; if (m.cs.burn > NOW) fx('flam', m.x, m.y - 6, { scale: .5 }); } } } finally { NORX = false; } }, 900);
{ const _up = updProj; updProj = function (dt) { _up(dt); ACTX = ''; }; }
{ const _us = useSkill; useSkill = function (k) { if (P.gm) return _us(k); const n0 = projs.length, cd = P.cds[k] || 0; ACTX = k; try { _us(k); } finally { ACTX = ''; } for (let i = n0; i < projs.length; i++) projs[i].ak = k; if ((P.cds[k] || 0) !== cd) { const d = eqD(); if (k === 'atk' && d && d.bang) noise(d.cd < .3 ? 1.2 : 4); if (k === 'q' && P.job === 'rogue') for (const m of mobs) if (hostile(m) && Math.hypot(m.x - P.x, m.y - P.y) < 60) setSt(m, 'smoke'); } }; }
{ const _th = trapHurtMob; trapHurtMob = function (m, T, mult = 1) { const k = Object.keys(TRAPK).find(x => TRAPK[x] === T); TRX = TREL[k] || null; try { _th(m, T, mult); if (k === 'tr_thorn') setSt(m, 'hold', .5); if (k === 'tr_mine') { setSt(m, 'heavy'); noise(1); } } finally { TRX = null; } }; }
{ const _tf = trapFire; trapFire = function (t, owner, w, T) { const r = _tf(t, owner, w, T); if (t.key === 'tr_smoke' && owner === 'me') { const [x, y] = trCtr(t, T); for (const m of mobs) if (hostile(m) && Math.hypot(m.x - x, m.y - y) < 44) setSt(m, 'smoke'); } return r; }; }
// 사람끼리도 조합이 돼요 (한 방에 끝나지 않게 최대 +35%)
{ const _ph = pvpHit; pvpHit = function (x, y, r, mult) { const els = TRX ? [].concat(TRX) : ACTX && ACTX !== 'atk' ? [].concat((SKEL[P.job] || {})[ACTX] || []) : ACTX ? wpEl() : []; let k = 1; const T = []; if (els.length) for (const [, o] of others) { if (o.dead || Math.hypot(o.x - x, o.y - y) > r + 10 || pvpWhy(o)) continue; T.push(o); const q = NOW > (o.rxT || 0) ? rxFind(o, els) : null; if (q) { o.rxT = NOW + 1.5; o.cs[q[2]] = 0; k = Math.max(k, Math.min(1.35, 1 + (q[4] - 1) * .25)); rxShow(o.x, o.y - 8, q); } } _ph(x, y, r, mult * k); for (const o of T) for (const e of els) if (ACTX !== 'atk' || Math.random() < .3) { const c = CEL[e]; if (c[2]) (o.cs || (o.cs = {}))[c[2]] = NOW + c[3]; } }; }
// 머리 위: 걸린 상태 + 약점
{ const _oh = window.__OHS; window.__OHS = () => { if (_oh) _oh(); const s = 14 * DPR, dr = (p, x, y, a = 1) => { const im = csImg(p); if (!im) return; ctx.globalAlpha = a; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, Math.round(x), Math.round(y), s, s); ctx.globalAlpha = 1; }; const each = (m, h) => { if (!m.cs) return; const L = Object.keys(m.cs).filter(k => m.cs[k] > NOW); if (!L.length) return; const [x, y] = xSC(m.x, m.y + 3); L.forEach((k, i) => dr(CST[k][1], x - L.length * s / 2 + i * s, y)); };
  for (const m of mobs) { if (m.dead) continue; each(m); const wk = Math.hypot(m.x - P.x, m.y - P.y) < 230 ? wkOf(m) : null; if (wk) { const q = RXM[wk], [x, y] = xSC(m.x, m.y - (m.h || 14) * (m.sc || 1) - 26), b = m.brk > NOW; if (b) xT('격파', x, y + s, '#ff9a5a'); else { ctx.fillStyle = '#141b1bcc'; ctx.fillRect(x - s - 4 * DPR, y - 2 * DPR, s * 2 + 8 * DPR, s + 4 * DPR); dr(CST[q[2]][1], x - s - 1 * DPR, y); dr(CEL[q[3]][1], x + 1 * DPR, y); } } } for (const [, o] of others) each(o); }; }
// ═════ 전술 도구: C로 던지기 ═════
const GADR = { g_oil: [{ fat: 2 }, 2], g_fire: [{ coal: 1, fat: 1 }, 2], g_wet: [{ hide: 1, water: 1 }, 3], g_ice: [{ ice: 2 }, 2], g_psn: [{ vcrystal: 1, herb: 1 }, 3], g_elec: [{ gem: 1, cu: 1 }, 4], g_net: [{ grass: 4, nail: 1 }, 2], g_smoke: [{ coal: 1, grass: 2 }, 2], g_nail: [{ nail: 4 }, 3], g_bear: [{ sheet: 1, nail: 2 }, 1] }, GADA = { g_ice: { frost: 1 }, g_net: { hide: 1, grass: 2 }, g_elec: { sunst: 1, cu: 1 } };
const GADE = { g_oil: 'oil', g_fire: 'fire', g_wet: 'wet', g_ice: 'ice', g_psn: 'psn', g_elec: 'elec', g_net: 'hold', g_smoke: 'smoke', g_nail: 'blade', g_bear: 'hold' }, GADM = { g_oil: .3, g_fire: 1.5, g_wet: .3, g_ice: 1, g_psn: .8, g_elec: 1.6, g_net: .3, g_smoke: 0, g_nail: .5, g_bear: 1.6 };
const THR = [], ZON = [], BTR = []; let gadT = 0;
const gadSel = () => { const E = EXT(); return GADK.includes(E.gad) ? E.gad : GADK.find(k => bag(k)) || 'g_oil'; };
function gadCycle() { const L = GADK.filter(k => bag(k)); if (!L.length) { openSurv('gad'); return; } const i = L.indexOf(gadSel()); EXT().gad = L[(i + 1) % L.length]; buildBar(); toast(IT[EXT().gad].n); sfx('move', .3, 1.4); }
function gadThrow() { if (!started || P.dead || P.gm || P.sleep || placing || NOW < gadT || NOW < P.moveLock) return; const k = gadSel(); if (!bag(k)) { if (GADK.some(x => bag(x))) { gadCycle(); return; } openSurv('gad'); toast('전술 도구가 없어요 · 여기서 바로 만들어요'); return; } if (inSafe(P.x, P.y) && !(EXT().ob < 9)) { toast('안전 지대에서는 던질 수 없어요'); return; } gadT = NOW + .8; bagTake(k, 1); P.st.gadn++; P.combat = NOW; sfx('launch', .4, 1.2);
  if (k === 'g_bear') { if (BTR.length >= 4) BTR.shift(); BTR.push({ x: P.x, y: P.y + 2, t: NOW + 90 }); toast('덫을 놓았어요 · 적을 이쪽으로 꾀어요'); buildBar(); save(); questTick(); return; }
  let tg = null, bd = 150; for (const m of mobs) { if (!hostile(m)) continue; const d = Math.hypot(m.x - P.x, m.y - P.y); if (d < bd) { bd = d; tg = m; } } if (!tg) for (const [, o] of others) { if (o.dead || pvpWhy(o)) continue; const d = Math.hypot(o.x - P.x, o.y - P.y); if (d < bd) { bd = d; tg = o; } } const v = DV[P.dir], x1 = tg ? tg.x : P.x + v[0] * 70, y1 = tg ? tg.y : P.y + v[1] * 60; if (tg) P.dir = dirOf(x1 - P.x, y1 - P.y); swing(PC, .25); THR.push({ k, x0: P.x, y0: P.y, x1, y1, t0: NOW, d: clamp(Math.hypot(x1 - P.x, y1 - P.y) / 240, .18, .6) }); buildBar(); save(); questTick(); }
function gadLand(k, x, y) { const el = GADE[k], R = k === 'g_smoke' || k === 'g_oil' ? 40 : 34; TRX = el; try { for (const m of mobs) if (!m.dead && hostile(m) && Math.hypot(m.x - x, (m.y - y) * 1.2) < R + (m.r || 6)) { if (GADM[k]) { const [d, c] = playerDmg(GADM[k]); damageMob(m, d, c, x, y, 1); } if (!m.dead) setSt(m, el); } if (GADM[k]) pvpHit(x, y, R, GADM[k] * .7); } finally { TRX = null; }
  if (k === 'g_oil') { burst('rock', x, y, 6); sfx('splash', .4, .8); ZON.push({ k, el, x, y, r: 34, t: NOW + 7 }); } else if (k === 'g_fire') { fx('explosion', x, y - 6, { scale: 1.2 }); sfx('fire', .5); noise(5); ZON.push({ k, el, x, y, r: 28, t: NOW + 3.5 }); } else if (k === 'g_wet') { fx('water', x, y - 6, { scale: 1.6 }); sfx('splash', .5); } else if (k === 'g_ice') { for (let i = 0; i < 4; i++) fx('iceb', x + rnd(-18, 18), y + rnd(-12, 8), { scale: 1 }); sfx('magic', .45, 1.6); } else if (k === 'g_psn') { for (let i = 0; i < 4; i++) fx('smoke', x + rnd(-16, 16), y - rnd(0, 12), { add: false, alpha: .8, scale: 1 }); sfx('splash', .35, 1.3); ZON.push({ k, el, x, y, r: 28, t: NOW + 3 }); } else if (k === 'g_elec') { fx('thunder', x, y - 14, { scale: 1.8, fps: 18 }); sfx('storm', .45, 1.4); shake(3); noise(5); } else if (k === 'g_net') sfx('whoosh', .5); else if (k === 'g_smoke') { for (let i = 0; i < 8; i++) fx('smoke', x + rnd(-26, 26), y - rnd(0, 18), { add: false, alpha: .95, scale: rnd(1.4, 2) }); sfx('whoosh', .5, .7); ZON.push({ k, el, x, y, r: 40, t: NOW + 4 }); } else if (k === 'g_nail') { ZON.push({ k, el, x, y, r: 26, t: NOW + 14 }); sfx('impact', .4, 1.7); } }
let zonT = 0; { const _fd = drawFarmDemo; drawFarmDemo = function () { for (let i = THR.length - 1; i >= 0; i--) { const q = THR[i]; if (NOW - q.t0 >= q.d) { THR.splice(i, 1); gadLand(q.k, q.x1, q.y1); } }
  if (NOW > zonT) { zonT = NOW + .5; for (let i = ZON.length - 1; i >= 0; i--) { const z = ZON[i]; if (NOW > z.t) { ZON.splice(i, 1); continue; } if (z.k === 'g_fire') { fx('flam', z.x + rnd(-18, 18), z.y + rnd(-10, 8), { scale: .9 }); for (const o of ZON) if (o.k === 'g_oil' && o !== z && Math.hypot(o.x - z.x, o.y - z.y) < 60) { o.t = 0; fx('explosion', o.x, o.y - 8, { scale: 2 }); sfx('boom', .5); shake(5); TRX = 'fire'; try { for (const m of mobs) if (!m.dead && hostile(m) && Math.hypot(m.x - o.x, m.y - o.y) < 46) { const [d] = playerDmg(1.4); damageMob(m, d, false, o.x, o.y, 3); } } finally { TRX = null; } } } if (z.k === 'g_smoke' || z.k === 'g_psn') fx('smoke', z.x + rnd(-24, 24), z.y - rnd(0, 14), { add: false, alpha: .7, scale: 1.3 });
      for (const m of mobs) { if (m.dead || !hostile(m) || Math.hypot(m.x - z.x, m.y - z.y) > z.r + 4) continue; if (z.k === 'g_nail') { if (NOW < (m.nlT || 0)) continue; m.nlT = NOW + 1.5; TRX = 'blade'; try { const [d] = playerDmg(.35); damageMob(m, d, false); } finally { TRX = null; } if (!m.dead) m.slow = NOW + 1.6; } else if (z.k === 'g_oil' && hasSt(m, 'burn')) { TRX = 'fire'; setSt(m, 'oil'); try { const [d] = playerDmg(.9); damageMob(m, d, false); } finally { TRX = null; } } else setSt(m, z.el, .6); } }
    for (let i = BTR.length - 1; i >= 0; i--) { if (NOW > BTR[i].t) BTR.splice(i, 1); } }
  for (let i = BTR.length - 1; i >= 0; i--) { const b = BTR[i], m = mobs.find(m => !m.dead && hostile(m) && Math.hypot(m.x - b.x, m.y - b.y) < 12 + (m.r || 6) * .5); if (!m) continue; BTR.splice(i, 1); TRX = 'hold'; try { const [d] = playerDmg(GADM.g_bear); damageMob(m, d, true, b.x, b.y); } finally { TRX = null; } if (!m.dead) setSt(m, 'hold'); num(m.x, m.y - 28, '철컥!', '#ffd66b', true); sfx('impact2', .55, 1.6); shake(2); }
  const r = _fd(); const out = Array.isArray(r) ? r : []; if (INTR) return out; for (const q of THR) { const k = clamp((NOW - q.t0) / q.d, 0, 1); out.push([q.y0 + (q.y1 - q.y0) * k + 4, 12, { k: q.k, x: q.x0 + (q.x1 - q.x0) * k, y: q.y0 + (q.y1 - q.y0) * k, z: -Math.sin(k * Math.PI) * 26 - 6 }]); } for (const b of BTR) out.push([b.y - 8, 12, { k: 'g_bear', x: b.x, y: b.y, z: 0 }]); for (const z of ZON) if (z.k === 'g_nail' || z.k === 'g_oil') for (let i = 0; i < 5; i++) out.push([z.y - 20, 12, { k: z.k, x: z.x + [0, -16, 15, -8, 10][i], y: z.y + [0, 6, 3, -10, -9][i], z: 0 }]); return out; }; }
function gadMake(k, n = 1) { const cs = [GADR[k][0], GADA[k]].filter(Boolean), c = cs.find(c => Object.keys(c).every(x => bag(x) >= c[x])); if (!c) { toast('재료가 모자라요: ' + Object.keys(cs[0]).map(x => `${IT[x].n} ${cs[0][x]}`).join(' + ')); sfx('cancel', .3); return; } for (const x in c) bagTake(x, c[x]); bagAdd(k, GADR[k][1] + (window.__GDX ? window.__GDX() : 0)); EXT().gad = k; num(P.x, P.y - 26, `${IT[k].n} +${GADR[k][1]}`, '#ffe08a', true); sfx('impact', .35, 1.5); buildBar(); save(); }
addEventListener('keydown', e => { if (!started || chatting || (e.target && e.target.tagName === 'INPUT') || dlgOpen || anyWin()) return; const k = keyOf(e); if (k === 'c' && !(INTR && INTR.dg) && !e.repeat) gadThrow(); else if (e.key === 'Tab') { e.preventDefault(); if (!e.repeat) gadCycle(); } }, true);
{ const _bb = buildBar; buildBar = function () { const r = _bb.apply(this, arguments); const bar = $('bar'); if (!bar || !started && !P.name) return r; const mk = (ic, key, q, title, fn) => { const d = document.createElement('div'); d.className = 'sk'; d.title = title; const im = document.createElement('img'); im.src = 'assets/' + ic + '.png'; im.alt = title; im.style.objectFit = 'contain'; im.style.padding = '3px'; im.style.boxSizing = 'border-box'; const kk = document.createElement('span'); kk.className = 'k'; kk.textContent = key; const n = document.createElement('span'); n.className = 'q'; n.textContent = q; d.append(im, kk, n); d.addEventListener('click', fn); bar.appendChild(d); }; const g = gadSel(); mk(IT[g].ic, 'C', bag(g) || '', `${IT[g].n} · C로 던지기 · Tab으로 바꾸기`, gadThrow); mk('ach/Scroll', '', '', '생존 창 (겨울 준비 · 조합 · 도구 · 역할)', () => openSurv()); return r; }; }
// ── 사냥 전리품 ──
{ const _km = killMob; killMob = function (m) { _km(m); if (m.t.s === 'a' || /Beast|Bear|Panda|Racoon|Lizard|Reptile|TRex/.test(m.type)) { const h = role() === 'hunt' ? 1 : 0; if (/A_(fish|frog)/.test(m.type)) return; if (Math.random() < .65 || h) dropLocal('hide', 1 + h, m.x, m.y); if (Math.random() < .5 || h) dropLocal('fat', 1 + h, m.x, m.y); } }; }
// ── 침략: 보일러·창고·훈연대를 부수면 상대의 겨울 물자를 빼앗아요 ──
let looT = 0, looN = 0; { const _rz = razeB; razeB = function (b, tb, mine) { const was = RUIN.has(K2(b.tx, b.ty)); const r = _rz(b, tb, mine); if (!was && INV && !mine && /boiler|sv_|chest|store|ware|ind_/.test(b.k)) { if (NOW > looT) looN = 0; looT = NOW + 600; if (looN++ < 5) { const x = (b.tx + b.w / 2) * TS, y = (b.ty + b.h) * TS; dropLocal('coal', 4, x, y); dropLocal('smeat', 2, x, y); if (Math.random() < .5) dropLocal('can', 1, x, y); num(x, y - 30, '겨울 물자 약탈!', '#ffd66b', true); } } return r; }; }
// ═════ 생존 창 ═════
{ const st = document.createElement('style'); st.textContent = `#svchip{position:relative;display:flex;align-items:center;justify-content:flex-end;gap:5px;font-size:11px;cursor:pointer;pointer-events:auto;color:#3a2412;margin:2px 0}#svchip img{width:16px;height:16px;image-rendering:pixelated}#svchip.wtr{color:#1d4f86;font-weight:bold}#svnoi{position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:12;padding:0 8px;font-size:12px;color:#fff4dc;pointer-events:none;border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_bg_2.png) 5 fill/8px/0 stretch;image-rendering:pixelated}#svnoi.hidden{display:none}#svnoi b{color:#ffc23a}
.svrow{display:flex;align-items:center;gap:8px;margin-top:4px;font-size:12px}.svrow b{width:62px;text-align:left}.svg{position:relative;flex:1;height:14px;background:#2b2320;border:2px solid #141b1b;overflow:hidden}.svg .z{position:absolute;left:60%;width:24%;top:0;bottom:0;background:#7ed957}.svg .n{position:absolute;top:0;bottom:0;left:0}.svrow:not(.w) .svg .n{width:4px;background:#fff;box-shadow:0 0 0 1px #141b1b}.svrow .btn{flex:0 0 auto;padding:0 10px;height:30px}.svrow small{width:104px;text-align:left}
.svcb{display:flex;align-items:center;gap:4px}.svcb img{width:26px!important;height:26px!important;flex:0 0 26px!important}.svcb.un img{filter:brightness(0) opacity(.45)}.svbx{display:flex;flex-direction:column;gap:3px;flex:0 0 auto}.svstar{color:#ffd66b;font-weight:bold;white-space:nowrap}`; document.head.appendChild(st); }
let svTab = 'win'; function openSurv(t) { if (t) svTab = t; const w = xWin('survw', '생존', 'ach/Scroll'); WINS.forEach(id => id !== 'survw' && $(id).classList.add('hidden')); w.classList.remove('hidden'); drawSurv(); }
const svImg = (r, p) => { const i = document.createElement('img'); i.src = 'assets/' + p + '.png'; i.alt = ''; r.appendChild(i); return i; };
function drawSurv() { const B = xBody('survw'); B.textContent = ''; const tb = xEl(B, 'div', 'xtabs'); for (const [k, n] of [['win', '겨울 준비'], ['cb', '조합'], ['gad', '전술 도구'], ['role', '역할']]) xBtn(tb, n, () => { svTab = k; drawSurv(); }, svTab === k ? 'sel' : ''); const row = (ic, on) => { const r = xEl(B, 'div', 'xrow' + (on ? ' on' : '')); if (ic) svImg(r, ic); return [r, xEl(r, 'div', 'xt')]; };
  if (svTab === 'win') { const p = prepOf(), s = p.reduce((a, b) => a + b, 0), W = isWin(); xEl(B, 'div', 'xsub', W ? `지금은 ${wType()[0]} · 봄까지 ${fmtMin(winL())} · ${wType()[1]}` : `지금은 ${SEAN[seaI()]} · 겨울까지 ${fmtMin(toWin())} · 이번 겨울은 「${wType()[0]}」 (${wType()[1]})`); xEl(B, 'div', 'xsub', `준비 점수 ${s}/12 · 겨울을 버티면 받는 골드 ${(400 + s * 220).toLocaleString()}G · 버틴 겨울 ${P.st.winter}번`); PREP.forEach((q, i) => { const [r, t] = row(q[1], p[i] === 2), v = q[2](); xEl(t, 'b', '', `${q[0]} ${Math.min(v, q[4])}/${v >= q[3] ? q[4] : q[3]}`); xEl(t, 'div', '', q[5]); xEl(r, 'span', 'svstar', ['부족', '보통', '든든'][p[i]]); r.title = q[6]; xEl(t, 'div', '', `얻는 곳: ${q[6]}`); }); }
  else if (svTab === 'cb') { const E = EXT(), cb = E.cb || {}; xEl(B, 'div', 'xsub', `먼저 상태를 걸고 → 알맞은 공격으로 마무리! 발견 ${Object.keys(cb).length}/${RX.length} · 조합 피해 +${Math.round((rxBon() - 1) * 100)}%`); const g = xEl(B, 'div', 'xgrid'); g.style.gridTemplateColumns = 'repeat(auto-fill,minmax(250px,1fr))'; for (const r of RX) { const o = xEl(g, 'div', 'xrow' + (cb[r[0]] ? ' on' : '')), c = xEl(o, 'div', 'svcb'); svImg(c, CST[r[2]][1]); svImg(c, 'ui/wood/arrow_right').style.width = '14px'; svImg(c, CEL[r[3]][1]); const t = xEl(o, 'div', 'xt'); xEl(t, 'b', '', `${r[1]} ×${r[4]}`); xEl(t, 'div', '', `${CST[r[2]][0]} → ${CEL[r[3]][0]} · ${r[7]}`); } const sk = SKEL[P.job] || {}, w = wpEl(); xEl(B, 'div', 'xsub', `내 기술: ${['q', 'e', 'r'].filter(k => sk[k]).map(k => `${k.toUpperCase()} ${CEL[sk[k]][0]}`).join(' · ') || '없음'} · 내 무기: ${w.map(e => CEL[e][0]).join(' + ') || '없음'} · 함정과 전술 도구로도 상태를 걸 수 있어요`); }
  else if (svTab === 'gad') { xEl(B, 'div', 'xsub', 'C 던지기 · Tab 바꾸기 · 어디서든 바로 만들어요'); const g = xEl(B, 'div', 'xgrid'); g.style.gridTemplateColumns = 'repeat(auto-fill,minmax(270px,1fr))'; for (const k of GADK) { const r = xEl(g, 'div', 'xrow' + (gadSel() === k ? ' on' : '')); svImg(r, IT[k].ic); const t = xEl(r, 'div', 'xt'); xEl(t, 'b', '', `${IT[k].n} · ${bag(k)}개`); xEl(t, 'div', '', IT[k].d); const f = c => Object.keys(c).map(x => `${IT[x].n} ${bag(x)}/${c[x]}`).join(' + '); xEl(t, 'div', '', f(GADR[k][0]) + (GADA[k] ? ` 또는 ${f(GADA[k])}` : '') + ` → ${GADR[k][1]}개`); const bx = xEl(r, 'div', 'svbx'); xBtn(bx, '만들기', () => { gadMake(k); drawSurv(); }); if (bag(k) && gadSel() !== k) xBtn(bx, '들기', () => { EXT().gad = k; buildBar(); save(); drawSurv(); sfx('move', .3, 1.4); }); } }
  else { const E = EXT(), cd = (E.rolT || 0) - Date.now(); xEl(B, 'div', 'xsub', `부족원끼리 다른 역할을 맡고 가까이 있으면 한 명당 작업 속도 +6% (지금 +${mates() * 6}%)`); for (const k in ROLES) { const [r, t] = row(ROLES[k][1], role() === k); xEl(t, 'b', '', ROLES[k][0]); xEl(t, 'div', '', ROLES[k][2]); if (role() === k) xEl(r, 'span', 'svstar', '내 역할'); else xBtn(r, '맡기', () => { if (cd > 0) { toast(`${fmtMin(cd)} 뒤에 바꿀 수 있어요`); return; } E.role = k; E.rolT = Date.now() + (role() ? 600000 : 0); sfx('bonus', .5); toast(`이제 나는 ${ROLES[k][0]}!`); save(); drawSurv(); }); } } }
setInterval(() => { if (!started) return; let c = $('svchip'); if (!c) { const k = $('clock'); if (!k) return; c = document.createElement('div'); c.id = 'svchip'; svImg(c, 'ach/Sun'); xEl(c, 'span', '', ''); c.addEventListener('click', () => openSurv('win')); k.after(c); } const w = isWin(), t = w ? `겨울 · 봄까지 ${Math.ceil(winL() / 60000)}분` : `${SEAN[seaI()]} · 겨울까지 ${Math.ceil(toWin() / 60000)}분`; if (c.lastChild.textContent !== t) { c.lastChild.textContent = t; c.firstChild.src = 'assets/' + SEAIC[seaI()] + '.png'; c.classList.toggle('wtr', w); } let n = $('svnoi'); if (!n) { n = document.createElement('div'); n.id = 'svnoi'; n.className = 'hidden'; document.body.appendChild(n); } n.classList.toggle('hidden', NOI < 30); if (NOI >= 30) n.textContent = `소음 ${Math.round(NOI)}% · 가득 차면 적이 몰려와요`; const el = document.querySelectorAll('#bar .sk .q'); if (el.length > 2) { const g = $('bar').children[$('bar').children.length - 2]; const q = g && g.querySelector('.q'); if (q) { const v = String(bag(gadSel()) || ''); if (q.textContent !== v) q.textContent = v; } } }, 500);
Object.assign(window.__SVX = {}, { get ACTX() { return ACTX; }, setA: v => ACTX = v, RX, setSt, wkOf, openSurv, gadMake, gadThrow, winWave, INJ, HEAT, prepSum, setNoi: v => NOI = v, getNoi: () => NOI, spawnMob: s => spawnMob(s), damageMob: (...a) => damageMob(...a), BTR, ZON, THR, openStn: (...a) => openStn(...a), winEnd, seaY, temp: () => tempTarget() });
QUESTS.push(
  { id: 'sv_coat', t: '겨울 채비', goal: { k: 'st', s: 'coatw', n: 1, t: '겨울옷 입기' }, rew: { exp: 2500, gold: 800 }, a: '여긴 겨울이 온다네. 물은 얼고 밤이면 굶주린 것들이 몰려오지.\n동물 원피를 무두질대에서 가죽으로 만들어 겨울옷을 지어 입게.', p: '동물 사냥(원피) → 무두질대(가죽 3 + 꼴 4) → 가방에서 입기' },
  { id: 'sv_can', t: '안 상하는 음식', goal: { k: 'st', s: 'canmade', n: 6, t: '통조림 6개 만들기' }, rew: { exp: 4000, gold: 1200 }, a: '밥은 상해도 통조림은 안 상한다네! 고기를 훈연대에서 말리고, 압연기로 철판을 눌러 통조림기에 넣게.', p: '훈연대 → 압연기 → 통조림기' },
  { id: 'sv_combo', t: '머리를 쓰는 싸움', goal: { k: 'st', s: 'cbon', n: 5, t: '조합 5가지 발견' }, rew: { exp: 6000, gold: 1500, mp: 3 }, a: '힘으로만 싸우는 건 하수지. 기름을 끼얹고 불을 붙이고, 얼려서 망치로 부수게!\n아래 두루마리 단추를 누르면 조합과 도구를 볼 수 있다네.', p: '생존 창 → 조합 (상태를 걸고 알맞은 공격으로 마무리)' },
  { id: 'sv_break', t: '약점을 찔러라', goal: { k: 'st', s: 'brkn', n: 5, t: '약점 격파 5번' }, rew: { exp: 9000, gold: 2500 }, a: '정예와 약탈단 머리 위에 그림 두 개가 보이나? 그게 약점이라네.\n그 순서대로 때리면 갑옷이 무너지고 보따리를 흘리지.', p: '머리 위 그림 순서대로 공격' },
  { id: 'sv_win', t: '첫 겨울', goal: { k: 'st', s: 'winter', n: 1, t: '겨울 한 번 버티기' }, rew: { exp: 12000, gold: 4000, hp: 5 }, a: '이제 겨울을 나 보게. 땔감, 식량, 물, 옷, 약, 방어. 여섯 가지를 든든히 채우면 상도 커진다네.', p: '오른쪽 위 계절 표시를 누르면 준비 상태가 보여요' });

const HSP = {"r":[[0,0,64,32,"초가"],[65,0,64,32,"볏짚"],[130,0,64,32,"이끼 초가"],[195,0,64,30,"빨간 기와"],[260,0,64,30,"푸른 기와"],[325,0,64,30,"초록 기와"],[390,0,64,30,"보라 기와"],[0,33,64,30,"먹기와"],[65,33,64,28,"흙지붕"],[130,33,64,23,"짙은 널지붕"],[195,33,64,31,"밤색 널지붕"],[260,33,64,31,"붉은 널지붕"],[325,33,64,80,"높은 박공",1],[390,33,64,64,"통나무 박공",1]],"u":[[0,114,64,16,"나무틀 벽"],[130,114,64,16,"벽돌 벽"],[260,114,64,16,"붉은 틀 벽"],[390,114,64,16,"통나무 벽"],[65,131,64,16,"회벽"],[195,131,64,16,"푸른 틀 벽"],[325,131,64,16,"초록 틀 벽"],[0,148,64,16,"흰 벽"]],"g":[[65,114,64,16,"나무틀 벽"],[195,114,64,16,"벽돌 벽"],[325,114,64,16,"붉은 틀 벽"],[0,131,64,16,"통나무 벽"],[130,131,64,16,"회벽"],[260,131,64,16,"푸른 틀 벽"],[390,131,64,16,"초록 틀 벽"],[65,148,64,16,"흰 벽"]],"c":[[130,148,16,28,"돌기둥 굴뚝"],[147,148,16,30,"회색 굴뚝"],[164,148,30,59,"증기 굴뚝"]],"d":[[195,148,16,16,"톱니"],[212,148,12,13,"등불"],[225,148,10,11,"종이 창"],[236,148,16,15,"창살 창"],[253,148,30,12,"칼 간판"],[284,148,14,10,"처마 창"]],"b":[[299,148,16,32,"깃발"],[316,148,16,32,"깃발"],[333,148,16,32,"깃발"],[350,148,16,32,"깃발"],[367,148,16,32,"깃발"],[384,148,16,32,"깃발"],[401,148,16,32,"깃발"]],"f":[[418,148,16,16,"물통"],[435,148,16,16,"사과 통"],[452,148,16,16,"생선 통"],[469,148,16,16,"채소 상자"],[486,148,16,16,"빵 상자"],[0,208,16,16,"항아리"],[17,208,16,16,"초록 항아리"],[34,208,16,16,"나무 상자"],[51,208,16,16,"빈 통"],[68,208,13,16,"장작"],[82,208,16,15,"물레"],[99,208,12,9,"꽃밭"],[112,208,14,14,"꽃밭"],[127,208,15,11,"꽃밭"],[143,208,13,9,"꽃밭"],[157,208,16,12,"꽃밭"]],"w":[[174,208,48,48,"가게 별채"],[223,208,48,48,"흙집 별채"],[272,208,48,48,"나무 별채"],[321,208,48,80,"망루 별채"]]};
// ═════ 산업 마을: 저마다 다른 조립식 집 · 주민 · 돌길 · 유리와 온실 · 난방 · 연구소 · 비행선 · 마을 사건 · 첫 10분 ═════
/* 그림: Ninja Adventure (Pixel-boy & AAA, CC0) 조각 · 톱니/굴뚝 Quaternius (CC0) */
IMGS.HSP = 'hs/parts'; IMGS.HS_big = 'hs/house_big'; IMGS.HS_dome = 'hs/moss_dome'; IMGS.HS_ship = 'hs/ship'; IMGS.HS_ash = 'hs/airshadow'; for (const p of ['gray', 'cream', 'moss', 'peb']) IMGS['HS_p' + p] = 'hs/path_' + p;
{ const _bo = buildOBX; buildOBX = function () { _bo(); OBX.house_big = IMG.HS_big; OBX.moss_dome = IMG.HS_dome; for (const k in HSK) OBX[k] = hsCanvas(k, 0); }; }
// ── 조립식 집: 숫자 하나에 지붕·벽·굴뚝·간판·깃발·앞마당이 다 들어 있어요 (4억 가지) ──
const HSK = { hs1: 1, hs2: 2, hs3: 3 }, HSR = [['r', 14, '지붕'], ['g', 8, '1층 벽'], ['u', 8, '위층 벽'], ['c', 4, '굴뚝'], ['cx', 3, '굴뚝 자리'], ['d', 8, '간판'], ['b', 9, '깃발'], ['f1', 17, '왼쪽 앞마당'], ['f2', 17, '오른쪽 앞마당'], ['fl', 2, '문 방향']], HSMAX = HSR.reduce((a, r) => a * r[1], 1);
const hsDec = d => { const o = {}; for (const [k, n] of HSR) { o[k] = d % n; d = Math.floor(d / n); } return o; }, hsEnc = o => { let d = 0; for (let i = HSR.length - 1; i >= 0; i--) d = d * HSR[i][1] + o[HSR[i][0]]; return d; }, hsRnd = () => Math.floor(Math.random() * HSMAX);
let HSD = hsRnd(), HSCUR = null; const HSC = new Map();
function hsCanvas(k, dz) { const key = k + ':' + dz; let c = HSC.get(key); if (c) return c; if (HSC.size > 400) HSC.clear(); const st = HSK[k], o = hsDec(dz), P1 = (t, i) => HSP[t][i], R = P1('r', o.r), tall = R[5], H = R[3] + 16 * st + 26, by = H - 16, top = by - 16 * (st - 1) - R[3]; c = document.createElement('canvas'); c.width = 64; c.height = H; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; const d = (p, x, y) => g.drawImage(IMG.HSP, p[0], p[1], p[2], p[3], x, y, p[2], p[3]); if (o.fl) { g.translate(64, 0); g.scale(-1, 1); }
  if (o.c < 3) { const p = P1('c', o.c); d(p, (p[2] <= 18 ? [6, 42, 26] : [2, 40, 22])[o.cx], Math.max(0, top + (tall ? 14 : -6) + (p[3] < 32 ? 0 : -4))); } d(P1('g', o.g), 0, by); for (let i = 1; i < st; i++) d(P1('u', o.u), 0, by - 16 * i); d(R, 0, top);
  if (o.d < HSP.d.length) { const p = P1('d', o.d); d(p, Math.floor(24 - p[2] / 2 + (p[2] > 16 ? 0 : 24)), by - (p[3] < 14 ? 6 : 8)); } if (o.b < 7) d(P1('b', o.b), 50, by - 18); if (o.f1 < 16) d(P1('f', o.f1), 1, H - P1('f', o.f1)[3]); if (o.f2 < 16) d(P1('f', o.f2), 47, H - P1('f', o.f2)[3]);
  HSC.set(key, c); return c; }
const hsOf = b => b.dz ? b.dz % HSMAX : placing && placing.k === (b.k || b.key) && !b.mine ? HSD : Math.floor(hash2(b.tx, b.ty, 4242) * HSMAX);
for (const k in HSK) { OB[k] = ['HO', 0, 0, 4, 2 + HSK[k], 2, 0, 3]; P.st['b_' + k] = 0; }
{ const _ox = obxImg; obxImg = function (k, st) { if (!HSK[k] || HSCUR == null) return _ox(k, st); const im = hsCanvas(k, HSCUR); if (!st) return im; const key = k + ':' + HSCUR + '/' + st; let c = HSC.get(key); if (!c) { c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = ROTF[st]; g.drawImage(im, 0, 0); HSC.set(key, c); } return c; }; }
{ const _mk = mkBuild; mkBuild = function (k, tx, ty) { const b = _mk(k, tx, ty); if (HSK[k] && placing && placing.k === k) b.dz = HSD || 1; return b; }; }
// ── 돌길: 네모난 도로 대신 디딤돌 (풀이 틈으로 보여요) ──
const PTK = { pt_gray: 'gray', pt_cream: 'cream', pt_moss: 'moss', pt_peb: 'peb' }; for (const k in PTK) { OB[k] = ['HS_p' + PTK[k], 0, 0, 1, 1, 0, 0, 0]; ROADK[k] = 1.2; window.__PAINTK.add(k); window.__FLATK.add(k); GROUNDK.add(k); P.st['b_' + k] = 0; }
for (const k of ['rd_cob', 'rd_brick', 'rd_steel']) { const i = BUILD.findIndex(b => b.k === k); if (i >= 0) BUILD[i].hide = 1; }
{ const _do = drawObj; drawObj = function (o, alpha = 1) { const k = o.key; if (HSK[k]) { HSCUR = hsOf(o); try { return _do(o, alpha); } finally { HSCUR = null; } }
  if (PTK[k]) { const im = IMG['HS_p' + PTK[k]]; if (!im || RUIN.has(K2(o.tx, o.ty))) return; const r = Math.floor(hash2(o.tx, o.ty, 91) * 4); ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(o.tx * TS - cam.x) + 8, Math.round(o.ty * TS - cam.y) + 8); ctx.rotate(r * Math.PI / 2); ctx.drawImage(im, -8, -8); ctx.restore(); return; } return _do(o, alpha); }; }
// ── 새 건물 ──
for (const [k, im, w, h, fr, n, fw, fh, c0, c1] of [['sv_glass', 'glass', 3, 3, 1, 4, 48, 48, 0, 2], ['sv_ghs', 'ghouse', 5, 4, 2, 2, 80, 64, 0, 4], ['fheat', 'heater', 3, 4, 1, 4, 48, 64, 0, 2], ['flab', 'lab', 6, 6, 2, 4, 96, 96, 0, 5], ['fdock', 'dock', 6, 6, 2, 4, 96, 96, 0, 5]]) { facOB(k, im, w, h, fr, c0, c1, n, k === 'sv_ghs' ? 2 : 6, fw, fh); IMGS['FAC_' + im] = 'hs/' + im; P.st['b_' + k] = 0; }
OB.glamp = ['CA', 6, 5, 1, 2, 1, 0, 0]; window.__PAINTK.add('glamp'); P.st.b_glamp = 0; FSTEAM.fheat = 1;
Object.assign(IT, { sand: SVI('모래', 'sand', '분쇄기에서 돌 2개를 곱게 빻은 것 · 유리 재료'), glass: SVI('유리', 'glass', '유리 가마에서 모래와 석탄으로 구워요 · 온실·가스등·연구') }); for (const k of ['sand', 'glass']) IMGS['ic_' + k] = IT[k].ic;
Object.assign(GET, { sand: '분쇄기: 돌 2 → 모래 2', glass: '유리 가마: 모래 2 + 석탄 1 → 유리 2' }); Object.assign(USE, { sand: '유리', glass: '온실 · 가스등 · 3층집 · 연구소 · 비행선' });
Object.assign(INDF, { xglass: 'glas', xghs: 'ghs' }); STNK.crush.r.push([{ s: 2 }, 'sand', 2]);
Object.assign(STNK, { glas: { n: '유리 가마', t: 5, fuel: 0, ic: 'sv/glass', r: [[{ sand: 2, coal: 1 }, 'glass', 2]] }, ghs: { n: '온실', t: 15, fuel: 0, ic: 'it/TeaLeaf', r: [[{ seed: 1, water: 2 }, 'grain', 6], [{ herb: 1, water: 2 }, 'herb', 4], [{ grass: 2, water: 1 }, 'seed', 2]] } });
WEARK.add('glas'); Object.assign(IPW, { sv_glass: 4, sv_ghs: 5, fheat: 5, flab: 8, fdock: 10 });
Object.assign(USEN, { xglass: '유리 가마 (모래 → 유리)', xghs: '온실 (겨울에도 자라요)' });
const TWB = [
  { k: 'hs1', n: '조립식 집 (단층)', w: 14, s: 4, f: 'home', lv: 0, d: '집 · 지을 때마다 모양이 달라요 · 직접 고를 수도 있어요 · 주민 1명이 이사 와요 (부활 지점)' },
  { k: 'hs2', n: '조립식 집 (2층)', w: 40, s: 14, g: 200, o: { pl: 10 }, f: 'home', lv: 1, d: '집 · 층마다 다른 벽 · 주민 2명' },
  { k: 'hs3', n: '조립식 집 (3층)', w: 70, s: 30, g: 700, o: { pl: 24, fe: 6 }, f: 'home', lv: 2, d: '집 · 우뚝 솟은 3층집 · 주민 3명' },
  { k: 'pt_gray', n: '돌길', w: 0, s: 1, lv: 0, d: '길 · 끌어서 깔아요 · 디딤돌 사이로 풀이 보여요 · 이동 +20%' }, { k: 'pt_cream', n: '노란 돌길', w: 0, s: 1, lv: 0, d: '길 · 볕에 바랜 돌 · 이동 +20%' }, { k: 'pt_moss', n: '이끼 돌길', w: 0, s: 1, lv: 0, d: '길 · 오래된 숲길 느낌 · 이동 +20%' }, { k: 'pt_peb', n: '자갈길', w: 0, s: 1, lv: 0, d: '길 · 동글동글 자갈 · 이동 +20%' },
  { k: 'glamp', n: '가스등', w: 1, s: 0, o: { fe: 1, cu: 1 }, lv: 1, d: '산업 · 밤길을 환하게 · 가스등 하나마다 주민 기분이 천천히 올라요 (8개까지)' },
  { k: 'sv_glass', n: '유리 가마', w: 10, s: 40, o: { coal: 6 }, f: 'xglass', lv: 2, d: '산업 · F: 모래 2 + 석탄 1 → 유리 2 (모래는 분쇄기에서)' },
  { k: 'sv_ghs', n: '온실', w: 20, s: 10, o: { fe: 6, pl: 10 }, f: 'xghs', lv: 2, d: '산업 · F: 겨울에도 곡식과 약초가 자라요' },
  { k: 'fheat', n: '증기 난방탑', w: 0, s: 40, o: { steel: 4, pipe: 8 }, f: 'fheat', lv: 3, d: '산업 · 보일러에서 증기관으로 이으면 12칸 안이 겨울에도 따뜻해요 · 주민도 안 떨어요' },
  { k: 'flab', n: '연구소', w: 40, s: 30, g: 500, o: { steel: 4, gear: 8 }, f: 'flab', lv: 2, d: '산업 · F: 공장 물건으로 기술 12가지를 연구해요 · 한 번 배우면 영원히' },
  { k: 'fdock', n: '비행선 정거장', w: 80, s: 60, g: 1500, o: { steel: 10, gear: 12, pipe: 6 }, f: 'fdock', lv: 3, d: '대공사 · 부족이 함께 5단계로 비행선을 지어요 · 완성하면 하늘을 날아요!' }];
{ const i = BUILD.findIndex(b => b.k === 'hut'); BUILD.splice(i < 0 ? 0 : i, 0, ...TWB); }
for (const k of ['wish', 'tec', 'fly', 'ppl', 'tev', 'glassn']) P.st[k] = P.st[k] || 0;
// ── 난방·가스등 ──
let HEATB = [], LAMPB = []; { const _rs = rebuildSets; rebuildSets = function () { const r = _rs.apply(this, arguments); HEATB = []; LAMPB = []; const add = b => { if (b.k === 'fheat') HEATB.push(b); else if (b.k === 'glamp') LAMPB.push(b); }; for (const b of P.builds) add(b); for (const [, w] of WB) for (const b of w.list) add(b); return r; }; }
const heatAt = (x, y) => HEATB.some(b => b.mine && powered(b) && Math.hypot((b.tx + 1.5) * TS - x, (b.ty + 3) * TS - y) < 12 * TS); window.__HEAT = () => !INTR && heatAt(P.x, P.y);
window.__LAMPS = hole => { for (const b of LAMPB) hole((b.tx + .5) * TS, (b.ty + .8) * TS, 74); for (const b of HEATB) if (b.mine && powered(b)) hole((b.tx + 1.5) * TS, (b.ty + 2) * TS, 60); };
// ═════ 주민 ═════
const PNM = ['덕구', '춘삼', '말순', '복실', '칠복', '옥분', '만수', '점례', '봉팔', '끝순', '두식', '순이', '갑돌', '꽃님', '팔봉', '금자', '달수', '영자', '먹쇠', '방실'], PCH = ['Villager', 'Villager2', 'Villager3', 'Villager4', 'Villager5', 'OldMan2', 'Woman', 'OldMan3', 'Master', 'OldMan', 'Hunter', 'Shaman'].filter(c => IMGS['c_' + c]);
// 부탁: [물건, 개수, 필요한 산업력 단계, 값]
const WSH = [['w', 5, 0, 4], ['meal', 2, 0, 16], ['water', 3, 0, 6], ['herb', 3, 0, 8], ['pl', 4, 0, 9], ['grain', 5, 0, 7], ['cu', 2, 0, 24], ['bread', 2, 1, 22], ['coal', 6, 1, 9], ['smeat', 2, 1, 34], ['leather', 1, 1, 40], ['nail', 6, 1, 12], ['glass', 3, 2, 26], ['can', 2, 2, 40], ['gear', 3, 2, 30], ['antisep', 1, 2, 40], ['sheet', 3, 2, 20], ['coat', 1, 3, 160], ['pipe', 4, 3, 26], ['part', 1, 3, 140]];
const PLINE = ['이 집, 옆집이랑 달라서 좋아요!', '굴뚝에서 연기 나는 거 봤어요?', '오늘은 기계 소리가 경쾌하네요.', '돌길 덕분에 신발이 깨끗해요.', '비행선 타고 바다 보러 가고 싶어요.', '겨울이 오기 전에 난방탑 하나 어때요?', '제가 일하면 공장이 빨라진대요!'], tec = k => (EXT().tec || {})[k] ? 1 : 0;
const RES = []; let resT = 0, wishAt = 0; const hsMine = () => P.builds.filter(b => HSK[b.k] && !RUIN.has(K2(b.tx, b.ty))), resCap = () => 10 + tec('l2') * 4;
function resSync() { const E = EXT(), L = E.ppl || (E.ppl = {}), hs = hsMine(), keys = new Set(hs.map(pkey)); for (const k in L) if (!keys.has(k)) delete L[k]; let n = 0; for (const b of hs) { const k = pkey(b), a = L[k] || (L[k] = []); while (a.length < HSK[b.k] && n + a.length < resCap()) { const un = PNM.map((_, i) => i).filter(i => !Object.values(L).some(z => z.some(q => q[0] === i))), uc = PCH.map((_, i) => i).filter(i => !Object.values(L).some(z => z.some(q => q[1] === i))); a.push([un.length ? pick(un) : 0, uc.length ? pick(uc) : Math.floor(Math.random() * PCH.length), 60, 0, 0, 0]); P.st.ppl++; if (started && NOW > 3) { const [x, y] = doorOf(b); log(`${PNM[a[a.length - 1][0]]}이(가) 이사 왔어요!`, 'sys'); num(x, y - 26, '이사 왔어요!', '#ffe08a', true); sfx('voice2', .4); } } n += a.length; }
  const want = []; for (const b of hs) (L[pkey(b)] || []).forEach((r, i) => want.push([b, r, pkey(b) + '#' + i])); for (let i = RES.length - 1; i >= 0; i--) if (!want.some(w => w[2] === RES[i].id)) RES.splice(i, 1); for (const [b, r, id] of want) { const o = RES.find(o => o.id === id); if (o) { o.b = b; o.r = r; continue; } const [x, y] = doorOf(b); RES.push({ id, b, r, ch: PCH[r[1]], x, y, tx: x, ty: y, dir: 0, walk: 0, moving: false, atk: 0, until: 9e9, wt: NOW + rnd(0, 3), in: false }); } }
const happy = () => RES.filter(o => o.r[2] >= 60).length, moodAvg = () => RES.length ? RES.reduce((a, o) => a + o.r[2], 0) / RES.length : 0;
window.__STSP = () => (1 + .03 * happy()) * (1 + .1 * tec('p1') + .15 * tec('p3')); window.__WRM = () => (tec('p2') ? .6 : 1) * (tec('p4') ? 0 : 1); window.__CBX = () => tec('w1') * .08; window.__GDX = () => tec('w2'); window.__NOX = () => tec('l4') ? .5 : 1; window.__CLX = () => tec('w3') * 10;
function resMove(dt) { const night = nightK() > .6, near = Math.hypot; for (const o of RES) { if (near(o.x - P.x, o.y - P.y) > 420) { o.moving = false; continue; } const [hx, hy] = doorOf(o.b); if (night && !festT) { o.tx = hx; o.ty = hy; if (near(o.x - hx, o.y - hy) < 6) { o.in = true; o.moving = false; continue; } } else if (o.in) { o.in = false; o.x = hx; o.y = hy; o.wt = NOW + rnd(0, 2); }
    if (near(o.x - P.x, o.y - P.y) < 20 && o.r[3]) { o.moving = false; o.dir = dirOf(P.x - o.x, P.y - o.y); continue; }
    if (NOW > o.wt && near(o.tx - o.x, o.ty - o.y) < 5) { o.wt = NOW + rnd(2, 6); const work = FMACHS.length && Math.random() < .55 ? pick(FMACHS) : null, a = rnd(0, 6.28), r = rnd(16, 70); if (work && near((work.tx + 1) * TS - hx, work.ty * TS - hy) < 420) { o.tx = (work.tx + rnd(0, work.w)) * TS; o.ty = (work.ty + work.h) * TS + 8; } else { o.tx = hx + Math.cos(a) * r; o.ty = hy + 10 + Math.abs(Math.sin(a)) * r * .7; } o.st = NOW + 14; }
    const dx = o.tx - o.x, dy = o.ty - o.y, l = Math.hypot(dx, dy); if (l < 3 || NOW < o.wt - 6) { o.moving = false; if (NOW < o.wt && festT > NOW && Math.random() < .02) o.atk = NOW + .25; continue; } const s = Math.min(l, 34 * dt), nx = o.x + dx / l * s, ny = o.y + dy / l * s; let ok = false; if (!blocked(nx, ny)) { o.x = nx; o.y = ny; ok = true; } else if (!blocked(nx, o.y)) { o.x = nx; ok = true; } else if (!blocked(o.x, ny)) { o.y = ny; ok = true; } if (!ok || NOW > (o.st || 0)) { o.tx = o.x; o.ty = o.y; if (blocked(o.x, o.y)) { o.x = hx; o.y = hy; } } o.moving = ok; o.walk += dt; o.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : dy < 0 ? 1 : 0; } }
function resTalk(o) { o.dir = dirOf(P.x - o.x, P.y - o.y); const [k, n] = [o.r[3], o.r[4]], nm = PNM[o.r[0]]; if (!k) { sfx('voice', .35); num(o.x, o.y - 26, pick(PLINE), '#fff4dc'); if (o.r[2] >= 90 && !o.gf) { o.gf = 1; const g = 40 + P.lv * 4; P.gold += g; num(P.x, P.y - 30, `+${g}G`, '#ffd66b', true); toast(`${nm}이(가) 고맙다며 용돈을 줬어요`); sfx('coin', .5); } return; }
  if (bag(k) < n) { sfx('voice2', .35); toast(`${nm}: 「${IT[k].n} ${n}개만 구해 주세요!」 (${bag(k)}/${n}) · ${GET[k] || ''}`); return; } bagTake(k, n); const v = (WSH.find(w => w[0] === k) || [0, 0, 0, 20])[3], g = Math.round((v * n * 1.5 + 30 + P.lv * 2) * (1 + .5 * tec('l3'))); o.r[3] = 0; o.r[2] = Math.min(100, o.r[2] + 25); P.gold += g; gainExp(Math.round(need(P.lv) * .025 + 10)); P.st.wish++; num(o.x, o.y - 28, '고마워요!', '#ffb0c8', true); num(P.x, P.y - 30, `+${g}G`, '#ffd66b', true); fx('aura', o.x, o.y - 8, { loop: .6 }); sfx('bonus', .5); later(.12, () => sfx('coin', .5)); questTick(); save(); }
setInterval(() => { if (!started || INTR) return; resSync(); const now = Date.now(), lv = indLv(IPOW), act = RES.filter(o => o.r[3]); for (const o of act) if (now > o.r[5]) { o.r[3] = 0; o.r[2] = Math.max(0, o.r[2] - 8); }
  if (RES.length && act.length < Math.min(3, 1 + Math.floor(RES.length / 3)) && NOW > wishAt && nightK() < .5) { wishAt = NOW + 70 + Math.random() * 80; const c = RES.filter(o => !o.r[3] && !o.in); if (c.length) { const o = pick(c), w = pick(WSH.filter(w => w[2] <= lv)); o.r[3] = w[0]; o.r[4] = w[1]; o.r[5] = now + 360000; if (Math.hypot(o.x - P.x, o.y - P.y) < 300) { sfx('voice', .3); } } }
  const cold = isWin() && !(EXT().ob < 9), lamps = Math.min(8, P.builds.filter(b => b.k === 'glamp').length); if (NOW > resT) { resT = NOW + 30; for (const o of RES) { const warm = !cold || heatAt(o.x, o.y) || P.builds.some(b => b.k === 'fire1' && fireLit(b) && Math.hypot(b.tx - o.b.tx, b.ty - o.b.ty) < 14); o.r[2] = clamp(o.r[2] + (warm ? (o.r[2] < 60 + lamps * 3 ? 1 : 0) : tec('l1') ? -1 : -3), 0, 100); } }
  // 하루에 한 번 집세
  const day = Math.floor(now / DAYMS), E = EXT(); if (RES.length && E.rent !== day) { const f = E.rent == null; E.rent = day; if (!f) { const g = Math.min(2500, Math.round(RES.reduce((a, o) => a + o.r[2], 0) * .5)); P.gold += g; toast(`주민들이 집세를 냈어요 +${g.toLocaleString()}G`); sfx('coin', .5); save(); } } }, 1000);
// ── 마을 점수 ──
const TWT = [[0, '빈터'], [40, '아담한 동네'], [100, '살기 좋은 마을'], [200, '구경거리 마을'], [340, '이름난 산업 도시'], [520, '전설의 증기 도시']];
function townScore() { const hs = hsMine(), kinds = new Set(hs.map(b => { const o = hsDec(hsOf(b)); return o.r + '/' + o.g + '/' + HSK[b.k]; })); let path = 0, lamp = 0; for (const b of P.builds) { if (PTK[b.k]) path++; else if (b.k === 'glamp') lamp++; } return { kinds: kinds.size, s: Math.round(kinds.size * 12 + moodAvg() * .5 + Math.min(80, path * .8) + Math.min(40, lamp * 5) + IPOW * 1.2) }; } const townT = s => { let i = 0; for (let j = 0; j < TWT.length; j++) if (s >= TWT[j][0]) i = j; return i; };
// ═════ 마을 사건 (7~10분마다) ═════
let EVT = null, evAt = 0, festT = 0; const VIS = [];
function evStart(t) { const m = FMACHS.filter(b => Math.hypot((b.tx + 1) * TS - P.x, (b.ty + 2) * TS - P.y) < 700); if (t === 'steam') { if (!m.length) return false; const b = pick(m); EVT = { t, b, n: 0, until: NOW + 50 }; banner0('증기가 샌다!', `${(bdef(b.k) || {}).n} · ${far((b.tx + 1) * TS, (b.ty + b.h) * TS)} · 달려가서 F로 밸브를 잠가요`); sfx('siren', .4); }
  else if (t === 'tour') { const T = townScore(), n = clamp(2 + Math.floor(T.kinds / 2), 2, 6); const hs = hsMine(); for (let i = 0; i < n; i++) { const b = pick(hs), [x, y] = doorOf(b), a = rnd(0, 6.28); VIS.push({ ch: pick(['Princess', 'Noble', 'Samurai', 'Monk', 'Inspector', 'Sultan']), x: x + Math.cos(a) * 120, y: y + Math.abs(Math.sin(a)) * 90 + 20, tx: x + rnd(-10, 10), ty: y + rnd(6, 16), dir: 0, walk: 0, atk: 0, until: 9e9, moving: true, g: Math.round(30 + T.s * .6), end: NOW + 60 }); } EVT = { t, until: NOW + 60 }; banner0('구경꾼이 왔어요!', `서로 다른 집 ${T.kinds}가지를 보러 ${n}명 · 다가가서 F로 안내해요`); sfx('voice2', .5); }
  else if (t === 'thief') { const a = rnd(0, 6.28); let m = null; for (let i = 0; i < 14 && !m; i++) { const x = P.x + Math.cos(a + i) * 110, y = P.y + Math.sin(a + i) * 110; if (!blocked(x, y)) m = spawnMob({ type: 'Racoon', x, y, lv: Math.max(1, P.lv), mob: null, respawn: 9e9 }); } if (!m) return false; m.name = '부품 도둑'; m.thief = 1; m.hp = m.mhp = Math.round(m.mhp * 1.6); EVT = { t, m, until: NOW + 45 }; banner0('부품 도둑이야!', '도망가기 전에 잡아요 · 올가미와 얼음이 잘 통해요'); sfx('alert', .5); }
  else if (t === 'fest') { festT = NOW + 60; EVT = { t, until: festT }; banner0('마을 잔치!', '주민들이 신났어요 · 1분 동안 경험치와 골드 +30%'); sfx('levelup', .5); }
  P.st.tev++; questTick(); return true; }
function evEnd(ok, txt) { const e = EVT; EVT = null; if (ok) { const g = 150 + P.lv * 12; P.gold += g; gainExp(Math.round(need(P.lv) * .04)); banner0(txt, `+${g.toLocaleString()}G`); sfx('bonus', .6); for (const [k, n] of [['gear', 2], ['coal', 4], ['nail', 3]]) if (Math.random() < .6) bagAdd(k, n); for (const o of RES) o.r[2] = Math.min(100, o.r[2] + 6); questTick(); save(); } else if (txt) toast(txt); if (e) evAt = NOW + 420 + Math.random() * 180; }
setInterval(() => { if (!started || INTR || P.dead) return; window.__FEX = festT > NOW ? 1.3 : 1; if (EVT) { const e = EVT; if (e.t === 'steam') { const x = (e.b.tx + e.b.w / 2) * TS, y = (e.b.ty + 1) * TS; for (let i = 0; i < 3; i++) fx('smoke', x + rnd(-14, 14), y - rnd(0, 24), { add: false, alpha: .8, scale: 1.4 }); if (NOW > e.until) { fx('explosion', x, y, { scale: 2 }); sfx('boom', .5); const k = indKey(e.b); if (k) { const E = EXT(); E.mw = E.mw || {}; E.mw[k] = Math.min(100, wearOf(k) + 40); } evEnd(false, '기계가 크게 닳았어요 · 기름칠해 주세요'); } } else if (e.t === 'thief') { if (!mobs.includes(e.m) || e.m.dead) evEnd(true, '도둑을 잡았다!'); else if (NOW > e.until) { mobs.splice(mobs.indexOf(e.m), 1); evEnd(false, '도둑이 달아났어요 (잃은 건 없어요)'); } } else if (e.t === 'fest') { for (let i = 0; i < 2; i++) fx(pick(['bigspark', 'cspark', 'circle']), P.x + rnd(-110, 110), P.y - rnd(20, 90), { scale: rnd(.7, 1.3) }); if (NOW > e.until) evEnd(false, ''); } else if (NOW > e.until) { VIS.length = 0; evEnd(false, '구경꾼들이 돌아갔어요'); } return; }
  if (!evAt) { evAt = NOW + 240; return; } if (NOW < evAt || EXT().ob < 9 || !P.home || INV || P.duel || P.air || P.combat > NOW - 5 || Math.hypot(P.home.x - P.x, P.home.y - P.y) > 700) return; const L = []; if (FMACHS.length) L.push('steam', 'steam'); if (hsMine().length >= 2) L.push('tour', 'tour'); if (P.lv >= 5) L.push('thief'); if (RES.length >= 3 && moodAvg() >= 70) L.push('fest'); evAt = NOW + 60; if (L.length) evStart(pick(L)); }, 1000);
function visMove(dt) { for (const v of VIS) { const dx = v.tx - v.x, dy = v.ty - v.y, l = Math.hypot(dx, dy); v.moving = l > 4; if (!v.moving) continue; const s = 40 * dt; v.x += dx / l * s; v.y += dy / l * s; v.walk += dt; v.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : dy < 0 ? 1 : 0; } if (EVT && EVT.t === 'thief' && EVT.m && !EVT.m.dead && !(EVT.m.stun > NOW)) { const m = EVT.m, d = Math.hypot(m.x - P.x, m.y - P.y) || 1; m.aggro = false; const s = (m.slow > NOW ? 26 : 62) * dt; moveEnt(m, (m.x - P.x) / d * s, (m.y - P.y) / d * s); } }
// ═════ 연구소 ═════
const TEC = [['p1', '벨트 윤활', '모든 기계 +10% 빠르게', { gear: 10, coal: 20 }], ['p2', '단단한 축', '기계가 40% 덜 닳아요', { steel: 8, gear: 12 }, 'p1'], ['p3', '2단 증기', '모든 기계 +15% 더 빠르게', { pipe: 20, steel: 12, part: 4 }, 'p2'], ['p4', '자동 급유', '기계가 더는 닳지 않아요', { engine: 2, part: 10, fat: 10 }, 'p3'], ['l1', '이중창', '겨울에 주민 기분이 덜 떨어져요', { glass: 12, pl: 20 }], ['l2', '공동 식당', '주민이 4명 더 살 수 있어요', { can: 10, bread: 10 }, 'l1'], ['l3', '마을 우체국', '부탁 보상 +50%', { sheet: 10, glass: 8 }, 'l2'], ['l4', '방음벽', '밤에 나는 소음이 절반', { glass: 20, pipe: 10, steel: 6 }, 'l3'], ['w1', '날카로운 못', '조합 피해 +8%', { nail: 30, steel: 4 }], ['w2', '큰 유리병', '전술 도구를 만들 때마다 하나 더', { glass: 16, fat: 8 }, 'w1'], ['w3', '방한 장비', '추위를 더 잘 견뎌요', { leather: 8, nail: 20 }, 'w2'], ['w4', '강철 조끼', '받는 피해 -8%', { engine: 2, steel: 12 }, 'w3']];
{ const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { return _hp(!pvp && tec('w4') ? d * .92 : d, pvp); }; }
// ═════ 비행선 ═════
const SHP = [['선체', { pl: 60, nail: 40 }], ['풍선', { leather: 16, fat: 10 }], ['보일러', { steel: 16, pipe: 20 }], ['프로펠러', { gear: 30, engine: 2 }], ['조타실', { glass: 20, part: 8 }]], SHI = SHP.flatMap(s => Object.keys(s[1])), SHN = SHP.flatMap(s => Object.values(s[1]));
const shipMine = () => { const E = EXT(); return E.shp || (E.shp = SHI.map(() => 0)); }; X2.shp = () => P.tribe && EXT().shp && EXT().shp.some(v => v) ? EXT().shp : null; X2.air = () => P.air ? 1 : null;
function shipSum() { const E = EXT(), a = [...shipMine()], M = E.shm || (E.shm = {}); if (P.tribe) for (const [, o] of others) if (o.tribe === P.tribe && o.x2 && Array.isArray(o.x2.shp)) M[String(o.id).slice(0, 40)] = SHI.map((_, i) => clamp(o.x2.shp[i] | 0, 0, SHN[i])); if (Object.keys(M).length > 12) delete M[Object.keys(M)[0]]; for (const k in M) M[k].forEach((v, i) => a[i] += v); return a.map((v, i) => Math.min(v, SHN[i])); }
const shipDone = () => { const s = shipSum(); return s.every((v, i) => v >= SHN[i]); }; P.air = null;
function airOn() { if (P.air) return; if (!bag('coal')) { toast('석탄이 있어야 떠올라요'); sfx('cancel', .3); return; } if (P.ride) toggleRide(); if (gmBusy() || INV) { toast('지금은 탈 수 없어요'); return; } bagTake('coal', 1); P.air = { t: NOW, f: 15, hf: 1 }; P.st.fly++; questTick(); banner0('이륙!', '어디든 날아가요 · C로 아래에 도구 떨어뜨리기 · V로 내리기 (15초에 석탄 1)'); sfx('boom2', .4, .6); for (let i = 0; i < 8; i++) fx('smoke', P.x + rnd(-30, 30), P.y - rnd(0, 20), { add: false, scale: 1.6 }); }
function airOff(f) { if (!P.air) return true; if (blocked(P.x, P.y) || isWaterT(Math.floor(P.x / TS), Math.floor(P.y / TS))) { let ok = null; for (let r = 1; r < (f ? 40 : 6) && !ok; r++) for (let a = 0; a < 12 && !ok; a++) { const x = P.x + Math.cos(a / 12 * 6.28) * r * TS, y = P.y + Math.sin(a / 12 * 6.28) * r * TS; if (!blocked(x, y) && !blocked(x, y - 4) && !isWaterT(Math.floor(x / TS), Math.floor(y / TS))) ok = [x, y]; } if (!ok) { toast('여기엔 내릴 수 없어요 · 빈 땅 위로 가요'); return false; } P.x = ok[0]; P.y = ok[1]; } P.air = null; P.ifr = NOW + 1; fx('smoke', P.x, P.y, { add: false, scale: 2 }); sfx('jump', .4, .7); toast('착륙!'); save(); return true; }
{ const _mv = moveEnt; moveEnt = function (e, dx, dy) { if (e !== P || !P.air) return _mv(e, dx, dy); if (Math.abs(P.x + dx) > 4e5 || Math.abs(P.y + dy) > 4e5) return false; P.x += dx; P.y += dy; if (Math.abs(dx) > .05) P.air.hf = dx < 0 ? -1 : 1; return true; }; }
{ const _us = useSkill; useSkill = function (k) { if (P.air) { if (k !== 'atk') toast('비행선에서는 C로 전술 도구를 떨어뜨려요'); return; } return _us(k); }; } { const _dg = dodge; dodge = function () { if (!P.air) return _dg(); }; } { const _hp = hurtPlayer0; hurtPlayer0 = function (d, pvp = false) { if (P.air && !P.dead) return; if (started && EXT().ob < 9 && !pvp) { d = Math.min(d * .35, Math.max(0, P.hp - 1)); if (d < 1) return; } return _hp(d, pvp); }; }
{ const _tr = toggleRide; toggleRide = function (p) { if (P.air) { airOff(); return; } return _tr(p); }; }
addEventListener('keydown', e => { if (!started || chatting || e.repeat || !P.air || (e.target && e.target.tagName === 'INPUT') || dlgOpen || anyWin()) return; if (keyOf(e) === 'v') { e.preventDefault(); e.stopImmediatePropagation(); airOff(); } }, true);
function drawAir(x, y, hf, ch) { const im = IMG.HS_ship; if (!im) return; const z = 34 + Math.sin(NOW * 1.6) * 3, X = Math.round(x - cam.x), Y = Math.round(y - cam.y); ctx.save(); ctx.translate(X, Y - z); ctx.scale(hf, 1); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, Math.floor(NOW * 12) % 4 * 128, 0, 128, 96, -64, -88, 128, 96); ctx.restore(); }
{ const _dp = drawPlayerLike; drawPlayerLike = function (e, job, moving, alpha) { if (e === P ? P.air : e.x2 && e.x2.air) { e._ach = job.ch; return; } return _dp(e, job, moving, alpha); }; }
{ const _dc = drawChar; drawChar = function (n, x, y, dir, ...a) { if (n.startsWith('__air:')) return drawAir(x, y, dir, n.slice(6)); if (n === '__ash') { const im = IMG.HS_ash; if (im) { ctx.globalAlpha = .26; ctx.drawImage(im, Math.round(x - cam.x) - 40, Math.round(y - cam.y) - 14); ctx.globalAlpha = 1; } return; } return _dc(n, x, y, dir, ...a); }; }
// ── 매 프레임: 주민·손님·비행선 ──
let twL = performance.now(); { const _fd = drawFarmDemo; drawFarmDemo = function () { const now = performance.now(), dt = Math.min(.05, (now - twL) / 1000); twL = now; if (!INTR) { try { resMove(dt); visMove(dt); } catch (e) { console.error(e); } } if (P.air) { if (P.dead || INTR) P.air = null; else { P.swim = false; P.swimT = 0; P.air.f -= dt; if (P.air.f <= 0) { if (bag('coal')) { bagTake('coal', 1); P.air.f = 15; } else { toast('석탄이 떨어져서 내려가요'); airOff(true); } } if (Math.random() < .12) fx('smoke', P.x - P.air.hf * 46, P.y - 62, { add: false, alpha: .5, scale: .8 }); } }
  const r = _fd(), out = Array.isArray(r) ? r : []; if (INTR) return out; /* 그림자는 땅바닥에(나무 아래), 비행선은 맨 위에 */ const airL = (e, hf, z) => { out.push([-5e8, 6, { ch: '__ash', x: e.x, y: e.y, dir: 0, atk: 0, until: 9e9 }], [z, 6, { ch: '__air:' + (e._ach || 'Boy'), x: e.x, y: e.y, dir: hf, atk: 0, until: 9e9 }]); }; for (const o of RES) if (!o.in && Math.abs(o.x - P.x) < VWp && Math.abs(o.y - P.y) < VHp) out.push([o.y, 6, o]); for (const v of VIS) out.push([v.y, 6, v]); for (const [, e] of others) if (e.x2 && e.x2.air) { if (e._ax != null && Math.abs(e.x - e._ax) > .3) e._ah = e.x < e._ax ? -1 : 1; e._ax = e.x; airL(e, e._ah || 1, 9e11); } if (P.air) airL(P, P.air.hf, 9e12); return out; }; }
// 굴뚝 연기
setInterval(() => { if (!started || INTR || document.hidden) return; let n = 0; const go = b => { if (n > 5 || !HSK[b.k] || Math.abs(b.tx * TS - P.x) > VWp * .7 || Math.abs(b.ty * TS - P.y) > VHp * .8) return; const o = hsDec(hsOf(b)); if (o.c > 2 || Math.random() < .4) return; n++; const R = HSP.r[o.r], H = R[3] + 16 * HSK[b.k] + 26, top = H - 16 * HSK[b.k] - R[3]; let x = [14, 50, 34][o.cx]; if (o.fl) x = 64 - x; fx('smoke', b.tx * TS + x, (b.ty + b.h) * TS - H + Math.max(0, top - (R[5] ? -14 : 6)) - 4, { add: false, alpha: .55, scale: .6 }); }; for (const b of P.builds) go(b); for (const [, w] of WB) for (const b of w.list) go(b); }, 900);
// 머리 위: 주민 부탁
{ const _oh = window.__OHS; window.__OHS = () => { if (_oh) _oh(); if (INTR) return; const s = 15 * DPR; const bub = (x0, y0, ic, t) => { const [x, y] = xSC(x0, y0 - 24); ctx.fillStyle = '#fff4dc'; ctx.fillRect(x - s * .5 - 4 * DPR, y - s - 6 * DPR, s + 8 * DPR, s + 8 * DPR); ctx.fillStyle = '#7a2a10'; ctx.fillRect(x - 2 * DPR, y + 2 * DPR, 4 * DPR, 3 * DPR); const im = IMG['ic_' + ic] || IMG['it_' + ic]; ctx.imageSmoothingEnabled = false; if (im) ctx.drawImage(im, 0, 0, Math.min(im.width, 16), Math.min(im.height, 16), Math.round(x - s / 2), Math.round(y - s - 2 * DPR), s, s); if (t) xT(t, x + s * .7, y, '#ffffff'); }; for (const o of RES) { if (o.in || Math.hypot(o.x - P.x, o.y - P.y) > 230) continue; if (o.r[3]) bub(o.x, o.y, o.r[3], '×' + o.r[4]); else if (Math.hypot(o.x - P.x, o.y - P.y) < 40) { const [x, y] = xSC(o.x, o.y - 18); xT(PNM[o.r[0]], x, y, o.r[2] >= 60 ? '#b6f05a' : '#ffc98a'); } } for (const v of VIS) if (!v.done) { const [x, y] = xSC(v.x, v.y - 20); xT(`구경꾼 ${v.g}G`, x, y, '#ffd66b'); } }; }
// ── F 대상 ──
{ const _ni = nearestInteract; nearestInteract = function () { if (P.air) return { sv: () => airOff(), dgo: { pr: 'V  내리기 · C  도구 떨어뜨리기' } }; if (INTR || P.sail) return _ni(); let best = null, bd = 24; const tr = (d, pr, sv) => { if (d < bd) { bd = d; best = { sv, dgo: { pr } }; } }; for (const o of RES) if (!o.in) tr(Math.hypot(o.x - P.x, o.y - P.y), o.r[3] ? `F  ${PNM[o.r[0]]}에게 ${IT[o.r[3]].n} ${o.r[4]}개 주기 (${bag(o.r[3])}/${o.r[4]})` : `F  ${PNM[o.r[0]]}와(과) 이야기`, () => resTalk(o)); for (const v of VIS) if (!v.done) tr(Math.hypot(v.x - P.x, v.y - P.y), 'F  구경꾼 안내하기', () => { v.done = 1; P.gold += v.g; num(v.x, v.y - 26, `+${v.g}G`, '#ffd66b', true); sfx('coin', .5); v.tx = v.x + rnd(-200, 200); v.ty = v.y + 220; if (VIS.every(q => q.done)) { VIS.length = 0; evEnd(true, '구경꾼이 모두 만족했어요!'); } });
  const at = b => Math.hypot((b.tx + b.w / 2) * TS - P.x, (b.ty + b.h) * TS + 4 - P.y); for (const b of P.builds) { if (EVT && EVT.t === 'steam' && EVT.b === b) { const d = Math.min(at(b), Math.hypot(clamp(P.x, b.tx * TS, (b.tx + b.w) * TS) - P.x, clamp(P.y, b.ty * TS, (b.ty + b.h) * TS) - P.y)); if (d < 26) tr(-5, `F  밸브 잠그기 ${EVT.n}/4`, () => { if (!EVT || NOW < (EVT.cd || 0)) return; EVT.cd = NOW + .3; EVT.n++; sfx('impact', .5, 1 + EVT.n * .15); burst('spark', P.x, P.y - 14, 10); shake(2); if (EVT.n >= 4) evEnd(true, '폭발을 막았다!'); }); } else if (b.k === 'flab') tr(at(b) - 8, 'F  연구소', () => openTown('lab')); else if (b.k === 'fdock') tr(at(b) - 8, shipDone() ? 'F  비행선 타기' : 'F  비행선 만들기', () => shipDone() ? airOn() : openTown('ship')); else if (b.k === 'fheat') tr(at(b), `증기 난방탑 · ${powered(b) ? '따뜻해요' : '보일러에서 증기관을 이어요'}`, () => {}); } if (P.tribe && !best) for (const [, w] of WB) if (w.tb === P.tribe) for (const b of w.list) if (b.k === 'fdock') tr(at(b) - 8, shipDone() ? 'F  비행선 타기' : 'F  비행선 만들기', () => shipDone() ? airOn() : openTown('ship')); return best || _ni(); }; }
{ const _in = interact; interact = function () { if (!placing && !P.sleep) { const n = nearestInteract(); if (n && n.sv) { n.sv(); return; } } return _in(); }; }
// ═════ 마을 창 ═════
{ const st = document.createElement('style'); st.textContent = `.hsw{display:flex;gap:10px}.hsw canvas{width:192px;height:300px;image-rendering:pixelated;flex:0 0 192px;border:8px solid transparent;border-image:url(assets/ui/wood/inventory_cell.png) 4 fill/8px/0 stretch}.hsp{flex:1;display:flex;flex-direction:column;gap:3px;min-width:0}.hsr{display:flex;align-items:center;gap:6px;border:6px solid transparent;border-image:url(assets/ui/wood/nine_path_panel_interior.png) 5 fill/6px/0 stretch;image-rendering:pixelated;padding:0 4px;font-size:12px;color:#ffe9c8}.hsr b{width:84px;text-align:left;color:#ffd66b}.hsr span{flex:1;text-align:center;color:#fff}.hsr .btn{min-height:28px;height:28px;padding:0 10px;line-height:1;flex:0 0 auto;font-size:11px;display:flex;align-items:center;justify-content:center}
.shb{height:12px;background:#2b2320;border:2px solid #141b1b;margin-top:3px}.shb i{display:block;height:100%;background:#7ed957}#obh{position:fixed;left:50%;bottom:132px;transform:translateX(-50%);z-index:13;display:flex;gap:10px;align-items:center;padding:4px 10px;color:#fff4dc;font-size:15px;border:8px solid transparent;border-image:url(assets/ui/wood/nine_path_bg_2.png) 5 fill/8px/0 stretch;image-rendering:pixelated;max-width:92vw}#obh.hidden{display:none}#obh b{color:#ffd66b}#obh .btn{min-height:28px;height:28px;padding:0 8px;font-size:11px;flex:0 0 auto}html.mob #obh{bottom:auto;top:64px;font-size:13px}html.mob .hsw canvas{width:95px;height:195px;flex-basis:95px;position:sticky;top:0}@media(max-width:560px){.hsw{flex-direction:column;align-items:center}}`; document.head.appendChild(st); }
let twTab = 'ppl'; function openTown(t) { if (t) twTab = t; const w = xWin('townw', '산업 마을', 'ach/Harvest'); WINS.forEach(id => id !== 'townw' && $(id).classList.add('hidden')); w.classList.remove('hidden'); drawTown(); }
function drawTown() { const B = xBody('townw'); B.textContent = ''; const tb = xEl(B, 'div', 'xtabs'); for (const [k, n] of [['ppl', '주민'], ['lab', '연구'], ['ship', '비행선'], ['hs', '집 디자인']]) xBtn(tb, n, () => { twTab = k; drawTown(); }, twTab === k ? 'sel' : ''); const row = (ic, on) => { const r = xEl(B, 'div', 'xrow' + (on ? ' on' : '')); if (ic) svImg(r, ic); return [r, xEl(r, 'div', 'xt')]; };
  if (twTab === 'ppl') { const T = townScore(), i = townT(T.s), nx = TWT[i + 1]; xEl(B, 'div', 'xsub', `「${TWT[i][1]}」 마을 점수 ${T.s}${nx ? ` · 다음까지 ${nx[0] - T.s}` : ''} · 서로 다른 집 ${T.kinds}가지 · 집 모양, 돌길, 가스등, 주민 기분, 산업력이 점수가 돼요`); xEl(B, 'div', 'xsub', `주민 ${RES.length}/${resCap()} · 기분 좋은 주민 ${happy()}명 덕분에 기계가 ${Math.round(happy() * 3)}% 빨라요`); for (const o of RES) { const [r, t] = row('f/' + o.ch, o.r[2] >= 60); const im = r.querySelector('img'); im.src = IMG['f_' + o.ch] ? IMG['f_' + o.ch].src || (IMG['f_' + o.ch].toDataURL ? IMG['f_' + o.ch].toDataURL() : '') : ''; xEl(t, 'b', '', PNM[o.r[0]]); xEl(t, 'div', '', o.r[3] ? `부탁: ${IT[o.r[3]].n} ${o.r[4]}개 · ${fmtMin(Math.max(0, o.r[5] - Date.now()))} 남음` : '별일 없어요'); xEl(r, 'span', 'svstar', `기분 ${Math.round(o.r[2])}`); } if (!RES.length) xEl(B, 'div', 'xsub', '조립식 집을 지으면 주민이 이사 와요 (B 건설)'); }
  else if (twTab === 'lab') { const has = P.builds.some(b => b.k === 'flab'), T = EXT().tec || {}; xEl(B, 'div', 'xsub', has ? `공장에서 만든 물건으로 연구해요 · 배운 기술 ${Object.keys(T).length}/${TEC.length}` : '연구소(B 건설)를 지어야 연구할 수 있어요'); const g = xEl(B, 'div', 'xgrid'); g.style.gridTemplateColumns = 'repeat(auto-fill,minmax(250px,1fr))'; for (const [k, n, d, c, pre] of TEC) { const r = xEl(g, 'div', 'xrow' + (T[k] ? ' on' : '')), t = xEl(r, 'div', 'xt'), lock = pre && !T[pre]; r.style.opacity = lock ? .6 : 1; xEl(t, 'b', '', n); xEl(t, 'div', '', d); xEl(t, 'div', '', Object.keys(c).map(x => `${IT[x].n} ${Math.min(bag(x), c[x])}/${c[x]}`).join(' · ')); if (T[k]) xEl(r, 'span', 'svstar', '완료'); else xBtn(r, lock ? '잠김' : '연구', () => { if (!has) { toast('연구소를 먼저 지어요'); return; } if (lock) { toast(`「${TEC.find(x => x[0] === pre)[1]}」을(를) 먼저 연구해요`); return; } const lk = Object.keys(c).filter(x => bag(x) < c[x]); if (lk.length) { toast('모자라요: ' + lk.map(x => `${IT[x].n} ${c[x] - bag(x)}개`).join(', ')); sfx('cancel', .3); return; } for (const x in c) bagTake(x, c[x]); EXT().tec = EXT().tec || {}; EXT().tec[k] = 1; P.st.tec++; celebrate(`연구 완료 · ${n}`, d); questTick(); save(); drawTown(); }); } }
  else if (twTab === 'ship') { const s = shipSum(), done = shipDone(); xEl(B, 'div', 'xsub', done ? '비행선 완성! 정거장에서 F를 눌러 타요 · 산과 바다를 넘어 어디든 가요' : '부족의 대공사! 각자 가진 물건을 넣으면 합쳐져요 (같은 부족원이 가까이 접속해 있으면 서로의 몫이 더해져요)'); let i = 0; for (const [n, c] of SHP) { const ks = Object.keys(c), i0 = i; i += ks.length; const full = ks.every((_, j) => s[i0 + j] >= SHN[i0 + j]), [r, t] = row(null, full); xEl(t, 'b', '', n); ks.forEach((k, j) => { xEl(t, 'div', '', `${IT[k].n} ${s[i0 + j]}/${SHN[i0 + j]} (가진 것 ${bag(k)})`); const b = xEl(t, 'div', 'shb'); xEl(b, 'i').style.width = s[i0 + j] / SHN[i0 + j] * 100 + '%'; }); if (!full) xBtn(r, '넣기', () => { if (!P.builds.some(b => b.k === 'fdock') && ![...WB.values()].some(w => w.tb === P.tribe && P.tribe && w.list.some(b => b.k === 'fdock'))) { toast('비행선 정거장을 먼저 지어요'); return; } const me = shipMine(), cur = shipSum(); let put = 0; ks.forEach((k, j) => { const q = Math.min(bag(k), SHN[i0 + j] - cur[i0 + j]); if (q > 0) { bagTake(k, q); me[i0 + j] += q; put += q; } }); if (!put) { toast('넣을 물건이 없어요'); sfx('cancel', .3); return; } sfx('impact', .5, 1.2); gainExp(put * 6 + 20); if (shipDone()) celebrate('비행선 완성!', '정거장에서 F · 하늘을 날아요'); save(); drawTown(); }); } }
  else { const k = placing && HSK[placing.k] ? placing.k : hsKind, o = hsDec(HSD), wrap = xEl(B, 'div', 'hsw'), cv = document.createElement('canvas'); cv.width = 76; cv.height = 156; wrap.appendChild(cv); const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; const im = hsCanvas(k, HSD); g.drawImage(im, 6, 154 - im.height); const p = xEl(wrap, 'div', 'hsp'), set = () => { HSD = hsEnc(o) || 1; drawTown(); }; { const r = xEl(p, 'div', 'hsr'); xEl(r, 'b', '', '층수'); for (const [q, n] of [['hs1', '단층'], ['hs2', '2층'], ['hs3', '3층']]) xBtn(r, n, () => { hsKind = q; if (placing && HSK[placing.k]) placing = null; drawTown(); }, k === q ? 'sel' : ''); }
    for (const [q, n, lb] of HSR) { if (q === 'u' && HSK[k] < 2) continue; const r = xEl(p, 'div', 'hsr'); xEl(r, 'b', '', lb); xBtn(r, '◀', () => { o[q] = (o[q] + n - 1) % n; set(); }); const T = HSP[q === 'f1' || q === 'f2' ? 'f' : q], v = o[q]; xEl(r, 'span', '', q === 'cx' ? ['왼쪽', '오른쪽', '가운데'][v] : q === 'fl' ? ['왼쪽', '오른쪽'][v] : T[v] ? (q === 'b' ? `${v + 1}번 깃발` : T[v][4]) : '없음'); xBtn(r, '▶', () => { o[q] = (o[q] + 1) % n; set(); }); }
    const bt = xEl(B, 'div', 'mcbtns'); xBtn(bt, '무작위', () => { HSD = hsRnd(); sfx('move', .3, 1.3); drawTown(); }); const def = BUILD.find(b => b.k === k); xBtn(bt, kitN(k) ? `이대로 짓기 (보관함 ${kitN(k)})` : `이대로 짓기 · ${costTxt(def)}`, () => { if ((def.lv || 0) > myLv()) { toast(`부족이 ${TLV[def.lv][1]} 단계가 되면 열려요`); return; } if (!kitN(k)) { if (!afford(def)) { toast(`재료가 모자라요: ${missTxt(def)}`); sfx('cancel', .3); return; } payCost(def); P.kit[k] = kitN(k) + 1; save(); } hsOk = 1; startPlace(def); $('townw').classList.add('hidden'); });
    xBtn(bt, '가까운 내 집에 입히기 (판자 4)', () => { const b = hsMine().filter(b => b.k === k).sort((a, c) => Math.hypot(a.tx * TS - P.x, a.ty * TS - P.y) - Math.hypot(c.tx * TS - P.x, c.ty * TS - P.y))[0]; if (!b || Math.hypot((b.tx + 2) * TS - P.x, (b.ty + b.h) * TS - P.y) > 160) { toast('가까이에 같은 층수의 내 조립식 집이 없어요'); return; } if (bag('pl') < 4) { toast('판자 4개가 필요해요 · 벌목장에서 만들어요'); return; } bagTake('pl', 4); b.dz = HSD || 1; savePB(); save(); sfx('impact', .4, 1.3); fx('smoke', (b.tx + 2) * TS, (b.ty + b.h) * TS - 14, { add: false, scale: 2 }); toast('새 단장 끝!'); $('townw').classList.add('hidden'); }); } }
let hsKind = 'hs1', hsOk = 0; { const _sp = startPlace; startPlace = function (b) { if (HSK[b.k] && !hsOk && kitN(b.k)) { hsKind = b.k; HSD = hsRnd(); $('buildw').classList.add('hidden'); openTown('hs'); return; } hsOk = 0; return _sp(b); }; }
{ const _cp = confirmPlace; confirmPlace = function (q) { const hs = placing && HSK[placing.k], n0 = P.builds.length; let r; /* 첫 집은 막힌 자리면 가장 가까운 빈자리에 맞춰 줘요 */ const fg = forceGhost; if (hs && EXT().ob === 2) { const [gx, gy] = ghostPos(); if (canPlace(placing.k, gx, gy)) { let b = null; for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { const d = dx * dx + dy * dy; if ((!b || d < b[2]) && !canPlace(placing.k, gx + dx, gy + dy)) b = [gx + dx, gy + dy, d]; } if (b) forceGhost = [b[0], b[1]]; } } try { r = _cp(q); } finally { forceGhost = fg; } if (hs && P.builds.length > n0) { HSD = hsRnd(); resSync(); } return r; }; }
{ const _ot = openTribes; openTribes = function () { const r = _ot.apply(this, arguments); try { const box = $('tribel'); if (box && !box.querySelector('.twopen')) { const d = document.createElement('div'); d.className = 'opts2 twopen'; xBtn(d, '산업 마을 (주민·연구·비행선·집)', () => openTown()); box.insertBefore(d, box.firstChild); } } catch (e) {} return r; }; }
// ═════ 처음 10분 ═════
{ const h = document.createElement('div'); h.id = 'obh'; h.className = 'hidden'; document.body.appendChild(h); } let obT = 0, obM = [], obS = 0;
// 첫 집터: 몬스터 소굴에서 멀고 진짜로 지을 수 있는 빈터를 골라 줘요
function obSite() { const px = P.x, py = P.y; let hit = null; for (let r = 30; r <= 74 && !hit; r += 4) for (let i = 0; i < 24 && !hit; i++) { const a = -.6 + i * 2.4, x = Math.round(VX + Math.cos(a) * r), y = Math.round(VY + Math.sin(a) * r); if (Object.keys(ZONES).some(z => z !== 'village' && Math.hypot(ZONES[z].x - x, ZONES[z].y - y) < 24)) continue; P.x = x * TS + 8; P.y = y * TS + 8; if (blocked(P.x, P.y) || isWaterT(x, y) || mobs.some(m => Math.hypot(m.x - P.x, m.y - P.y) < 120)) continue; if (!canPlace('hs1', x - 2, y - 5) || !canPlace('hs1', x + 2, y - 3)) hit = [P.x, P.y]; } P.x = px; P.y = py; return hit; }
const obGo = () => { const h = obSite(); if (!h) { toast('근처에 빈터가 없어요 · 마을 밖으로 걸어가 봐요'); return; } P.x = h[0]; P.y = h[1]; P.ifr = NOW + 3; fx('smoke', P.x, P.y, { add: false, scale: 2 }); sfx('jump', .4, .8); toast('도착! 여기가 내 땅이 될 곳이에요'); obT = NOW + 1.5; save(); };
const obSay = (t, k, go) => { const h = $('obh'), s = t + (k || ''); if (h.dataset.s === s) return; h.dataset.s = s; h.textContent = ''; const q = xEl(h, 'span', '', ''); t.split('*').forEach((x, i) => { if (i % 2) xEl(q, 'b', '', x); else q.append(x); }); if (go) xBtn(h, '빈터로 가기', obGo); xBtn(h, '건너뛰기', () => { EXT().ob = 9; window.__SEA = null; h.classList.add('hidden'); save(); }); h.classList.remove('hidden'); };
function obSlimes(n, type, lv, r) { obM = []; for (let i = 0; i < n; i++) for (let t = 0; t < 20; t++) { const a = i * .5 + t * .6, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r * .8; if (blocked(x, y) || blocked(x, y - 5)) continue; const m = spawnMob({ type, x, y, lv, mob: null, respawn: 9e9 }); m.aggro = true; obM.push(m); break; } }
setInterval(() => { if (!started || !P.name) return; const E = EXT(), key = MOBL ? '*도구 칸* 톡!' : '*C*'; if (E.ob == null) E.ob = P.lv <= 1 && !P.builds.length && !P.exp && !P.qdone.length ? 0 : 9; if (E.ob >= 9) { $('obh').classList.add('hidden'); return; } if (anyWin() || dlgOpen || P.dead || INTR) return;
  if (E.ob === 0) { if (NOW < 1.5) return; bagAdd('g_oil', 3); bagAdd('g_fire', 3); E.gad = 'g_oil'; obSlimes(3, 'Slime', 1, 62); obS = P.st.gadn; E.ob = 1; obT = NOW; buildBar(); banner0('젤리 떼가 몰려온다!', '맨주먹 말고 머리를 써요'); sfx('alert', .5); save(); }
  else if (E.ob === 1) { if ((E.cb || {}).boom) { E.ob = 2; gainExp(120); P.kit.hs1 = kitN('hs1') + 1; celebrate('대폭발!', '섞으면 터져요 · 조합은 13가지가 숨어 있어요'); save(); return; } if (P.st.gadn > obS && E.gad === 'g_oil') { E.gad = 'g_fire'; buildBar(); } else if (P.st.gadn > obS + 1 && E.gad === 'g_fire') { E.gad = 'g_oil'; obS = P.st.gadn; buildBar(); } for (const k of ['g_oil', 'g_fire']) if (!bag(k)) bagAdd(k, 2); if (!obM.some(m => mobs.includes(m) && !m.dead)) obSlimes(3, 'Slime', 1, 62); obSay(E.gad === 'g_oil' ? `${key} → *기름병* 던지기` : `기름투성이! ${key} → *불병* 던지기`); }
  else if (E.ob === 2) { if (hsMine().length || P.home) { E.ob = 3; P.kit.fire1 = kitN('fire1') + 1; obT = NOW; save(); return; } const d = Math.hypot(P.x / TS - VX, P.y / TS - VY); if (d < 28) obSay(`이제 *내 집*을 지어요 · 마을 밖 빈터가 필요해요`, '', 1); else if (placing) obSay(`마음에 드는 자리에서 ${MOBL ? '*설치*' : '*F* 또는 클릭'} · 집`); else { obSay(`여기 좋아요! ${MOBL ? '*건설*' : '*B* 건설'} → *조립식 집 (단층)* → *배치*`, '1', canPlace('hs1', Math.floor(P.x / TS) - 2, Math.floor(P.y / TS) - 5) && canPlace('hs1', Math.floor(P.x / TS) + 2, Math.floor(P.y / TS) - 3) ? 1 : 0); if (NOW > obT) { obT = NOW + 25; if (kitN('hs1')) { hsKind = 'hs1'; HSD = hsRnd(); openTown('hs'); } } } }
  else if (E.ob === 3) { const o = RES[0]; if (!o) { if (NOW > obT + 20) E.ob = 4; return; } if (!E.obw) { E.obw = 1; o.r[3] = 'w'; o.r[4] = 3; o.r[5] = Date.now() + 36e5; obS = P.st.wish; E.obn = P.st.wish; sfx('voice2', .5); banner0('첫 주민이 이사 왔어요!', `${PNM[o.r[0]]}: 「땔감이 필요해요…」`); save(); } if (P.st.wish > (E.obn || 0)) { E.ob = 4; obT = NOW + 6; save(); return; } obSay(bag('w') >= 3 ? `*${PNM[o.r[0]]}*에게 가서 *${MOBL ? '줍기·대화' : 'F'}* 로 통나무를 건네요` : `나무를 때려 *통나무 ${bag('w')}/3* 을 모아요 · 주민 부탁이에요`); }
  else if (E.ob === 4) { if (NOW < obT) return; E.ob = 5; obT = NOW + 70; window.__SEA = 4; for (const k of ['g_net', 'g_fire', 'g_oil']) bagAdd(k, 2); bagAdd('meal', 2); obSlimes(2, 'Beast', Math.max(1, P.lv - 1), 150); banner0('첫눈이 와요!', '진짜 겨울은 훨씬 길고 매서워요 · 딱 1분만 버텨 봐요'); sfx('storm', .4); save(); }
  else if (E.ob === 5) { if (window.__SEA !== 4) window.__SEA = 4; if (!obT) obT = NOW + 40; P.kit.fire1 = Math.max(kitN('fire1'), P.builds.some(b => b.k === 'fire1') ? 0 : 1); if (NOW > obT) { window.__SEA = null; window.__OBE = NOW + 3; E.ob = 9; for (const m of obM) { const i = mobs.indexOf(m); if (i >= 0) mobs.splice(i, 1); } $('obh').classList.add('hidden'); bagAdd('coat', 1); gainExp(Math.round(need(P.lv) * .5)); P.gold += 300; celebrate('첫눈을 이겨냈다!', '겨울옷 +1 · 300G · 이제 진짜 모험이에요'); save(); return; } obSay(`첫눈! *${Math.ceil(obT - NOW)}초* 버텨요 · ${MOBL ? '*건설*의' : '*B*'} 모닥불 곁은 따뜻해요 · 짐승은 ${MOBL ? '*도구 칸*으로' : '*C*로'}`, String(Math.ceil(obT - NOW))); } }, 400);
QUESTS.push(
  { id: 'tw_house', t: '똑같은 집은 싫어', goal: { k: 'st', s: 'ppl', n: 4, abs: 1, t: '주민 4명 맞이하기' }, rew: { exp: 3000, gold: 1000 }, a: '집이 다 똑같으면 재미없지 않나? 지붕, 벽, 굴뚝까지 골라서 조립식 집을 지어 보게.\n집마다 주민이 이사 와서 자네 공장 일을 돕는다네.', p: 'B → 조립식 집 → 디자인 고르기' },
  { id: 'tw_wish', t: '이웃사촌', goal: { k: 'st', s: 'wish', n: 5, t: '주민 부탁 5번 들어주기' }, rew: { exp: 4000, gold: 1500 }, a: '주민 머리 위에 그림이 뜨거든 그게 필요한 물건일세. 갖다주면 기분이 좋아지고, 기분 좋은 주민이 많으면 기계가 빨라진다네.', p: '말풍선이 뜬 주민에게 F' },
  { id: 'tw_lab', t: '연구하는 마을', goal: { k: 'st', s: 'tec', n: 3, t: '기술 3가지 연구' }, rew: { exp: 9000, gold: 3000, mp: 3 }, a: '연구소를 짓게! 톱니, 유리, 강철로 새 기술을 배우면 영원히 자네 것이라네.', p: 'B → 연구소 → F → 연구' },
  { id: 'tw_fly', t: '하늘로!', goal: { k: 'st', s: 'fly', n: 1, t: '비행선 타기' }, rew: { exp: 30000, gold: 10000, hp: 10 }, a: '이 늙은이 평생 소원이 하나 있네. 비행선일세!\n비행선 정거장을 짓고 부족원들과 물건을 모아 다섯 부분을 완성하게.', p: 'B → 비행선 정거장 → 5단계 완성 → F' });
window.__TWX = { openStable: () => openStable(), openBM: () => openBM(), tradeS: m => onTradeState(m), pop: (a, b, c) => { POPQ.push([a, b, c]); popNext(); }, fkey: b => fkey(b), can: (...a) => canPlace(...a), powered: b => powered(b), forceG: (x, y) => { forceGhost = [x, y]; try { confirmPlace(); } finally { forceGhost = null; } }, placing: () => placing, bagAdd, bag, bagTake, save, savePB, RES, VIS, resSync, openTown, evStart, getEV: () => EVT, townScore, airOn, airOff, shipDone, hsRnd, setHSD: v => HSD = v, hsMine, SHN, resTalk, interact: () => interact(), startPlaceK: k => { hsOk = 1; startPlace(BUILD.find(b => b.k === k)); }, heatAt, hurt: d => hurtPlayer0(d), damageMob: (m, d) => damageMob(m, d, false, m.x, m.y, 0) };
if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { delete window.__SVX; delete window.__TWX; }

// ═════ 모바일 최적화: 한 번에 받기 · 화면 정리 · 자동 화질 ═════
const PACKV = ['66944c96', '0683cd3d'];
async function readPack(u) { const r = await fetch(u); if (!r.ok) throw Error('pack'); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), ix = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); return { b, ix, at: 4 + n }; }
if (!window.__GIANT) for (const k in IMGS) if (/^mech\/(?!shadow)/.test(IMGS[k])) delete IMGS[k]; // 보류한 거신 그림은 안 받아요
{ const _li = loadImages; loadImages = async function (onp) { let pk = null; try { pk = await readPack('assets/img.pack?v=' + PACKV[0]); } catch (e) { return _li(onp); }
  const ks = Object.keys(IMGS), url = {}; let n = 0; await Promise.all(ks.map(k => new Promise(ok => { const p = IMGS[k], e = pk.ix[p], im = new Image(), done = () => { onp(++n / ks.length); ok(); }; let tried = !e; im.onload = () => { IMG[k] = im; done(); }; im.onerror = () => { if (!tried) { tried = true; im.src = 'assets/' + p + '.png'; } else done(); }; im.src = e ? url[p] || (url[p] = URL.createObjectURL(new Blob([new Uint8Array(pk.b, pk.at + e[0], e[1])], { type: 'image/png' }))) : 'assets/' + p + '.png'; }))); }; }
{ const _ia = initAudio; initAudio = async function () { let ac = null; try { ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); AC = ac; const pk = await readPack('assets/sfx.pack?v=' + PACKV[1]); await Promise.all(SFX.map(async n => { const e = pk.ix['sfx/' + n]; try { SB[n] = await ac.decodeAudioData(e ? pk.b.slice(pk.at + e[0], pk.at + e[0] + e[1]) : await (await fetch('assets/sfx/' + n + '.mp3')).arrayBuffer()); } catch (x) {} })); } catch (e) { if (ac) try { ac.close(); } catch (x) {} return _ia(); } }; }
// 자동 화질: 버벅이면 화면 해상도를 한 단계씩 낮춰요 (도트라 거의 티가 안 나요)
let QCAP = 9; { const _rs = resize; resize = function () { _rs(); if (!SET.hq || DPR <= QCAP) return; const d0 = DPR; DPR = QCAP; cv.width = Math.floor(innerWidth * DPR); cv.height = Math.floor(innerHeight * DPR); Z = clamp(Math.round(Z * DPR / d0), 2, 9); VWp = cv.width / Z; VHp = cv.height / Z; ctx.imageSmoothingEnabled = false; }; }
if (MOBL) {
  { let n = 0, t0 = 0, l = 0, bad = 0; const f = t => { requestAnimationFrame(f); if (!started || document.hidden || t - l > 400) { l = t; t0 = t; n = 0; return; } l = t; n++; if (t - t0 > 3000) { const a = (t - t0) / n; t0 = t; n = 0; bad = a > 36 || a > 22 && a < 31 ? bad + 1 : 0; if (bad >= 2 && DPR > 1) { bad = 0; QCAP = DPR > 1.5 ? 1.5 : 1; resize(); } } }; requestAnimationFrame(f); }
  const st0 = document.createElement('style'); st0.textContent = `
html.mob #bar .sk[data-k=atk],html.mob #bar .sk[data-k=q],html.mob #bar .sk[data-k=e],html.mob #bar .sk[data-k=r],html.mob #bar .sk .k{display:none}
html.mob #tbtn button{position:relative;overflow:hidden;background:#14100ea6}html.mob #tbtn button img{width:62%;height:62%;object-fit:contain;image-rendering:pixelated;pointer-events:none;display:block;margin:auto}html.mob #tbtn .atk img{width:44%;height:44%}html.mob #tbtn button i.mcd{position:absolute;left:0;right:0;bottom:0;background:#000a;pointer-events:none}
html.mob #tbtn .atk{background:#a83020b0}html.mob #mmenu .mme .btn{white-space:nowrap;font-size:10px;letter-spacing:-.5px}html.mob .jobs{grid-template-columns:repeat(4,1fr);grid-auto-rows:max-content;gap:6px;margin-top:6px}html.mob .job{height:auto!important;min-height:112px;justify-content:flex-start;overflow:visible;flex:none}html.mob .job canvas{width:48px;height:48px;flex:none}html.mob .job b{font-size:14px;color:#ffd66b}html.mob .job p{font-size:11px;line-height:1.3;color:#fff4dc!important}
html.mob #title .srow .sl{white-space:nowrap;font-size:12px}html.mob.winon #banner{visibility:hidden}
html.mob .stnm{padding:4px;margin:2px 0 4px;gap:12px}html.mob .stnm .islot{width:46px;height:46px}html.mob #stnb>div:not([class]){grid-column:1/-1}
html.mob body.dlgon #quest,html.mob body.dlgon #chat{visibility:hidden}html.mob.chbig #tbtn,html.mob.chbig #joy,html.mob.chbig #bar,html.mob.chbig #lcol,html.mob.chbig #rcol,html.mob.chbig #prompt,html.mob.chbig #tipw{visibility:hidden!important}
html.mob.qopen #chat,html.mob.qopen #joy:not(.on){visibility:hidden}
html.mob #popw:not(.hidden){left:50%!important;right:auto!important;top:48px!important;bottom:auto!important;transform:translateX(-50%)!important;margin:0!important;animation:none!important;width:min(360px,47vw)!important;min-width:0;max-width:none;max-height:none;padding:0 6px!important;display:grid!important;grid-template-columns:34px 1fr auto;column-gap:8px;align-items:center;text-align:left}
html.mob #popw>*{margin:0!important;grid-column:2}html.mob #popw #popi{width:32px;height:32px;grid-column:1;grid-row:1/3}html.mob #popw #popt{font-size:14px;grid-row:1}html.mob #popw #popm{font-size:11px;line-height:1.35;grid-row:2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal}html.mob #popw .btn{grid-column:3;grid-row:1/3;min-height:40px;height:40px;padding:0 10px;font-size:12px}
html.mob #popw #popx,html.mob #popw #poptm{display:none}html.mob #popw #popt{font-size:13px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}html.mob #popw #popok{min-width:0;width:auto;height:36px;min-height:36px;margin:0!important}html.mob #popw{box-sizing:border-box;top:44px!important}
html.mob.air #tipw,html.mob.air #popw,html.mob.air #banner{visibility:hidden}
html.mob.popon #tipw,html.mob.popon #banner,html.mob.popon #obh{visibility:hidden}html.mob.dead #tipw,html.mob.dead #prompt,html.mob.dead #touch,html.mob.dead #bar,html.mob.dead #banner,html.mob.dead #chat,html.mob.dead #popw{visibility:hidden!important}html.mob:lang(en) #tbtn button{font-size:10px!important;letter-spacing:-.6px}
html.mob{--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px)}html.mob,html.mob body{height:100%;overflow:hidden;background:#1d1a2a}
html.mob #hud,html.mob #touch{left:var(--sl);right:var(--sr);top:var(--st);bottom:var(--sb)}html.mob #touch #jzone{left:-60px}html.mob #touch #joy.on{margin-left:calc(-1*var(--sl));margin-top:calc(-1*var(--st))}html.mob #chat:not(.big){left:calc(6px + var(--sl))}
html.mob .win{max-width:calc(100vw - var(--sl) - var(--sr) - 6px);max-height:calc(100dvh - var(--st) - var(--sb) - 10px)!important}html.mob #touch #joy:not(.on){bottom:max(10px,calc(30px - var(--sb)))}html.mob #mmenu .mmg{grid-template-columns:repeat(6,1fr)}html.mob #mmenu .mmg .btn{white-space:nowrap;font-size:11px;letter-spacing:-.3px}html.mob #title .srow{gap:6px}html.mob #title .srow .sl{font-size:11px;letter-spacing:-.4px}html.mob #title{padding-left:var(--sl);padding-right:var(--sr);padding-bottom:calc(20px + var(--sb))}html.mob #obh,html.mob #tipw,html.mob #popw{margin-top:var(--st)!important}html.mob #dlg{margin-bottom:var(--sb)}#iosfull{font-size:11px;color:#7a2a10;text-align:center;margin:4px 0}
html.mob #obh{bottom:auto;top:50px;font-size:12px;padding:2px 6px;max-width:52vw;gap:6px}html.mob #obh .btn{min-height:34px;height:34px;pointer-events:auto}
html.mob #touch.placing #tbtn{visibility:hidden}html.mob #touch #mplace{bottom:20px!important;right:18px;gap:12px}html.mob #mplace button{height:64px;min-width:92px;font-size:18px}
html.mob.obon #toast{top:112px}html.mob #banner{font-size:24px;top:52px}html.mob.obon #banner{top:112px}html.mob.bnon #tipw{visibility:hidden}html.mob #tbtn button{white-space:nowrap}html.mob #banner small{font-size:12px;padding:0 18vw}
html.mob #quest{cursor:pointer;pointer-events:auto}html.mob #quest:not(.open)>:not(#qt){display:none}html.mob #quest:not(.open)>#qnow{display:block}html.mob #qt{font-size:14px}html.mob #qnow{font-size:15px;line-height:1.3;color:#5a2410;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}html.mob #quest.open>#qnow{display:none!important}
html.mob #rcol #mapw{width:206px;font-size:15px}html.mob #rcol #zone{font-size:16px}html.mob #rcol #online{font-size:13px}html.mob #rcol #resrow{font-size:14px}html.mob #rcol #resrow{height:auto;max-height:44px}html.mob #rcol #comp{height:auto}html.mob #rcol #online{margin-top:2px}`;
  const LS = document.createElement('style'); LS.textContent = `@media (orientation:landscape) and (max-height:560px){html.mob #petp:not(.hidden){display:flex;gap:6px;padding:0 2px}html.mob #petp .pet{flex:1;min-width:0;gap:3px;margin:0}html.mob #petp .pet .pf{width:22px;height:22px}html.mob #petp .pet b{display:none}html.mob #lcol{zoom:.66}html.mob #rcol{zoom:.62}html.mob .win{padding:2px 6px 4px}html.mob .win h2{margin:0 0 3px}html.mob .win .xsub{margin:2px 0 4px;padding-top:3px;padding-bottom:3px}html.mob #tipw{top:46px;width:min(350px,48vw);font-size:11px;line-height:1.35;padding:2px 8px}html.mob #tipw b{font-size:12px}html.mob #tipw #tipd{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}html.mob #tipw small{display:none}html.mob #bar{left:auto;right:calc((4*54px + 3*6px + 20px)/.92);transform:none;zoom:.92}html.mob #prompt{bottom:66px;left:45%;max-width:38vw}}
@media (orientation:portrait){html.mob #mmenu .mmg{grid-template-columns:repeat(4,1fr)}html.mob #popw:not(.hidden){top:215px!important;width:90vw!important}html.mob #obh{top:300px;max-width:92vw;width:max-content}html.mob.obon #toast{top:360px}html.mob.obon #banner{top:360px}html.mob #banner{top:215px;font-size:22px}html.mob #tipw{top:215px;width:88vw}html.mob .jobs{grid-template-columns:repeat(2,1fr)}html.mob .win .row{flex-wrap:wrap}html.mob .win .row>div:not([class]){flex:1 1 44%;min-width:44%}html.mob #touch #mplace{bottom:40px!important}html.mob #prompt{bottom:285px;left:50%;max-width:88vw}html.mob .hsw{flex-direction:column}html.mob .hsw canvas{align-self:center;position:static}}
@media (max-height:380px) and (orientation:landscape){html.mob #touch #joy:not(.on){bottom:4px;transform:scale(.86);transform-origin:left bottom}html.mob #chat:not(.big){width:200px}html.mob #tbtn{grid-template-columns:repeat(4,49px);grid-template-rows:repeat(3,49px)}html.mob #tbtn button{width:49px;height:49px;font-size:11px}html.mob #bar{right:calc((4*49px + 3*6px + 20px)/.92)}html.mob #touch #mplace{bottom:190px}}`;
  document.head.append(st0, LS);
  // 전체 화면: 안드로이드·아이패드는 바로, 아이폰은 홈 화면에 추가하면 앱처럼
  { const D = document.documentElement, rq = D.requestFullscreen || D.webkitRequestFullscreen, ex = document.exitFullscreen || document.webkitExitFullscreen, isF = () => !!(document.fullscreenElement || document.webkitFullscreenElement), app = () => matchMedia('(display-mode: fullscreen)').matches && !isF() || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    let off = false, last = 0; const go = () => { if (!rq || isF() || app()) return; last = Date.now(); try { const r = rq.call(D, { navigationUI: 'hide' }); if (r && r.then) r.then(() => { try { const l = screen.orientation.lock('landscape'); if (l && l.catch) l.catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {} };
    addEventListener('pointerup', e => { if (off || !started || Date.now() - last < 4000 || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return; go(); }, true);
    const fit = () => { resize(); setTimeout(resize, 150); setTimeout(resize, 600); }; for (const k of ['orientationchange', 'fullscreenchange', 'webkitfullscreenchange', 'pageshow']) addEventListener(k, fit); document.addEventListener('fullscreenchange', fit); if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!chatting) resize(); });
    const howto = () => { popup('전체 화면으로 하는 법', '아래쪽 공유 버튼 → 「홈 화면에 추가」 → 새로 생긴 아이콘으로 열기'); };
    const g = document.querySelector('#mmenu .mmg'); if (g && !app()) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = 'mfull'; const nm = () => { b.textContent = isF() ? '화면 줄이기' : '전체 화면'; }; nm(); document.addEventListener('fullscreenchange', nm); document.addEventListener('webkitfullscreenchange', nm); b.addEventListener('click', e => { e.preventDefault(); $('mmenu').classList.add('hidden'); if (!rq) { howto(); return; } if (isF()) { off = true; ex.call(document); } else { off = false; go(); } }); g.appendChild(b); }
    // 아이폰: 처음 화면에 한 줄 안내
    if (!rq && !app()) { const c = $('startBtn'); if (c) { const d = document.createElement('div'); d.id = 'iosfull'; d.textContent = '전체 화면으로 하려면: 공유 버튼 → 「홈 화면에 추가」'; c.insertAdjacentElement('afterend', d); } } }
  // 메뉴: 화면에 이미 있는 물약은 빼고 산업 마을을 넣어요
  { const g = document.querySelector('#mmenu .mmg'); if (g) { for (const k of ['1', '2']) { const b = g.querySelector(`[data-m="${k}"]`); if (b) b.remove(); } const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = '산업 마을'; b.addEventListener('click', e => { e.preventDefault(); $('mmenu').classList.add('hidden'); openTown(); }); g.appendChild(b); } }
  // 창·대화·소식 속 키보드 글자도 버튼 이름으로
  { const fix = n => { if (n.nodeType === 3) { const v = mkeys(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } else if (n.nodeType === 1 && n.tagName !== 'INPUT' && n.tagName !== 'TEXTAREA') { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) { const v = mkeys(t.nodeValue); if (v !== t.nodeValue) t.nodeValue = v; } } };
    const ob = new MutationObserver(L => { for (const m of L) { if (m.type === 'characterData') fix(m.target); else for (const n of m.addedNodes) fix(n); } }); for (const e of [...document.querySelectorAll('.win'), $('dlg'), $('tipw'), $('quest')]) if (e) ob.observe(e, { childList: true, subtree: true, characterData: true }); }
  // 탈것을 타면 구르기 버튼이 드리프트 버튼이 돼요 (폰엔 Shift 가 없어서)
  { const b = document.querySelector('#tbtn [data-c=" "]'), t0 = b.textContent; let hold = false; const end = () => { if (hold) { hold = false; keys.delete('shift'); } };
    b.addEventListener('pointerdown', e => { if (!P.ride || P.air) return; e.preventDefault(); e.stopImmediatePropagation(); hold = true; keys.add('shift'); try { b.setPointerCapture(e.pointerId); } catch (x) {} }, true);
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, end, true); addEventListener('blur', end);
    setInterval(() => { const r = P.ride && !P.air, t = r ? '드리프트' : t0; if (b.textContent !== t) b.textContent = t; if (!r) end(); }, 200); }
  // 기계 창: 꾹 누르면 전부 (폰엔 Shift 가 없어요)
  { let t = 0, held = null; document.addEventListener('pointerdown', e => { const s = e.target.closest && e.target.closest('#stnb > *, .win .big.ok'); clearTimeout(t); held = null; if (s) t = setTimeout(() => { held = s; s.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true })); sfx('accept', .3); }, 420); }); for (const k of ['pointerup', 'pointercancel', 'pointermove']) document.addEventListener(k, e => { if (k !== 'pointermove' || Math.hypot(e.movementX || 0, e.movementY || 0) > 6) clearTimeout(t); }); document.addEventListener('click', e => { if (held && e.isTrusted) { held = null; e.stopPropagation(); e.preventDefault(); } }, true); document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.win')) e.preventDefault(); }); }
  // 버튼에 진짜 스킬 그림과 재사용 시간 (키보드 글자 대신)
  const BT = {}; for (const c of ['q', 'e', 'r', 'j']) { const b = document.querySelector(`#tbtn [data-c="${c}"]`); if (!b) continue; const im = document.createElement('img'), cd = document.createElement('i'); im.alt = b.textContent; cd.className = 'mcd'; b.textContent = ''; b.append(im, cd); BT[c === 'j' ? 'atk' : c] = [b, im, cd]; }
  const syncB = () => { for (const k in BT) { const s = $('bar').querySelector(`.sk[data-k=${k}]`); if (!s) continue; const a = s.querySelector('img'), c = s.querySelector('.cd'), [b, im, cd] = BT[k]; if (a && im.getAttribute('src') !== a.getAttribute('src')) { im.src = a.getAttribute('src'); b.setAttribute('aria-label', s.title); } const h = c ? c.style.height || '0' : '0'; if (cd.style.height !== h) cd.style.height = h; } }; setInterval(syncB, 100);
  // 할 일: 평소엔 두 줄, 누르면 자세히
  { const q = $('quest'), nw = document.createElement('div'); nw.id = 'qnow'; q.insertBefore(nw, $('qt').nextSibling); const tapQ = e => { const R = q.getBoundingClientRect(); if (!R.width || e.clientX < R.left || e.clientX > R.right || e.clientY < R.top || e.clientY > R.bottom) return; e.preventDefault(); e.stopImmediatePropagation(); const b = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.tagName === 'BUTTON' && q.contains(x)); if (b) b.click(); else q.classList.toggle('open'); }; $('touch').addEventListener('pointerdown', tapQ, true); q.addEventListener('pointerdown', tapQ); setInterval(() => { const h = q.querySelector('#qhow') || $('qd'), t = mkeys(h && h.textContent || $('qd').textContent); if (nw.textContent !== t) nw.textContent = t; }, 400); }
  setInterval(() => document.documentElement.classList.toggle('obon', !$('obh').classList.contains('hidden')) || 1, 300); setInterval(() => document.documentElement.classList.toggle('chbig', $('chat').classList.contains('big')), 100); setInterval(() => document.documentElement.classList.toggle('qopen', $('quest').classList.contains('open')), 100); { let t = 0; setInterval(() => { const w = $('popw'), on = w && !w.classList.contains('hidden'); document.documentElement.classList.toggle('popon', !!on); t = on ? t + 1 : 0; if (t > 7) { t = 0; const b = [...w.querySelectorAll('button')].pop(); if (b) b.click(); } }, 1000);  setInterval(() => { const C = document.documentElement.classList; C.toggle('popon', !$('popw').classList.contains('hidden')); C.toggle('dead', !!P.dead); C.toggle('air', !!P.air); if (P.dead && placing) placing = null; }, 120); /* 알림창이 싸움을 막지 않게 8초 뒤 저절로 닫혀요 */ } setInterval(() => document.documentElement.classList.toggle('winon', !!anyWin()), 150); setInterval(() => document.documentElement.classList.toggle('bnon', $('banner').classList.contains('on')), 100);
  { const _sh = showTip; showTip = function () { if (started && (EXT().ob ?? (P.lv > 1 ? 9 : 0)) < 9 && tipQ.length) { clearTimeout(tipT); $('tipw').classList.add('hidden'); tipT = setTimeout(() => showTip(), 4000); return; } return _sh(); }; }
  { const _s = st; st = function (id, v) { return _s(id, id === 'prompt' || id === 'qd' ? mkeys(v) : v); }; const _t = toast; toast = function (t) { return _t(mkeys(t)); }; const _b = banner0; banner0 = function (a, b) { return _b(a, mkeys(b || '')); }; }
}
// 폰에는 키보드가 없으니 글자 키 대신 화면 버튼 이름으로
function mkeys(s) { if (!MOBL || typeof s !== 'string' || !/[A-Z]/.test(s)) return s; s = s.replace('Shift를 누르고', '[드리프트]를 누르고').replace(/\b(hold|press) Shift\b/i, 'hold [Drift]').replace('Shift = 드리프트', '[드리프트] 버튼').replace('Shift while riding = drift', 'riding: [Drift] button').replace(/Shift\+클릭/, '꾹 누르기').replace(/Shift(로|를| while| and| to)/, (m, j) => (document.documentElement.lang === 'en' ? '[Drift]' : '[드리프트]') + j).replace(/with Shift/, 'with [Drift]').replace('Shift+누르면 전부', '꾹 누르면 전부').replace('Shift = 전부', '꾹 = 전부').replace(/Shift\+(tap|click)/, 'hold').replace(/ 후 Enter/, ''); const N = { F: '줍기·대화', B: '건설', I: '가방', M: '지도', V: '탈것', H: '먹기', G: '마시기', J: '공격', C: '도구 칸', K: '메뉴 → 시장', T: '메뉴 → 부족', Y: '메뉴 → 도전 과제', N: '메뉴 → 생존 수첩', U: '메뉴 → 업데이트', O: '메뉴 → 설정', X: '메뉴 → 철거 · 깃발', L: '메뉴 → 라이터', Q: '스킬 1', E: '스킬 2', R: '스킬 3' };
  return s.replace(/^[A-Z] {2}/, '').replace(/\bJ\(공격\)(으로)?/g, '[공격]$1').replace(/ · 이 창은 언제든 N$/, '').replace(/ · ([A-Z]) {1,2}(?=[가-힣A-Z])/g, (m, k) => ` · ${N[k] ? '[' + N[k] + '] ' : ''}`).replace(/F·클릭 = 설치/, '[설치]를 눌러요').replace(/ · Esc 취소/, '').replace(/ ?\((F|J)\)/g, '').replace(/\((?:가서 )?([^()]*에게) F\)/g, '($1 [줍기·대화])').replace(/\b([FBIMVHGJCKTYNUOXLQER])(?:키)?(로|를|을)(?=[ ,.])/g, (m, k, j) => `[${N[k]}]${j === '로' ? ('IVJCTY'.includes(k) ? '으로' : '로') : 'BIVJCKTNOXY'.includes(k) ? '을' : '를'}`).replace(/\b([FBIMVHGJC]) (?=건설|가방|지도)/g, '').replace(/\b([Pp])ress ([FBIMVHGJCKTYNUOXLQER])\b/g, (m, p, k) => `${p === 'P' ? 'Tap' : 'tap'} [${N[k]}]`); }
if (MOBL) { $('cin').placeholder = mkeys($('cin').placeholder); const w = document.createTreeWalker($('stnw'), NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) t.nodeValue = mkeys(t.nodeValue); }


// ───── 시작 ─────
async function main() {
  await loadImages(p => { $('lbar').style.width = (p * 100).toFixed(0) + '%'; $('ltxt').textContent = `불러오는 중… ${(p * 100).toFixed(0)}%`; }); applySet();
  try { await document.fonts.load('11px Galmuri11'); } catch (e) {}
  $('ltxt').textContent = '대륙을 그리는 중…'; await new Promise(r => setTimeout(r, 20));
  const sv = loadSave(); if (sv && sv.tribes && typeof sv.tribes === 'object') SAVED_T = sv.tribes;
  buildOBX(); genCore(); buildChestImgs();
  $('load').classList.add('hidden'); $('title').classList.remove('hidden');
  if (sv) { $('nick').value = sv.name || ''; $('startBtn').textContent = `이어하기 (Lv.${sv.lv})`; }
  $('nick').addEventListener('keydown', e => { if (e.key === 'Enter') tryStart(); }); $('startBtn').addEventListener('click', tryStart); renderSet($('tset'));
  window.__onOnline = (n, who) => { const c = $('tcnt'), L = $('twho'); if (!L) return; c.textContent = n > 0 ? `${n}명` : ''; L.textContent = '';
    if (!(n > 0)) { const d = document.createElement('div'); d.className = 'none'; d.textContent = window.NSRPG_ARTIFACT ? '이 버전은 혼자 하는 버전이에요' : '서버에 연결되지 않았어요'; L.appendChild(d); return; }
    for (const [tb, k, nm] of (who || window.__WHO || [])) { const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = tb === '떠돌이' ? '떠돌이 모험가' : /부족$/.test(String(tb)) ? String(tb).slice(0, 16) : `${String(tb).slice(0, 16)} 부족`; b.textContent = `${k}명`; d.append(a, b); L.appendChild(d); for (const s of (Array.isArray(nm) ? nm : [])) { const e = document.createElement('div'); e.style.cssText = 'display:block;font-size:12px;padding:1px 0 1px 14px;text-align:left;opacity:.9;border:0'; e.textContent = '· ' + String(s).slice(0, 16); L.appendChild(e); } } }; /* 부족(팀) 밑에 들어와 있는 사람 닉네임을 한 줄씩 */
  if (typeof window.__ONLINE === 'number') window.__onOnline(window.__ONLINE); else if (window.NSRPG_ARTIFACT) window.__onOnline(0); $('ruleBtn').addEventListener('click', ruleNext); $('rulesBtn').addEventListener('click', () => showRules(null)); $('kickBtn').addEventListener('click', () => location.reload());
  requestAnimationFrame(t => { last = t; loop(t); }); initRoom(); initDB().then(initDrops); window.__ready = true; }
let VTSEL = '';
function vtPicker(sv) { const L = $('vtl'); if (!L) return; const nm = ($('nick').value || '').trim().slice(0, 10), fixed = sv && sv.name === nm && VT[sv.vt] ? sv.vt : ''; if (fixed) VTSEL = fixed; else if (VTSEL && sv && sv.name === nm && VT[sv.vt]) VTSEL = sv.vt; L.textContent = '';
  for (const id in VT) { const v = VT[id], b = document.createElement('button'); b.type = 'button'; b.className = 'vt' + (VTSEL === id ? ' on' : '') + (fixed && fixed !== id ? ' off' : ''); const bd = BUILD.find(x => x.k === v.bk); try { if (bd) b.appendChild(previewCanvas(bkey(bd))); } catch (e) {} const nb = document.createElement('b'); nb.textContent = v.n; const pi = document.createElement('i'); pi.textContent = v.p; b.append(nb, pi);
    b.addEventListener('click', () => { if (fixed) { toast('마을은 시장(K) 「우리 마을」 탭에서 바꿀 수 있어요'); return; } VTSEL = id; $('gatemsg').classList.add('hidden'); vtPicker(sv); }); L.appendChild(b); }
  $('vtd').textContent = VTSEL ? VT[VTSEL].d + (fixed ? ' (이어하는 마을)' : '') : '마을마다 잘하는 일이 하나씩 있어요. 전용 건물은 그 마을만 지을 수 있어요.'; }
let SHD0 = null; const SHDX = document.createElement('canvas'); SHDX.width = SHDX.height = 1;
function applySet() { try { localStorage.setItem(SETK, JSON.stringify(SET)); } catch (e) {} bgm.volume = SET.bgm / 100; if (!SHD0 && IMG.shadow && IMG.shadow !== SHDX) SHD0 = IMG.shadow; if (SHD0) IMG.shadow = SET.shadow ? SHD0 : SHDX; resize(); }
function openSet() { $('setw').classList.remove('hidden'); renderSet($('setl')); }
function renderSet(L) { if (!L) return; L.textContent = '';
  const row = (t, el) => { const r = document.createElement('div'); r.className = 'srow'; const sp = document.createElement('span'); sp.className = 'sl'; sp.textContent = t; const c = document.createElement('div'); c.className = 'sc'; c.appendChild(el); r.append(sp, c); L.appendChild(r); };
  const slider = k => { const w = document.createElement('div'); w.className = 'sr'; const i = document.createElement('input'); i.type = 'range'; i.min = 0; i.max = 100; i.value = SET[k]; const v = document.createElement('b'); v.textContent = SET[k]; const paint = () => i.style.setProperty('--p', i.value + '%'); paint();
    i.addEventListener('input', () => { SET[k] = +i.value; v.textContent = i.value; paint(); applySet(); }); i.addEventListener('change', () => { if (k === 'sfx') sfx('coin', .5); }); w.append(i, v); return w; };
  const tog = k => { const b = document.createElement('button'); b.type = 'button'; const draw = () => { b.className = 'tg' + (SET[k] ? ' on' : ''); b.textContent = SET[k] ? '켜짐' : '꺼짐'; }; draw();
    b.addEventListener('click', () => { SET[k] = SET[k] ? 0 : 1; draw(); applySet(); sfx('move', .25); }); return b; };
  const dd = (k, opts) => { const w = document.createElement('div'); w.className = 'dd'; const b = document.createElement('button'); b.type = 'button'; b.className = 'ddb'; const lb = document.createElement('span'), ar = document.createElement('i'); ar.textContent = '▾'; b.append(lb, ar);
    const list = document.createElement('div'); list.className = 'ddl hidden'; const draw = () => { lb.textContent = (opts.find(o => o[0] === SET[k]) || opts[0])[1]; list.querySelectorAll('div').forEach(o => o.classList.toggle('on', +o.dataset.v === SET[k])); };
    opts.forEach(([v, t]) => { const o = document.createElement('div'); o.dataset.v = v; o.textContent = t; o.addEventListener('click', e => { e.stopPropagation(); SET[k] = v; list.classList.add('hidden'); w.classList.remove('open'); draw(); applySet(); sfx('move', .25); }); list.appendChild(o); });
    b.addEventListener('click', e => { e.stopPropagation(); const open = list.classList.contains('hidden'); document.querySelectorAll('.dd .ddl').forEach(x => x.classList.add('hidden')); document.querySelectorAll('.dd.open').forEach(x => x.classList.remove('open')); if (open) { list.classList.remove('hidden'); w.classList.add('open'); } });
    w.append(b, list); draw(); return w; };
  row('배경 음악', slider('bgm')); row('효과음', slider('sfx')); row('그림자', tog('shadow')); row('밤 조명 효과', tog('night'));
  row('화면 크기', dd('zoom', [[0, '작게'], [1, '보통'], [2, '크게']])); row('화질', dd('hq', [[1, '선명하게'], [0, '가볍게']])); row('데미지 숫자', tog('nums')); }
document.addEventListener('click', () => { document.querySelectorAll('.dd .ddl').forEach(x => x.classList.add('hidden')); document.querySelectorAll('.dd.open').forEach(x => x.classList.remove('open')); });
const MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches);
function start() { if (started || kicked) return; const sv = loadSave(); const nm = (sv && typeof sv.name === 'string' && sv.name.trim()) || ($('nick').value || '').trim().slice(0, 10) || '환장러' + Math.floor(Math.random() * 900 + 100);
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
    if (Array.isArray(sv.builds)) for (const e of sv.builds) { if (!Array.isArray(e) || !OB[e[0]] || !bdef(e[0])) continue; const b = mkBuild(e[0], e[1] | 0, e[2] | 0); const dc = parseDec(e[3]); if (dc) b.dec = dc; b.born = bornOf(e[4], b.tx, b.ty); if (+e[5] > 0) b.wc = +e[5]; if (+e[6] > 0) b.dz = Math.floor(+e[6]); P.builds.push(b); } }
  else { SAVED_T = {}; for (const [, T] of campCache) if (T) { T.st = 'neutral'; T.rel = 20; } bagAdd('meal', 3); bagAdd('water', 3); bagAdd('seed', 4); }
  P.name = nm; if (Array.isArray(window.__LOSTB_PEND)) { LOSTB_Q.push(...window.__LOSTB_PEND.filter(e => Array.isArray(e)).map(e => [String(e[0]), e[1] | 0, e[2] | 0])); window.__LOSTB_PEND = null; } if (LOSTB_Q.length) { const q = LOSTB_Q; LOSTB_Q = []; setTimeout(() => applyLost(q, true), 0); } { let mig = 0; for (const b of P.builds) if (b.k === 'fire1' && b.fu == null) { b.fu = Date.now() + 3 * FUEL_PER; mig = 1; } if (mig) setTimeout(savePB, 3000); } rotTick(); rebuildSets(); setHome(); if (P.builds.length && !P.tribe) { const b = P.builds[0]; foundTribe(b.tx, b.ty + b.h - 1, true); rebuildSets(); }
  setJob(sv && sv.name === nm && JOBS[sv.job] ? sv.job : 'none', false); P.hp = P.mhp; P.mp = P.mmp;
  if (P.home) { P.x = P.home.x; P.y = P.home.y; } for (const p of P.pets) { p.x = P.x + rnd(-16, 16); p.y = P.y + rnd(4, 14); }
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); if (MOBL) $('touch').classList.remove('hidden');
  started = true; lastAct = NOW; initAudio(); music('village'); save(); savePB(); if (myT() && myT().leader === MYID) saveTribeDoc(myT()); updOnline(); cam.x = P.x - VWp / 2; cam.y = P.y - VHp / 2;
  log('이름 없는 Survival RPG에 오신 것을 환영합니다! 촌장 김환장에게 말을 걸어보세요 (F)', 'sys'); log('B 건설 · T 부족 · I 가방 · V 타기 · Y 도전 과제 · 나무·바위를 공격하면 재료 · 3~0 이모트', 'sys'); log('새 기능: 환장리 서북쪽 「환장 폐광」 갱도 · 동쪽 농부 할매 시범 농장 · 야생 동물 길들이기(먹이를 들고 F)', 'sys');
  banner(P.home ? tribeName() + ' 기지' : '환장리', P.home ? '돌아온 걸 환영합니다, 부족장님' : '맨주먹 하나로 시작하는 모험'); }
setInterval(() => { if (started) save(); }, 15000);

// ═════ 생존 확장: 체온 · 피로 · 배탈 · 출혈 · 집 저장고(얼음/풀) · 생존 수첩 · 첫 경험 안내 ═════
const parseTune = t => t && typeof t === 'object' ? { e: clamp(t.e | 0, 0, 5), d: clamp(t.d | 0, 0, 3), t: TRAILS[t.t] ? t.t : 'dust', dt: TRAILS[t.dt] ? t.dt : 'dust', own: ['dust', ...(Array.isArray(t.own) ? t.own : []).filter(k => TRAILS[k] && k !== 'dust')] } : null;
function loadSurv(sv) { if (sv.boat && typeof sv.boat.hp === 'number') P.boat = { hp: Math.max(1, sv.boat.hp) }; if (sv.stn && typeof sv.stn === 'object') for (const k in sv.stn) { const s = sv.stn[k], ok = e => Array.isArray(e) && (IT[e[0]] || /^@(hp|mp)$/.test(e[0])) ? [e[0], clamp(e[1] | 0, 1, 9999)] : null; if (s && Array.isArray(s.s) && k.length < 40 && (s.o || s.fw || s.s.some(e => e))) P.stn[k] = { s: [0, 1, 2].map(i => ok(s.s[i])), f: clamp(+s.f || 0, 0, 5), fw: clamp(s.fw | 0, 0, 999), o: ok(s.o), p: +s.p || 0 }; } const n = (v, d) => typeof v === 'number' && isFinite(v) ? v : d; if (VT[sv.vt]) P.vt = sv.vt; P.flagCarry = sv.flagCarry ? 1 : 0; P.flagDone = sv.flagDone ? 1 : 0; if (sv.pack && typeof sv.pack.id === 'string' && typeof sv.pack.x === 'number' && typeof sv.pack.y === 'number' && Date.now() - (+sv.pack.at || 0) < PACK_TTL) P.pack = { id: sv.pack.id, x: sv.pack.x, y: sv.pack.y, in: sv.pack.in ? 1 : 0, at: +sv.pack.at }; if (sv.daily && typeof sv.daily === 'object' && Array.isArray(sv.daily.q)) P.daily = sv.daily; if (sv.streak && typeof sv.streak === 'object') P.streak = { n: n(sv.streak.n, 0) | 0, d: String(sv.streak.d || '') }; if (sv.dex && typeof sv.dex === 'object') { P.dex = {}; for (const k in sv.dex) if (typeof k === 'string' && k.length < 40) P.dex[k] = 1; P.st.dex = Object.keys(P.dex).length; } P.dexM = n(sv.dexM, 0) | 0; P.tmp = clamp(n(sv.tmp, 80), 0, 100); P.slp = clamp(n(sv.slp, 100), 0, 100); P.sick = clamp(n(sv.sick, 0), 0, 600); P.bleed = clamp(n(sv.bleed, 0), 0, 600);
  P.hints = sv.hints && typeof sv.hints === 'object' ? sv.hints : {}; P.stash = {};
  if (sv.stash && typeof sv.stash === 'object') for (const key in sv.stash) { window.__OFF = sv.sat > 0 ? clamp(Date.now() - sv.sat, 0, 3e10) : 0; const x = sv.stash[key]; if (!x || !Array.isArray(x.it) || !/^-?\d+,-?\d+$/.test(key)) continue;
    P.stash[key] = { it: x.it.filter(e => Array.isArray(e) && IT[e[0]] && !isRes(e[0])).slice(0, STASH_MAX + 100).map(e => [e[0], clamp(e[1] | 0, 1, 9999), (+e[2] || Date.now()) + (window.__OFF || 0)]), at: (+x.at || Date.now()) + (window.__OFF || 0), ice: +x.ice ? +x.ice + (window.__OFF || 0) : 0, grass: +x.grass ? +x.grass + (window.__OFF || 0) : 0, cap: clamp(x.cap | 0, 0, 40) }; } }
// 체온: 모닥불 100 · 건물 안 88 · 바깥 72 · 갱도는 깊을수록 추움 (따뜻한 밥/고기를 먹으면 잠깐 덜 추워요)
function tempTarget() { if (nearFire()) return 100; let t = INTR ? (INTR.cave ? Math.max(4, 62 - INTR.dp * 5) : 88) : 72 - 40 * nightK(); if (NOW < (P.warmT || 0)) t += 30; return clamp(t + temp3(), 0, 100); }
const survSpd = () => (window.__INJS ? window.__INJS() : 1) * (P.tmp < 35 ? .85 : 1) * (P.slp < 25 ? .9 : 1) * (P.sick > 0 ? .9 : 1);
const survRegen = () => (window.__INJR ? window.__INJR() : 1) * (P.sick > 0 || P.bleed > 0 ? 0 : (P.slp < 25 ? .5 : 1) * (P.tmp < 35 ? .5 : 1) * (P.hun >= 70 && P.thr >= 70 ? 1.6 : P.hun < 25 || P.thr < 25 ? .4 : 1));
function getSick(sec) { const was = P.sick > 0; P.sick = Math.max(P.sick, sec); num(P.x, P.y - 22, '배탈!', '#c0e060'); sfx('cancel', .35, .7); if (!was) hint('sick'); }
function startBleed() { const was = P.bleed > 0; P.bleed = Math.max(P.bleed, 20); num(P.x, P.y - 30, '출혈!', '#ff4040'); if (!was) { toast('피가 나요! 붕대(가방 → 꼴(풀) 3개로 만들기)로 멈춰요'); hint('bleed'); } }
function craftBand() { if (bag('grass') < 3) { toast('꼴(풀) 3개가 필요해요 · 풀숲을 베면 나와요'); sfx('cancel', .3); return; } bagTake('grass', 3); bagAdd('band', 1); P.st.band++; questTick(); sfx('move', .4, 1.4); toast('붕대 1개를 만들었어요'); save(); }
function sleepBed(house) { if (NOW < (P.slpCd || 0)) { toast(`아직 잠이 안 와요 (${Math.ceil(P.slpCd - NOW)}초)`); return; } P.slpCd = NOW + 30;
  const before = P.slp; P.slp = house ? 100 : Math.min(100, P.slp + 60); if (house) { const bo = INTR && INTR.objs.filter(o => o.key === 'i_bed').sort((a, b) => Math.hypot(a.tx * TS - P.x, a.ty * TS - P.y) - Math.hypot(b.tx * TS - P.x, b.ty * TS - P.y))[0]; if (bo) layDown(1, bo.tx * TS, bo.ty * TS); else P.moveLock = NOW + 1.5; P.st.nap++; later(3.2, () => { P.hp = P.mhp; P.mp = P.mmp; num(P.x, P.y - 22, '푹 잤어요!', '#7dff8a'); fx('aura', P.x, P.y - 8, { follow: P, loop: .8 }); sfx('heal', .5); }); toast('집 침대에서 푹 잤어요 · 피로 완전 회복 + 체력 회복'); }
  if (before < 50) log(`피로 ${Math.round(before)} → ${Math.round(P.slp)}`, 'k'); save(); }
let survT = 0, nodT = 0;
// 밤에 빛나는 것들: 모닥불·화로·등불·횃불 (2초마다 다시 찾아요)
let LIGHTS = [], lightT = 0; const LIGHTK = { fire1: 64, fire2: 64, spit: 50, smelter: 50, kiln: 44, lantern: 46, oven: 40, tow_fire: 56, tow_crystal: 50 };
function updLights() { if (NOW < lightT) return; lightT = NOW + 2; LIGHTS = []; FIRES = []; const add = o => { const k = o.key || o.k, r = LIGHTK[k]; if (!r) return; if (k === 'fire1') { if (!fireLit(o)) return; FIRES.push([(o.tx + 1) * TS, (o.ty + 1) * TS]); } LIGHTS.push([(o.tx + o.w / 2) * TS, (o.ty + o.h - 1) * TS, r]); };
  for (const b of P.builds) add(b); for (const [, w] of WB) for (const b of w.list) add(b); const cx = Math.floor(P.x / TS / CH), cy = Math.floor(P.y / TS / CH); for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) { const c = TCH.get(K2(x, y)); if (c) for (const o of c.objs) add(o); } }
function updSurv(dt) { updLights(); if (nightK() > .5 && !INTR) hint('night'); if (P.dead) return; const tg = tempTarget(), d = tg - P.tmp; P.tmp = clamp(P.tmp + (d > 0 ? Math.min(d, (nearFire() ? 6 : 1.5) * dt) : Math.max(d, -.5 * dt)), 0, 100);
  if (!INV) P.slp = Math.max(0, P.slp - dt / 36); // 약 1시간이면 졸려요
  if (P.sick > 0) { P.sick = Math.max(0, P.sick - dt); P.thr = Math.max(0, P.thr - dt / 14); if (P.hp > P.mhp * .15) P.hp -= P.mhp * .0025 * dt; if (P.sick <= 0) toast('배탈이 나았어요'); }
  if (P.bleed > 0) { P.bleed = Math.max(0, P.bleed - dt); if (P.hp > 1) P.hp = Math.max(1, P.hp - P.mhp * .004 * dt);  if (P.bleed <= 0) toast('피가 멎었어요'); }
  if (P.tmp < 15 && !nearFire() && P.hp > P.mhp * .1) P.hp -= P.mhp * .003 * dt;
  if (P.slp <= 0 && NOW > nodT && P.moving) { nodT = NOW + 25; P.moveLock = NOW + 1; num(P.x, P.y - 24, '꾸벅…', '#c8c8ff'); toast('너무 졸려서 꾸벅 졸았어요! 침낭이나 집 침대에서 자요'); }
  if (NOW > survT) { survT = NOW + 1; if (P.tmp < 40) { hint('cold'); hint('warm'); } if (nearFire()) hint('fire'); if (mobs.some(m => !m.dead && (m.type === 'A_croc' || m.type === 'A_eagle') && Math.hypot(m.x - P.x, m.y - P.y) < 160)) hint('croc'); if (P.slp < 30) hint('sleep'); if (P.hun < 40) hint('hunger');
    for (const e of P.inv) { const it = IT[e.k]; if (!it.life) continue; if (Date.now() - e.t > it.life) { hint(it.deg ? 'rust' : it.ammo ? 'ammo' : 'spoil'); } else if (it.deg) hint('weapon'); else if (it.food) { hint('fresh'); hint('mixed'); } }
    if (P.inv.length >= MAXSLOT - 2) hint('bagfull'); if (P.pets.length) hint('pet'); if (P.tribe) { hint('tribe'); hint('spec'); } if (inMarket()) hint('market'); }
  // 체온·피로 막대 + 상태
  const T = $('tpb'), S = $('slb'); if (T) { T.firstChild.style.width = P.tmp + '%'; T.firstChild.style.background = P.tmp < 15 ? '#6ab0ff' : P.tmp < 35 ? '#9fd0ff' : '#e8705a'; T.lastChild.textContent = `체온 ${(34 + P.tmp * .035).toFixed(1)}°`; }
  if (S) { S.firstChild.style.width = P.slp + '%'; S.lastChild.textContent = `피로 ${Math.ceil(P.slp)}`; }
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
  const gone = []; s.it = s.it.filter(e => { if (itQ({ k: e[0], t: e[2] }) > 0) return true; gone.push(e); return false; }); for (const e of gone) log(`저장고의 ${IT[e[0]].n} ${e[1]}개가 상해서 버렸어요`, 'k'); }
function stashPut(s, e) { if (isRes(e.k)) { toast('광물·나무·돌은 부족 창고에 넣어요'); return; } if (e.k === 'ice') { P.inv.splice(P.inv.indexOf(e), 1); stashTick(s); s.ice = Math.min(Date.now() + ICE_CAP * MIN, Math.max(Date.now(), s.ice) + ICE_MIN * MIN * e.n); sfx('magic', .3, 1.8); toast(`얼음 ${e.n}개로 차갑게! 음식이 거의 안 상해요`); return; } const same = s.it.find(x => x[0] === e.k && Math.abs(x[2] - e.t) < 3 * MIN && !IT[e.k].deg);
  if (e.k === 'g_crate') { P.inv.splice(P.inv.indexOf(e), 1); s.cap = Math.min(40, (s.cap || 0) + 5 * e.n); toast(`나무 상자로 저장고가 넓어졌어요 (${stashCap(s)}칸)`); sfx('impact', .3, 1.4); return; }
  if (!same && s.it.length >= stashCap(s)) { toast(`저장고는 ${stashCap(s)}칸까지예요`); return; } P.inv.splice(P.inv.indexOf(e), 1); if (P.eq && e.u === P.eq) { P.eq = 0; buildBar(); }
  if (same) { same[2] = Math.round((same[2] * same[1] + e.t * e.n) / (same[1] + e.n)); same[1] += e.n; } else s.it.push([e.k, e.n, e.t]); if (IT[e.k].food) { P.st.stash += e.n; questTick(); } sfx('move', .3, 1.2); }
function openStash() { const r = INTR; if (!r) return; const s = stashOf(r.key); stashTick(s); invClean(); hint('stash'); hint('grass'); hint('stack');
  const now = Date.now(), list = $('stl'), bagl = $('stb'), det = $('std'); list.textContent = ''; bagl.textContent = ''; det.textContent = '';
  const iceL = Math.max(0, s.ice - now), grL = Math.max(0, s.grass - now), m = iceL ? M_ICE : grL ? M_GRASS : M_BASE;
  $('stg').textContent = `${s.it.length}/${stashCap(s)}칸 · 지금 상하는 속도 ×${m} (가방은 ×1)` + (iceL ? ` · 얼음 ${fmtMin(iceL)} 남음` : '') + (grL ? ` · 풀 덮개 ${fmtMin(grL)} 남음` : '') + ' · 꺼낼 땐 칸을 누르세요';
  const slot = (k, n, t, fn, title) => { const d = IT[k], b = document.createElement('button'); b.type = 'button'; b.className = 'islot'; b.title = title; b.append(icoImg('assets/' + d.ic + '.png', ''));
    const sp = document.createElement('span'); sp.className = 'n'; sp.textContent = n > 1 ? n : ''; b.appendChild(sp);
    if (d.life) { const q = itQ({ k, t }), fr = document.createElement('span'); fr.className = 'fr'; const i = document.createElement('i'), age = now - t; i.style.width = (age < d.life ? 100 : q * 100) + '%'; i.style.background = age < d.life ? '#7dd34a' : q > .5 ? '#e8c23a' : '#e8483a'; fr.appendChild(i); b.appendChild(fr); }
    b.addEventListener('click', fn); return b; };
  for (const e of s.it) list.appendChild(slot(e[0], e[1], e[2], () => { if (!bagAdd(e[0], e[1], e[2])) toast('가방이 꽉 차서 일부를 바닥에 떨어뜨렸어요'); s.it.splice(s.it.indexOf(e), 1); sfx('coin', .25, 1.4); save(); openStash(); }, `${IT[e[0]].n} ×${e[1]} · ${freshTxt({ k: e[0], t: e[2] })} · 눌러서 꺼내기`));
  if (!s.it.length) { const d = document.createElement('div'); d.textContent = '비었어요 · 아래 가방에서 넣을 걸 눌러요'; list.appendChild(d); }
  for (const e of [...P.inv].sort((a, b) => (IT[b.k].food ? 1 : 0) - (IT[a.k].food ? 1 : 0) || a.k.localeCompare(b.k))) bagl.appendChild(slot(e.k, e.n, e.t, () => { stashPut(s, e); save(); openStash(); }, `${IT[e.k].n} ×${e.n} · 눌러서 저장고에 넣기`));
  const row = document.createElement('div'); row.className = 'row'; const btn = (l, fn, off) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (off ? ' off' : ''); b.textContent = l; b.disabled = !!off; b.addEventListener('click', fn); row.appendChild(b); };
  btn(`얼음 넣기 (+${ICE_MIN}분 · 보유 ${bag('ice')})`, () => { bagTake('ice', 1); stashTick(s); s.ice = Math.min(Date.now() + ICE_CAP * MIN, Math.max(Date.now(), s.ice) + ICE_MIN * MIN); sfx('magic', .3, 1.8); toast(`얼음으로 차갑게! ${ICE_MIN}분 동안 음식이 거의 안 상해요`); save(); openStash(); }, !bag('ice'));
  btn(`풀 덮기 (+${GRASS_MIN}분 · 꼴 ${bag('grass')})`, () => { bagTake('grass', 1); stashTick(s); s.grass = Math.min(Date.now() + GRASS_CAP * MIN, Math.max(Date.now(), s.grass) + GRASS_MIN * MIN); sfx('move', .3, 1.6); toast(`풀로 덮었어요! ${GRASS_MIN}분 동안 서늘하게`); save(); openStash(); }, !bag('grass'));
  btn('음식 전부 넣기', () => { for (const e of [...P.inv]) if (IT[e.k].food) stashPut(s, e); save(); openStash(); }, !P.inv.some(e => IT[e.k].food));
  det.appendChild(row); $('stashw').classList.remove('hidden'); }

// ───── 생존 수첩 (N) + 처음 겪을 때 한 번씩 뜨는 안내 ─────
const NOTES = [
  ['유통기한', [
    ['fresh', '음식은 상해요', '가방 칸 아래 막대가 초록이면 신선, 노랑이면 상하는 중, 빨강이면 곧 사라져요. 시간은 게임을 꺼도 흘러요!'],
    ['spoil', '상한 음식 먹기', '상하기 시작한 음식은 배부름·수분 효과가 줄고, 많이 상할수록 배탈 확률이 커져요 (반쯤 상하면 50%).'],
    ['spoiled', '다 상하면 사라져요', '막대가 다 닳으면 가방에서 자동으로 버려져요. 오래 둘 음식은 집 저장고에 넣으세요.'],
    ['mixed', '같은 음식은 합쳐져요', '비슷한 때 얻은 같은 음식은 한 칸으로 합쳐지고, 신선도는 평균이 돼요. 먹을 땐 오래된 것부터 먹어요.'],
    ['cookfresh', '요리하면 새것', '곡식 2개 → 밥, 날고기 → 구운 고기. 새로 만든 음식은 신선도가 꽉 차요. 곡식이 상하기 전에 밥을 지어요.'],
    ['weapon', '무기도 녹슬어요', '칼·총은 30분 동안 새것이고, 그 뒤 녹슬면서 공격력이 최대 60%까지 떨어지다가 결국 부서져요.'],
    ['rust', '녹슨 무기', '공격력 ×표시가 줄어들면 녹스는 중이에요. 저장고에 넣어두면 녹스는 속도도 느려져요.'],
    ['ammo', '화살·탄환도 상해요', '화살은 휘고, 탄환은 화약이 눅눅해져서 사라져요. 필요한 만큼만 만들어요.']]],
  ['저장', [
    ['stash', '집 저장고', '내가 지은 텐트·집 안에서 상자·항아리·자루·술통에 F를 누르면 저장고! 안에서는 상하는 속도가 절반이에요.'],
    ['ice', '얼음', '얼음을 넣으면 15분 동안 상하는 속도 ×0.15. 가방 속 얼음은 6분이면 녹기 시작해 물이 돼요. 갱도 2층부터 돌덩이에서 나와요.'],
    ['grass', '풀 덮기', '꼴(풀)을 덮으면 8분 동안 ×0.4. 얼음이 없을 때 쓰는 싸고 쉬운 방법이에요. 풀숲을 베면 꼴이 나와요.'],
    ['stack', '얼음·풀은 쌓여요', '여러 개 넣으면 시간이 더해져요 (얼음 최대 3시간, 풀 최대 2시간). 게임을 꺼도 저장고 시간은 같이 흘러요.'],
    ['tribestore', '부족 창고와 차이', '부족 창고는 나무·돌·광물·금화용, 집 저장고는 음식·무기·탄약용이에요. 집 저장고는 나만 열 수 있어요.']]],
  ['몸 상태', [
    ['hunger', '배고픔과 수분', '배부름은 약 33분, 수분은 약 23분이면 바닥나요. 0이 되면 체력이 계속 줄어요. H 먹기, G 마시기.'],
    ['rwater', '물 뜨기', '바다·호수·우물 옆에서 F를 누르면 바로 마실 수 있는 물을 떠요. G로 마셔요.'],
    ['sick', '배탈', '날고기·상한 음식·강물을 먹으면 배탈이 나요. 배탈 중엔 체력이 줄고 목이 빨리 마르고 회복이 멈춰요. 약초를 먹으면 바로 나아요.'],
    ['bleed', '출혈', '센 공격(체력의 8% 이상)을 맞으면 피가 날 수 있어요. 20초 동안 체력이 줄고 회복이 멈춰요. 붕대(꼴 3개)로 바로 멈춰요.'],
    ['cold', '체온', '바깥은 괜찮지만 갱도는 깊을수록 추워요. 추우면 느려지고 회복이 절반, 꽁꽁 얼면 체력이 줄어요. 모닥불 곁이 가장 빨리 따뜻해져요.'],
    ['warm', '따뜻한 음식', '밥·구운 고기를 먹으면 몸이 데워지고 2분 반 동안 추위를 덜 타요. 깊은 갱도에 갈 땐 꼭 챙겨요.'],
    ['sleep', '피로', '약 1시간 놀면 졸려요. 졸리면 느려지고 회복이 절반, 완전히 지치면 걷다가 꾸벅 졸아요. 침낭은 피로 +60, 집 침대는 완전 회복!'],
    ['fire', '모닥불', '장작(나무)을 넣어야 타요. 1개에 3분, 최대 60분. 타는 동안: 체력 회복 5배·마나 3배·따뜻함·밤에 환함·8칸 안 밭이 1.6배 빨리 자람·몬스터가 안 나와요. 꺼지면 기지에 약탈단이 더 자주, 더 많이 와요. 강물 끓이기·밥 짓기·고기 굽기도 여기서.']]],
  ['갱도', [
    ['cave', '갱도는 아래로 계속', '갱도 안 큰 동굴 입구에서 F를 누르면 한 층 더 내려가요. 아래 계단으로 걸어 나가면 한 층 위로.'],
    ['deep', '깊을수록', '3층마다 더 좋은 광석(구리→철→은→금→미스릴)이 나오지만, 몬스터 레벨·정예가 늘고 10층마다 보스가 있어요. 그리고 점점 추워요!'],
    ['oreshare', '광맥은 같이 써요', '같은 층에 있는 사람끼리 광맥이 같아요. 누가 캐면 모두에게서 사라지고 10분 뒤 다시 자라요.']]],
  ['마을 경제', [
    ['spec', '마을 특산', '족장은 시장 창(K) → 「우리 마을 특산」에서 제철·목조·요리·세공 중 하나를 골라요. 우리 마을 땅 안 공방에서 특산 분야를 만들면 같은 재료로 2배!'],
    ['workshop', '공방', '특산품은 우리 마을 땅 안에서만 만들 수 있어요 (K → 공방). 제철은 철 주괴, 목조는 나무, 요리는 고기·밥, 세공은 금·은·보석이 필요해요.'],
    ['market', '시장', '환장리 광장 근처, 또는 상점·노점이 있는 우리 마을에서 K를 누르면 시장이 열려요. 시장 밖에서는 시세만 볼 수 있어요.'],
    ['npcprice', '시세는 움직여요', '모두가 같은 물건을 상인에게 팔면 값이 떨어지고, 시간이 지나면 다시 올라요. 서버 하나가 모든 플레이어의 시세를 같이 관리해요.'],
    ['hot', '오늘의 인기 분야', '매일 한 분야가 인기라서 상인이 1.5배로 사요. 다른 마을과 특산을 나눠 맡으면 서로 사고팔면서 다 같이 부자가 돼요.'],
    ['plmarket', '사람 장터', '내 물건을 원하는 값에 올려두면 다른 플레이어가 사요. 내가 접속 안 해도 팔리고, 금화는 다음 접속 때 들어와요. 24시간 안 팔리면 돌려받아요.'],
    ['goodsuse', '특산품은 쓸모도 있어요', '곡괭이(광석 힘 +1)·괭이(수확 +2)·낫(약초 +1)은 가방에 있기만 해도 효과! 나무 상자는 저장고를 넓히고, 꼬치·도시락은 든든한 음식이에요.'],
    ['trade', '분업', '제철 마을은 목조 마을에서 상자를, 목조 마을은 제철 마을에서 곡괭이를 사요. 혼자 다 하는 것보다 나눠 맡는 게 훨씬 빨라요.']]],
  ['가방·사람들', [
    ['bagfull', '가방 칸', '가방은 60칸 (재료는 칸을 안 차지해요). 꽉 차면 주운 물건이 바닥에 떨어져요.'],
    ['drop', '버린 물건', '바닥에 버린 물건은 누구나 주울 수 있고 40분 뒤 사라져요. 친구에게 줄 땐 옆에서 버려요.'],
    ['pet', '동물도 먹고 마셔요', '길들인 동물도 배고프고 목말라요. 배고픈 동물은 느려져요. 꼴(풀)·곡식·날고기를 챙겨요.'],
    ['pvp', '플레이어끼리 싸우기', '야생에서는 다른 플레이어를 때릴 수 있어요. 환장리 광장·건물 안은 안전 지대, 동맹·레벨 10 이상 차이·Lv.5 미만 초보는 공격이 안 돼요. 상대가 맞았다고 확인해 주면 빨간 숫자(치명타는 노란 숫자), 피하면 「회피」가 떠요.'],
    ['tribeup', '부족 키우기', '부족 단계(터→야영지→마을→큰 마을→성읍→도시→왕국→제국)는 부족원 모두가 지은 건물 수로 올라가요. 단계가 오르면 새 건물이 열려요. T 창 「부족 키우는 법」에서 다음 단계까지 몇 개 남았는지 볼 수 있어요.'],
    ['night', '밤이 왔어요', '하루는 20분이에요 (낮 12분 · 밤 4분). 밤에는 어둡고 추워져요 — 모닥불·화로·등불 근처는 밝고 따뜻해요. 밤에는 몬스터가 더 세고 더 많이 나오니 기지 근처에 있어요. 아침이 되면 다시 밝아져요.'],
    ['croc', '악어·독수리', '악어는 호수·강 같은 물가와 물속에 살아요 (환장리 남동쪽 멀미 호수에 많아요). 사나우니 먼저 때려서 체력을 35% 아래로 깎고, 생선이나 날고기를 3번 주면 길들여져요. 타면(V) 물 위로 다닐 수 있어요. 독수리는 숲·어두운 땅 하늘을 날아다녀요. 생선이나 날고기 3번이면 친구가 돼요.'],
    ['farm', '농사 순서', '① 감자 할매에게 F (씨앗·물·밭고랑) ② B → 밭고랑 → 「배치」 ③ 밭 앞 F = 심기 ④ 한 번 더 F = 물 주기 ⑤ 2분쯤 뒤 F = 수확. 물을 안 주면 4배 느려요.'],
    ['tribe', '부족', '부족 창고에 모아둔 자원은 침략당하면 털릴 수 있어요. 털린 뒤엔 4분 보호막이 생겨요.']]],
];
const NOTEMAP = {}; for (const [, l] of NOTES) for (const [id, t, d] of l) NOTEMAP[id] = [t, d];
let tipQ = [], tipT = 0;
function hint(id) { if (!started || !P.hints || P.hints[id] || !NOTEMAP[id]) return; P.hints[id] = 1; tipQ.push(id); if (!tipT) showTip(); }
function showTip() { const w = $('tipw'); if (tipQ.length && w && (anyWin() || !$('dlg').classList.contains('hidden'))) { w.classList.add('hidden'); clearTimeout(tipT); tipT = setTimeout(showTip, 1500); return; } const id = tipQ.shift(); if (!id || !w) { tipT = 0; if (w) w.classList.add('hidden'); return; } const [t, d] = NOTEMAP[id];
  $('tipt').textContent = '생존 팁 · ' + t; $('tipd').textContent = d; w.classList.remove('hidden'); sfx('bonus', .25, 1.4); log(`[생존 팁] ${t}: ${d}`, 'k');
  clearTimeout(tipT); tipT = setTimeout(showTip, 11000); }
$('tipw').addEventListener('click', () => { clearTimeout(tipT); showTip(); });
function openNote() { tipQ = []; clearTimeout(tipT); tipT = 0; $('tipw').classList.add('hidden'); const box = $('notel'); box.textContent = ''; const seen = Object.keys(P.hints || {}).filter(k => NOTEMAP[k]).length, all = Object.keys(NOTEMAP).length;
  $('noteg').textContent = `알게 된 팁 ${seen}/${all} · 처음 겪는 일이 생기면 자동으로 알려줘요 · 이 창은 언제든 N`;
  for (const [sec, l] of NOTES) { const h = document.createElement('h3'); h.textContent = sec; box.appendChild(h);
    for (const [id, t, d] of l) { const r = document.createElement('div'); r.className = 'note' + (P.hints[id] ? '' : ' new'); const b = document.createElement('b'); b.textContent = (P.hints[id] ? '' : '[새] ') + t; const p = document.createElement('div'); p.textContent = d; r.append(b, p); box.appendChild(r); } }
  for (const [, l] of NOTES) for (const [id] of l) P.hints[id] = 1; save(); $('notew').classList.remove('hidden'); }

// ═════ 마을 경제: 특산(제철·목조·요리·세공) → 공방에서 만들기 → 시장(상인 시세·사람 장터) ═════
const SPECS = { smith: { n: '제철', ic: 'icon/Anvil', d: '철 주괴로 도구를 만들어요' }, wood: { n: '목조', ic: 'icon/Branch', d: '나무로 가구·도구를 만들어요' }, cook: { n: '요리', ic: 'ach/Cook', d: '고기·밥으로 든든한 음식을 만들어요' }, jewel: { n: '세공', ic: 'icon/GemRed', d: '금·은·보석으로 공예품을 만들어요' } };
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
async function tradeSell(k, n) { if (!inMarket()) { toast('시장(환장리 광장 · 상점/노점이 있는 우리 마을)에서만 팔 수 있어요'); return; } n = Math.min(n, bag(k)); if (n <= 0) { toast('가방에 없어요'); return; }
  const got = bagTake(k, n); save(); const r = await mkReq({ t: 'mk_tsell', k, n: got.n, s: myVT() }); if (!r.ok) { bagAdd(k, got.n, got.t); toast(r.m || '팔지 못했어요'); save(); openMarket(); return; }
  P.gold += r.g; P.st.sold = (P.st.sold || 0) + r.g; questTick(); MK.tp = r.tp || MK.tp; sfx('coin', .5); num(P.x, P.y - 24, `+${r.g}G`, '#ffd66b', true); toast(`${IT[k].n} ${got.n}개를 무역소에 ${r.g}G에 팔았어요`); save(); openMarket(); }
function tradeCost(k, n) { const b = tpOf(k)[1], base = b / 1.8; let f = 1, t = 0; for (let i = 0; i < n; i++) { t += Math.max(1, Math.ceil(base * f * 1.8 - 1e-9)); f = Math.min(3, f * 1.006); } return Math.max(t, b * n); }
async function tradeBuy(k, n) { if (!inMarket()) { toast('시장(환장리 광장 · 상점/노점이 있는 우리 마을)에서만 살 수 있어요'); return; } if (!isRes(k) && P.inv.length >= MAXSLOT && !P.inv.some(e => e.k === k)) { toast('가방이 꽉 찼어요'); return; }
  const pay = Math.ceil(tradeCost(k, n) * 1.01); if (P.gold < pay) { toast(`금화가 모자라요 (${pay.toLocaleString()}G 필요)`); sfx('cancel', .3); return; }
  P.gold -= pay; save(); const r = await mkReq({ t: 'mk_tbuy', k, n, pr: pay }); MK.tp = r.tp || MK.tp; if (!r.ok) { P.gold += pay; toast(r.m || '사지 못했어요'); save(); openMarket(); return; }
  P.gold += r.back || 0; bagAdd(k, n); sfx('coin', .5, 1.2); num(P.x, P.y - 24, `${IT[k].n} +${n}`, '#ffe08a'); toast(`${IT[k].n} ${n}개를 ${(pay - (r.back || 0)).toLocaleString()}G에 샀어요`); save(); openMarket(); }
function goodsCost(c) { for (const k in c) if (bag(k) < c[k]) return false; return true; }
function makeGood(k, c, times) { const t = villT(); if (!t) { toast('특산품은 우리 마을 땅 안에서만 만들 수 있어요'); sfx('cancel', .3); return; } let made = 0;
  for (let i = 0; i < times && goodsCost(c); i++) { for (const x in c) bagTake(x, c[x]); const n = (VT[myVT()] || {}).sp === IT[k].good ? 2 : 1; bagAdd(k, n); made += n; }
  if (!made) { toast('재료가 모자라요'); sfx('cancel', .3); return; } P.st.goods = (P.st.goods || 0) + made; questTick(); sfx('impact', .4, 1.3); fx('circle', P.x, P.y - 8, { scale: .8 }); num(P.x, P.y - 24, `${IT[k].n} +${made}`, '#ffe08a');
  toast(`${IT[k].n} ${made}개 완성!${(VT[myVT()] || {}).sp === IT[k].good ? ' (우리 마을 특산이라 2배)' : ''}`); hint('workshop'); hint('goodsuse'); save(); openMarket('craft'); }
async function mkReq(o) { const N = window.__NET; if (!N || !N.req) return { ok: false, m: '서버에 연결되지 않았어요' }; return N.req(o); }
async function mkRefresh() { const r = await mkReq({ t: 'mk_open' }); if (r.ok) { MK = { pr: r.pr || {}, hot: r.hot || '', list: r.list || [], at: Date.now(), tp: r.tp || {} }; } return r.ok; }
function mkPrice(k) { return Math.max(1, Math.round(MK.pr[k] || 0)); }
async function sellNPC(k, n) { if (!inMarket()) { toast('시장(환장리 광장 · 상점/노점이 있는 우리 마을)에서만 팔 수 있어요'); return; } n = Math.min(n, bag(k)); if (n <= 0) return;
  const got = bagTake(k, n); save(); const r = await mkReq({ t: 'mk_sell', k, n: got.n }); if (!r.ok) { bagAdd(k, got.n, got.t); toast(r.m || '팔지 못했어요'); save(); openMarket(); return; }
  P.gold += r.g; P.st.sold = (P.st.sold || 0) + r.g; questTick(); sfx('coin', .5); num(P.x, P.y - 24, `+${r.g}G`, '#ffd66b', true); toast(`${IT[k].n} ${got.n}개를 ${r.g}G에 팔았어요`); MK.pr = r.pr || MK.pr; hint('npcprice'); hint('hot'); save(); openMarket(); }
async function listItem(e, n, price) { if (!inMarket()) { toast('시장에서만 올릴 수 있어요'); return; } n = Math.min(n, e.n); if (n <= 0 || !(price > 0)) return; const t = e.t;
  e.n -= n; if (!e.n) P.inv.splice(P.inv.indexOf(e), 1); if (P.eq && e.u === P.eq && !e.n) { P.eq = 0; buildBar(); } save();
  const r = await mkReq({ t: 'mk_list', k: e.k, n, tt: t, pr: Math.round(price) }); if (!r.ok) { bagAdd(e.k, n, t); toast(r.m || '올리지 못했어요'); save(); } else { toast(`${IT[e.k].n} ${n}개를 ${Math.round(price)}G에 장터에 올렸어요`); hint('plmarket'); MK.list = r.list || MK.list; }
  openMarket('pl'); }
async function buyItem(l) { if (!inMarket()) { toast('시장에서만 살 수 있어요'); return; } if (P.gold < l.p) { toast('금화가 모자라요'); sfx('cancel', .3); return; } if (!IT[l.k].res && P.inv.length >= MAXSLOT) { toast('가방이 꽉 찼어요'); return; }
  P.gold -= l.p; save(); const r = await mkReq({ t: 'mk_buy', id: l.id }); if (!r.ok) { P.gold += l.p; toast(r.m || '이미 팔렸어요'); save(); await mkRefresh(); openMarket('pl'); return; }
  bagAdd(l.k, l.n, l.t); sfx('coin', .5, 1.2); toast(`${IT[l.k].n} ${l.n}개를 ${l.p}G에 샀어요`); save(); MK.list = r.list || MK.list; openMarket('pl'); }
async function cancelItem(l) { const r = await mkReq({ t: 'mk_cancel', id: l.id }); if (!r.ok) { toast(r.m || '취소하지 못했어요'); return; } bagAdd(l.k, l.n, l.t); toast('장터에서 내렸어요'); save(); MK.list = r.list || MK.list; openMarket('pl'); }
function mkPaid(m) { if (m.g) { P.gold += m.g; num(P.x, P.y - 30, `+${m.g}G`, '#ffd66b', true); sfx('coin', .5); } for (const [k, n, t] of m.it || []) { if (IT[k]) bagAdd(k, n, t); else if (RESK.includes(k)) P.res[k] = (P.res[k] || 0) + (n | 0); } if (m.m) log(m.m, 'k'); if (m.g) toast(m.m && /보스/.test(m.m) ? `${m.m} +${m.g}G` : `장터 판매 대금 +${m.g}G`); save(); }
async function openMarket(tab) { if (tab) mkTab = tab; const box = $('mktl'); box.textContent = ''; if (Date.now() - MK.at > 4000) { const ok = await mkRefresh(); if (!ok && !MK.at) { const d = document.createElement('div'); d.textContent = '시장 서버에 연결되지 않았어요'; box.appendChild(d); } }
  box.textContent = ''; const t = myT(), vt = villT(), here = inMarket(), hot = SPECS[MK.hot];
  $('mktg').textContent = `${here ? '시장 안' : '시장 밖 (시세 보기만)'} · 보유 ${P.gold.toLocaleString()}G · 오늘의 인기: ${hot ? hot.n + ' (상인이 1.5배로 사요)' : '-'} · 우리 마을: ${(VT[myVT()] || {}).n || '없음'}`;
  const tabs = document.createElement('div'); tabs.className = 'opts2'; for (const [id, l] of [['trade', '무역소'], ['pl', '사람 장터'], ['npc', '특산품 팔기'], ['craft', '공방'], ['spec', '우리 마을']]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (mkTab === id ? ' on' : ''); b.textContent = l; b.addEventListener('click', () => openMarket(id)); tabs.appendChild(b); } box.appendChild(tabs);
  const head = x => { const h = document.createElement('b'); h.className = 'sub'; h.textContent = x; box.appendChild(h); };
  const row = (k, title, sub, btns) => { const r = document.createElement('div'); r.className = 'row'; r.append(icoImg('assets/' + IT[k].ic + '.png', 'rico')); const d = document.createElement('div'); d.textContent = title; const sm = document.createElement('small'); sm.textContent = sub; d.appendChild(sm); r.appendChild(d);
    for (const [l, fn, off, red] of btns) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (off ? ' off' : '') + (red ? ' red' : ''); b.textContent = l; b.addEventListener('click', fn); r.appendChild(b); } box.appendChild(r); };
  if (mkTab === 'trade') { const vt = myVT(), mine = TSPEC[vt] || [];
    head(`우리 특산 (팔면 +20%) · 사는 값이 파는 값보다 비싸서 직접 캐는 게 이득`);
    const ord = [...mine, ...TRK.filter(k => !mine.includes(k))];
    for (const k of ord) { const [sv, bv] = tpOf(k), n = bag(k), sp = mine.includes(k), ov = vtOfItem(k), lockedHere = ov && ov !== vt && Object.values(VONLY).includes(ov);
      if (k === (mine.length ? ord[mine.length] : null)) head('다른 마을 물건 (필요하면 사 오세요)');
      row(k, `${IT[k].n} · 팔 때 ${sp ? Math.round(sv * 1.2) : sv}G · 살 때 ${bv}G`, `${sp ? '★ 우리 특산 (팔면 +20%)' : lockedHere ? `${VT[ov].n} 특산` : '모두 만들 수 있음'} · 가방에 ${n}개`,
        [['팔기 1', () => tradeSell(k, 1), !here || !n], [`팔기 ${Math.min(n, 50) || 50}`, () => tradeSell(k, Math.min(n, 50)), !here || !n], ['사기 1', () => tradeBuy(k, 1), !here || !bv || P.gold < bv], ['사기 10', () => tradeBuy(k, 10), !here || !bv || P.gold < bv * 10]]); } }
  else if (mkTab === 'npc') { head('환장 상인 시세 (모든 플레이어 공통 · 많이 팔리면 내려가요)');
    for (const [k] of GOODS) { const d = IT[k], pr = mkPrice(k), base = MK.pr['_' + k] || pr, n = bag(k), arrow = pr > base * 1.05 ? '↑' : pr < base * .95 ? '↓' : '－';
      row(k, `${d.n} · ${pr}G ${arrow}`, `${SPECS[d.good].n}${MK.hot === d.good ? ' · 오늘 인기!' : ''} · 기본값 ${base}G · 가방에 ${n}개`, [['1개 팔기', () => sellNPC(k, 1), !here || !n], [`전부 (${n})`, () => sellNPC(k, n), !here || !n]]); } }
  else if (mkTab === 'pl') { const mine = MK.list.filter(l => l.by === MYID), oth = MK.list.filter(l => l.by !== MYID).sort((a, b) => a.p / a.n - b.p / b.n);
    head(`장터 물건 ${oth.length}개 (싼 순)`); if (!oth.length) { const d = document.createElement('div'); d.textContent = '아직 올라온 물건이 없어요'; d.style.fontSize = '12px'; box.appendChild(d); }
    for (const l of oth.slice(0, 40)) if (IT[l.k]) row(l.k, `${IT[l.k].n} ×${l.n} · ${l.p.toLocaleString()}G`, `개당 ${Math.round(l.p / l.n)}G · 상인 시세 ${MK.pr[l.k] ? mkPrice(l.k) + 'G' : '-'}${IT[l.k].life ? ' · ' + freshTxt({ k: l.k, t: l.t }) : ''}`, [['사기', () => buyItem(l), !here || P.gold < l.p]]);
    head(`내가 올린 물건 ${mine.length}/8`); for (const l of mine) if (IT[l.k]) row(l.k, `${IT[l.k].n} ×${l.n} · ${l.p.toLocaleString()}G`, `24시간 안 팔리면 돌려받아요`, [['내리기', () => cancelItem(l), false, true]]);
    head('가방에서 올리기 (값은 개수 전체 가격)'); for (const e of P.inv.filter(e => itQ(e) > 0)) { const d = IT[e.k]; if (d.melt) continue; const sug = Math.max(1, Math.round((MK.pr[e.k] ? mkPrice(e.k) : d.food ? 8 : d.ammo ? 3 : d.pow ? 120 : 10) * e.n * 1.1));
      const r = document.createElement('div'); r.className = 'row'; r.append(icoImg('assets/' + d.ic + '.png', 'rico')); const tx = document.createElement('div'); tx.textContent = `${d.n} ×${e.n}`; const sm = document.createElement('small'); sm.textContent = d.life ? freshTxt(e) : d.d; tx.appendChild(sm); r.appendChild(tx);
      const inp = document.createElement('input'); inp.className = 'inp'; inp.type = 'number'; inp.min = '1'; inp.value = sug; inp.style.width = '90px'; inp.addEventListener('keydown', ev => ev.stopPropagation()); r.appendChild(inp);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (here ? '' : ' off'); b.textContent = '올리기'; b.addEventListener('click', () => listItem(e, e.n, +inp.value)); r.appendChild(b); box.appendChild(r); } }
  else if (mkTab === 'craft') { head(vt ? `공방 · ${vt.name}${SPECS[vt.spec] ? ` (특산: ${SPECS[vt.spec].n} → 같은 분야 2배)` : ''}` : '공방은 우리 마을 땅(또는 우리 건물 안)에서만 열려요');
    for (const [k, c] of GOODS) { const d = IT[k], sp = vt && (VT[myVT()] || {}).sp === d.good; const cs = Object.entries(c).map(([x, v]) => `${IT[x].n} ${v}${bag(x) < v ? '✗' : ''}`).join(' · ');
      row(k, `${d.n}${sp ? ' ×2' : ''} · [${SPECS[d.good].n}]`, `${cs} · ${d.d}`, [['만들기', () => makeGood(k, c, 1), !vt || !goodsCost(c)], ['5번', () => makeGood(k, c, 5), !vt || !goodsCost(c)]]); } }
  else { const vt = myVT(), lead = !t || t.leader === MYID, cost = vt ? 2000 : 0; head(`우리 마을: ${(VT[vt] || {}).n || '없음'}${t ? '' : ' (아직 부족 없음)'}`);
    for (const id in VT) { const v = VT[id], r = document.createElement('div'); r.className = 'row'; r.append(icoImg('assets/' + v.ic + '.png', 'rico')); const d = document.createElement('div'); d.textContent = v.n + (vt === id ? ' (지금 우리 마을)' : ''); const sm = document.createElement('small');
      sm.textContent = `${v.d} · 무역소 특산: ${v.sell} (팔면 +20%)`; d.appendChild(sm); r.appendChild(d);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (lead && vt !== id && P.gold >= cost ? '' : ' off'); b.textContent = vt === id ? '지금' : cost ? `바꾸기 ${cost}G` : '정하기 (무료)';
      b.addEventListener('click', () => { if (vt === id) return; if (!lead) { toast('족장만 바꿀 수 있어요'); return; } if (cost && P.gold < cost) { toast(`${cost}G가 필요해요`); return; } P.gold -= cost; P.vt = id; if (t) { t.vt = id; t.spec = v.sp; P.tribeInfo = t; saveTribeDoc(t); } save(); sfx('bonus', .4); toast(`이제 우리는 ${v.n}!`); openMarket('spec'); }); r.appendChild(b); box.appendChild(r); }
    const d = document.createElement('div'); d.style.fontSize = '12px'; d.style.marginTop = '6px'; d.textContent = '마을마다 전용 건물이 있어요. 다른 마을 특산은 무역소나 사람 장터에서 사 오고, 우리 특산은 팔아서 돈을 벌어요.'; box.appendChild(d); }
  hint('market'); $('mktw').classList.remove('hidden'); }

// ═════ 1:1 거래 (플레이어 간 아이템·금화 안전 교환) ═════
let TRADE = null, trBound = false;
async function sendTradeReq(o) { if (!o || !o.id) return; if (P.dead) { toast('쓰러진 상태에서는 거래할 수 없어요'); return; }
  const r = await mkReq({ t: 'tr_req', id: o.id }); if (!r.ok) { toast(r.m || '거래를 신청하지 못했어요'); sfx('cancel', .3); return; }
  $('tribew').classList.add('hidden'); toast(`${o.tb}에게 1:1 거래를 신청했어요`); sfx('accept', .3); }
function onTradeAsk(m) { if (!m || !m.id) return; if (P.dead) { mkReq({ t: 'tr_ans', id: m.id, ok: false }); return; }
  const o = otherById(m.id), ch = o ? (JOBS[o.job] || JOBS.none).ch : JOBS.none.ch, tb = m.tb || (o && o.tb) || '모험가'; sfx('alert', .4);
  showDlg({ x: P.x, y: P.y, free: true }, tb, IMG['f_' + ch], `${tb} (Lv.${m.lv || 1}) 모험가가 1:1 거래를 신청했습니다!\n수락하면 아이템과 금화를 직접 교환할 수 있어요.`, [
    ['수락', async () => { closeDlg(); const r = await mkReq({ t: 'tr_ans', id: m.id, ok: true }); if (!r.ok) { toast(r.m || '거래를 시작하지 못했어요'); sfx('cancel', .3); } }],
    ['거절', () => { closeDlg(); mkReq({ t: 'tr_ans', id: m.id, ok: false }); }]]); }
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
  if (merged.length > 20) { TRADE.busy = false; toast('한 번에 20칸까지만 올릴 수 있어요'); return; }
  const r = await mkReq({ t: 'tr_offer', n: Math.max(0, Math.floor(gold)), d: merged }); if (!TRADE || TRADE.id !== tradeId) return; TRADE.busy = false;
  if (!r.ok) { toast(r.m || '제안을 바꾸지 못했어요'); sfx('cancel', .3); } }
function addTradeSlot(s, n) { if (!TRADE) return; n = Math.min(n, s.n); if (n <= 0) return;
  const cur = (TRADE.me.offer.it || []).map(x => ({ ...x })); cur.push({ k: s.k, n, t: s.e ? s.e.t : (s.t || 0) });
  TRADE.sel = null; sfx('move', .25, 1.2); pushTradeOffer(TRADE.me.offer.g || 0, cur); }
function bindTradeUI() { if (trBound) return; trBound = true;
  const gi = $('trGold'); gi.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); $('trGoldSet').click(); } });
  $('trGoldSet').addEventListener('click', () => { if (!TRADE) return; const v = clamp(Math.floor(+gi.value || 0), 0, Math.floor(P.gold)); gi.value = v; sfx('move', .25); pushTradeOffer(v, TRADE.me.offer.it || []); });
  $('trOkBtn').addEventListener('click', async () => { if (!TRADE || TRADE.busy) return;
    if (!TRADE.me.ok) { if ((TRADE.me.offer.g || 0) > P.gold) { toast('금화가 모자라요'); return; }
      if (tradeSlotsNeed(TRADE.me.offer.it, TRADE.you.offer.it) > MAXSLOT) { toast('가방 빈 칸이 부족해요 · 가방을 비워주세요'); sfx('cancel', .3); return; } }
    const tradeId = TRADE.id; TRADE.busy = true; const r = await mkReq({ t: 'tr_ok', ok: !TRADE.me.ok }); if (!TRADE || TRADE.id !== tradeId) return; TRADE.busy = false;
    if (!r.ok) { toast(r.m || '처리하지 못했어요'); sfx('cancel', .3); } else sfx('move', .3, TRADE.me.ok ? .9 : 1.3); });
  $('trCancelBtn').addEventListener('click', () => cancelTrade()); }
function renderTrade() { if (!TRADE) return; bindTradeUI(); invClean();
  const me = TRADE.me, you = TRADE.you, meOff = me.offer || { g: 0, it: [] }, youOff = you.offer || { g: 0, it: [] };
  $('trPeer').textContent = `${you.tb || '모험가'} (Lv.${you.lv || 1})`;
  $('trg').textContent = `보유 ${P.gold.toLocaleString()}G · 제안이 바뀌면 수락이 초기화돼요 · 양쪽 다 「거래 수락」을 누르면 완료`;
  $('trMeBox').classList.toggle('ok', !!me.ok); $('trYouBox').classList.toggle('ok', !!you.ok);
  $('trMeSt').textContent = me.ok ? '✓ 수락함' : '준비 중'; $('trYouSt').textContent = you.ok ? '✓ 수락함' : '준비 중';
  $('trYouName').textContent = `${you.tb || '상대'} 제안`; $('trYouGold').textContent = `${(youOff.g || 0).toLocaleString()} G`;
  if (document.activeElement !== $('trGold')) $('trGold').value = meOff.g || 0;
  const okBtn = $('trOkBtn'); okBtn.textContent = me.ok ? '수락 취소' : '거래 수락'; okBtn.classList.toggle('on', !!me.ok);
  const ml = $('trMeList'), yl = $('trYouList'), det = $('trDet'), bagl = $('trBag');
  ml.textContent = ''; yl.textContent = ''; det.textContent = ''; bagl.textContent = '';
  for (let i = 0; i < (meOff.it || []).length; i++) { const it = meOff.it[i], d = IT[it.k]; if (!d) continue;
    ml.appendChild(tradeSlotEl(it.k, it.n, it.t, () => { const nx = meOff.it.filter((_, idx) => idx !== i); sfx('move', .2, .9); pushTradeOffer(meOff.g || 0, nx); }, `${d.n} ×${it.n} · 눌러서 빼기`)); }
  if (!(meOff.it || []).length) { const d = document.createElement('div'); d.style.fontSize = '11px'; d.style.opacity = '.65'; d.style.gridColumn = '1/-1'; d.textContent = '올린 물건 없음'; ml.appendChild(d); }
  for (const it of youOff.it || []) { const d = IT[it.k]; if (!d) continue;
    const sel = TRADE.sel && TRADE.sel.you === it;
    yl.appendChild(tradeSlotEl(it.k, it.n, it.t, () => { TRADE.sel = sel ? null : { you: it }; sfx('move', .2); renderTrade(); }, `${d.n} ×${it.n}${d.life ? ' · ' + freshTxt({ k: it.k, t: it.t }) : ''}`, sel)); }
  if (!(youOff.it || []).length) { const d = document.createElement('div'); d.style.fontSize = '11px'; d.style.opacity = '.65'; d.style.gridColumn = '1/-1'; d.textContent = '올린 물건 없음'; yl.appendChild(d); }
  const avail = tradeAvailSlots();
  if (TRADE.sel && TRADE.sel.bagKey) { const f = avail.find(s => TRADE.sel.bagE ? s.e === TRADE.sel.bagE : s.res && s.k === TRADE.sel.bagKey); if (!f) TRADE.sel = null; else TRADE.sel.bag = f; }
  if (TRADE.sel) { const it = TRADE.sel.you || TRADE.sel.bag, d = IT[it.k], row = document.createElement('div'); row.className = 'row';
    row.append(icoImg('assets/' + d.ic + '.png', 'rico'));
    const tx = document.createElement('div'); tx.textContent = `${d.n} ×${it.n}${TRADE.sel.you ? ' (상대 제안)' : ''}`;
    const sm = document.createElement('small'); sm.textContent = [d.d, !isRes(it.k) ? freshTxt({ k: it.k, t: it.t }) : '썩지 않아요', d.pow ? `공격력 ×${(d.pow * (it.t ? .4 + .6 * itQ({ k: it.k, t: it.t }) : 1)).toFixed(2)}` : ''].filter(Boolean).join(' · ');
    tx.appendChild(sm); row.appendChild(tx);
    if (TRADE.sel.bag) { const s = TRADE.sel.bag, btn = (l, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = l; b.addEventListener('click', fn); row.appendChild(b); };
      btn('1개 올리기', () => addTradeSlot(s, 1)); if (s.n >= 10) btn('10개 올리기', () => addTradeSlot(s, 10)); if (s.n > 1) btn(`전부 (${s.n})`, () => addTradeSlot(s, s.n)); }
    det.appendChild(row); }
  for (const s of avail) { const d = IT[s.k], sel = !!(TRADE.sel && TRADE.sel.bag && (s.e ? TRADE.sel.bagE === s.e : TRADE.sel.bagKey === s.k));
    bagl.appendChild(tradeSlotEl(s.k, s.n, s.e ? s.e.t : 0, () => { if (s.n === 1) { addTradeSlot(s, 1); return; }
      TRADE.sel = sel ? null : { bag: { k: s.k, n: s.n, t: s.e ? s.e.t : 0 }, bagKey: s.k, bagE: s.e || null }; sfx('move', .2); renderTrade(); }, `${d.n} ×${s.n} · 눌러서 올리기`, sel, s.e && s.e.u && s.e.u === P.eq)); }
  if (!avail.length) { const d = document.createElement('div'); d.style.fontSize = '12px'; d.style.opacity = '.7'; d.textContent = '올릴 수 있는 물건이 없어요'; bagl.appendChild(d); }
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
  sfx('bonus', .5); num(P.x, P.y - 26, '1:1 거래 완료!', '#7dff8a', true); toast(`${m.peer || '상대'}와(과) 1:1 거래를 마쳤어요`); }
function onTradeEnd(m) { if (!TRADE) return; TRADE.finishing = true; TRADE = null; $('tradew').classList.add('hidden');
  sfx('cancel', .3); toast((m && m.m) || '거래가 취소됐어요'); }
function cancelTrade() { if (!TRADE) return; const fin = TRADE.finishing; TRADE.finishing = true; TRADE = null; $('tradew').classList.add('hidden');
  if (!fin) { mkReq({ t: 'tr_cancel' }); sfx('cancel', .3); toast('거래를 취소했어요'); } }

// ═════ 퀘스트 길잡이: 목표 위치 찾기 · 플레이어 주변 화살표 · 「어떻게」 안내 ═════
const QZONE = { Bamboo: 'bamboo', Snake: 'bamboo', Racoon: 'bamboo', NinjaRed: 'bandit', NinjaGray: 'bandit', Caveman: 'bandit', Skeleton: 'grave', SkeletonDemon: 'grave', Spirit: 'grave', Skull: 'grave', Eye: 'grave', Boss: 'grave' };
let QT = null, qtT = 0;
function questTarget() { const q = questDef(), g = q.goal, npc = id => NPCS.find(n => n.id === id) || (id === 'farmer' ? FARMER : null), T = (o, n, how) => o ? { x: o.x, y: o.y, n, how } : { x: 0, y: 0, n: null, how };
  let best = null, bd = 1e9; const near = (x, y, n) => { const dd = Math.hypot(x - P.x, y - P.y); if (dd < bd) { bd = dd; best = { x, y, n }; } };
  if (INTR) { const exitT = { x: (IOX + INTR.dx + 1) * TS, y: (INTR.H - 1) * TS, n: '출구' };
    if (INTR.cave && P.qs === 1 && g.k === 'st' && g.s === 'ore') { for (const o of INTR.objs) if (o.ore && o.ore !== 's') near((o.tx + o.w / 2) * TS, (o.ty + o.h) * TS, '광맥'); return best ? { ...best, how: '반짝이는 광맥을 J(또는 클릭)로 계속 때려요' } : { ...exitT, how: '이 층 광맥은 다 캤어요 · 구멍(F)으로 더 내려가요' }; }
    return { ...exitT, how: INTR.cave ? '아래 계단으로 걸어 나가요' : '아래 문으로 걸어 나가요' }; }
  if (P.qs !== 1) return T(npc('chief'), '촌장 김환장', P.qs === 2 ? '촌장 앞에서 F → 보상 받기' : '촌장 앞에서 F로 말 걸기 → 「수락한다」');
  if (g.k === 'kill') { const want = g.m === '*' ? null : new Set(g.m), nm = g.boss ? '대마왕 김뼈다귀' : g.m === '*' ? '괴물' : MT[g.m[0]].n;
    for (const m of mobs) if (!m.dead && !m.chief && m.t.s !== 'a' && (!want || want.has(m.type))) near(m.x, m.y, nm);
    if (!best) nearChunks(3, c => { for (const sp of c.spawns || []) if (!want || want.has(sp.type)) near(sp.x, sp.y, nm); });
    if (!best && want) { const z = ZONES[QZONE[g.m[0]]]; if (z) best = { x: z.x * TS, y: z.y * TS, n: z.name }; else best = { x: (VX + 18) * TS, y: VY * TS, n: '마을 밖 들판' }; }
    return { ...(best || { x: 0, y: 0, n: null }), how: `${nm}에게 다가가 J(또는 클릭)로 공격 · ${P.qc}/${g.n}` }; }
  if (g.k === 'job') return T(npc('priest'), '변신교 교주', P.lv < 3 ? `레벨 3이 되면 교주에게 F (지금 Lv.${P.lv} · 슬라임을 더 잡아요)` : '교주 앞에서 F → 「변신하기」 → 직업 고르기');
  if (g.k === 'build') { if ((P.res.w || 0) < 8) { nearChunks(1, c => { for (const o of c.objs) if (/tree|bamboo/.test(o.key)) near((o.tx + o.w / 2) * TS, (o.ty + o.h) * TS, '나무'); }); return { ...(best || { x: 0, y: 0, n: null }), how: '나무를 J로 계속 때려 통나무를 모아요 → B를 눌러 텐트 짓기' }; } return { x: 0, y: 0, n: null, how: 'B를 누르고 텐트를 골라 빈 땅을 클릭해요' }; }
  if (g.k === 'st') { const s2 = g.s;
    if (s2 === 'tree') { nearChunks(1, c => { for (const o of c.objs) if (/tree|bamboo/.test(o.key)) near((o.tx + o.w / 2) * TS, (o.ty + o.h) * TS, '나무'); }); return { ...(best || { x: 0, y: 0, n: null }), how: '나무 옆에서 J(또는 클릭)로 계속 때리면 쓰러져요' }; }
    if (s2 === 'ore') { const m = TOWN.find(o => o.key === 'mine'); if (m) { const [x, y] = doorOf(m); return { x, y, n: '환장 폐광', how: '폐광 입구 앞에서 F → 안에서 광맥을 J로 캐요' }; } }
    if (s2 === 'smelt') return T(npc('smith'), '대장장이', '대장장이 앞에서 F → 「원석 굽기」 (원석 2개 + 나무 1개)');
    if (s2 === 'craft' || s2 === 'gun') return T(npc('smith'), '대장장이', '대장장이 앞에서 F → 주괴로 칼·활·총 만들기');
    if (s2 === 'farm') { const plots = P.builds.filter(b => b.k === 'plot'), at = (b, n) => ({ x: (b.tx + .5) * TS, y: (b.ty + 1) * TS + 4, n }), nearP = f => { let r = null, rd = 1e9; for (const b of plots) if (f(b)) { const dd = Math.hypot((b.tx + .5) * TS - P.x, (b.ty + .5) * TS - P.y); if (dd < rd) { rd = dd; r = b; } } return r; };
      const ripe = nearP(b => cropStage(b) === 3); if (ripe) return { ...at(ripe, '다 익은 밭'), how: '① 다 익었어요! 밭 앞에서 F로 수확 → 떨어진 곡식 줍기' };
      if (!plots.length) return kitN('plot') ? { x: 0, y: 0, n: null, how: '② B → 밭고랑 → 「배치」 → 땅을 클릭해서 깔아요 (끌면 여러 칸)' } : { ...T(npc('farmer'), '감자 할매').x ? T(npc('farmer'), '감자 할매') : {}, how: '① 감자 할매에게 F → 「씨앗·물·밭고랑 받기」' };
      const empty = nearP(b => cropStage(b) < 0); if (empty) return bag('seed') ? { ...at(empty, '빈 밭'), how: '③ 밭 앞에서 F → 씨앗 심기' } : { ...T(npc('farmer'), '감자 할매'), how: '씨앗이 없어요 · 감자 할매에게 F로 받아요' };
      const dry = nearP(b => { const c = cropObj(pkey(b)); return c && c.w <= Date.now() && cropStage(b) < 3; });
      if (dry) return bag('water') ? { ...at(dry, '마른 밭'), how: '④ 밭 앞에서 F → 물 주기 (물을 주면 4배 빨리 자라요)' } : { x: 0, y: 0, n: null, how: '물이 없어요 · 물가나 우물에서 F로 물 뜨기 (또는 기다리면 천천히 자라요)' };
      const grow = nearP(() => true); return { ...at(grow, '자라는 밭'), how: '⑤ 자라는 중이에요 (2분쯤) · 그동안 나무를 베거나 약초를 캐요' }; }
    if (s2 === 'fire' || s2 === 'boil') { for (const b of P.builds) if ((bdef(b.k) || {}).f === 'fire') near((b.tx + b.w / 2) * TS, (b.ty + b.h) * TS, '내 모닥불'); if (s2 === 'boil') return { x: 0, y: 0, n: null, how: '바다·호수·우물 옆에서 F → 물 뜨기' }; return { ...(best || { x: 0, y: 0, n: null }), how: best ? (s2 === 'fire' ? '모닥불 옆에 가만히 서 있어요' : '모닥불 앞에서 F → 강물 끓이기') : 'B로 모닥불을 지어요' }; }
    if (s2 === 'nap' || s2 === 'stash') { for (const b of P.builds) { const f = (bdef(b.k) || {}).f; if (s2 === 'nap' ? f === 'bed' : canEnter(b) && (f === 'tent' || f === 'home' || f === 'chief')) { const [x, y] = s2 === 'nap' ? [(b.tx + b.w / 2) * TS, (b.ty + b.h) * TS] : doorOf(b); near(x, y, s2 === 'nap' ? '내 침낭' : '내 집'); } }
      return { ...(best || { x: 0, y: 0, n: null }), how: s2 === 'nap' ? (best ? '침낭 앞에서 F (또는 내 텐트 안 침대에서 F)' : 'B로 침낭을 깔거나 내 텐트 안 침대에서 F') : '내 텐트·집 안 상자·항아리에서 F → 저장고에 음식 넣기' }; }
    if (s2 === 'herb') return { x: 0, y: 0, n: null, how: '들판 풀숲의 파란 잎 약초 옆에서 F' };
    if (s2 === 'band') return { x: 0, y: 0, n: null, how: bag('grass') >= 3 ? 'I 가방 → 꼴(풀) → 「붕대 만들기」' : '풀숲을 J로 베서 꼴(풀) 3개 모으기 → I → 붕대 만들기' };
    if (s2 === 'deep') { const m = TOWN.find(o => o.key === 'mine'); if (m) { const [x, y] = doorOf(m); return { x, y, n: '환장 폐광', how: '폐광에 들어가서 안쪽 큰 동굴 입구에서 F → 한 층씩 내려가요' }; } }
    if (s2 === 'goods') { const t = myT(); return { ...(t ? { x: t.cx * TS, y: t.cy * TS, n: '우리 마을' } : { x: 0, y: 0, n: null }), how: t ? '우리 마을 땅 안에서 K → 「공방」 → 만들기' : '먼저 B로 건물을 지어 부족을 만들어요' }; }
    if (s2 === 'sold') return { x: VX * TS, y: VY * TS, n: '환장리 광장', how: '광장에서 K → 「상인에게 팔기」' };
    if (s2 === 'cook') { for (const b of P.builds) if ((bdef(b.k) || {}).f === 'fire') near((b.tx + b.w / 2) * TS, (b.ty + b.h) * TS, '내 모닥불'); return { ...(best || { x: 0, y: 0, n: null }), how: best ? '모닥불 앞에서 F (곡식 2개 → 밥, 날고기 → 구운 고기)' : 'B로 모닥불을 짓고 그 앞에서 F' }; }
    if (s2 === 'tame' || s2 === 'hunt') { for (const m of mobs) if (!m.dead && m.t.s === 'a' && !m.tamed) near(m.x, m.y, '야생 동물'); return { ...(best || { x: 0, y: 0, n: null }), how: s2 === 'tame' ? '먹이(꼴·곡식·날고기)를 들고 동물에게 다가가 F' : '야생 동물을 J로 공격해요' }; }
    if (s2 === 'ride') return { x: 0, y: 0, n: null, how: '길들인 동물 옆에서 V를 눌러 올라타요' };
    if (s2 === 'chest') { nearChunks(3, c => { for (const ch of c.chests) if (ch.open <= NOW) near(ch.x, ch.y, '보물 상자'); }); return { ...(best || { x: 0, y: 0, n: null }), how: '상자 앞에서 F로 열어요 (가끔 물어요!)' }; } }
  if (g.k === 'ally') return { ...(P.home ? { x: P.home.x, y: P.home.y, n: '우리 기지' } : { x: 0, y: 0, n: null }), how: 'B → 판자 성벽 → 「배치」' };
  if (g.k === 'conquer') { let o = null, bd = 1e9; for (const [, q] of others) { const d = Math.hypot(q.x - P.x, q.y - P.y); if (d < bd) { bd = d; o = q; } } return { ...(o ? { x: o.x, y: o.y, n: '다른 모험가' } : { x: 0, y: 0, n: null }), how: '모험가에게 F → 「맞짱」, 또는 다른 부족 집 문에서 F → 「침략 시작」' }; }
  if (g.k === 'village') { const t = myT(), nb = t ? tribeBuilds(t.id) : 0; return { ...(P.home ? { x: P.home.x, y: P.home.y, n: '우리 기지' } : { x: 0, y: 0, n: null }), how: `B로 건물을 계속 지어요 · 부족 건물 ${nb}/12 (밭고랑·울타리 같은 바닥은 안 세요 · T에서 확인)` }; }
  return { x: 0, y: 0, n: null, how: '' }; }
function updQuestGuide() { if (NOW < qtT) return; qtT = NOW + .4; packTick(); QT = questTarget(); if (P.flagCarry) QT = { ...(QT || { x: 0, y: 0, n: null }), how: '🚩 부족 깃발을 들고 있어요 · 원하는 곳에서 X를 누르면 꽂히고 거기가 새 부족 중심' }; if (P.pack) { const k = P.pack, left = Math.max(1, Math.ceil((PACK_TTL - (Date.now() - k.at)) / MIN)); QT = { x: k.x, y: k.y, n: '내 배낭', how: `${!!INTR === !!k.in ? '' : k.in ? '배낭은 건물·광산 안에 있어요 · ' : '배낭은 바깥에 있어요 · '}F로 되찾기 · ${left}분 뒤 사라짐 · 다른 사람이 먼저 털 수 있어요!` }; } let h = $('qh'); if (!h) { h = document.createElement('div'); h.id = 'qh'; $('qd').after(h); }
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
