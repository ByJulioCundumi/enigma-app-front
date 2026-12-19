const fs = require("fs");
const path = require("path");
const { withDangerousMod, withGradleProperties } = require("expo/config-plugins");

/**
 * Al publicar, R8 recorta el código que cree sin usar. WorkManager y Room (los trae AdMob) crean clases por su
 * nombre nada más abrir la app, y R8 les borraba el constructor: la app se cerraba al instante. Solo pasa en la
 * versión publicada; en Expo Go no se nota.
 *
 * Play recomienda ofuscar y reducir recursos (menos memoria). Las librerías de Expo y React Native traen sus propias
 * reglas para ofuscar; aquí se añaden las de lo que se crea por su nombre. La reducción de recursos borraría las
 * imágenes y sonidos del juego, porque React Native los busca por nombre (getIdentifier): res/raw/keep.xml los guarda.
 * EAS guarda el mapping.txt (eas.json, buildArtifactPaths) para subirlo a Play y leer los fallos sin ofuscar.
 */
const RULES = `
# withR8Rules: se recorta y se ofusca. Los fallos guardan archivo y línea para leerlos con el mapping.txt.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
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

/** Lo que React Native y expo-audio buscan por su nombre: las imágenes y sonidos del juego (assets_… y node_modules_…). */
const KEEP = `<?xml version="1.0" encoding="utf-8"?>
<!-- Generado por plugins/withR8Rules.js: la reducción de recursos no borra lo que se carga por su nombre. -->
<resources xmlns:tools="http://schemas.android.com/tools"
  tools:keep="@drawable/assets_*,@drawable/node_modules_*,@raw/assets_*,@raw/node_modules_*" />
`;

const setProperty = (props, key, value) => {
  const found = props.find((p) => p.type === "property" && p.key === key);
  if (found) found.value = value;
  else props.push({ type: "property", key, value });
};

module.exports = (config) => {
  config = withGradleProperties(config, (mod) => {
    setProperty(mod.modResults, "android.enableMinifyInReleaseBuilds", "true");
    setProperty(mod.modResults, "android.enableShrinkResourcesInReleaseBuilds", "true");
    return mod;
  });
  return withDangerousMod(config, [
    "android",
    (mod) => {
      const app = path.join(mod.modRequest.platformProjectRoot, "app");
      const file = path.join(app, "proguard-rules.pro");
      const current = fs.readFileSync(file, "utf8");
      if (!current.includes("withR8Rules")) fs.writeFileSync(file, current + RULES);
      const raw = path.join(app, "src/main/res/raw");
      fs.mkdirSync(raw, { recursive: true });
      fs.writeFileSync(path.join(raw, "keep.xml"), KEEP);
      return mod;
    },
  ]);
};
