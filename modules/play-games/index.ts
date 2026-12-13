import { requireOptionalNativeModule } from "expo";

/**
 * Partidas guardadas de Google Play Juegos (solo Android, en builds propias).
 * En Expo Go y en la web el módulo no existe y vale null: la app sigue sin nube.
 */
export interface PlayGamesModule {
  /** true si la app tiene configurado el id de Play Juegos (plugin withPlayGames). */
  isAvailable(): Promise<boolean>;
  /** Comprueba la sesión; con `interactive` muestra el inicio de sesión de Google si hace falta. */
  signIn(interactive: boolean): Promise<boolean>;
  /** Contenido de la partida guardada, o null si aún no hay. */
  load(name: string): Promise<string | null>;
  save(name: string, data: string, description: string): Promise<boolean>;
}

export default requireOptionalNativeModule<PlayGamesModule>("PlayGames");
