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
  /** El jugador con la sesión iniciada: su id en este juego y el nombre que ve en Play Juegos. */
  player(): Promise<{ id: string; name: string } | null>;
  /** Abre Play Store, donde se cambia la cuenta de los juegos. Devuelve false si no se pudo. */
  openPlayStore(): Promise<boolean>;
  /** Contenido de la partida guardada, o null si aún no hay. */
  load(name: string): Promise<string | null>;
  save(name: string, data: string, description: string): Promise<boolean>;
}

export default requireOptionalNativeModule<PlayGamesModule>("PlayGames");
