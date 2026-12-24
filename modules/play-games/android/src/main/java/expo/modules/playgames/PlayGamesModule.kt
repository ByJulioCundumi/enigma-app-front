package expo.modules.playgames

import android.app.Activity
import android.content.pm.PackageManager
import com.google.android.gms.games.PlayGames
import com.google.android.gms.games.PlayGamesSdk
import com.google.android.gms.games.SnapshotsClient
import com.google.android.gms.games.snapshot.SnapshotMetadataChange
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Partidas guardadas de Google Play Juegos: una sola partida por jugador, que gana la más reciente. */
class PlayGamesModule : Module() {
  private var initialized = false

  override fun definition() = ModuleDefinition {
    Name("PlayGames")

    AsyncFunction("isAvailable") { hasAppId() }

    AsyncFunction("signIn") { interactive: Boolean, promise: Promise ->
      val activity = ready(promise) ?: return@AsyncFunction
      val client = PlayGames.getGamesSignInClient(activity)
      client.isAuthenticated.addOnCompleteListener { task ->
        val signedIn = task.isSuccessful && task.result.isAuthenticated
        if (signedIn || !interactive) {
          promise.resolve(signedIn)
        } else {
          client.signIn().addOnCompleteListener { result ->
            promise.resolve(result.isSuccessful && result.result.isAuthenticated)
          }
        }
      }
    }

    AsyncFunction("player") { promise: Promise ->
      val activity = ready(promise) ?: return@AsyncFunction
      PlayGames.getPlayersClient(activity).currentPlayer
        .addOnSuccessListener { player ->
          promise.resolve(mapOf("id" to player.playerId, "name" to player.displayName))
        }
        .addOnFailureListener { promise.resolve(null) }
    }

    // El SDK no permite cerrar sesión ni cambiar de cuenta desde el juego: se hace en Play Store.
    AsyncFunction("openPlayStore") {
      val activity = appContext.currentActivity
      val intent = activity?.packageManager?.getLaunchIntentForPackage("com.android.vending")
      try {
        if (intent != null) activity.startActivity(intent)
        intent != null
      } catch (e: Exception) {
        false
      }
    }

    AsyncFunction("load") { name: String, promise: Promise ->
      val activity = ready(promise) ?: return@AsyncFunction
      val client = PlayGames.getSnapshotsClient(activity)
      client.open(name, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED)
        .addOnSuccessListener { result ->
          val snapshot = result.data
          if (snapshot == null) {
            promise.resolve(null)
            return@addOnSuccessListener
          }
          val bytes = try { snapshot.snapshotContents.readFully() } catch (e: Exception) { ByteArray(0) }
          client.discardAndClose(snapshot)
          promise.resolve(if (bytes.isEmpty()) null else String(bytes, Charsets.UTF_8))
        }
        .addOnFailureListener { promise.reject(CodedException("ERR_LOAD", it.message ?: "load failed", it)) }
    }

    AsyncFunction("save") { name: String, data: String, description: String, promise: Promise ->
      val activity = ready(promise) ?: return@AsyncFunction
      val client = PlayGames.getSnapshotsClient(activity)
      client.open(name, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED)
        .addOnSuccessListener { result ->
          val snapshot = result.data
          if (snapshot == null) {
            promise.resolve(false)
            return@addOnSuccessListener
          }
          snapshot.snapshotContents.writeBytes(data.toByteArray(Charsets.UTF_8))
          val change = SnapshotMetadataChange.Builder().setDescription(description).build()
          client.commitAndClose(snapshot, change)
            .addOnSuccessListener { promise.resolve(true) }
            .addOnFailureListener { promise.reject(CodedException("ERR_SAVE", it.message ?: "save failed", it)) }
        }
        .addOnFailureListener { promise.reject(CodedException("ERR_SAVE", it.message ?: "save failed", it)) }
    }
  }

  /** El id de Play Juegos lo pone el plugin en el manifiesto; sin él, el SDK no debe iniciarse. */
  private fun hasAppId(): Boolean {
    val context = appContext.reactContext ?: return false
    return try {
      val info = context.packageManager.getApplicationInfo(context.packageName, PackageManager.GET_META_DATA)
      !info.metaData?.get(APP_ID_KEY)?.toString().isNullOrBlank()
    } catch (e: Exception) {
      false
    }
  }

  /** Inicia el SDK la primera vez y devuelve la actividad; si no se puede, rechaza la promesa. */
  private fun ready(promise: Promise): Activity? {
    val activity = appContext.currentActivity
    if (activity == null || !hasAppId()) {
      promise.reject(CodedException("ERR_UNAVAILABLE", "Play Games is not available", null))
      return null
    }
    if (!initialized) {
      PlayGamesSdk.initialize(activity.applicationContext)
      initialized = true
    }
    return activity
  }

  companion object {
    private const val APP_ID_KEY = "com.google.android.gms.games.APP_ID"
  }
}
