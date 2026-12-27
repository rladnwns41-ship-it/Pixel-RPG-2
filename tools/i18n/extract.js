// 한글이 든 문자열/템플릿을 뽑아서 keys.json 으로
const fs = require('fs'), acorn = require('acorn');
const HAN = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
const REGEXY = s => /[가-힣]-[가-힣]|\\[dsw]/.test(s);
function walk(node, fn, parent) {
  if (!node || typeof node.type !== 'string') return;
  if (fn(node, parent) === false) return;
  for (const k in node) { if (k === 'loc') continue; const v = node[k];
    if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, fn, node));
    else if (v && typeof v.type === 'string') walk(v, fn, node); }
}
function tplKey(n) { let s = ''; n.quasis.forEach((q, i) => { s += q.value.cooked; if (i < n.expressions.length) s += '{' + i + '}'; }); return s; }
function parse(src, mod) { return acorn.parse(src, { ecmaVersion: 'latest', sourceType: mod ? 'module' : 'script', allowHashBang: true }); }
const out = new Map();
const add = (k, f) => { const e = out.get(k) || { k, n: 0, f: new Set() }; e.n++; e.f.add(f); out.set(k, e); };
for (const [f, mod] of [['game.js', false], ['net.js', true]]) {
  const src = fs.readFileSync('/home/claude/pixel-rpg-2/public/' + f, 'utf8'), ast = parse(src, mod);
  walk(ast, (n, p) => {
    if (n.type === 'VariableDeclarator' && n.id && ['BADW', 'SURN'].includes(n.id.name)) return false;
    if (n.type === 'NewExpression' && n.callee && n.callee.name === 'RegExp') return false;
    if (n.type === 'Literal' && typeof n.value === 'string' && HAN.test(n.value) && !REGEXY(n.value)) add(n.value, f);
    else if (n.type === 'TemplateLiteral') { const k = tplKey(n); if (HAN.test(n.quasis.map(q => q.value.cooked).join(''))) add(k, f); }
  });
}
const arr = [...out.values()].map(e => ({ k: e.k, n: e.n, f: [...e.f].join(',') }));
fs.writeFileSync('keys_js.json', JSON.stringify(arr, null, 0));
console.log('js keys', arr.length, 'chars', arr.reduce((a, e) => a + e.k.length, 0));
