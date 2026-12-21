/* دلتا: عامل الخدمة */
var CACHE = 'delta-v1';
var ASSETS = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(ASSETS); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate'){
    e.respondWith(fetch(req).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put('./index.html', copy); });
      return res;
    }).catch(function(){ return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function(hit){
    if (hit) return hit;
    return fetch(req).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(req, copy); });
      return res;
    });
  }));
});

/* ضغطة على الإشعار: حل التطبيق ودخل للمكالمة */
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var action = e.action;
  if (action === 'later') return;
  var target = './?wake=1';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
    for (var i=0;i<list.length;i++){
      var c = list[i];
      if (c.url.indexOf(location.origin) === 0 && 'focus' in c){
        c.postMessage({ type: 'wake' });
        return c.focus();
      }
    }
    if (clients.openWindow) return clients.openWindow(target);
  }));
});

/* الوصلة الخلفية للدفع: ما كايناش دابا. هادي بلاصتها ملي يتزاد سيرفر. */
self.addEventListener('push', function(e){
  var data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err){}
  e.waitUntil(self.registration.showNotification(data.title || 'دلتا كتعيّط عليك', {
    body: data.body || 'دوز باش ترد.',
    tag: 'delta-wake', renotify: true, requireInteraction: true,
    icon: 'icons/icon-192.png', badge: 'icons/icon-192.png',
    vibrate: [0,700,500,700,500,900], data: { url: './?wake=1' },
    actions: [{ action: 'answer', title: 'رد' }]
  }));
});

self.addEventListener('message', function(e){
  if (e.data && e.data.type === 'skip-waiting') self.skipWaiting();
});
