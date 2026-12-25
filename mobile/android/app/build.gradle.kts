import java.util.Properties
import java.security.KeyStore
import java.security.cert.CertificateFactory

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val releasePropertiesFile = rootProject.file("signing/release.properties")
val releaseProperties = Properties().apply {
    if (releasePropertiesFile.isFile) releasePropertiesFile.inputStream().use { load(it) }
}

android {
    namespace = "com.devvishal12.expense_app"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "com.devvishal12.expense_app"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        if (releasePropertiesFile.isFile) {
            create("release") {
                storeFile = rootProject.file("signing/expense-release.p12")
                storeType = "PKCS12"
                storePassword = releaseProperties.getProperty("storePassword")
                keyAlias = "expense-release"
                keyPassword = storePassword
            }
        }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs.findByName("release")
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


tasks.register("requireExpenseSigning") {
    doLast {
        check(releasePropertiesFile.isFile && rootProject.file("signing/expense-release.p12").isFile) {
            "Restore the registered Expense release key before building an Android release."
        }
        val store = KeyStore.getInstance("PKCS12")
        val password = requireNotNull(releaseProperties.getProperty("storePassword"))
        rootProject.file("signing/expense-release.p12").inputStream().use {
            store.load(it, password.toCharArray())
        }
        val expected = rootProject.file("expense-release-public.pem").inputStream().use {
            CertificateFactory.getInstance("X.509").generateCertificate(it)
        }
        val actual = store.getCertificate("expense-release")
        check(store.isKeyEntry("expense-release") && actual == expected) {
            "This signing key does not match the registered Expense release certificate."
        }
    }
}
tasks.matching { it.name == "preReleaseBuild" }.configureEach {
    dependsOn("requireExpenseSigning")
}
