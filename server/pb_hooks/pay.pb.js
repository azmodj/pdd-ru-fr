/// <reference path="../pb_data/types.d.ts" />
// Paiement par carte (ЮKassa) depuis le site : création, notification, vérification.

// 1. Le site demande un paiement pour une offre -> on renvoie l'adresse de la page de paiement ЮKassa
routerAdd("POST", "/api/pay/create", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const body = e.requestInfo().body || {};
  const plan = L.PLANS[body.plan];
  if (!plan) throw new BadRequestError("Offre inconnue.");
  const user = e.auth;
  const amount = { value: plan.rub.toFixed(2), currency: "RUB" };
  const p = L.yk("POST", "/payments", {
    amount: amount,
    capture: true,
    confirmation: { type: "redirect", return_url: L.site() + "/?paid=1" },
    description: "Права Легко — " + plan.ru,
    metadata: { user: user.id, plan: body.plan },
    receipt: {
      customer: { email: user.getString("email") },
      items: [{
        description: "Доступ к приложению «Права Легко» — " + plan.ru,
        quantity: "1.00",
        amount: amount,
        vat_code: 1,
        payment_mode: "full_payment",
        payment_subject: "service",
      }],
    },
  });
  const rec = new Record($app.findCollectionByNameOrId("payments"));
  rec.set("yk_id", p.id);
  rec.set("user", user.id);
  rec.set("plan", body.plan);
  rec.set("amount", plan.rub);
  rec.set("status", p.status);
  $app.save(rec);
  return e.json(200, { url: p.confirmation.confirmation_url });
}, $apis.requireAuth("users"));

// 2. ЮKassa prévient qu'un paiement a changé d'état. On ne croit pas le message :
//    on redemande l'état du paiement directement à ЮKassa avant d'ouvrir l'accès.
routerAdd("POST", "/api/pay/yookassa", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const b = e.requestInfo().body || {};
  const id = b.object && b.object.id;
  if (!id) return e.json(200, {});
  const p = L.yk("GET", "/payments/" + id);
  if (p.status === "succeeded" && p.paid) L.credit(p);
  else {
    try {
      const rec = $app.findFirstRecordByData("payments", "yk_id", id);
      if (rec.getString("status") !== "succeeded") { rec.set("status", p.status); $app.save(rec); }
    } catch (_) {}
  }
  return e.json(200, {});
});

// 3. Au retour sur le site après paiement : on vérifie les paiements en attente de l'utilisateur
routerAdd("POST", "/api/pay/sync", (e) => {
  const L = require(`${__hooks}/lib.js`);
  const list = $app.findRecordsByFilter("payments",
    "user = {:u} && status != 'succeeded' && status != 'canceled'", "-created", 5, 0, { u: e.auth.id });
  list.forEach((rec) => {
    const p = L.yk("GET", "/payments/" + rec.getString("yk_id"));
    if (p.status === "succeeded" && p.paid) L.credit(p);
    else if (p.status !== rec.getString("status")) { rec.set("status", p.status); $app.save(rec); }
  });
  return e.json(200, { ok: true });
}, $apis.requireAuth("users"));
