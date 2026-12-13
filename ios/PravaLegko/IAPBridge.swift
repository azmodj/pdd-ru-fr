//  IAPBridge.swift
//  Права Легко — achats intégrés via l'App Store (StoreKit 2, iOS 15 et plus).
//
//  Quatre formules, à créer dans App Store Connect avec exactement ces identifiants :
//    com.azmo.pdd.week     abonnement 1 semaine
//    com.azmo.pdd.month    abonnement 1 mois
//    com.azmo.pdd.3months  abonnement 3 mois
//    com.azmo.pdd.life     achat unique « accès à vie » (non consommable)
//
//  La page envoie {a: "status" | "buy" | "restore", id?: "<produit>"} au message handler "iap".
//  Le code natif répond en appelant window.iapUpdate({owned, products:[{id, price}], state}).

import StoreKit
import WebKit

@MainActor
final class IAPBridge: NSObject, WKScriptMessageHandler {

    static let shared = IAPBridge()

    static let productIDs = [
        "com.azmo.pdd.week",
        "com.azmo.pdd.month",
        "com.azmo.pdd.3months",
        "com.azmo.pdd.life"
    ]

    private weak var webView: WKWebView?
    private var products: [String: Product] = [:]
    private var updatesTask: Task<Void, Never>?

    /// À appeler une fois, juste après la création du WKWebView et avant de charger la page.
    func attach(to webView: WKWebView) {
        self.webView = webView
        let controller = webView.configuration.userContentController
        controller.removeScriptMessageHandler(forName: "iap")
        controller.add(self, name: "iap")

        // Achats faits ailleurs, renouvellements, remboursements, achats validés plus tard…
        if updatesTask == nil {
            updatesTask = Task { [weak self] in
                for await result in Transaction.updates {
                    if case .verified(let transaction) = result {
                        await transaction.finish()
                    }
                    await self?.sendStatus(state: nil)
                }
            }
        }

        if webView.url != nil {
            webView.reload()
        }
    }

    // MARK: - Messages venant de la page

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        let body = message.body as? [String: Any]
        let action = body?["a"] as? String ?? "status"
        let productID = body?["id"] as? String ?? "com.azmo.pdd.life"
        Task {
            switch action {
            case "buy":     await buy(productID)
            case "restore": await restore()
            default:        await sendStatus(state: nil)
            }
        }
    }

    // MARK: - StoreKit

    private func loadProducts() async {
        if products.count == Self.productIDs.count { return }
        if let list = try? await Product.products(for: Self.productIDs) {
            for product in list {
                products[product.id] = product
            }
        }
    }

    private func isOwned() async -> Bool {
        for await result in Transaction.currentEntitlements {
            guard case .verified(let transaction) = result,
                  Self.productIDs.contains(transaction.productID),
                  transaction.revocationDate == nil else { continue }
            if let expiration = transaction.expirationDate, expiration < Date() { continue }
            return true
        }
        return false
    }

    private func buy(_ productID: String) async {
        await loadProducts()
        guard let product = products[productID] else {
            await sendStatus(state: "error")
            return
        }
        do {
            let result = try await product.purchase()
            switch result {
            case .success(let verification):
                if case .verified(let transaction) = verification {
                    await transaction.finish()
                    await sendStatus(state: "ok")
                } else {
                    await sendStatus(state: "error")
                }
            case .pending:
                await sendStatus(state: "pending")
            case .userCancelled:
                await sendStatus(state: "cancel")
            @unknown default:
                await sendStatus(state: "error")
            }
        } catch {
            await sendStatus(state: "error")
        }
    }

    private func restore() async {
        try? await AppStore.sync()
        let owned = await isOwned()
        await sendStatus(state: owned ? "restored" : "none")
    }

    // MARK: - Réponse à la page

    private func sendStatus(state: String?) async {
        await loadProducts()
        let owned = await isOwned()
        let list: [[String: String]] = Self.productIDs.compactMap { id in
            guard let product = products[id] else { return nil }
            return ["id": id, "price": product.displayPrice]
        }
        var info: [String: Any] = ["owned": owned, "products": list]
        if let state { info["state"] = state }
        guard let data = try? JSONSerialization.data(withJSONObject: info),
              let json = String(data: data, encoding: .utf8) else { return }
        webView?.evaluateJavaScript("window.iapUpdate&&window.iapUpdate(\(json));void 0",
                                    completionHandler: nil)
    }
}
