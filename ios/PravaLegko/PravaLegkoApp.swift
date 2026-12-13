//  PravaLegkoApp.swift
//  Права Легко — point de départ de l'appli iPhone.
//  L'appli affiche la page web embarquée (dossier « www ») en plein écran.

import SwiftUI

@main
struct PravaLegkoApp: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 0.078, green: 0.055, blue: 0.125)
                    .ignoresSafeArea()
                AppWebView()
            }
            .preferredColorScheme(.dark)
        }
    }
}
