import SwiftUI
import WebKit
import UniformTypeIdentifiers

// Права Легко — enveloppe iOS de l'application web.
// Les fichiers du site (index.html, q.json, img/…) sont copiés dans l'app
// au moment de la compilation (phase « Copier le site web »), puis servis
// hors ligne via l'adresse app://localhost/.

private let fond = Color(red: 0x16 / 255, green: 0x0B / 255, blue: 0x1F / 255)

@main
struct PravaLegkoApp: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                fond.ignoresSafeArea()
                WebView()
            }
            .preferredColorScheme(.dark)
        }
    }
}

struct WebView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(LocalFiles(), forURLScheme: "app")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.addUserScript(
            WKUserScript(source: "window.PRAVA_NATIVE=true;",
                         injectionTime: .atDocumentStart,
                         forMainFrameOnly: true))
        config.userContentController.add(StoreBridge(store: context.coordinator.store), name: "iap")

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = UIColor(fond)
        web.scrollView.backgroundColor = UIColor(fond)
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator
        context.coordinator.store.web = web
        context.coordinator.store.start()
        web.load(URLRequest(url: URL(string: "app://localhost/index.html")!))
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    @MainActor final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        let store = Store()
        // Les liens externes (http/https, mail, tel) s'ouvrent hors de l'app.
        func webView(_ webView: WKWebView,
                     decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if let url = action.request.url, url.scheme != "app", url.scheme != "about" {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }

        func webView(_ webView: WKWebView,
                     createWebViewWith configuration: WKWebViewConfiguration,
                     for action: WKNavigationAction,
                     windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = action.request.url { UIApplication.shared.open(url) }
            return nil
        }

        // Si le système libère la page en arrière-plan, on la recharge.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            webView.reload()
        }
    }
}

/// Sert les fichiers du dossier « www » de l'app, avec prise en charge des
/// requêtes partielles (Range) nécessaires à la lecture des sons.
final class LocalFiles: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("www")

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let file = root.appendingPathComponent(String(path.dropFirst()))

        guard let data = try? Data(contentsOf: file) else {
            let r = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: [:])!
            task.didReceive(r)
            task.didFinish()
            return
        }

        let mime = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType
            ?? "application/octet-stream"
        var headers = ["Content-Type": mime, "Cache-Control": "no-cache", "Accept-Ranges": "bytes"]
        var status = 200
        var body = data

        if let range = task.request.value(forHTTPHeaderField: "Range"),
           range.hasPrefix("bytes="), !data.isEmpty {
            let parts = range.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false)
            let start = Int(parts.first ?? "") ?? 0
            var end = data.count - 1
            if parts.count > 1, let e = Int(parts[1]) { end = min(e, data.count - 1) }
            if start <= end {
                body = data.subdata(in: start..<(end + 1))
                status = 206
                headers["Content-Range"] = "bytes \(start)-\(end)/\(data.count)"
            }
        }
        headers["Content-Length"] = String(body.count)

        let r = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)!
        task.didReceive(r)
        task.didReceive(body)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
