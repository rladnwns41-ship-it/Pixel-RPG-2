// 영어판 만들기: public/game.js·net.js·index.html → game.en.js·net.en.js·index.en.html
// 한글 문자열/템플릿 리터럴을 en.json 번역으로 바꾸고, 서버에서 오는 한글 문장은 실행 중에 번역(__tr)
const fs = require('fs'), path = require('path'), acorn = require('acorn');
const PUB = process.argv[2] || path.join(__dirname, '../../public');
const EN = JSON.parse(fs.readFileSync(path.join(__dirname, 'en.json'), 'utf8'));
const GO = JSON.parse(fs.readFileSync(path.join(__dirname, 'en_go.json'), 'utf8'));
const HAN = /[가-힣]/;
const tplKey = n => { let s = ''; n.quasis.forEach((q, i) => { s += q.value.cooked; if (i < n.expressions.length) s += '{' + i + '}'; }); return s; };
const escT = s => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
let miss = new Map();

function convert(src, mod) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: mod ? 'module' : 'script', allowHashBang: true });
  const T = [];
  (function walk(n, p) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'VariableDeclarator' && n.id && ['BADW', 'SURN'].includes(n.id.name)) return;
    if (n.type === 'NewExpression' && n.callee && n.callee.name === 'RegExp') return;
    if (n.type === 'Literal' && typeof n.value === 'string' && HAN.test(n.value)) {
      if (p && p.type === 'Property' && p.key === n) return;
      if (EN[n.value] !== undefined) T.push({ n, kind: 'lit', v: EN[n.value] }); else miss.set(n.value, (miss.get(n.value) || 0) + 1);
    } else if (n.type === 'TemplateLiteral' && HAN.test(n.quasis.map(q => q.value.cooked).join(''))) {
      const k = tplKey(n);
      if (EN[k] !== undefined) T.push({ n, kind: 'tpl', v: EN[k] }); else miss.set(k, (miss.get(k) || 0) + 1);
    }
    for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(c => c && walk(c, n)); else if (v && typeof v.type === 'string') walk(v, n); }
  })(ast, null);
  T.sort((a, b) => a.n.start - b.n.start);
  function render(s, e) {
    let out = '', pos = s;
    for (const t of T) {
      if (t.n.start < pos || t.n.end > e) continue;
      out += src.slice(pos, t.n.start);
      if (t.kind === 'lit') out += JSON.stringify(t.v);
      else {
        const parts = t.v.split(/\{(\d+)\}/); let o = '`';
        for (let i = 0; i < parts.length; i++) {
          if (i % 2 === 0) o += escT(parts[i]);
          else { const ex = t.n.expressions[+parts[i]]; o += '${' + render(ex.start, ex.end) + '}'; }
        }
        out += o + '`';
      }
      pos = t.n.end;
    }
    return out + src.slice(pos, e);
  }
  return render(0, src.length);
}

// 실행 중 번역기: 서버(Go)에서 오는 한글 문장 + 혹시 남은 한글을 화면/캔버스에 그리기 직전에 바꿔요
function runtime() {
  const ex = {}, pats = [];
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const [k, v] of Object.entries(GO)) {
    if (/%[-+ #0]*\d*(?:\.\d+)?[sdvqf]/.test(k)) {
      const vs = [];
      let re = '';
      k.split(/(%[-+ #0]*\d*(?:\.\d+)?[sdvqf]|%%)/).forEach((p, i) => {
        if (i % 2 === 0) re += reEsc(p);
        else if (p === '%%') re += '%';
        else { vs.push(p); re += /d$/.test(p) ? '(-?\\d+)' : /f$/.test(p) ? '(-?[\\d.]+)' : '([\\s\\S]+?)'; }
      });
      pats.push(['^' + re + '$', v]);
    } else ex[k] = v;
  }
  return `;(function(){var KO=/[\\uac00-\\ud7a3]/,EX=${JSON.stringify(ex)},PS=${JSON.stringify(pats)}.map(function(p){return [new RegExp(p[0]),p[1]];}),C=new Map();
function tr(s){if(typeof s!=='string'||!KO.test(s))return s;var r=C.get(s);if(r!==undefined)return r;r=s;var t=s.trim();
if(EX[t]!==undefined)r=s.replace(t,EX[t]);else{for(var i=0;i<PS.length;i++){var m=PS[i][0].exec(t);if(m){var j=1;r=s.replace(t,PS[i][1].replace(/%[-+ #0]*\\d*(?:\\.\\d+)?[sdvqf]|%%/g,function(f){if(f==='%%')return '%';var g=m[j++];return g===undefined?'':tr(g);}));break;}}}
if(KO.test(r))r=r.replace(/떠돌이/g,'Wanderer');if(C.size>3000)C.clear();C.set(s,r);return r;}
window.__tr=tr;
var P=CanvasRenderingContext2D.prototype;['fillText','strokeText','measureText'].forEach(function(f){var o=P[f];P[f]=function(t){if(typeof t==='string'&&KO.test(t)){var a=Array.prototype.slice.call(arguments);a[0]=tr(t);return o.apply(this,a);}return o.apply(this,arguments);};});
function fix(n){if(n.nodeType===3){if(KO.test(n.nodeValue)){var v=tr(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;}return;}if(n.nodeType!==1)return;
if(n.tagName==='SCRIPT'||n.tagName==='STYLE')return;['placeholder','title','aria-label','alt'].forEach(function(a){var v=n.getAttribute&&n.getAttribute(a);if(v&&KO.test(v)){var w=tr(v);if(w!==v)n.setAttribute(a,w);}});
for(var c=n.firstChild;c;c=c.nextSibling)fix(c);}
function go(){fix(document.body);new MutationObserver(function(ms){ms.forEach(function(m){if(m.type==='characterData')fix(m.target);else if(m.type==='attributes')fix(m.target);else m.addedNodes.forEach(fix);});}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label','alt']});}
if(document.body)go();else document.addEventListener('DOMContentLoaded',go);
})();\n`;
}

// game.js
let g = convert(fs.readFileSync(path.join(PUB, 'game.js'), 'utf8'), false);
g = g.split('tb === "Wanderer"').join('(tb === "Wanderer" || tb === "떠돌이")');
fs.writeFileSync(path.join(PUB, 'game.en.js'), g);
// net.js (+ 번역기를 맨 앞에)
let n = convert(fs.readFileSync(path.join(PUB, 'net.js'), 'utf8'), true);
n = n.replace(/(['"])game\.js(\?v=)?/g, (m, q, v) => q + 'game.en.js' + (v || ''));
fs.writeFileSync(path.join(PUB, 'net.en.js'), runtime() + n);
// index.html
let h = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
const styles = []; h = h.replace(/<style[\s\S]*?<\/style>/g, m => { styles.push(m); return '\u0000S' + (styles.length - 1) + '\u0000'; });
h = h.replace(/>([^<>]+)</g, (m, t) => { const k = t.trim(); if (!HAN.test(k)) return m; if (EN[k] === undefined) { miss.set(k, 1); return m; } return '>' + t.replace(k, EN[k].replace(/&(?![a-z#]+;)/g, '&amp;').replace(/</g, '&lt;')) + '<'; });
h = h.replace(/(\s(?:placeholder|title|aria-label|alt|content)=")([^"]*)"/g, (m, a, v) => { if (!HAN.test(v)) return m; if (EN[v] === undefined) { miss.set(v, 1); return m; } return a + EN[v].replace(/"/g, '&quot;') + '"'; });
h = h.replace(/\u0000S(\d+)\u0000/g, (m, i) => styles[+i]);
h = h.replace('<html lang="ko">', '<html lang="en">').replace('<script src="net.js">', '<script src="net.en.js">');
fs.writeFileSync(path.join(PUB, 'index.en.html'), h);
for (const f of ['game.en.js', 'net.en.js']) acorn.parse(fs.readFileSync(path.join(PUB, f), 'utf8'), { ecmaVersion: 'latest', sourceType: f === 'net.en.js' ? 'module' : 'script' });
console.log('en build ok · 못 바꾼 한글', miss.size);
if (process.env.SHOWMISS) for (const [k, c] of miss) console.log(' -', JSON.stringify(k).slice(0, 120), c);
