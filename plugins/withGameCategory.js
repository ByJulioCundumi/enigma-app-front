const { withAndroidManifest, AndroidConfig } = require("expo/config-plugins");

/**
 * Declara la app como juego. Además de clasificarla bien, desde Android 16 es lo que
 * mantiene la orientación vertical en tabletas y plegables.
 */
module.exports = (config) =>
  withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    application.$["android:appCategory"] = "game";
    return mod;
  });
