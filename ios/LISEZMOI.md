# Права Легко — projet Xcode

Ouvrir `PravaLegko.xcodeproj` dans Xcode.

- `PravaLegko/www` : copie de l'appli web (index.html, questions, images, sons). L'appli fonctionne hors ligne.
- `PravaLegko/AppWebView.swift` : affiche la page web et sert les fichiers du dossier `www`.
- `PravaLegko/IAPBridge.swift` : achats intégrés. Quatre formules : `com.azmo.pdd.week` (1 semaine, 190 ₽), `com.azmo.pdd.month` (1 mois, 490 ₽), `com.azmo.pdd.3months` (3 mois, 990 ₽), `com.azmo.pdd.life` (à vie, 1490 ₽).
- Version gratuite : billet 1 et le premier examen blanc. Tout le reste ouvre l'écran d'achat.
- `PravaLegko/Products.storekit` : achats de test. Quand l'appli est lancée depuis Xcode, les achats passent par ce fichier (aucun vrai paiement). Pour la version App Store, les quatre produits doivent exister dans App Store Connect avec les mêmes identifiants.
- Identifiant de l'appli (bundle) : `com.azmo.pdd`. Version 1.0, build 2.
