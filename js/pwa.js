// 오프라인 캐시(sw.js) 등록 — 담당: Claude
// index.html에서 <script type="module" src="js/pwa.js"></script>로 불러온다.
// 미리보기(로컬 파일, 지원하지 않는 브라우저)에서는 조용히 건너뛴다.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
