// Tablón de casa. Aquí no hay datos: la dirección de la hoja y la clave van en el enlace, detrás de #, y esa parte no se envía a GitHub.
// Los textos de las tareas se pintan siempre con textContent, nunca como HTML.
var VERSION='1.4'; // súbela en cada cambio, y también en index.html (app.js?v=...), para que el iPhone no use la vieja
var LOCAL=location.hostname==='127.0.0.1', API='', CLAVE='';
function entra(t){ var x=/#([A-Za-z0-9_-]{20,200})[.]([0-9a-f]{64})$/.exec(t.trim()); if(!x) return false;
  API=LOCAL?'/exec':'https://script.google.com/macros/s/'+x[1]+'/exec'; CLAVE=x[2]; return true; }
function guarda(k,v){ try{ localStorage.setItem(k,v); }catch(_){} }
function saca(k){ try{ return localStorage.getItem(k)||''; }catch(_){ return ''; } }

function $(i){ return document.getElementById(i); }
function nuevo(e,clase,texto){ var d=document.createElement(e); if(clase) d.className=clase; if(texto!=null) d.textContent=texto; return d; }

// Todo va a la hoja de uno en uno y en orden. Si algo falla, se deshace lo que quedaba por mandar.
var cola=[], ocupado=false, releer=false, datos=null;
function pide(p,bien,mal){ cola.push({p:p,bien:bien,mal:mal}); sigue(); }
function sigue(){
  if(ocupado) return;
  if(!cola.length){ if(releer){ releer=false; lee(); } return; }
  ocupado=true; var m=cola.shift(), fin=false;
  function acaba(r,er){ if(fin) return; fin=true; clearTimeout(reloj); ocupado=false;
    if(r&&r.ok) m.bien(r);
    else { var t=er||r&&r.error||''; [m].concat(cola.splice(0)).forEach(function(x){ x.mal(t); }); }
    sigue(); }
  var reloj=setTimeout(function(){ acaba(null,'La hoja no responde. Mira la conexión e inténtalo otra vez.'); },30000);
  fetch(API,{method:'POST',body:JSON.stringify(Object.assign({m:CLAVE,av:saca('av')},m.p))}).then(function(x){ return x.json(); })
    .then(function(r){ acaba(r); },function(){ acaba(null,'No hay conexión con la hoja. Inténtalo otra vez.'); });
}
function lee(){ $('otra').disabled=true;
  pide({},function(r){ $('otra').disabled=false; pon(r); },function(t){ $('otra').disabled=false; if(!datos) $('listas').textContent=''; $('fallo').textContent=t||'No se pudo leer el tablón.'; $('fallo').hidden=false; }); }
// Si queda algo por mandar, lo leído ya es viejo: se vuelve a leer al acabar.
function pon(r){ if(cola.length){ releer=true; return; } datos=r; $('fallo').hidden=true; pinta(); guarda('tablon',JSON.stringify({dia:new Date().toDateString(),clave:CLAVE,datos:r})); }

var quita;
function avisa(t){ $('aviso').textContent=t; $('aviso').hidden=false; clearTimeout(quita); quita=setTimeout(function(){ $('aviso').hidden=true; },5000); }

// El icono sale de la primera palabra que coincida. Para añadir: emoji y comienzos de palabra, sin acentos. Con punto al final, la palabra exacta.
var ICONOS=[['🐶','perro pienso veterinari pasea'],['🐱','gato arena'],['🏊','piscina cloro depuradora ph.'],['🌿','rega riego planta jardin podar olivo cesped seto'],['🗑️','basura recicla contenedor'],
  ['💊','pastilla medic farmacia receta'],['🩺','doctor cita dentista analitica'],['🚗','coche itv gasolina taller'],['🧺','lavadora ropa colada plancha tender sabanas'],['🧹','limpi barr aspira frega polvo'],['🍽️','cena comida cocina lavavajillas'],
  ['🎁','regalo cumple navidad reyes'],['💶','pagar factura banco recibo impuesto seguro'],['📞','llama telefon'],['📦','paquete amazon correos devolver envio'],['🎒','cole. colegio mochila deberes'],['🔧','arregla repara cambiar bombilla grifo filtro caldera'],['🐾','mascota'],['🛒','compra super. pan. leche mercadona']];
function icono(t){ var x=' '+llano(t).replace(/,/g,' ')+' ', i=ICONOS.filter(function(p){ return p[1].split(' ').some(function(k){ return x.indexOf(' '+k.replace('.',' '))>=0; }); })[0]; return i?i[0]:'📌'; }
function fila(x,hecha,fija){
  var d=nuevo(fija?'div':'label','fila'+(hecha?' hecha':'')), t=nuevo('div');
  if(!fija){ var c=nuevo('input'); c.type='checkbox'; c.checked=hecha; c.onchange=function(){ marca(x,c,d); }; d.appendChild(c); }
  t.appendChild(nuevo('b','',x.t)); t.appendChild(nuevo('small','',x.q)); d.appendChild(t);
  if(x.w!=null||x.c!=null){ var l=nuevo('button','lapiz','✎'); l.type='button'; l.setAttribute('aria-label','Editar «'+x.t+'»'); l.onclick=function(ev){ ev.preventDefault(); ev.stopPropagation(); edita(x,hecha); }; d.appendChild(l); }
  var i=nuevo('span','icono',icono(x.t)); i.setAttribute('aria-hidden','true'); d.appendChild(i); return d; }
// Lo marcado se queda en su sitio hasta la siguiente lectura, para que la lista no salte bajo el dedo.
function marca(x,c,d){ var si=c.checked; d.classList.toggle('hecha',si);
  pide({id:x.id,t:x.t,hecha:si?'1':'0'},function(){},function(t){ c.checked=!si; d.classList.toggle('hecha',!si); releer=true; avisa('No se guardó «'+x.t+'». '+(t||'Ya no está en la hoja.')); }); }

function grupo(padre,titulo,l,hecha,fija){ if(!l.length) return; if(titulo) padre.appendChild(nuevo('h2','',titulo));
  var c=nuevo('div','caja'); l.forEach(function(x){ c.appendChild(fila(x,hecha,fija)); }); padre.appendChild(c); }
function pinta(){ var z=$('listas'), abierto=z.querySelector('details'); abierto=abierto&&abierto.open; z.textContent='';
  grupo(z,'Hoy',datos.lista.filter(function(x){ return x.hoy; }));
  grupo(z,'Pendiente',datos.lista.filter(function(x){ return !x.hoy; }));
  if(!datos.lista.length){ var n=nuevo('div','caja nada','Nada pendiente.'); n.style.marginTop='20px'; z.appendChild(n); }
  grupo(z,'Otros días',datos.luego,false,true);
  if(datos.hechas.length){ var d=nuevo('details'); d.open=abierto; d.appendChild(nuevo('summary','','Hechas ('+datos.hechas.length+')')); grupo(d,'',datos.hechas,true); z.appendChild(d); }
  version(); }
function version(){ $('version').textContent='Versión '+VERSION+(datos&&datos.version?' · hoja '+datos.version:''); estadoAvisos(); }

// Avisos. En el iPhone solo funcionan con el Tablón añadido a la pantalla de inicio (iOS 16.4 o posterior) y abierto desde ese icono.
// av: el final de la dirección de avisos de este móvil; va con cada envío para que la hoja no le avise de lo que hace él mismo.
var IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var INSTALADA=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
var PUEDE='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function(){});
function base(){ return new Promise(function(ok,mal){ var r=indexedDB.open('tablon',1);
  r.onupgradeneeded=function(){ r.result.createObjectStore('cfg'); }; r.onsuccess=function(){ ok(r.result); }; r.onerror=function(){ mal(r.error); }; }); }
function ponBase(k,v){ return base().then(function(d){ d.transaction('cfg','readwrite').objectStore('cfg').put(v,k); }).catch(function(){}); }
function suscripcion(){ return navigator.serviceWorker.ready.then(function(r){ return r.pushManager.getSubscription(); }); }
// La franja de arriba sale solo si este móvil aún no ha decidido (ni permiso ni «No permitir») y nadie la ha cerrado con ✕.
function estadoAvisos(){ var b=$('avisos'), n=$('avisosnota'), f=$('franja');
  n.className='nota centro'; f.hidden=true;
  if(!PUEDE||IOS&&!INSTALADA){ b.hidden=true; n.textContent=IOS?'Para recibir avisos: Compartir › Añadir a pantalla de inicio, y abre el Tablón desde ese icono.':''; return; }
  // Rechazados o apagados: el iPhone no deja volver a preguntar desde la app; solo se activan en Ajustes.
  if(Notification.permission==='denied'){ b.hidden=true; n.textContent=IOS?'Avisos desactivados. Para activarlos: Ajustes › Notificaciones › Tablón › Permitir notificaciones, y vuelve aquí.':'Avisos desactivados en los ajustes de este navegador.'; return; }
  suscripcion().then(function(s){ guarda('av',s?s.endpoint.slice(-24):''); b.dataset.on=s?'1':'';
    b.textContent=s?'Quitar los avisos de este móvil':'🔔 Activar avisos'; b.className=s?'avisos quitar':'avisos'; b.hidden=false;
    n.textContent=s?'🔔 Avisos activados':''; n.className=s?'nota centro on':'nota centro';
    f.hidden=!!s||Notification.permission!=='default'||saca('sinfranja')==='1';
    renueva(s); }); }
// Una vez al día, el móvil se vuelve a apuntar en la hoja sin aviso de prueba: si Apple lo dio de baja (p. ej. al apagar y encender los avisos en Ajustes), vuelve a recibirlos.
function renueva(s){ var d=new Date().toDateString(); if(!s||Notification.permission!=='granted'||!CLAVE||saca('renovado')===d+s.endpoint.slice(-24)) return;
  pide({renueva:s.endpoint},function(r){ if(r&&r.ok) guarda('renovado',d+s.endpoint.slice(-24)); },function(){}); }
// Al volver de Ajustes, mirar de nuevo.
document.addEventListener('visibilitychange',function(){ if(!document.hidden&&datos) estadoAvisos(); });
$('franjasi').onclick=function(){ $('franja').hidden=true; $('avisos').onclick(); };
$('franjano').onclick=function(){ guarda('sinfranja','1'); $('franja').hidden=true; };
function bytes(t){ var s=atob(t.replace(/-/g,'+').replace(/_/g,'/')), b=new Uint8Array(s.length); for(var i=0;i<s.length;i++) b[i]=s.charCodeAt(i); return b; }
function manda(p){ return new Promise(function(ok,mal){ pide(p,function(r){ pon(r); ok(r); },function(t){ mal(new Error(t||'No hay conexión con la hoja.')); }); }); }
$('avisos').onclick=function(){ var b=$('avisos'); function fin(){ b.disabled=false; estadoAvisos(); } b.disabled=true;
  if(b.dataset.on){ suscripcion().then(function(s){ if(!s) return; var e=s.endpoint; return s.unsubscribe().then(function(){ guarda('av',''); return manda({baja:e}); }); })
    .then(function(){ avisa('Avisos quitados en este móvil.'); },function(e){ avisa(e.message); }).then(fin); return; }
  // El permiso se pide nada más tocar: el iPhone solo lo deja así.
  Notification.requestPermission().then(function(p){ if(p!=='granted') throw new Error('Sin permiso, no pueden llegar avisos.');
    if(!datos||!datos.vapid) throw new Error('Actualiza el tablón e inténtalo otra vez.');
    return navigator.serviceWorker.ready; })
  .then(function(r){ return r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(datos.vapid)}); })
  .then(function(s){ guarda('av',s.endpoint.slice(-24)); return manda({suscribe:s.endpoint}).catch(function(e){ s.unsubscribe(); guarda('av',''); throw e; }); })
  .then(function(r){ avisa(r&&r.envio&&r.envio!=='ok'?'Activados, pero la prueba no salió: '+r.envio:'Avisos activados. Ahora te llega uno de prueba.'); },function(e){ avisa(e.message||'No se pudieron activar los avisos.'); }).then(fin); };
version();

// Corregir una tarea ya puesta. Se manda solo lo que ha cambiado; la hoja lo comprueba todo antes de escribir.
var editando=null, CAMPOS=[['que','eque','t'],['quien','equien','w'],['cuando','ecuando','c'],['alta','ealta','a'],['hecha','ehecha','h']];
function edita(x,hecha){ var fijo=x.id.charAt(0)==='F'; editando={x:x,hecha:hecha,fijo:fijo};
  CAMPOS.forEach(function(c){ $(c[1]).value=x[c[2]]||''; });
  $('cajaquien').hidden=x.w==null; $('cajacuando').hidden=!fijo; $('cajafechas').hidden=x.a==null; $('cajahecha').hidden=!hecha;
  $('egente').textContent=''; (datos.gente.length?datos.gente.slice(0,6):['Todos']).forEach(function(n){ chip($('egente'),n,function(){ $('equien').value=$('equien').value.trim()===n?'':n; }); });
  $('erroredita').textContent=''; $('ver').hidden=true; $('formedita').hidden=false; window.scrollTo(0,0); }
function cierraedita(){ $('formedita').hidden=true; $('ver').hidden=false; editando=null; }
$('cancelaedita').onclick=cierraedita;
$('formedita').onsubmit=function(ev){ ev.preventDefault(); if(!editando||$('guardaedita').disabled) return;
  var x=editando.x, p={id:x.id,t:x.t}, algo=false;
  CAMPOS.forEach(function(c){ if($(c[1]).closest('[hidden]')) return; var v=$(c[1]).value.trim(); if(v!==(x[c[2]]||'')){ p[c[0]]=v; algo=true; } });
  if(!algo){ cierraedita(); return; }
  if(p.que===''){ $('erroredita').textContent='Escribe qué hay que hacer.'; $('eque').focus(); return; }
  function listo(){ $('guardaedita').disabled=$('cancelaedita').disabled=false; $('guardaedita').textContent='Guardar'; }
  $('guardaedita').disabled=$('cancelaedita').disabled=true; $('guardaedita').textContent='Guardando…';
  pide({edita:p},function(r){ listo(); cierraedita(); pon(r); avisa('Guardado.'); },
    function(t){ listo(); $('erroredita').textContent=t||'No se pudo guardar. Puede que ya no esté en la hoja.'; }); };

// Formulario
var DIAS=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'], TODOS='todos los días', clave='', mandado='';
function llano(x){ return x.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ,]/g,''); }
function chip(padre,texto,al){ var b=nuevo('button','',texto); b.type='button'; b.onclick=al; padre.appendChild(b); return b; }
function pulsa(b,si){ b.setAttribute('aria-pressed',si?'true':'false'); }
var chips=[TODOS].concat(DIAS).map(function(d){ return {d:d,b:chip($('dias'),d.charAt(0).toUpperCase()+d.slice(1),function(){ elige(d); })}; });
function tiene(d){ return llano($('cuando').value).indexOf(llano(d))>=0; }
function elige(d){ var ya=tiene(d);
  if(d===TODOS) $('cuando').value=ya?'':TODOS;
  else $('cuando').value=DIAS.filter(function(x){ return x===d?!ya:tiene(x); }).join(', ');
  repasa(); }
function repasa(){ chips.forEach(function(c){ pulsa(c.b,tiene(c.d)); });
  [].forEach.call($('gente').children,function(b){ pulsa(b,b.textContent===$('quien').value.trim()); }); }
$('cuando').oninput=$('quien').oninput=repasa;
function abre(si){ $('form').hidden=!si; $('ver').hidden=si; $('error').textContent=''; window.scrollTo(0,0); }
$('nueva').onclick=function(){ $('aviso').hidden=true; $('form').reset(); $('gente').textContent=''; mandado='';
  (datos&&datos.gente.length?datos.gente.slice(0,6):['Todos']).forEach(function(n){ chip($('gente'),n,function(){ $('quien').value=$('quien').value.trim()===n?'':n; repasa(); }); });
  repasa(); abre(true); $('que').focus(); };
$('cancela').onclick=function(){ abre(false); };
$('form').onsubmit=function(ev){ ev.preventDefault(); if($('guarda').disabled) return;
  var n={que:$('que').value.trim(),quien:$('quien').value.trim(),cuando:$('cuando').value.trim()}, igual=JSON.stringify(n);
  if(!n.que){ $('error').textContent='Escribe qué hay que hacer.'; $('que').focus(); return; }
  // La misma clave en un reintento evita que la tarea salga dos veces.
  if(igual!==mandado){ mandado=igual; clave=Date.now()+'-'+Math.random(); }
  n.clave=clave; $('error').textContent=''; $('guarda').disabled=$('cancela').disabled=true; $('guarda').textContent='Guardando…';
  function listo(){ $('guarda').disabled=$('cancela').disabled=false; $('guarda').textContent='Guardar'; }
  pide({nueva:n},function(r){ listo(); abre(false); pon(r); avisa(r.aviso); },function(t){ listo(); $('error').textContent=t||'No se pudo guardar. Inténtalo otra vez.'; }); };

$('otra').onclick=lee;
document.addEventListener('visibilitychange',function(){ if(CLAVE&&!document.hidden&&!ocupado) lee(); });

// El enlace se recuerda por si el icono de la pantalla de inicio se abre sin la parte de #.
function empieza(){ $('entrada').hidden=true; $('ver').hidden=false; ponBase('api',new URL(API,location.href).href); ponBase('clave',CLAVE);
  try{ var g=JSON.parse(saca('tablon')); if(g.clave===CLAVE&&g.dia===new Date().toDateString()){ datos=g.datos; pinta(); } }catch(_){}
  lee(); }
$('entrada').onsubmit=function(ev){ ev.preventDefault(); if(!entra($('enlace').value)){ $('noenlace').textContent='Ese no es el enlace del tablón. Cópialo entero del mensaje.'; return; }
  guarda('enlace','#'+$('enlace').value.trim().split('#')[1]); location.hash=$('enlace').value.trim().split('#')[1]; empieza(); };
if(entra(location.hash)){ guarda('enlace',location.hash); empieza(); } else if(entra(saca('enlace'))) empieza();
else { $('ver').hidden=true; $('entrada').hidden=false; }
