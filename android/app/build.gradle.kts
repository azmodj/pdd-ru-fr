plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "ch.azmo.pravalegko"
    compileSdk = 36

    defaultConfig {
        applicationId = "ch.azmo.pravalegko"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    // le site (index.html, q.json, img/…) est copié dans l'app à chaque compilation
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("generated/site"))
}

val copySite by tasks.registering(Sync::class) {
    from(rootProject.projectDir.parentFile) {
        exclude("android/**", "ios/**", "server/**", ".git/**", ".github/**", "README.md", ".nojekyll", "**/.DS_Store")
    }
    into(layout.buildDirectory.dir("generated/site/www"))
}
tasks.named("preBuild") { dependsOn(copySite) }

dependencies {
    implementation("androidx.core:core-ktx:1.16.0")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("com.android.billingclient:billing-ktx:8.0.0")
}
