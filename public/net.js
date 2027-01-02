// 이름 없는 Survival RPG — 로그인 + 실시간 서버 연결
// Firebase = 로그인(Auth)만. 게임 데이터 읽기/쓰기는 전부 Go 서버가 하고, 서버가 Firebase 에 모아서 저장해요.
(() => {
'use strict';
// Claude 아티팩트로 열면: 로그인·Go 서버 없이 아티팩트 자체 실시간 저장소(db·room)로 바로 시작
if (window.NSRPG_ARTIFACT) { const g = document.createElement('script'); g.src = 'game.js'; document.body.appendChild(g); return; }
const FIREBASE = {
  apiKey: 'AIzaSyCQlqSws7DABt3N82SceCDdba8dKu9Oepo',
  authDomain: 'gugu-gta.firebaseapp.com',
  projectId: 'gugu-gta',
  appId: '1:628881382992:web:da94a418b6d9ac3eb37b55',
};
const FB_VER = '10.12.2';
const ID_DOMAIN = '@no-name-survival.player'; // 아이디 → Firebase 로그인용 가짜 이메일
// 게임 파일을 Go 서버가 같이 주면 비워두세요. 다른 곳(GitHub Pages 등)에 올리면 'wss://내서버.onrender.com/ws'
const SERVER = window.NSRPG_SERVER || ((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
const SAVE = 'hwanjang2d_v2', OWNER = 'nsrpg_owner';

const $ = id => document.getElementById(id);
const rawSet = Storage.prototype.setItem;
let conT = null, conning = false, lastRx = 0, hbAt = 0, downAt = 0, hideAt = 0, hidHb = 0, tickAt = 0, netT = null, hello = false;
let auth = null, fbAuth = null, ws = null, pid = '', uid = '', gameLoaded = false, kicked = false, retry = 0, everHello = false;
let tradeRevision = 0;
let rid = 0; const waits = new Map(), pendPaid = [];

// ───── 화면 ─────
const css = document.createElement('style');
css.textContent = `#login{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:#1d1a2a}
#login .box{width:min(420px,92vw);padding:8px 14px 14px;text-align:center}
#login h1{font:clamp(26px,6vw,40px)/1.1 Galmuri11,sans-serif;color:#ffd66b;margin:6px 0 10px;text-shadow:3px 3px 0 #7a3510}
#login .tabs{display:flex;gap:6px;justify-content:center;margin-bottom:8px}#login .tabs .btn{min-width:120px}#login .tabs .on{filter:brightness(1.25);outline:3px solid #ffd66b}
#login label{display:block;text-align:left;font-size:13px;color:#3a2412;margin:6px 0 2px}#login .inp{width:100%;min-height:44px}
#login .go{display:block;width:100%;margin-top:12px;font-size:17px}#login .msg{min-height:20px;margin-top:8px;font-size:13px;color:#b01a10;white-space:pre-line}
#login .note{font-size:11px;color:#5a3a20;margin-top:8px;line-height:1.6}
#netst{position:fixed;right:8px;bottom:8px;z-index:69;font:11px Galmuri11,sans-serif;color:#fff4dc;background:#000a;padding:2px 8px;border-radius:4px}
#login a{color:inherit}#agrw{margin-top:10px;padding-top:4px;border-top:1px solid #0003;text-align:left;font-size:12px;line-height:1.5;color:#3a2412}#login #agrw label{display:inline-flex;align-items:flex-start;gap:6px;font-size:12px;margin:0;padding:5px 0;cursor:pointer}#agrw input{flex:none;width:16px;height:16px;margin:1px 0 0}#agrw .r{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}#agrw .r a{flex:none;padding:5px 0}#agrw .age{display:flex;flex-wrap:wrap;gap:0 14px;align-items:center}
#logoutBtn{margin-top:6px;min-height:32px;font-size:12px}
#login{overflow-y:auto;place-items:normal;padding:8px 0}#login .box{margin:auto;justify-self:center}#capw{margin-top:4px}#capw .caprow{display:flex;align-items:stretch;gap:8px;margin:4px 0}#capImg{display:block;flex:1 1 auto;min-width:0;width:100%;max-width:360px;height:auto;aspect-ratio:3/1;image-rendering:pixelated;background:#fff;border-radius:6px;border:2px solid #0003}#capNew{flex:0 0 84px;align-self:stretch;height:auto;min-height:0;margin:0;padding:0 6px;font-size:13px;line-height:1.3;white-space:normal}#capIn{letter-spacing:8px;text-align:center;font-size:20px}.capc{position:absolute!important;left:-9999px!important;top:auto;width:1px;height:1px;overflow:hidden;opacity:0}`;
document.head.appendChild(css);
const box = document.createElement('div'); box.id = 'login';
box.innerHTML = `<div class="box pn"><h1>이름 없는<br>Survival RPG</h1>
<div class="tabs"><button class="btn on" type="button" id="tabIn">로그인</button><button class="btn" type="button" id="tabUp">회원가입</button></div>
<form id="lform" autocomplete="on"><label for="lid">아이디 (영어 소문자·숫자 4~16자)</label><input id="lid" class="inp" maxlength="16" autocomplete="username" autocapitalize="off" spellcheck="false">
<label for="lpw">비밀번호 (6자 이상)</label><input id="lpw" class="inp" type="password" maxlength="64" autocomplete="current-password">
<div id="pw2w" class="hidden"><label for="lpw2">비밀번호 한 번 더</label><input id="lpw2" class="inp" type="password" maxlength="64" autocomplete="new-password"></div>
<div id="capw" class="hidden"><label for="capIn">그림 속 숫자 4자리</label><div class="caprow"><img id="capImg" width="360" height="120" alt="움직이는 점으로 숫자 4자리가 나타나는 그림"><button class="btn" type="button" id="capNew">새 그림</button></div><input id="capIn" class="inp" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="0000"><input id="capConfirm" class="capc" tabindex="-1" autocomplete="off" aria-hidden="true"></div>
<div id="agrw" class="hidden"><div class="r"><label><input type="checkbox" id="agTos"><span>[필수] 이용약관 동의</span></label><a href="terms.html#terms" target="_blank" rel="noopener">보기</a></div>
<div class="r"><label><input type="checkbox" id="agPriv"><span>[필수] 개인정보 수집·이용 및 국외 이전 동의</span></label><a href="terms.html#privacy" target="_blank" rel="noopener">보기</a></div>
<div class="age" role="radiogroup" aria-label="나이 확인"><span>[필수] 나이 확인</span><label><input type="radio" name="agAge" value="over"><span>만 14세 이상</span></label><label><input type="radio" name="agAge" value="under"><span>만 14세 미만</span></label></div>
<div id="agGuard" class="r hidden"><label><input type="checkbox" id="agParent"><span>[필수] 법정대리인이 약관 및 개인정보처리방침을 확인하고 가입에 동의하였습니다</span></label><a href="terms.html#guardian" target="_blank" rel="noopener">보기</a></div></div>
<button class="btn go" type="submit" id="lgo">로그인</button></form><div class="msg" id="lmsg"></div>
<div class="note">실명·전화번호·학교 이름은 아이디로 쓰지 마세요.<br>비밀번호를 잊으면 찾을 수 없으니 꼭 기억해 두세요.<br><a href="terms.html#terms" target="_blank" rel="noopener">이용약관</a> · <a href="terms.html#privacy" target="_blank" rel="noopener">개인정보처리방침</a></div></div>`;
document.body.appendChild(box);
const st = document.createElement('div'); st.id = 'netst'; st.className = 'hidden'; document.body.appendChild(st);
const setSt = t => { st.textContent = t; st.classList.toggle('hidden', !t); };
let mode = 'in', errT = 0;
const setMode = m => { mode = m; $('tabIn').classList.toggle('on', m === 'in'); $('tabUp').classList.toggle('on', m === 'up'); $('pw2w').classList.toggle('hidden', m === 'in'); $('agrw').classList.toggle('hidden', m === 'in'); $('lgo').textContent = m === 'in' ? '로그인' : '가입하고 시작'; $('lpw').autocomplete = m === 'in' ? 'current-password' : 'new-password'; $('lmsg').textContent = ''; };
$('tabIn').addEventListener('click', () => setMode('in')); $('tabUp').addEventListener('click', () => setMode('up'));
const agAge = () => { const r = document.querySelector('input[name=agAge]:checked'); return r ? r.value : ''; };
document.querySelectorAll('input[name=agAge]').forEach(r => r.addEventListener('change', () => { const u = agAge() === 'under'; $('agGuard').classList.toggle('hidden', !u); if (!u) $('agParent').checked = false; }));
// 가입 동의 확인: 빠진 항목이 있으면 안내 문구, 없으면 ''
const agreeMiss = () => !$('agTos').checked ? '이용약관에 동의해야 가입할 수 있습니다' : !$('agPriv').checked ? '개인정보 수집·이용 및 국외 이전에 동의해야 가입할 수 있습니다' : !agAge() ? '나이 확인 항목을 선택해 주세요' : agAge() === 'under' && !$('agParent').checked ? '만 14세 미만은 법정대리인의 동의가 필요합니다' : '';
const say = t => { $('lmsg').textContent = t; };
const busy = b => { $('lgo').disabled = b; $('lgo').classList.toggle('off', b); };

const ERR = { 'auth/invalid-credential': '아이디나 비밀번호가 틀렸어요', 'auth/wrong-password': '아이디나 비밀번호가 틀렸어요', 'auth/user-not-found': '없는 아이디예요. 회원가입을 해 주세요', 'auth/invalid-login-credentials': '아이디나 비밀번호가 틀렸어요',
  'auth/email-already-in-use': '이미 있는 아이디예요', 'auth/weak-password': '비밀번호가 너무 쉬워요 (6자 이상)', 'auth/too-many-requests': '너무 많이 시도했어요. 잠시 뒤에 다시 해 주세요', 'auth/network-request-failed': '인터넷 연결을 확인해 주세요', 'slow': '로그인이 너무 오래 걸려요. 새로고침하고 다시 해 주세요',
  'auth/operation-not-allowed': '서버 설정이 아직 안 됐어요 (Firebase 이메일 로그인 켜기 필요)', 'auth/configuration-not-found': '서버 설정이 아직 안 됐어요 (Firebase Authentication 시작 필요)',
  'cap/required': '그림 속 숫자 4자리를 입력해 주세요', 'cap/wrong': '숫자가 틀렸어요. 새 그림으로 다시 해 주세요', 'cap/expired': '시간이 지났어요. 새 그림으로 다시 해 주세요', 'cap/fail': '확인 서버에 문제가 있어요. 잠시 뒤에 다시 해 주세요', 'cap/bad': '아이디나 비밀번호 형식을 확인해 주세요' };
let cap = { token: '', off: false, loading: false }, capT = 0;
async function loadCap() { if (cap.off || cap.loading) return; cap.loading = true; cap.token = ''; clearTimeout(capT); const im = $('capImg'); im.removeAttribute('src'); $('capIn').value = '';
  try { const r = await fetch('/api/captcha', { method: 'POST', credentials: 'same-origin' }); const j = await r.json().catch(() => ({}));
    if (j.off) { cap.off = true; $('capw').classList.add('hidden'); return; }
    if (!r.ok || !j.token) { say(j.err === 'limited' ? '너무 자주 눌렀어요. 잠시 뒤에 새 그림을 눌러 주세요' : '확인 그림을 불러오지 못했어요. 새 그림을 눌러 주세요'); return; }
    cap.token = j.token; im.src = j.image; im.dataset.answer = j.answer == null ? '' : String(j.answer);
    capT = setTimeout(() => { cap.token = ''; if (mode === 'up') { say('시간이 지나서 새 그림으로 바꿨어요'); loadCap(); } }, Math.max(20, (j.expiresIn || 180) - 5) * 1000);
  } catch (e) { say('확인 그림을 불러오지 못했어요. 새 그림을 눌러 주세요'); } finally { cap.loading = false; } }
$('tabUp').addEventListener('click', () => { if (cap.off) return; $('capw').classList.remove('hidden'); if (!cap.token) loadCap(); });
$('tabIn').addEventListener('click', () => $('capw').classList.add('hidden'));
$('capNew').addEventListener('click', () => { say(''); loadCap(); });
$('capIn').addEventListener('input', () => { const v = $('capIn').value.replace(/\D/g, '').slice(0, 4); if (v !== $('capIn').value) $('capIn').value = v; });
async function signUp(id, pw) { if (cap.off) return fbAuth.createUserWithEmailAndPassword(auth, id + ID_DOMAIN, pw);
  const ans = $('capIn').value.trim(); if (!/^\d{4}$/.test(ans)) throw { code: 'cap/required' };
  if (!cap.token) { loadCap(); throw { code: 'cap/expired' }; }
  let r, j = {}; try { r = await fetch('/api/signup', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, pw, token: cap.token, captcha: ans, confirm: $('capConfirm').value }) }); j = await r.json().catch(() => ({})); } catch (e) { throw { code: 'auth/network-request-failed' }; }
  if (j.off) { cap.off = true; $('capw').classList.add('hidden'); return fbAuth.createUserWithEmailAndPassword(auth, id + ID_DOMAIN, pw); }
  if (!r.ok || !j.ok) { const code = j.captcha ? 'cap/' + j.captcha : j.err === 'exists' ? 'auth/email-already-in-use' : j.err === 'limited' ? 'auth/too-many-requests' : j.err === 'bad' ? 'cap/bad' : 'cap/fail'; if (code !== 'cap/required') loadCap(); throw { code }; }
  cap.token = ''; clearTimeout(capT); return signIn(id, pw); }

$('lform').addEventListener('submit', async e => { e.preventDefault(); const id = $('lid').value.trim().toLowerCase(), pw = $('lpw').value;
  if (!/^[a-z0-9_]{4,16}$/.test(id)) { say('아이디는 영어 소문자·숫자·_ 4~16자로 해 주세요'); return; }
  if (pw.length < 6) { say('비밀번호는 6자 이상이에요'); return; }
  if (mode === 'up' && pw !== $('lpw2').value) { say('비밀번호 두 개가 달라요'); return; }
  if (mode === 'up') { const miss = agreeMiss(); if (miss) { say(miss); return; } }
  busy(true); say(mode === 'in' ? '로그인 중…' : '가입 중…');
  try { await initFB(); if (mode === 'in') await signIn(id, pw); else await signUp(id, pw); }
  catch (err) { say(ERR[err && err.code] || ('로그인하지 못했어요 (' + ((err && err.code) || err) + ')')); busy(false); } });

// 로그인 저장소(indexedDB)가 대답하는지 먼저 봐요: 아이폰 사파리는 가끔 영영 대답을 안 해서 「로그인 중…」에서 멈췄어요
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'slow' }), ms))]);
const idbOk = () => new Promise(ok => { const t = setTimeout(() => ok(false), 2500), end = v => { clearTimeout(t); ok(v); };
  try { const q = indexedDB.open('firebaseLocalStorageDb', 1); q.onupgradeneeded = () => { try { q.result.createObjectStore('firebaseLocalStorage', { keyPath: 'fbase_key' }); } catch (e) {} }; q.onsuccess = () => { q.result.close(); end(true); }; q.onerror = () => end(false); } catch (e) { end(false); } });
let fbApp = null, fbP = null;
function useAuth(a) { auth = a; fbAuth.onAuthStateChanged(a, u => { if (auth !== a || !u || gameLoaded || uid === u.uid) return; uid = u.uid; say('서버에 접속 중…'); if (ws) lost(ws); else connect(); }); }
// 저장소가 멈췄으면 없는 것처럼 꺼요 → Firebase 가 기다리지 않고 localStorage 를 써요
const noIdb = () => { try { IDBFactory.prototype.open = () => { throw new DOMException('idb', 'UnknownError'); }; } catch (e) {} };
function initFB() { return fbP || (fbP = (async () => { const ok = idbOk(); fbApp = await within(import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app.js`), 20000); fbAuth = await within(import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-auth.js`), 20000);
  if (!await ok) noIdb(); useAuth(fbAuth.getAuth(fbApp.initializeApp(FIREBASE))); })().catch(e => { fbP = null; throw e; })); }
// 로그인: 오래 걸리면 다른 저장소로 한 번 더 해 봐요
let fbAlt = null;
async function signIn(id, pw) { const go = () => fbAuth.signInWithEmailAndPassword(auth, id + ID_DOMAIN, pw);
  try { await within(go(), 10000); } catch (e) { if (!e || e.code !== 'slow' || fbAlt) throw e; noIdb(); useAuth(fbAlt = fbAuth.getAuth(fbApp.initializeApp(FIREBASE, 'alt'))); await within(go(), 15000); }
  if (uid && !hello) { say('서버에 접속 중…'); if (!ws) connect(); } }
// 개발용: 서버를 DEV=1 로 켰을 때만 ?dev=이름 으로 Firebase 없이 접속 (실서버는 이 토큰을 거부해요)
const DEVID = new URLSearchParams(location.search).get('dev');
if (DEVID) { uid = 'dev:' + DEVID; say('서버에 접속 중… (개발 모드)'); connect(); } else initFB().catch(() => say('로그인 모듈을 불러오지 못했어요. 새로고침 해 주세요'));

// ───── 서버 연결 ─────
function send(o) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; }
function req(o) { if (o.t === 'tr_req' || o.t === 'tr_ans' || o.t === 'tr_offer' || o.t === 'tr_ok') saveNow();
  return new Promise(res => { const r = ++rid; o.rid = r; waits.set(r, res); if (!send(o)) { waits.delete(r); res({ ok: false, m: '서버와 연결이 끊겼어요' }); return; } setTimeout(() => { if (waits.has(r)) { waits.delete(r); res({ ok: false, m: '서버 응답이 늦어요' }); } }, 8000); }); }

// 끊김에 강한 연결: 5초마다 살아 있는지 확인하고, 끊긴 걸 알면 바로 다시 붙어요 (화면을 켜거나 인터넷이 바뀐 순간에도)
const again = ms => { clearTimeout(conT); conT = setTimeout(connect, ms); };
function lost(w) { if (ws !== w) return; ws = null; hello = false; hbAt = 0; w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch (e) {} if (!downAt) downAt = Date.now();
  for (const [, f] of waits) f({ ok: false, m: '서버와 연결이 끊겼어요' }); waits.clear(); okCave = null; if (window.__G && window.__G.tradeEnd) window.__G.tradeEnd({ m: '서버와 연결이 끊겨 거래가 취소됐어요' });
  if (kicked) return; if (!gameLoaded && Date.now() - errT > 6000) say('서버에 연결하지 못했어요. 다시 시도 중… (무료 서버는 깨어나는 데 1분쯤 걸려요)');
  clearTimeout(netT); netT = setTimeout(() => { if (!hello && !kicked) setSt('서버 재연결 중…'); }, 1500); /* 금방 다시 붙으면 안 보여줘요 */
  again(retry ? Math.min(4000, 500 * 2 ** retry) + Math.random() * 400 : 100); retry++; }
async function connect() { clearTimeout(conT); if (kicked || ws || conning) return; conning = true; let tok; try { tok = DEVID ? 'dev:' + DEVID : await within(auth.currentUser.getIdToken(), 12000); } catch (e) { conning = false; setSt('로그인 확인 실패 · 다시 시도 중'); again(2000); return; } conning = false; if (kicked || ws) return;
  let w; try { w = new WebSocket(SERVER); } catch (e) { again(2000); return; } ws = w; lastRx = Date.now();
  const t0 = setTimeout(() => { if (ws === w && !hello) lost(w); }, retry > 1 ? 70000 : 15000); /* 잠든 서버는 깨어나는 데 오래 걸려요 */
  w.onopen = () => { lastRx = Date.now(); w.send(JSON.stringify({ t: 'auth', tok })); };
  w.onmessage = e => { if (ws !== w) return; lastRx = Date.now(); hbAt = 0; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t === 'hb') return; if (m.t === 'hello') { clearTimeout(t0); hello = true; retry = 0; } onMsg(m); };
  w.onclose = () => { clearTimeout(t0); lost(w); }; }
// 살아 있는지 물어보기: ms 안에 아무 답이 없으면 끊긴 걸로 보고 새로 붙어요
function probe(ms) { const w = ws; if (kicked || !uid) return; if (!w) { if (!conning) { retry = 0; again(0); } return; } if (!hello || w.readyState !== 1) return; const t = Date.now(); send({ t: 'hb' }); setTimeout(() => { if (ws === w && lastRx < t && document.visibilityState === 'visible') lost(w); }, ms); }
setInterval(() => { const now = Date.now(), gap = now - tickAt; tickAt = now; if (!ws || !hello) return; if (gap > 3000 && document.visibilityState === 'visible') { hbAt = 0; return; } /* 게임이 잠깐 멈췄던 거면 다시 재요 */ if (document.visibilityState === 'hidden') { if (now - hideAt < 20 * 60000 && now - hidHb > 30000) { hidHb = now; send({ t: 'hb' }); } return; } /* 창을 내려 둬도 20분은 연결을 지켜요 */
  if (hbAt && now - hbAt > 9000) { lost(ws); return; } if (!hbAt && now - lastRx > 4000) { hbAt = now; send({ t: 'hb' }); } }, 1000);
setInterval(() => { if (ws && hello && document.visibilityState === 'visible') send({ t: 'hb' }); }, 25000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { hideAt = Date.now(); hbAt = 0; } else { hbAt = 0; probe(3000); } });
addEventListener('pageshow', e => { if (e.persisted) probe(3000); }); addEventListener('online', () => { if (ws && !hello) lost(ws); retry = 0; probe(3000); });
if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', () => probe(4000)); /* 와이파이 ↔ 데이터 */

function onMsg(m) {
  switch (m.t) {
    case 'hello': if (everHello && tradeRevision !== (m.trRev || 0)) { kicked = true; pendSave = null; clearTimeout(saveT); ws.close(); location.reload(); return; }
      pid = m.pid; tradeRevision = m.trRev || 0; clearTimeout(netT); downAt = 0; setSt(''); window.__ONLINE = m.on || 1; if (window.__onOnline) window.__onOnline(window.__ONLINE); if (!everHello) { everHello = true; boot(m.save || ''); } else resub(); break;
    case 'err': errT = Date.now(); busy(false); say(m.m); setSt(m.m); break; /* 까닭을 읽을 수 있게 잠깐 그대로 둬요 */
    case 'saved': onSaved(m); break;
    case 'savefail': if (m.rid === sentQ) lastSent = null; setSt('⚠ ' + m.m); try { window.__H.banner('저장 실패', m.m); } catch (e) {} break;
    case 'kick': kicked = true; setSt(''); try { const H = window.__H; if (H) H.banner('접속 종료', m.m); } catch (e) {} alert(m.m); break;
    case 're': { const f = waits.get(m.rid); if (f) { waits.delete(m.rid); f(m); } break; }
    case 'peers': ROOM.recv(m); break;
    case 'docs': DBS.recv(m.c, m.ch || []); break;
    case 'st': DBS.store(m.id, m.d); break;
    case 'caveSt': okCave = m.k; if (window.__G) window.__G.caveState(m.k, m.b || []); break;
    case 'caveNo': okCave = null; break;
    case 'ruins': if (window.__G && window.__G.ruins) window.__G.ruins(m.l || {}); else pendRuin = m.l; break;
    case 'ruin': if (window.__G && window.__G.ruin) window.__G.ruin(m.k, m.ms, m.by); break;
    case 'war': if (window.__G && window.__G.war) window.__G.war(m); break;
    case 'warq': { const f = window.__NET && window.__NET._wq && window.__NET._wq[m.id]; if (f) f(!!m.ok); break; }
    case 'world': case 'wb': case 'wbs': case 'wbres': case 'wbend': case 'btyroll': case 'btyend': case 'fire': case 'pop': case 'xgoal': case 'healall': case 'singe': case 'agive': if (window.__W3) window.__W3(m); else (window.__W3Q = window.__W3Q || []).push(m); break;
    case 'lostBs': if (window.__G && window.__G.lostBs) window.__G.lostBs(m.l); else window.__LOSTB_PEND = (window.__LOSTB_PEND || []).concat(Array.isArray(m.l) ? m.l : []); break; /* 게임 불러오기 전에 오면 모아 둬요 */
    case 'lostB': if (window.__G && window.__G.lostB) window.__G.lostB(String(m.k), m.x | 0, m.y | 0); else window.__LOSTB_PEND = (window.__LOSTB_PEND || []).concat([[m.k, m.x, m.y]]); break;
    case 'cnt': window.__ONLINE = m.n; window.__WHO = Array.isArray(m.who) ? m.who : []; if (window.__onOnline) window.__onOnline(m.n, window.__WHO); break;
    case 'chat': if (window.__G && window.__G.chat) window.__G.chat(m); break;
    case 'chatno': if (window.__G && window.__G.chatno) window.__G.chatno(); break;
    case 'warst': if (window.__G && window.__G.warst) window.__G.warst(m); break;
    case 'warend': if (window.__G && window.__G.warend) window.__G.warend(m); break;
    case 'oreB': if (window.__G) window.__G.oreBroken(m.k, m.i, m.loot, m.mine); break;
    case 'admin': { window.__ADMIN = !!m.on; if (window.__onAdmin) window.__onAdmin(!!m.on, m.err); else window.__adminPend = [!!m.on, m.err]; break; }
    case 'fixres': { const H = window.__H; if (!H) break; for (const k in m.res) H.P.res[k] = Math.floor(m.res[k]); if (typeof m.gold === 'number') H.P.gold = Math.floor(m.gold); H.toast(typeof m.gold === 'number' && !Object.keys(m.res).length ? '서버 확인: 출처를 알 수 없는 금화가 정리됐어요' : '서버 확인: 출처를 알 수 없는 광물이 정리됐어요'); H.save(); break; }
    case 'lock': window.__LOCK = { on: !!m.on, msg: m.msg || '' }; { const el = document.getElementById('lockscr'); if (el) { el.classList.toggle('hidden', !m.on); const t = String(m.msg || '').trim() || 'LOCK'; el.textContent = t; el.classList.toggle('long', t.length > 6); } } if (window.__G && window.__G.setLock) window.__G.setLock(m.on, m.msg); break;
    case 'mk_paid': pendPaid.push(m); window.__NET.flushPaid(); break;
    case 'tr_ask': if (window.__G && window.__G.tradeAsk) window.__G.tradeAsk(m); break;
    case 'tr_state': if (window.__G && window.__G.tradeState) window.__G.tradeState(m); break;
    case 'tr_done': tradeRevision = m.rev || 0; if (window.__G && window.__G.tradeDone) window.__G.tradeDone(m); break;
    case 'tr_end': if (window.__G && window.__G.tradeEnd) window.__G.tradeEnd(m); break;
    case 'tr_msg': if (window.__G && window.__G.tradeMsg) window.__G.tradeMsg(m); break;
    case 'pbfix': { const H = window.__H; if (!H) break; const pb = H.parsePB(m.d); H.P.builds = pb.list.map(b => { b.mine = true; return b; }); H.rebuildSets(); H.setHome(); H.toast(m.m || '건물을 지을 수 없어요'); H.save(); break; }
  } }

// ───── 저장 동기화 (localStorage 저장을 가로채서 서버로) ─────
let pendSave = null, saveT = 0, memSave = null, lastSent = null, saveQ = 0, sentQ = 0, migrating = false, saveOkAt = 0;
const rawGet = Storage.prototype.getItem;
Storage.prototype.getItem = function (k) { if (this === localStorage && k === SAVE && gameLoaded) return memSave; return rawGet.call(this, k); };
Storage.prototype.setItem = function (k, v) { if (this === localStorage && k === SAVE && gameLoaded) { memSave = v; pendSave = v; if (!saveT) saveT = setTimeout(flushSave, 2000); return; } rawSet.call(this, k, v); };
function flushSave() { clearTimeout(saveT); saveT = 0; if (!pendSave) return; const q = ++saveQ; if (send({ t: 'save', s: pendSave, n: tradeRevision, rid: q })) { sentQ = q; lastSent = pendSave; pendSave = null; } }
function onSaved(m) { if (m.rid !== sentQ) return; lastSent = null; saveOkAt = Date.now(); if (migrating && !m.stale) { migrating = false; localStorage.removeItem(SAVE); localStorage.removeItem('hwanjang2d_v1'); } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
function saveNow() { try { window.__H.save(); } catch (e) {} flushSave(); }
addEventListener('pagehide', flushSave); addEventListener('beforeunload', e => { flushSave(); if (!kicked && (pendSave || lastSent)) { e.preventDefault(); e.returnValue = '아직 서버에 저장 중이에요'; } });

function boot(save) {
  // 계정마다 따로: 서버 기록이 있으면 그걸로, 없으면 이 컴퓨터의 예전 기록을 (처음 한 번만) 가져와요
  // 게임 기록은 서버(Firebase)가 기준이에요. 서버에 없고 이 브라우저에만 예전 기록이 있으면 딱 한 번 서버로 옮겨요
  const local = rawGet.call(localStorage, SAVE), own = rawGet.call(localStorage, OWNER);
  if (save) { memSave = save; localStorage.removeItem(SAVE); localStorage.removeItem('hwanjang2d_v1'); }
  else if (local && (!own || own === uid)) { memSave = local; migrating = true; }
  else { memSave = null; localStorage.removeItem(SAVE); if (own && own !== uid) localStorage.removeItem('hwanjang2d_v1'); }
  rawSet.call(localStorage, OWNER, uid); rawSet.call(localStorage, 'hwanjang2d_id', pid);
  box.remove(); gameLoaded = true;
  const s = document.createElement('script'); s.src = 'game.js?v=' + Date.now().toString(36).slice(0, 5); document.body.appendChild(s);
  const iv = setInterval(() => { if (!window.__ready) return; clearInterval(iv); const nk = $('nick'), has = !!localStorage.getItem(SAVE);
    if (has) { nk.readOnly = true; nk.title = '닉네임은 계정에 묶여 있어요'; }
    const b = document.createElement('button'); b.type = 'button'; b.id = 'logoutBtn'; b.className = 'btn'; b.textContent = '로그아웃';
    b.addEventListener('click', async () => { flushSave(); try { await fbAuth.signOut(auth); } catch (e) {} kicked = true; if (ws) ws.close(); location.reload(); });
    $('rulesBtn').after(b); }, 200); }

function resub() { ROOM.stale(); DBS.stale_(); ROOM.resub(); DBS.resub(); if (curCave) send({ t: 'cave', k: curCave, pub: curPub }); if (!pendSave && lastSent) pendSave = lastSent; if (pendSave) flushSave(); }

// ───── 실시간 방 (game.js 의 room) ─────
const ROOM = { cb: null, known: new Set(),
  onPeers(cb, err) { this.cb = cb; send({ t: 'sub', c: 'room' }); return () => { this.cb = null; }; },
  presence(p) { if (!ws || ws.bufferedAmount < 24000) send({ t: 'pres', p }); /* 전파가 막히면 위치를 쌓아 두지 않아요 */ return Promise.resolve(); },
  recv(m) { if (!this.cb) return; const peers = (m.add || []).filter(a => a && a.presence).map(a => { this.known.add(a.peer); if (this.old) this.old.delete(a.peer); return { peer: a.peer, presence: a.presence, sameTab: false }; });
    const left = (m.left || []).map(p => { this.known.delete(p); return { peer: p }; }); this.cb({ peers, left }); },
  /* 다시 붙으면: 그사이 나간 사람만 지워요 (모두 사라졌다 나타나지 않게) */
  stale() { this.old = new Set(this.known); setTimeout(() => { const L = [...(this.old || [])]; this.old = null; for (const p of L) this.known.delete(p); if (this.cb && L.length) this.cb({ peers: [], left: L.map(p => ({ peer: p })) }); }, 2500); },
  resub() { if (this.cb) send({ t: 'sub', c: 'room' }); } };

// ───── DB (game.js 의 DB.collection / DB.doc) ─────
const snap = (ch) => ({ metadata: { fromCache: false }, docChanges: () => ch.map(c => ({ type: c.type, doc: { id: c.id, exists: c.type !== 'removed', data: () => c.d || {} } })) });
const DBS = { cols: {}, ids: {}, stores: {},
  recv(c, ch) { const ids = this.ids[c] || (this.ids[c] = new Set()); for (const x of ch) { if (this.old && this.old[c]) this.old[c].delete(x.id); if (x.type === 'removed') ids.delete(x.id); else ids.add(x.id); } const L = this.cols[c]; if (L) L(snap(ch)); },
  store(id, d) { const L = this.stores[id]; if (L) L({ exists: true, data: () => d || {} }); },
  stale_() { const O = this.old = {}; for (const c in this.ids) O[c] = new Set(this.ids[c]); setTimeout(() => { if (this.old !== O) return; this.old = null; for (const c in O) { const L = [...O[c]]; for (const id of L) this.ids[c].delete(id); if (L.length && this.cols[c]) this.cols[c](snap(L.map(id => ({ id, type: 'removed' })))); } }, 4000); },
  resub() { for (const c in this.cols) send({ t: 'sub', c }); for (const id in this.stores) send({ t: 'st_sub', id }); } };
const DB = {
  collection(c) { return { onSnapshot(cb) { DBS.cols[c] = cb; send({ t: 'sub', c }); return () => { delete DBS.cols[c]; }; } }; },
  doc(path) { const [c, id] = path.split('/'); return {
    async set(d) {
      if (c === 'ptribes') { send({ t: 'tribe', id, d }); return; }
      if (c === 'pb') { send({ t: 'pb', d }); return; }
      if (c === 'pstore') { saveNow(); const r = await req({ t: 'st_set', id, d }); if (!r.ok) { if (r.m && window.__H) window.__H.toast(r.m); if (r.d) DBS.store(id, r.d); throw new Error(r.m || 'rejected'); } return; }
      if (c === 'drops') { saveNow(); const r = await req({ t: 'drop', id, d }); if (!r.ok) { const H = window.__H; if (H) { H.GD.delete(id); if (d.k === 'pack' && d.c) { for (const k in d.c) H.bagAdd(k, d.c[k]); H.P.pack = null; } else H.bagAdd(d.k, d.n, d.t); H.toast(r.m || '버리지 못했어요'); H.save(); } throw new Error('rejected'); } return; } },
    async get() {
      if (c === 'pstore') { const r = await req({ t: 'st_get', id }); if (!r.ok) throw new Error(r.m || 'fail'); return { exists: true, data: () => r.d || {} }; }
      if (c === 'drops') { const r = await req({ t: 'pick', id }); if (r.ok) setTimeout(flushSave, 300); else if (r.keep) throw Object.assign(new Error(r.m), { keep: r.m }); return { exists: !!r.ok, data: () => ({}) }; }
      return { exists: false, data: () => ({}) }; },
    async delete() {},
    onSnapshot(cb) { if (c !== 'pstore') return () => {}; DBS.stores[id] = cb; send({ t: 'st_sub', id }); return () => { if (DBS.stores[id] === cb) { delete DBS.stores[id]; send({ t: 'st_sub', id: '' }); } }; } }; } };

window.claude = { use: async k => k === 'db' ? DB : k === 'room' ? ROOM : null };

// ───── 무한 갱도 (서버가 광맥을 관리) ─────
let okCave = null, curCave = '', curPub = 0;
let pendRuin = null;
window.__NET = {
  on: () => !!(ws && ws.readyState === 1 && okCave && window.__H && (window.__H.getINTR() || {}).skey === okCave),
  cave(k, pub) { okCave = null; curCave = k; curPub = pub; send({ t: 'cave', k, pub }); },
  ore(k, i, pw) { send({ t: 'ore', k, i, pw }); },
  raze(tb, k, x, y) { send({ t: 'raze', id: tb, k, i: x, n: y }); },
  war(tb) { send({ t: 'war', id: tb }); },
  warq(tb) { return new Promise(res => { const q = this._wq = this._wq || {}; const to = setTimeout(() => { delete q[tb]; res(true); }, 4000); q[tb] = ok => { clearTimeout(to); delete q[tb]; res(ok); }; send({ t: 'warq', id: tb }); }); }, // 상대 부족원이 접속 중인지 서버에 물어요 (답이 없으면 통과, 서버가 한 번 더 막아요)
  chat(s) { send({ t: 'chat', s }); },
  wbhit(d) { send({ t: 'wbhit', n: d }); },
  raw(o) { send(o); }, saveNow,
  wardie(killer) { send({ t: 'wardie', id: killer }); },
  takeRuins() { const l = pendRuin; pendRuin = null; return l; },
  req(o) { if (o.t === 'mk_sell' || o.t === 'mk_list' || o.t === 'mk_buy' || o.t === 'mk_tsell' || o.t === 'mk_tbuy' || o.t === 'tr_offer' || o.t === 'tr_ok') saveNow(); return req(o); },
  flushSave,
  flushPaid() { const H = window.__H; if (!H || !H.isStarted()) { if (pendPaid.length) setTimeout(() => window.__NET.flushPaid(), 2000); return; } while (pendPaid.length) H.mkPaid(pendPaid.shift()); } };
})();
