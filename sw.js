// 离线缓存。修改 CSS/JS 后，把 VERSION 和 index.html 里的 ?v= 一起加 1
var VERSION = 1;
var CACHE = 'xiaoxiuxiu-v' + VERSION;
var ASSETS = [
    './',
    './index.html',
    './assets/style.css?v=' + VERSION,
    './assets/app.js?v=' + VERSION,
    './assets/bg.jpg',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/favicon.png'
];

self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
    e.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
        }).then(function () { return self.clients.claim(); })
    );
});

self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    var url = new URL(req.url);
    if (url.origin !== self.location.origin) return;   // 天气接口等外部请求不缓存

    // 页面：优先联网拿最新的，没网时用缓存（忽略 ?m= 这类参数）
    if (req.mode === 'navigate') {
        e.respondWith(
            fetch(req).then(function (res) {
                if (res.ok && url.pathname === new URL('./', self.location).pathname) {
                    var copy = res.clone();
                    caches.open(CACHE).then(function (c) { c.put('./', copy); });
                }
                return res;
            }).catch(function () {
                return caches.match('./');
            })
        );
        return;
    }

    // 图片、样式、脚本：先用缓存，同时在后台更新
    e.respondWith(
        caches.match(req).then(function (hit) {
            var net = fetch(req).then(function (res) {
                if (res.ok) {
                    var copy = res.clone();
                    caches.open(CACHE).then(function (c) { c.put(req, copy); });
                }
                return res;
            }).catch(function () { return hit; });
            return hit || net;
        })
    );
});
