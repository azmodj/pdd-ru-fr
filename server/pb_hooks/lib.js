// Fonctions partagées par pay.pb.js (chargées avec require dans chaque route).
const PLANS = {
  week:      { rub: 199,  days: 7,  ru: "1 неделя" },
  month:     { rub: 490,  days: 31, ru: "1 месяц" },
  "3months": { rub: 990,  days: 92, ru: "3 месяца" },
  life:      { rub: 1490, life: true, ru: "доступ навсегда" },
};

function b64(str) {
  const c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    let x = str.charCodeAt(i);
    if (x < 128) bytes.push(x);
    else if (x < 2048) bytes.push(192 | (x >> 6), 128 | (x & 63));
    else bytes.push(224 | (x >> 12), 128 | ((x >> 6) & 63), 128 | (x & 63));
  }
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    out += c[(n >> 18) & 63] + c[(n >> 12) & 63] + (i + 1 < bytes.length ? c[(n >> 6) & 63] : "=") + (i + 2 < bytes.length ? c[n & 63] : "=");
  }
  return out;
}

function site() { return $os.getenv("SITE_URL") || "https://pravalegko.ru"; }

// Appel à l'API ЮKassa (identifiants dans /opt/pb/.env : YK_SHOP_ID et YK_SECRET)
function yk(method, path, body) {
  const res = $http.send({
    url: "https://api.yookassa.ru/v3" + path,
    method: method,
    headers: {
      "Authorization": "Basic " + b64($os.getenv("YK_SHOP_ID") + ":" + $os.getenv("YK_SECRET")),
      "Content-Type": "application/json",
      "Idempotence-Key": $security.randomString(32),
    },
    body: body ? JSON.stringify(body) : "",
    timeout: 30,
  });
  if (res.statusCode < 200 || res.statusCode >= 300) {
    throw new BadRequestError("Le service de paiement ne répond pas. Réessaie plus tard.");
  }
  return res.json;
}

// Applique un paiement réussi (une seule fois par paiement)
function credit(p) {
  let rec;
  try { rec = $app.findFirstRecordByData("payments", "yk_id", p.id); } catch (_) { rec = null; }
  if (rec && rec.getString("status") === "succeeded") return;
  const meta = p.metadata || {};
  const plan = PLANS[meta.plan];
  if (!plan || !meta.user) return;
  const user = $app.findRecordById("users", meta.user);
  if (plan.life) {
    user.set("lifetime", true);
  } else {
    const now = Date.now();
    const cur = user.getFloat("premium_until") || 0;
    user.set("premium_until", Math.max(now, cur) + plan.days * 86400000);
  }
  $app.save(user);
  if (!rec) {
    rec = new Record($app.findCollectionByNameOrId("payments"));
    rec.set("yk_id", p.id);
    rec.set("user", meta.user);
    rec.set("plan", meta.plan);
    rec.set("amount", plan.rub);
  }
  rec.set("status", "succeeded");
  $app.save(rec);
}

module.exports = { PLANS, site, yk, credit };
