/// <reference path="../pb_data/types.d.ts" />
// Comptes Права Легко : champs d'accès payant + historique des paiements ЮKassa.
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  users.fields.add(new NumberField({ name: "premium_until" })); // fin de l'accès (millisecondes)
  users.fields.add(new BoolField({ name: "lifetime" }));         // accès à vie
  // l'utilisateur peut modifier son compte, mais jamais ses droits d'accès
  users.updateRule = "id = @request.auth.id && @request.body.premium_until:isset = false && @request.body.lifetime:isset = false";
  users.deleteRule = "id = @request.auth.id";
  app.save(users);

  const pay = new Collection({
    type: "base",
    name: "payments",
    fields: [
      { type: "text", name: "yk_id", required: true },
      { type: "relation", name: "user", collectionId: users.id, maxSelect: 1 },
      { type: "text", name: "plan" },
      { type: "text", name: "status" },
      { type: "number", name: "amount" },
      { type: "autodate", name: "created", onCreate: true },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_payments_yk ON payments (yk_id)"],
  });
  app.save(pay);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("payments"));
});
