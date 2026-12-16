const version = 'rei-das-bolota-offline-v41';
const files = [
 './','index.html','game.js?v=41','manifest.webmanifest','icons/180.png','icons/192.png','icons/512.png',
 ...['protagonista','fregues','freguesa','ajudante-colheita','ajudante-especial','vo-colete-verde','vo-transporte','vo-jaqueta-azul','vo-balcao','cirda','irmas-metralha','vendedor-burguer','freguesa-roupa-verde','vo-verde-suco','vo-azul-suco'].map(name=>'assets/'+name+'.png'+(name==='cirda'?'?v=35':''))
];
self.addEventListener('install', event => {
 event.waitUntil(caches.open(version).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
 event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k=>k.startsWith('rei-das-bolota-offline-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event => {
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
 if(event.request.mode==='navigate'){
  event.respondWith(fetch(event.request).catch(()=>caches.match('index.html')));
  return;
 }
 event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});









































