/* 오프라인 저장: 게임 파일은 인터넷을 먼저 보고(새 판 반영), 안 되면 저장본으로. 글꼴과 배경음은 저장본을 먼저 */
const CACHE = '%CACHE%',
  BGM = '%BGM%',
  CORE = %CORE%;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
/* 같은 주소에 다른 게임이 있을 수 있으니 이 게임의 옛 저장본만 지운다 */
const mine = k => k.startsWith(CACHE.replace(/[^-]*$/, ''));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => mine(k) && k !== CACHE && k !== BGM).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keepFirst = (name, r) => caches.open(name).then(c => c.match(r).then(hit => hit || fetch(r).then(res => (res.ok || res.type === 'opaque' ? c.put(r, res.clone()) : 0, res))));
self.addEventListener('fetch', e => {
  const r = e.request,
    u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(keepFirst(CACHE, r));
  if (u.origin !== location.origin || u.pathname.endsWith('/version.json')) return; // 판 번호는 늘 새로 물어본다
  if (u.pathname.endsWith('.mp3')) return e.respondWith(keepFirst(BGM, r).catch(() => new Response('', {status: 404})));
  e.respondWith(
    fetch(r)
      .then(res => {
        if (res.ok) {
          const cp = res.clone();
          caches.open(CACHE).then(c => c.put(r, cp));
        }
        return res;
      })
      .catch(() => caches.match(r).then(hit => hit || caches.match('./index.html')))
  );
});
