// Service worker: chỉ lưu giao diện (HTML, JS, CSS, phông, ảnh mẫu) để mở nhanh và báo rõ khi mất mạng.
// KHÔNG BAO GIỜ lưu /api/*: kết quả kiểm tra, phiên đăng nhập và nội dung người dùng luôn lấy trực tiếp từ máy chủ.
const VERSION = 'v4';
const CACHE = `kiem-tra-${VERSION}`;
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
const OFFLINE = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#C71575"><title>Không có kết nối mạng</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif;background:#fff6fa;color:#241921}main{max-width:340px;padding:24px;text-align:center}h1{font-size:20px}button{margin-top:16px;padding:12px 20px;border:0;border-radius:999px;background:#C71575;color:#fff;font:inherit;font-weight:600}</style></head>
<body><main><h1>Cần kết nối mạng để kiểm tra</h1><p>Việc đối chiếu người nhận và phân tích nội dung chạy trên máy chủ. Hãy bật Wi-Fi hoặc dữ liệu di động rồi thử lại.</p><button onclick="location.reload()">Thử lại</button></main></body></html>`;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

// Xóa bộ nhớ đệm của phiên bản cũ để người dùng không bị kẹt ở giao diện cũ.
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('kiem-tra-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  // Trang HTML: luôn thử mạng trước để nhận bản mới; mất mạng thì dùng bản đã lưu, không có thì trang thông báo.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req)
      .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('/', copy)); } return res; })
      .catch(async () => (await caches.match('/')) || new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
    return;
  }

  // File có mã băm trong tên (/assets/*), icon, ảnh mẫu: lấy từ bộ nhớ đệm nếu có, nếu không tải rồi lưu lại.
  if (/^\/(assets|icons|mau)\//.test(url.pathname) || url.pathname === '/manifest.webmanifest') {
    event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
