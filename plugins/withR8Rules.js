const fs = require("fs");
const path = require("path");
const { withDangerousMod } = require("expo/config-plugins");

/**
 * Al publicar, R8 recorta el código que cree sin usar. WorkManager y Room (los trae AdMob) crean clases por su
 * nombre nada más abrir la app, y R8 les borraba el constructor: la app se cerraba al instante. Solo pasa en la
 * versión publicada; en Expo Go no se nota.
 */
const RULES = `
# withR8Rules: se recorta lo que no se usa, pero no se cambian nombres, así nada que se busque por su nombre falla.
-dontobfuscate
# Clases que WorkManager, Room y App Startup crean por su nombre.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class * extends androidx.work.InputMerger { <init>(); }
-keep class * extends androidx.work.ListenableWorker { <init>(android.content.Context, androidx.work.WorkerParameters); }
-keep class * implements androidx.startup.Initializer { <init>(); }
# Compras (expo-iap / OpenIAP) y Play Juegos: se usan desde JS y desde los SDK de Google; no se recortan.
-keep class dev.hyo.openiap.** { *; }
-keep class expo.modules.iap.** { *; }
-keep class expo.modules.playgames.** { *; }
-keep class com.android.billingclient.** { *; }
-dontwarn dev.hyo.openiap.**
`;

module.exports = (config) =>
  withDangerousMod(config, [
    "android",
    (mod) => {
      const file = path.join(mod.modRequest.platformProjectRoot, "app", "proguard-rules.pro");
      const current = fs.readFileSync(file, "utf8");
      if (!current.includes("withR8Rules")) fs.writeFileSync(file, current + RULES);
      return mod;
    },
  ]);
