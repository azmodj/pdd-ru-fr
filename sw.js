// Hors ligne d'abord : tout est servi depuis le cache du téléphone, sans attendre le réseau.
// Si Internet est disponible, les fichiers de l'appli sont rafraîchis en arrière-plan (nouvelle version au prochain lancement).
const C='pdd-offline',OLD=/^pdd-v\d+$/,F=["./", "index.html", "pro.js", "q.json", "g.json", "e.json", "zh.json", "ar.json", "kk.json", "tg.json", "ky.json", "uz.json", "es.json", "tr.json", "ru.json", "manifest.json", "manifest-ru.json", "icon180-v3.png", "icon192-v3.png", "icon512-v3.png", "cop/pouce.webp", "cop/saut.webp", "cop/stop.webp", "cop/accueil.webp", "cop/neutre.webp", "cop/policiere-illu.webp", "cop/mission-ok.webp", "cop/mission-ko.webp", "img/ui/rep-ok.webp", "img/ui/rep-ko.webp", "snd/faute-01.mp3", "snd/faute-02.mp3", "snd/faute-03.mp3", "snd/faute-04.mp3", "snd/faute-05.mp3", "snd/faute-06.mp3", "snd/faute-07.mp3", "snd/faute-08.mp3", "snd/faute-09.mp3", "snd/faute-10.mp3", "snd/bravo-01.mp3", "snd/bravo-02.mp3", "snd/bravo-03.mp3", "snd/bravo-04.mp3", "snd/bravo-05.mp3", "snd/bravo-06.mp3", "snd/bravo-07.mp3", "snd/bravo-08.mp3", "snd/bravo-09.mp3", "snd/bravo-10.mp3", "cop/alina-main.webp", "cop/alina-baton.webp", "cop/alina-menottes.webp", "cop/alina-pouce.webp", "fonts/titre-cond.woff", "fonts/affiche-latin.woff", "fonts/bloc.woff", "fonts/cond.woff", "img/accueil.webp", "img/ville.svg", "img/ui/hero-accueil.webp", "img/ui/ico-analyse.webp", "img/ui/ico-favoris.webp", "img/ui/ico-themes-exam.webp", "img/ui/skyline.webp", "img/ui/tile-billets.webp", "img/ui/tile-erreurs.webp", "img/ui/tile-exam.webp", "img/ui/tile-themes.webp", "img/ui/carre-ana.webp", "img/ui/carre-pieges.webp", "img/ico/pieges.webp", "img/ui/carre-texam.webp", "img/ui/carre-fav.webp", "img/ui/carre-vocab.webp", "img/ui/carre-marathon.webp", "img/ui/carre-lexique.webp", "img/ui/carre-voix.webp", "img/ico/autoroute.webp", "img/ico/bus.webp", "img/ico/carrefour.webp", "img/ico/cle.webp", "img/ico/depassement.webp", "img/ico/feux-tricolores.webp", "img/ico/gyrophare.webp", "img/ico/livre.webp", "img/ico/maison.webp", "img/ico/manoeuvre.webp", "img/ico/marteau.webp", "img/ico/panneaux.webp", "img/ico/parking.webp", "img/ico/passage-niveau.webp", "img/ico/pietons.webp", "img/ico/permis.webp", "img/ico/phares.webp", "img/ico/reg-exam.webp", "img/ico/reg.webp", "img/ico/remorquage.webp", "img/ico/transport.webp", "img/ico/route.webp", "img/ico/secours.webp", "img/ico/triangle.webp", "img/ico/velo.webp", "img/ico/vitesse.webp", "img/ico/voies.webp", "img/ico/volant.webp", "cop/alina-ok.webp", "cop/alina-erreur.webp", "cop/alina-buste.webp", "cop/vera-voiture.webp", "cop/vera-panneau.webp", "cop/vera-schema.webp", "cop/mikhail-intro.webp", "cop/mikhail-bilan.webp", "shards/t1.json", "shards/t10.json", "shards/t11.json", "shards/t12.json", "shards/t13.json", "shards/t14.json", "shards/t15.json", "shards/t16.json", "shards/t17.json", "shards/t18.json", "shards/t19.json", "shards/t2.json", "shards/t20.json", "shards/t21.json", "shards/t22.json", "shards/t23.json", "shards/t24.json", "shards/t25.json", "shards/t26.json", "shards/t27.json", "shards/t28.json", "shards/t29.json", "shards/t3.json", "shards/t30.json", "shards/t31.json", "shards/t32.json", "shards/t33.json", "shards/t34.json", "shards/t35.json", "shards/t36.json", "shards/t37.json", "shards/t38.json", "shards/t39.json", "shards/t4.json", "shards/t40.json", "shards/t5.json", "shards/t6.json", "shards/t7.json", "shards/t8.json", "shards/t9.json"];
const SHELL=/\/(index\.html)?$|\/(q|g|e|zh|ar|kk|tg|ky|uz|es|tr|ru|manifest|manifest-ru)\.json$|\/shards\/t\d+\.json$/;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{
  const c=await caches.open(C);
  // récupérer d'abord ce qui existe déjà dans les anciens caches (pas besoin d'Internet)
  for(const k of await caches.keys())if(OLD.test(k)){const o=await caches.open(k);for(const r of await o.keys())if(!await c.match(r))await c.put(r,await o.match(r))}
  // compléter ce qui manque, si Internet est disponible
  await Promise.all(F.map(u=>c.match(u).then(h=>h||fetch(u,{cache:'reload'}).then(r=>{if(r.ok)return c.put(u,r)}).catch(()=>{}))));
})())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>OLD.test(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  /* sons (mp3) : Safari les demande par morceaux (en-tête Range) ; on sert le fichier complet depuis le cache et on renvoie le morceau demandé en 206 */
  if(/\.mp3$/.test(u.pathname)){e.respondWith(caches.open(C).then(async c=>{
    let r=await c.match(u.pathname.replace(/^.*\/snd\//,'snd/'))||await c.match(e.request.url,{ignoreSearch:true});
    if(!r){const n=await fetch(e.request.url,{cache:'no-cache'});if(!n.ok)return n;await c.put(e.request.url,n.clone());r=n}
    const rg=e.request.headers.get('range');if(!rg)return r;
    const buf=await r.arrayBuffer(),m=/bytes=(\d*)-(\d*)/.exec(rg),L=buf.byteLength;
    let a0=m&&m[1]!==''?+m[1]:0,b0=m&&m[2]!==''?+m[2]:L-1;if(m&&m[1]===''&&m[2]!==''){a0=Math.max(0,L-+m[2]);b0=L-1}b0=Math.min(b0,L-1);
    return new Response(buf.slice(a0,b0+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${a0}-${b0}/${L}`,'Content-Length':String(b0-a0+1),'Accept-Ranges':'bytes'}})}).catch(()=>fetch(e.request)));return}
  /* ?fresh : l'appli a vu qu'un lot d'images en cache est périmé -> réseau d'abord, puis mise à jour du cache */
  if(u.searchParams.has('fresh')){const k=u.origin+u.pathname;e.respondWith(caches.open(C).then(c=>fetch(k,{cache:'no-cache'}).then(n=>{if(n.ok)c.put(k,n.clone());return n}).catch(()=>c.match(k))));return}
  const nav=e.request.mode==='navigate';
  const key=nav?'./':e.request;
  const refresh=c=>fetch(e.request,{cache:'no-cache'}).then(n=>{if(n.ok)return c.put(key,n.clone()).then(()=>n);return n});
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(key,{ignoreSearch:true})||(nav?await c.match('index.html'):undefined);
    if(hit){if(nav){const old=hit.clone();e.waitUntil(refresh(c).then(async n=>{if(!n.ok)return;const [a,b]=await Promise.all([old.text(),n.clone().text()]);
        if(a!==b){await new Promise(r=>setTimeout(r,1500));for(const cl of await self.clients.matchAll({type:'window'}))cl.postMessage('pdd-update')}}).catch(()=>{}))}
      else if(SHELL.test(u.pathname))e.waitUntil(refresh(c).catch(()=>{}));return hit}
    return refresh(c);
  }));
});
