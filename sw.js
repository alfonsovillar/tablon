// Avisos del tablón. El aviso llega vacío: aquí se pide a la hoja qué ha pasado y se enseña.
// La dirección de la hoja y la clave las deja la app en IndexedDB; aquí no hay ninguna.
var NOMBRE='Villa Jaleito';
self.addEventListener('install',function(){ self.skipWaiting(); });
self.addEventListener('activate',function(e){ e.waitUntil(self.clients.claim()); });

function base(){ return new Promise(function(ok,mal){ var r=indexedDB.open('tablon',1);
  r.onupgradeneeded=function(){ r.result.createObjectStore('cfg'); }; r.onsuccess=function(){ ok(r.result); }; r.onerror=function(){ mal(r.error); }; }); }
function lee(k){ return base().then(function(d){ return new Promise(function(ok){ var q=d.transaction('cfg').objectStore('cfg').get(k); q.onsuccess=function(){ ok(q.result); }; q.onerror=function(){ ok(undefined); }; }); }); }
function pon(k,v){ return base().then(function(d){ return new Promise(function(ok){ var t=d.transaction('cfg','readwrite'); t.objectStore('cfg').put(v,k); t.oncomplete=ok; t.onerror=ok; }); }); }
function muestra(x){ return self.registration.showNotification(x.t,{body:x.b,tag:'tablon'+x.n,icon:'icono.png'}); }

// El iPhone exige enseñar algo con cada aviso: si no hay nada nuevo (dos avisos seguidos), se repite el último; si falla la red, uno genérico.
self.addEventListener('push',function(e){ e.waitUntil(Promise.all([lee('api'),lee('clave'),lee('visto'),self.registration.pushManager.getSubscription()]).then(function(v){
  var visto=v[2]||0, yo=v[3]?v[3].endpoint.slice(-24):'';
  if(!v[0]||!v[1]) throw new Error('sin enlace');
  return fetch(v[0],{method:'POST',body:JSON.stringify({m:v[1],avisos:visto})}).then(function(r){ return r.json(); }).then(function(r){
    if(!r.ok) throw new Error(r.error);
    var todos=(r.avisos||[]).filter(function(x){ return x.solo?x.solo===yo:x.x!==yo||!yo; }), nuevos=todos.filter(function(x){ return x.n>visto; });
    var ultimo=(r.avisos||[]).reduce(function(m,x){ return Math.max(m,x.n); },visto);
    return pon('visto',ultimo).then(function(){
      if(nuevos.length) return Promise.all(nuevos.slice(-3).map(muestra));
      if(todos.length) return muestra(todos[todos.length-1]);
      return self.registration.showNotification(NOMBRE,{body:'Hay cambios en el tablón.',tag:'tablon',icon:'icono.png'}); }); });
}).catch(function(){ return self.registration.showNotification(NOMBRE,{body:'Hay cambios en el tablón.',tag:'tablon',icon:'icono.png'}); })); });

self.addEventListener('notificationclick',function(e){ e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window'}).then(function(l){ return l.length?l[0].focus():self.clients.openWindow('./'); })); });
