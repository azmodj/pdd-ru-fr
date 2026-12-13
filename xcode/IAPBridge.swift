//  IAPBridge.swift
//  Права Легко — achat « Accès à vie » via l'App Store (StoreKit 2, iOS 15 et plus).
//
//  Ce fichier relie la page web de l'appli (index.html) à l'achat intégré d'Apple.
//  La page envoie {a: "status" | "buy" | "restore"} au message handler "iap".
//  Le code natif répond en appelant window.iapUpdate({owned, price, state}).
//
//  Pour l'utiliser : une seule ligne à ajouter là où le WKWebView est créé :
//      IAPBridge.shared.attach(to: webView)

import StoreKit
import WebKit

@MainActor
final class IAPBridge: NSObject, WKScriptMessageHandler {

    static let shared = IAPBridge()

    /// Identifiant du produit, tel qu'il est écrit dans App Store Connect
    /// (Monétisation > Achats intégrés > life access > « ID du produit »).
    static let productID = "REMPLACER_PAR_ID_DU_PRODUIT"

    private weak var webView: WKWebView?
    private var product: Product?
    private var updatesTask: Task<Void, Never>?

    /// À appeler une fois, juste après la création du WKWebView.
    func attach(to webView: WKWebView) {
        self.webView = webView
        let controller = webView.configuration.userContentController
        controller.removeScriptMessageHandler(forName: "iap")
        controller.add(self, name: "iap")

        // Achats faits ailleurs (autre iPhone, remboursement, achat validé plus tard par un parent…)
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

        // Si la page était déjà chargée, on la recharge pour qu'elle voie le pont d'achat.
        if webView.url != nil {
            webView.reload()
        }
    }

    // MARK: - Messages venant de la page

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        let body = message.body as? [String: Any]
        let action = body?["a"] as? String ?? "status"
        Task {
            switch action {
            case "buy":     await buy()
            case "restore": await restore()
            default:        await sendStatus(state: nil)
            }
        }
    }

    // MARK: - StoreKit

    private func loadProduct() async -> Product? {
        if let product { return product }
        product = try? await Product.products(for: [Self.productID]).first
        return product
    }

    private func isOwned() async -> Bool {
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result,
               transaction.productID == Self.productID,
               transaction.revocationDate == nil {
                return true
            }
        }
        return false
    }

    private func buy() async {
        guard let product = await loadProduct() else {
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
        let owned = await isOwned()
        let price = await loadProduct()?.displayPrice ?? ""
        var info: [String: Any] = ["owned": owned, "price": price]
        if let state { info["state"] = state }
        guard let data = try? JSONSerialization.data(withJSONObject: info),
              let json = String(data: data, encoding: .utf8) else { return }
        webView?.evaluateJavaScript("window.iapUpdate&&window.iapUpdate(\(json));void 0",
                                    completionHandler: nil)
    }
}
