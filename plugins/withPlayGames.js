const { AndroidConfig, withAndroidManifest, withStringsXml } = require("expo/config-plugins");

const META = "com.google.android.gms.games.APP_ID";
const STRING = "game_services_project_id";

/**
 * Enlaza la app con Google Play Juegos para guardar la partida en la nube.
 * `projectId` es el «ID del proyecto» de Play Console → Play Juegos → Configuración.
 * Sin él la app funciona igual, solo que sin nube.
 */
module.exports = (config, { projectId } = {}) => {
  const id = String(projectId ?? "").trim();
  if (!id) return config;
  config = withStringsXml(config, (mod) => {
    mod.modResults = AndroidConfig.Strings.setStringItem(
      [{ $: { name: STRING, translatable: "false" }, _: id }],
      mod.modResults
    );
    return mod;
  });
  return withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, META, `@string/${STRING}`);
    return mod;
  });
};
