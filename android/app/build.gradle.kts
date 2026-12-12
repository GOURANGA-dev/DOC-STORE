plugins {
    id("com.android.application")
}

val compileSdkVer = rootProject.extra["compileSdkVersion"] as Int
val minSdkVer = rootProject.extra["minSdkVersion"] as Int
val targetSdkVer = rootProject.extra["targetSdkVersion"] as Int
val androidxAppCompatVersion = rootProject.extra["androidxAppCompatVersion"] as String
val androidxCoordinatorLayoutVersion = rootProject.extra["androidxCoordinatorLayoutVersion"] as String
val coreSplashScreenVersion = rootProject.extra["coreSplashScreenVersion"] as String
val junitVersion = rootProject.extra["junitVersion"] as String
val androidxJunitVersion = rootProject.extra["androidxJunitVersion"] as String
val androidxEspressoCoreVersion = rootProject.extra["androidxEspressoCoreVersion"] as String

android {
    namespace = "com.docstore.vault"
    compileSdk = compileSdkVer

    defaultConfig {
        applicationId = "com.docstore.vault"
        minSdk = minSdkVer
        targetSdk = targetSdkVer
        versionCode = 1
        versionName = "1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    androidResources {
        // Files and dirs to omit from the packaged assets dir, modified to accommodate modern web apps.
        // Default: https://android.googlesource.com/platform/frameworks/base/+/282e181b58cf72b6ca770dc7ca5f91f135444502/tools/aapt/AaptAssets.cpp#61
        ignoreAssetsPattern = "!.svn:!.git:!.ds_store:!*.scc:.*:!CVS:!thumbs.db:!picasa.ini:!*~"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
}

repositories {
    flatDir {
        dirs("../capacitor-cordova-android-plugins/src/main/libs", "libs")
    }
}

dependencies {
    implementation(fileTree(mapOf("include" to listOf("*.jar"), "dir" to "libs")))
    implementation("androidx.appcompat:appcompat:$androidxAppCompatVersion")
    implementation("androidx.coordinatorlayout:coordinatorlayout:$androidxCoordinatorLayoutVersion")
    implementation("androidx.core:core-splashscreen:$coreSplashScreenVersion")
    implementation(project(":capacitor-android"))
    testImplementation("junit:junit:$junitVersion")
    androidTestImplementation("androidx.test.ext:junit:$androidxJunitVersion")
    androidTestImplementation("androidx.test.espresso:espresso-core:$androidxEspressoCoreVersion")
    implementation(project(":capacitor-cordova-android-plugins"))
}

apply(from = "capacitor.build.gradle")

if (file("google-services.json").exists() && file("google-services.json").readText().isNotBlank()) {
    apply(plugin = "com.google.gms.google-services")
} else {
    logger.info("google-services.json not found, google-services plugin not applied. Push Notifications won't work")
}
