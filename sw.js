/* دلتا: عامل الخدمة */
var CACHE = 'delta-v2';
var ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
var FONT_CACHE = 'delta-fonts-v1';

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(ASSETS); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE && k !== FONT_CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  /* الخطوط: كيتخزنو أول مرة، ومن بعد كيخدمو بلا شبكة (مكالمة 7 صباح) */
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'){
    e.respondWith(caches.open(FONT_CACHE).then(function(c){
      return c.match(req).then(function(hit){
        if (hit) return hit;
        return fetch(req).then(function(res){
          if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
          return res;
        }).catch(function(){ return hit; });
      });
    }));
    return;
  }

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
  if (e.action === 'later') return;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
    for (var i=0;i<list.length;i++){
      var c = list[i];
      if (c.url.indexOf(location.origin) === 0 && 'focus' in c){ c.postMessage({ type:'wake' }); return c.focus(); }
    }
    if (clients.openWindow) return clients.openWindow('./?wake=1');
  }));
});

/* الوصلة الخلفية للدفع: بلاصتها هنا ملي يتزاد سيرفر */
self.addEventListener('push', function(e){
  var data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err){}
  e.waitUntil(self.registration.showNotification(data.title || 'دلتا كتعيّط عليك', {
    body: data.body || 'دوز باش ترد.',
    tag: 'delta-wake', renotify: true, requireInteraction: true,
    icon: 'icon-192.png', badge: 'icon-192.png',
    vibrate: [0,700,500,700,500,900], data: { url: './?wake=1' },
    actions: [{ action: 'answer', title: 'رد' }]
  }));
});

self.addEventListener('message', function(e){
  if (e.data && e.data.type === 'skip-waiting') self.skipWaiting();
});
