const C='tilawat-v9';
const F=['./','index.html','app.js','book.css','app_over.css','data/lessons.js','data/voice.js','data/names.js','data/songs.js','fonts/AmiriQuran-Regular.ttf','fonts/Nunito.ttf','fonts/Lora-Variable.ttf','fonts/Lora-Italic-Variable.ttf','img/mk1.jpg','img/mk2.jpg','img/mk3.jpg','img/mk4.jpg','img/mk5.jpg','img/mk6.jpg','icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)))});
