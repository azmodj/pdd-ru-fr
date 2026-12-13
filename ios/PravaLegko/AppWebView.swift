//  AppWebView.swift
//  Права Легко — affiche l'appli web embarquée et relie l'achat intégré.
//
//  Les fichiers de l'appli (index.html, q.json, images, sons…) sont dans le dossier « www »
//  copié dans l'appli. Ils sont servis à la page sous l'adresse pravalegko://localhost/…,
//  ce qui permet à la page de lire ses fichiers et de garder la progression (localStorage),
//  sans Internet.

import SwiftUI
import WebKit
import UniformTypeIdentifiers

struct AppWebView: UIViewRepresentable {

    static let scheme = "pravalegko"
    static let startURL = URL(string: "pravalegko://localhost/index.html")!
    static let background = UIColor(red: 0.078, green: 0.055, blue: 0.125, alpha: 1)

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(LocalFiles(), forURLScheme: Self.scheme)
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = Self.background
        webView.scrollView.backgroundColor = Self.background
        webView.scrollView.bounces = false
        webView.uiDelegate = context.coordinator
        webView.navigationDelegate = context.coordinator

        // Achat « Accès à vie » : à brancher avant de charger la page.
        IAPBridge.shared.attach(to: webView)

        webView.load(URLRequest(url: Self.startURL))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    // MARK: - Liens et fenêtres

    @MainActor
    final class Coordinator: NSObject, WKUIDelegate, WKNavigationDelegate {

        /// Liens qui ouvrent une nouvelle fenêtre (confidentialité, conditions…) : ouverts dans Safari.
        func webView(_ webView: WKWebView,
                     createWebViewWith configuration: WKWebViewConfiguration,
                     for navigationAction: WKNavigationAction,
                     windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = navigationAction.request.url {
                openOutside(url)
            }
            return nil
        }

        /// Adresses internet (http, https, mail) : ouvertes hors de l'appli.
        func webView(_ webView: WKWebView,
                     decidePolicyFor navigationAction: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let url = navigationAction.request.url, let scheme = url.scheme?.lowercased() else {
                return .allow
            }
            if scheme == "http" || scheme == "https" || scheme == "mailto" || scheme == "tel" {
                UIApplication.shared.open(url, options: [:], completionHandler: nil)
                return .cancel
            }
            return .allow
        }

        /// Si le moteur web s'arrête (manque de mémoire), on recharge la page.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            webView.reload()
        }

        private func openOutside(_ url: URL) {
            var target = url
            if url.scheme == AppWebView.scheme {
                // Les pages publiques (confidentialité, conditions) sont aussi en ligne.
                target = URL(string: "https://azmodj.github.io/pdd-ru-fr" + url.path) ?? url
            }
            UIApplication.shared.open(target, options: [:], completionHandler: nil)
        }
    }
}

// MARK: - Fichiers de l'appli servis à la page

@MainActor
final class LocalFiles: NSObject, WKURLSchemeHandler {

    private let root: URL = Bundle.main.resourceURL!.appendingPathComponent("www", isDirectory: true)

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else {
            urlSchemeTask.didFailWithError(URLError(.badURL))
            return
        }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let file = root.appendingPathComponent(String(path.dropFirst()))

        // On refuse tout chemin qui sortirait du dossier « www ».
        guard file.standardizedFileURL.path.hasPrefix(root.standardizedFileURL.path),
              let data = try? Data(contentsOf: file) else {
            let response = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1",
                                           headerFields: ["Content-Type": "text/plain", "Content-Length": "0"])!
            urlSchemeTask.didReceive(response)
            urlSchemeTask.didReceive(Data())
            urlSchemeTask.didFinish()
            return
        }

        var mime = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        if mime.hasPrefix("text/") || mime == "application/json" || mime.hasSuffix("javascript") {
            mime += "; charset=utf-8"
        }
        var headers: [String: String] = [
            "Content-Type": mime,
            "Accept-Ranges": "bytes",
            "Cache-Control": "no-cache",
            "Access-Control-Allow-Origin": "*"
        ]
        var status = 200
        var body = data

        // Les sons (mp3) sont demandés par morceaux.
        if let rangeHeader = urlSchemeTask.request.value(forHTTPHeaderField: "Range"),
           let range = Self.byteRange(rangeHeader, count: data.count) {
            body = data.subdata(in: range.lowerBound..<(range.upperBound + 1))
            status = 206
            headers["Content-Range"] = "bytes \(range.lowerBound)-\(range.upperBound)/\(data.count)"
        }
        headers["Content-Length"] = String(body.count)

        let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)!
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(body)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}

    private static func byteRange(_ header: String, count: Int) -> ClosedRange<Int>? {
        guard count > 0, header.hasPrefix("bytes=") else { return nil }
        guard let first = header.dropFirst(6).split(separator: ",").first else { return nil }
        let parts = first.split(separator: "-", omittingEmptySubsequences: false)
        guard parts.count == 2 else { return nil }
        let start = Int(parts[0].trimmingCharacters(in: .whitespaces))
        let end = Int(parts[1].trimmingCharacters(in: .whitespaces))
        let low: Int
        let high: Int
        if let start {
            low = start
            high = min(end ?? count - 1, count - 1)
        } else if let end {
            low = max(0, count - end)
            high = count - 1
        } else {
            return nil
        }
        guard low <= high, low < count else { return nil }
        return low...high
    }
}
