import Foundation
import StoreKit
import WebKit

/// Achats Apple (StoreKit 2) pour Права Легко.
/// La page web envoie {ready}, {buy: id} ou {restore}, et reçoit PAY.native({...}).
/// Les produits sont à créer dans App Store Connect avec exactement ces identifiants.
@MainActor
final class Store: NSObject {
    static let ids = [
        "ch.azmo.pravalegko.week",
        "ch.azmo.pravalegko.month",
        "ch.azmo.pravalegko.3months",
        "ch.azmo.pravalegko.lifetime",
    ]

    weak var web: WKWebView?
    private var products: [Product] = []
    private var premium = false
    private var updates: Task<Void, Never>?

    func start() {
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let t) = result { await t.finish() }
                await self?.refresh()
            }
        }
        Task { await load(); await refresh() }
    }

    private func load() async {
        products = (try? await Product.products(for: Store.ids)) ?? []
        send()
    }

    private func refresh() async {
        var active = false
        for await result in Transaction.currentEntitlements {
            guard case .verified(let t) = result, t.revocationDate == nil else { continue }
            if let end = t.expirationDate, end < Date() { continue }
            active = true
        }
        premium = active
        send()
    }

    private func buy(_ id: String) async {
        guard let product = products.first(where: { $0.id == id }) else { send(done: "error"); return }
        do {
            switch try await product.purchase() {
            case .success(let verification):
                if case .verified(let t) = verification { await t.finish() }
                await refresh()
                send(done: "ok")
            case .userCancelled:
                send(done: "cancel")
            case .pending:
                send(done: "cancel")
            @unknown default:
                send(done: "cancel")
            }
        } catch {
            send(done: "error")
        }
    }

    private func restore() async {
        try? await AppStore.sync()
        await refresh()
        send(done: "ok")
    }

    func handle(_ body: Any) {
        guard let msg = body as? [String: Any] else { return }
        if msg["ready"] != nil {
            if products.isEmpty { Task { await load(); await refresh() } } else { send() }
        } else if let id = msg["buy"] as? String {
            Task { await buy(id) }
        } else if msg["restore"] != nil {
            Task { await restore() }
        }
    }

    private func send(done: String? = nil) {
        var list: [String: Any] = [:]
        for p in products { list[p.id] = ["price": p.displayPrice, "title": p.displayName] }
        var payload: [String: Any] = ["premium": premium, "products": list]
        if let done { payload["done"] = done }
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else { return }
        web?.evaluateJavaScript("window.PAY&&PAY.native(\(json))")
    }
}

/// Relais entre la page web et Store (évite un cycle de rétention avec WKUserContentController).
final class StoreBridge: NSObject, WKScriptMessageHandler {
    let store: Store
    init(store: Store) { self.store = store }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        let body = message.body
        Task { @MainActor in store.handle(body) }
    }
}
