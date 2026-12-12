/* Serveur « Права Легко » — comptes, paiement par carte (ЮKassa : Mir, Visa, Mastercard, СБП), vérification des achats Apple.
   Node.js 22 ou plus récent, sans dépendance externe (node:sqlite, node:crypto, node:tls).
   Démarrage : node --experimental-sqlite server.js   (réglages dans le fichier .env, voir .env.example) */
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),tls=require('node:tls');
const {DatabaseSync}=require('node:sqlite');

/* ---------- réglages ---------- */
(function loadEnv(){const f=path.join(__dirname,'.env');if(!fs.existsSync(f))return;
  for(const l of fs.readFileSync(f,'utf8').split(/\r?\n/)){const m=l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);if(m&&!(m[1] in process.env))process.env[m[1]]=m[2].replace(/^"(.*)"$/,'$1')}})();
const E=process.env;
const normEmail0=e=>String(e||'').trim().toLowerCase();
const CFG={
  port:+(E.PORT||8080),
  base:(E.PUBLIC_URL||'http://localhost:8080').replace(/\/$/,''),
  db:E.DB_FILE||path.join(__dirname,'data.sqlite'),
  origins:(E.ALLOWED_ORIGINS||'capacitor://localhost,https://azmodj.github.io').split(',').map(s=>s.trim()).filter(Boolean),
  prices:{w1:+(E.PRICE_W1||199),m1:+(E.PRICE_M1||490),m3:+(E.PRICE_M3||990),life:+(E.PRICE_LIFE||1490)},
  days:{w1:7,m1:31,m3:92},
  yk:{shop:E.YOOKASSA_SHOP_ID,key:E.YOOKASSA_SECRET_KEY,receipt:E.YOOKASSA_RECEIPT==='1',vat:+(E.YOOKASSA_VAT_CODE||1)},
  smtp:{host:E.SMTP_HOST,port:+(E.SMTP_PORT||465),user:E.SMTP_USER,pass:E.SMTP_PASS,from:E.MAIL_FROM||E.SMTP_USER},
  apple:{bundle:E.APPLE_BUNDLE_ID||'com.azmo.pdd',issuer:E.APPLE_ISSUER_ID,kid:E.APPLE_KEY_ID,key:E.APPLE_PRIVATE_KEY_FILE,secret:E.APPLE_SHARED_SECRET,
    products:{[E.APPLE_PRODUCT_W1||'com.azmo.pdd.w1']:'w1',[E.APPLE_PRODUCT_M1||'com.azmo.pdd.m1']:'m1',[E.APPLE_PRODUCT_M3||'com.azmo.pdd.m3']:'m3',[E.APPLE_PRODUCT_LIFE||'com.azmo.pdd.life']:'life'}},
  review:{email:normEmail0(E.REVIEW_EMAIL),code:E.REVIEW_CODE||''},
  seller:{name:E.SELLER_NAME||'[ФИО продавца]',inn:E.SELLER_INN||'[ИНН]',status:E.SELLER_STATUS||'[статус: ИП / самозанятый]',email:E.CONTACT_EMAIL||'[e-mail]'}
};

/* ---------- base de données ---------- */
const db=new DatabaseSync(CFG.db);
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,until INTEGER NOT NULL DEFAULT 0,life INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS codes(email TEXT PRIMARY KEY,hash TEXT,exp INTEGER,tries INTEGER DEFAULT 0,win INTEGER DEFAULT 0,n INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS tokens(hash TEXT PRIMARY KEY,uid INTEGER NOT NULL,created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS payments(id TEXT PRIMARY KEY,uid INTEGER,email TEXT,plan TEXT,amount INTEGER,status TEXT,created INTEGER,applied INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS apple(otid TEXT PRIMARY KEY,uid INTEGER,product TEXT,expires INTEGER NOT NULL DEFAULT 0,life INTEGER NOT NULL DEFAULT 0,revoked INTEGER NOT NULL DEFAULT 0,env TEXT,updated INTEGER);`);
const q=(sql)=>db.prepare(sql);
const now=()=>Date.now();
const sha=s=>crypto.createHash('sha256').update(String(s)).digest('hex');
const normEmail=e=>String(e||'').trim().toLowerCase();
const isEmail=e=>/^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,}$/.test(e);

function userByToken(req){const h=req.headers.authorization||'',m=h.match(/^Bearer\s+([A-Za-z0-9_-]{20,})$/);if(!m)return null;
  const t=q('SELECT uid FROM tokens WHERE hash=?').get(sha(m[1]));return t?q('SELECT * FROM users WHERE id=?').get(t.uid):null}
function rights(u){const a=q('SELECT MAX(CASE WHEN revoked=0 THEN expires ELSE 0 END) e,MAX(CASE WHEN revoked=0 THEN life ELSE 0 END) l FROM apple WHERE uid=?').get(u.id)||{};
  return{email:u.email,until:Math.max(u.until||0,a.e||0),life:!!(u.life||a.l)}}
function grant(uid,plan){const u=q('SELECT * FROM users WHERE id=?').get(uid);if(!u)return;
  if(plan==='life')q('UPDATE users SET life=1 WHERE id=?').run(uid);
  else{const from=Math.max(now(),u.until||0);q('UPDATE users SET until=? WHERE id=?').run(from+CFG.days[plan]*864e5,uid)}}

/* ---------- e-mail (SMTP avec TLS, port 465) ---------- */
function smtpSend(to,subject,text){return new Promise((res,rej)=>{const s=CFG.smtp;if(!s.host){console.log('[mail désactivé]',to,subject,text);return res()}
  const sock=tls.connect(s.port,s.host,{servername:s.host});let buf='',step=0;sock.setEncoding('utf8');sock.setTimeout(20000,()=>{sock.destroy();rej(new Error('smtp timeout'))});
  const b64=x=>Buffer.from(x,'utf8').toString('base64');
  const msg=[`From: =?UTF-8?B?${b64('Права Легко')}?= <${s.from}>`,`To: <${to}>`,`Subject: =?UTF-8?B?${b64(subject)}?=`,'MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64',
    `Date: ${new Date().toUTCString()}`,`Message-ID: <${crypto.randomUUID()}@${s.from.split('@')[1]||'localhost'}>`,'',b64(text).replace(/.{76}/g,'$&\r\n'),''].join('\r\n');
  const cmds=[null,'EHLO pdd-azmo','AUTH LOGIN',b64(s.user),b64(s.pass),`MAIL FROM:<${s.from}>`,`RCPT TO:<${to}>`,'DATA',msg+'\r\n.','QUIT'];
  const ok=[220,250,334,334,235,250,250,354,250,221];
  sock.on('data',d=>{buf+=d;let m;while((m=buf.match(/^(\d{3})([ -])(.*)\r?\n/m))&&buf.indexOf(m[0])===0){buf=buf.slice(m[0].length);if(m[2]==='-')continue;
      const code=+m[1];if(code!==ok[step]){sock.destroy();return rej(new Error('smtp '+code+' '+m[3]))}
      step++;if(step>=cmds.length){sock.end();return res()}sock.write(cmds[step]+'\r\n')}});
  sock.on('error',rej)})}
const MAIL={
  ru:['Код для входа: #','Твой код для входа в приложение «Права Легко»: #\n\nКод действует 15 минут. Если ты не запрашивал код, просто удали это письмо.'],
  fr:['Code de connexion : #','Ton code pour te connecter à Права Легко : #\n\nIl est valable 15 minutes. Si tu n’as rien demandé, ignore cet e-mail.'],
  en:['Sign-in code: #','Your code to sign in to Права Легко: #\n\nIt is valid for 15 minutes. If you did not request it, ignore this e-mail.'],
  uz:['Kirish kodi: #','Права Легко ga kirish uchun kodingiz: #\n\nKod 15 daqiqa amal qiladi. Agar siz soʻramagan boʻlsangiz, bu xatni oʻchirib tashlang.'],
  tg:['Коди воридшавӣ: #','Коди ту барои ворид шудан ба Права Легко: #\n\nКод 15 дақиқа эътибор дорад. Агар ту код напурсида бошӣ, ин номаро нест кун.'],
  ky:['Кирүү коду: #','Права Легко тиркемесине кирүү үчүн кодуң: #\n\nКод 15 мүнөт жарактуу. Эгер сен суратпасаң, бул катты өчүрүп сал.'],
  kk:['Кіру коды: #','Права Легко-ға кіру кодың: #\n\nКод 15 минут жарамды. Егер сен сұрамасаң, бұл хатты өшіріп таста.'],
  tr:['Giriş kodu: #','Права Легко giriş kodun: #\n\nKod 15 dakika geçerlidir. Sen istemediysen bu e-postayı yok say.'],
  es:['Código de acceso: #','Tu código para entrar en Права Легко: #\n\nEs válido durante 15 minutos. Si no lo has pedido, ignora este correo.'],
  zh:['登录验证码：#','你的 Права Легко 登录验证码：#\n\n验证码 15 分钟内有效。如果不是你本人申请，请忽略此邮件。'],
  ar:['رمز الدخول: #','رمز دخولك إلى Права Легко: #\n\nالرمز صالح لمدة 15 دقيقة. إذا لم تطلبه، تجاهل هذه الرسالة.']};

/* ---------- ЮKassa ---------- */
async function yk(method,p,body,idem){const r=await fetch('https://api.yookassa.ru/v3'+p,{method,headers:{'Content-Type':'application/json',Authorization:'Basic '+Buffer.from(CFG.yk.shop+':'+CFG.yk.key).toString('base64'),...(idem?{'Idempotence-Key':idem}:{})},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>null);if(!r.ok)throw new Error('yookassa '+r.status+' '+JSON.stringify(j));return j}
const PLAN_RU={w1:'Полная версия Права Легко — доступ на 1 неделю',m1:'Полная версия Права Легко — доступ на 1 месяц',m3:'Полная версия Права Легко — доступ на 3 месяца',life:'Полная версия Права Легко — бессрочный доступ'};
function applyPayment(p){/* applique un paiement réussi une seule fois */
  const r=q('UPDATE payments SET status=?,applied=1 WHERE id=? AND applied=0').run('succeeded',p.id);if(r.changes){grant(p.uid,p.plan);console.log('paiement appliqué',p.id,p.plan)}}

/* ---------- Apple : App Store Server API (+ verifyReceipt en secours) ---------- */
function b64u(x){return Buffer.from(x).toString('base64url')}
function appleJwt(){const key=fs.readFileSync(CFG.apple.key,'utf8'),iat=Math.floor(now()/1000);
  const h=b64u(JSON.stringify({alg:'ES256',kid:CFG.apple.kid,typ:'JWT'})),p=b64u(JSON.stringify({iss:CFG.apple.issuer,iat,exp:iat+1200,aud:'appstoreconnect-v1',bid:CFG.apple.bundle}));
  const sig=crypto.sign('sha256',Buffer.from(h+'.'+p),{key,dsaEncoding:'ieee-p1363'});return h+'.'+p+'.'+b64u(sig)}
const jwsPayload=j=>JSON.parse(Buffer.from(String(j).split('.')[1],'base64url').toString('utf8'));
async function appleGet(p){for(const host of ['https://api.storekit.itunes.apple.com','https://api.storekit-sandbox.itunes.apple.com']){
    const r=await fetch(host+p,{headers:{Authorization:'Bearer '+appleJwt()}});if(r.status===404)continue;if(!r.ok)throw new Error('apple '+r.status);return r.json()}return null}
/* renvoie {otid: {product, expires, life, revoked, purchase}} à partir des identifiants de transaction envoyés par l'appareil */
async function appleByTx(txids){const out={};
  for(const id of [...new Set(txids)].slice(0,20)){if(!/^\d{5,25}$/.test(String(id)))continue;
    const r=await appleGet('/inApps/v1/transactions/'+id);if(!r||!r.signedTransactionInfo)continue;const t=jwsPayload(r.signedTransactionInfo);
    if(t.bundleId!==CFG.apple.bundle||!CFG.apple.products[t.productId])continue;const otid=t.originalTransactionId;if(out[otid])continue;
    if(t.type==='Non-Consumable')out[otid]={product:t.productId,life:1,expires:0,revoked:t.revocationDate?1:0,purchase:t.originalPurchaseDate,env:t.environment};
    else{const s=await appleGet('/inApps/v1/subscriptions/'+otid);let last=t,status=0;
      for(const g of (s&&s.data)||[])for(const l of g.lastTransactions||[])if(l.originalTransactionId===otid){last=jwsPayload(l.signedTransactionInfo);status=l.status}
      out[otid]={product:last.productId,life:0,expires:last.expiresDate||0,revoked:(last.revocationDate||status===5)?1:0,purchase:last.originalPurchaseDate,env:last.environment}}}
  return out}
async function appleByReceipt(receipt){if(!CFG.apple.secret||!receipt)return{};const body=JSON.stringify({'receipt-data':receipt,password:CFG.apple.secret,'exclude-old-transactions':true});
  let r=await (await fetch('https://buy.itunes.apple.com/verifyReceipt',{method:'POST',body})).json();
  if(r.status===21007)r=await (await fetch('https://sandbox.itunes.apple.com/verifyReceipt',{method:'POST',body})).json();
  if(r.status!==0||!r.receipt||r.receipt.bundle_id!==CFG.apple.bundle)return{};const out={};
  for(const t of (r.latest_receipt_info||r.receipt.in_app||[])){if(!CFG.apple.products[t.product_id])continue;const o=t.original_transaction_id,life=CFG.apple.products[t.product_id]==='life';
    const e=+(t.expires_date_ms||0);if(!out[o]||e>out[o].expires)out[o]={product:t.product_id,life:life?1:0,expires:e,revoked:t.cancellation_date_ms?1:0,purchase:+t.original_purchase_date_ms,env:r.environment}}
  return out}
function saveApple(map,uid){for(const[otid,x]of Object.entries(map)){
  q(`INSERT INTO apple(otid,uid,product,expires,life,revoked,env,updated) VALUES(?,?,?,?,?,?,?,?)
     ON CONFLICT(otid) DO UPDATE SET uid=COALESCE(excluded.uid,apple.uid),product=excluded.product,expires=excluded.expires,life=excluded.life,revoked=excluded.revoked,env=excluded.env,updated=excluded.updated`)
   .run(otid,uid||null,x.product,x.expires||0,x.life||0,x.revoked||0,x.env||'',now())}}

/* ---------- HTTP ---------- */
const send=(res,code,obj,h)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8',...(h||{})});res.end(JSON.stringify(obj))};
function cors(req,res){const o=req.headers.origin;if(o&&CFG.origins.includes(o)){res.setHeader('Access-Control-Allow-Origin',o);res.setHeader('Vary','Origin');
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');res.setHeader('Access-Control-Allow-Methods','GET, POST, DELETE, OPTIONS')}}
function readBody(req){return new Promise((res,rej)=>{let n=0,b=[];req.on('data',c=>{n+=c.length;if(n>2e6){req.destroy();rej(new Error('big'))}else b.push(c)});
  req.on('end',()=>{const s=Buffer.concat(b).toString('utf8');try{res(s?JSON.parse(s):{})}catch(e){res({})}});req.on('error',rej)})}
const hits=new Map();function limited(key,max,ms){const t=now(),a=(hits.get(key)||[]).filter(x=>t-x<ms);a.push(t);hits.set(key,a);return a.length>max}
const ip=req=>(req.headers['x-real-ip']||req.socket.remoteAddress||'').toString();
const okBack=u=>{try{const x=new URL(u);return CFG.origins.includes(x.origin)||x.origin===CFG.base}catch(e){return false}};

const PUB=path.join(__dirname,'public');
function page(res,file,l){let s=fs.readFileSync(path.join(PUB,file),'utf8');
  const v={SELLER_NAME:CFG.seller.name,SELLER_INN:CFG.seller.inn,SELLER_STATUS:CFG.seller.status,CONTACT_EMAIL:CFG.seller.email,PRICE_W1:CFG.prices.w1,PRICE_M1:CFG.prices.m1,PRICE_M3:CFG.prices.m3,PRICE_LIFE:CFG.prices.life,DATE:'10.12.2026'};
  s=s.replace(/\{\{(\w+)\}\}/g,(m,k)=>k in v?String(v[k]).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])):m);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:"});res.end(s)}

const routes={
  'POST /api/login':async(req,res,b)=>{const email=normEmail(b.email);if(!isEmail(email))return send(res,400,{error:'email'});
    if(limited('ip:'+ip(req),20,36e5)||limited('em:'+email,5,36e5))return send(res,429,{error:'rate'});
    if(CFG.review.email&&email===CFG.review.email&&CFG.review.code)return send(res,200,{ok:true}); /* compte de démonstration pour l'équipe d'Apple */
    const code=String(crypto.randomInt(0,1e6)).padStart(6,'0');
    q('INSERT INTO codes(email,hash,exp,tries) VALUES(?,?,?,0) ON CONFLICT(email) DO UPDATE SET hash=excluded.hash,exp=excluded.exp,tries=0').run(email,sha(email+':'+code),now()+15*6e4);
    const m=MAIL[b.lang]||MAIL.ru;try{await smtpSend(email,m[0].replace('#',code),m[1].replace('#',code))}catch(e){console.error(e);return send(res,502,{error:'mail'})}
    send(res,200,{ok:true})},
  'POST /api/verify':async(req,res,b)=>{const email=normEmail(b.email),code=String(b.code||'').replace(/\D/g,'');const c=q('SELECT * FROM codes WHERE email=?').get(email);
    const demo=CFG.review.email&&email===CFG.review.email&&CFG.review.code&&code===CFG.review.code;
    if(!demo&&(!c||c.exp<now()||c.tries>=5))return send(res,400,{error:'code'});
    if(!demo&&c.hash!==sha(email+':'+code)){q('UPDATE codes SET tries=tries+1 WHERE email=?').run(email);return send(res,400,{error:'code'})}
    q('DELETE FROM codes WHERE email=?').run(email);
    q('INSERT INTO users(email,created) VALUES(?,?) ON CONFLICT(email) DO NOTHING').run(email,now());const u=q('SELECT * FROM users WHERE email=?').get(email);
    const tok=crypto.randomBytes(32).toString('base64url');q('INSERT INTO tokens(hash,uid,created) VALUES(?,?,?)').run(sha(tok),u.id,now());send(res,200,{token:tok})},
  'GET /api/me':async(req,res)=>{const u=userByToken(req);if(!u)return send(res,401,{error:'auth'});
    /* filet de sécurité si la notification ЮKassa n'est pas encore arrivée : on relit les paiements récents en attente */
    if(CFG.yk.shop)for(const r of q('SELECT * FROM payments WHERE uid=? AND applied=0 AND status!=? AND created>?').all(u.id,'canceled',now()-2*864e5)){
      try{const p=await yk('GET','/payments/'+r.id);if(p.status==='succeeded'&&p.paid&&+p.amount.value===r.amount)applyPayment(r);else if(p.status==='canceled')q('UPDATE payments SET status=? WHERE id=?').run('canceled',r.id)}catch(e){}}
    send(res,200,rights(q('SELECT * FROM users WHERE id=?').get(u.id)))},
  'POST /api/logout':async(req,res)=>{const h=(req.headers.authorization||'').replace(/^Bearer\s+/,'');if(h)q('DELETE FROM tokens WHERE hash=?').run(sha(h));send(res,200,{ok:true})},
  'DELETE /api/account':async(req,res)=>{const u=userByToken(req);if(!u)return send(res,401,{error:'auth'});
    /* les paiements restent enregistrés (obligation comptable), sans lien avec un compte */
    q('DELETE FROM tokens WHERE uid=?').run(u.id);q('UPDATE apple SET uid=NULL WHERE uid=?').run(u.id);q('UPDATE payments SET uid=NULL WHERE uid=?').run(u.id);q('DELETE FROM users WHERE id=?').run(u.id);send(res,200,{ok:true})},
  'POST /api/pay':async(req,res,b)=>{const u=userByToken(req);if(!u)return send(res,401,{error:'auth'});const plan=b.plan;if(!CFG.prices[plan])return send(res,400,{error:'plan'});
    if(!CFG.yk.shop||!CFG.yk.key)return send(res,503,{error:'pay_off'});
    const back=okBack(b.back)?b.back:CFG.base+'/pay';const ret=back+(back.includes('?')?'&':'?')+'paid=1';
    const value=CFG.prices[plan].toFixed(2);
    const body={amount:{value,currency:'RUB'},capture:true,confirmation:{type:'redirect',return_url:ret,locale:b.lang==='ru'||!b.lang?'ru_RU':'en_US'},description:PLAN_RU[plan],metadata:{uid:String(u.id),plan}};
    if(CFG.yk.receipt)body.receipt={customer:{email:u.email},items:[{description:PLAN_RU[plan],quantity:'1.00',amount:{value,currency:'RUB'},vat_code:CFG.yk.vat,payment_mode:'full_payment',payment_subject:'service'}]};
    const p=await yk('POST','/payments',body,crypto.randomUUID());
    q('INSERT INTO payments(id,uid,email,plan,amount,status,created) VALUES(?,?,?,?,?,?,?)').run(p.id,u.id,u.email,plan,CFG.prices[plan],p.status,now());
    send(res,200,{url:p.confirmation.confirmation_url})},
  'POST /yookassa/webhook':async(req,res,b)=>{/* on ne fait pas confiance au contenu : on relit le paiement chez ЮKassa */
    const id=b&&b.object&&b.object.id;if(!id||!/^[\w-]{10,60}$/.test(id))return send(res,200,{ok:true});
    const p=await yk('GET','/payments/'+id);const row=q('SELECT * FROM payments WHERE id=?').get(id);
    if(row){if(p.status==='succeeded'&&p.paid&&row.uid&&p.amount&&+p.amount.value===row.amount)applyPayment(row);else if(p.status==='canceled')q('UPDATE payments SET status=? WHERE id=?').run('canceled',id)}
    send(res,200,{ok:true})},
  'POST /apple/verify':async(req,res,b)=>{const u=userByToken(req);let map={};
    try{const tx=[...(b.txids||[]),b.transaction&&b.transaction.id,b.transaction&&b.transaction.transactionId].filter(Boolean);
      if(CFG.apple.key&&tx.length)map=await appleByTx(tx);
      if(!Object.keys(map).length)map=await appleByReceipt(b.transaction&&b.transaction.appStoreReceipt)}catch(e){console.error(e);return send(res,200,{ok:false,code:6778003,message:'apple'})}
    saveApple(map,u&&u.id);
    const coll=Object.values(map).map(x=>({id:x.product,purchaseDate:x.purchase,expiryDate:x.life?undefined:x.expires,isExpired:x.life?!!x.revoked:(x.revoked||x.expires<now())}));
    send(res,200,{ok:true,data:{id:CFG.apple.bundle,latest_receipt:true,transaction:{type:'ios-appstore'},collection:coll}})},
  'POST /apple/notifications':async(req,res,b)=>{/* App Store Server Notifications V2 : on relit l'état chez Apple, on ne fait pas confiance au message */
    try{const n=jwsPayload(b.signedPayload),d=n.data||{},t=d.signedTransactionInfo&&jwsPayload(d.signedTransactionInfo);
      if(t&&t.transactionId&&CFG.apple.key){const map=await appleByTx([t.transactionId]);saveApple(map,null)}}catch(e){console.error(e)}
    send(res,200,{ok:true})},
  'GET /pay':async(req,res)=>page(res,'pay.html'),
  'GET /legal/terms':async(req,res,b,u)=>page(res,'terms.html'),
  'GET /legal/privacy':async(req,res)=>page(res,'privacy.html'),
  'GET /legal/offer':async(req,res)=>page(res,'offer.html'),
  'GET /':async(req,res)=>{res.writeHead(302,{Location:'/pay'});res.end()},
  'GET /health':async(req,res)=>send(res,200,{ok:true})
};
const server=http.createServer(async(req,res)=>{cors(req,res);if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
  const u=new URL(req.url,'http://x'),h=routes[req.method+' '+u.pathname.replace(/\/$/,'')||'/']||routes[req.method+' '+u.pathname];
  if(!h){if(req.method==='GET'&&/^\/static\/[\w.-]+$/.test(u.pathname)){const f=path.join(PUB,u.pathname.slice(8));if(fs.existsSync(f)){res.writeHead(200,{'Content-Type':f.endsWith('.png')?'image/png':'application/octet-stream','Cache-Control':'max-age=86400'});return fs.createReadStream(f).pipe(res)}}
    return send(res,404,{error:'not_found'})}
  try{const b=req.method==='POST'||req.method==='DELETE'?await readBody(req):{};await h(req,res,b,u)}catch(e){console.error(e);if(!res.headersSent)send(res,500,{error:'server'})}});
if(require.main===module)server.listen(CFG.port,()=>console.log('Права Легко — serveur sur le port',CFG.port));
module.exports={server,db,CFG,grant,applyPayment,saveApple,rights,appleJwt};
