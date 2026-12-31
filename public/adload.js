// 광고(Ad47)는 PC 화면에서만 불러와요. 폰·태블릿에서는 광고 칸이 시작 버튼과 조이스틱을 덮어서 뺐어요.
// 폰에서도 다시 보이게 하려면 아래 if 줄을 지우면 돼요.
(function () {
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))) return;
  var s = document.createElement('script'); s.src = 'https://ad47.onrender.com/ad.js'; s.charset = 'utf-8'; document.body.appendChild(s);
})();
