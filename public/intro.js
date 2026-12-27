// 인트로 로고 안전장치: 애니메이션이 어떤 이유로든 안 돌거나 멈춰도 3.4초 뒤엔 반드시 치움
(function () {
  var el = document.getElementById('intro-logo');
  if (!el) return;
  var done = false;
  function gone() { if (done) return; done = true; if (el.parentNode) el.parentNode.removeChild(el); }
  el.addEventListener('animationend', function (e) { if (e.target === el) gone(); });
  setTimeout(gone, 3400);
})();
// 언어 바꾸기 버튼 (로그인·처음 화면에서만 보여요)
(function () {
  var en = document.documentElement.lang === 'en';
  var a = document.createElement('a');
  a.id = 'langsw'; a.href = '/?lang=' + (en ? 'ko' : 'en'); a.textContent = en ? '한국어' : 'English';
  a.setAttribute('style', 'position:fixed;top:10px;right:10px;z-index:200;display:none;padding:6px 12px;font:13px Galmuri11,sans-serif;color:#ffe9b0;background:rgba(40,24,12,.85);border:2px solid #c8963e;border-radius:6px;text-decoration:none');
  function add() { document.body.appendChild(a); }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
  function vis(id) { var e = document.getElementById(id); return !!(e && e.getClientRects().length && !e.classList.contains('hidden')); }
  setInterval(function () { a.style.display = (vis('login') || vis('title')) ? 'block' : 'none'; }, 400);
})();
