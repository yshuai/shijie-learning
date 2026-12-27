plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// A clean checkout supports debug builds. Release signing material is local.
val signingFolder = providers.environmentVariable("SJ_SIGN_DIR").orNull?.let { file(it) }
if (gradle.startParameter.taskNames.any { it.contains("release", ignoreCase = true) } && signingFolder == null) {
    throw GradleException("Set SJ_SIGN_DIR to a folder containing store.p12 and password (alias shijie).")
}

android {
    namespace = "app.shijie.study"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "app.shijie.study"
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        if (signingFolder != null) {
            create("distribution") {
                storeFile = signingFolder.resolve("store.p12")
                storePassword = signingFolder.resolve("password").readText().trim()
                keyAlias = "shijie"
                keyPassword = storePassword
            }
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.findByName("distribution")
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}
