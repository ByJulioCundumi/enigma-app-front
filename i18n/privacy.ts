// La misma política que publica la web (jctoolsdev-web, src/enigma.ts → ENIGMA_DOCS.privacy), sección por sección y
// con el mismo texto; la web añade al final «Contacto» con el correo, y aquí está como última sección.
// Si cambia una, hay que cambiar la otra y lo declarado en «Seguridad de los datos» de Google Play.
const EMAIL = "jctoolsdev@gmail.com";
const PARTNERS = "https://policies.google.com/technologies/partner-sites";
const GOOGLE_PRIVACY = "https://policies.google.com/privacy";

export interface PolicySection {
  h: string;
  p?: string[];
  list?: string[];
}

/** Las políticas completas en jctoolsdev.com: la app las enlaza al final de la política (solo en la app). */
const SITE = "https://jctoolsdev.com/enigma";
export interface PolicyLink {
  label: string;
  url: string;
}

export const PRIVACY: Record<"es" | "en", { updated: string; sections: PolicySection[]; more: string; links: PolicyLink[] }> = {
  es: {
    updated: "Enigma: 4 pistas, 1 palabra · Última actualización: 2026-12-29",
    sections: [
      { h: "Responsable", p: [`Enigma: 4 pistas, 1 palabra es un juego para Android desarrollado y publicado por JC Tools Dev, un proyecto de desarrollo independiente. Contacto: ${EMAIL}.`] },
      { h: "Qué guarda el juego", p: ["Tu nivel, energía, idioma y ajustes se guardan en tu dispositivo. No hay registro en el juego, y estos datos no se envían a ningún servidor mío."] },
      { h: "Guardado en la nube (Google Play Juegos)", p: ["Si inicias sesión en Google Play Juegos, el juego guarda una copia de tu progreso en tu cuenta de Google con la función de partidas guardadas: el progreso de cada idioma (nivel, orden de los niveles y datos de tus logros, como la racha o los niveles sin ayudas), la energía, las compras ya sumadas, si tienes Plus y si viste el tutorial. Sirve para recuperar tu progreso al cambiar de teléfono o reinstalar.", `Esa copia la guarda y la procesa Google según su política de privacidad (${GOOGLE_PRIVACY}). El juego lee tu identificador y tu nombre de jugador solo para saber en qué cuenta se guarda y mostrártelo; se quedan en tu dispositivo. Yo no tengo servidores ni acceso a tu cuenta. Si no inicias sesión, el juego funciona igual, solo que sin nube.`] },
      { h: "Anuncios (Google AdMob)", p: ["El juego muestra anuncios de Google AdMob. Para mostrar y medir anuncios y evitar fraudes, Google puede recoger el identificador de publicidad, la dirección IP (y con ella una ubicación aproximada), información del dispositivo, interacciones con los anuncios y datos de rendimiento. El juego pide anuncios no personalizados.", `Donde la ley lo exige, el juego te pide consentimiento antes de mostrar anuncios y puedes cambiarlo en Ajustes. Cómo usa Google estos datos: ${PARTNERS}`] },
      { h: "Compras", p: ["Plus y los paquetes de energía se compran con Google Play, que procesa el pago. No recibo ni guardo los datos de tu medio de pago; el juego solo recibe la confirmación de la compra para activar Plus o sumar la energía. Al abrir el juego se consulta a Google Play qué compras siguen vigentes: si Plus se reembolsa o se anula, el juego lo quita."] },
      { h: "Permisos", list: ["Internet y estado de la red: anuncios, compras y guardado en la nube.", "Vibración: avisos del juego.", "Identificador de publicidad (AD_ID): lo usan los anuncios.", "Notificaciones e inicio con el teléfono: solo si activas los recordatorios. Los crea tu teléfono, no se envía nada, y puedes quitarlos en Ajustes.", "Facturación de Google Play: compras de Plus y de energía.", "El juego no accede a tu micrófono, cámara, contactos, archivos ni ubicación precisa."] },
      { h: "Borrar tus datos", p: ["Borra los datos de la app en los ajustes de Android o desinstálala. También puedes empezar de cero dentro del juego, en Ajustes → «Gestionar progreso»: borra los niveles y logros de un idioma o de todos, en el dispositivo y en la nube. La copia entera de la nube se borra desde la configuración de Google Play Juegos o de tu cuenta de Google. También puedes restablecer o eliminar tu identificador de publicidad en los ajustes de Android."] },
      { h: "Menores", p: ["El juego está dirigido a mayores de 13 años y no recojo a sabiendas datos de menores de esa edad."] },
      { h: "Cambios", p: ["Si esta política cambia, publicaré la nueva versión en esta página con su fecha de actualización."] },
      { h: "Contacto", p: [EMAIL] },
    ],
    more: "Políticas completas en la web",
    links: [
      { label: "Política de privacidad", url: `${SITE}/privacy` },
      { label: "Términos de uso", url: `${SITE}/terms` },
      { label: "Ayuda y contacto", url: `${SITE}/support` },
    ],
  },
  en: {
    updated: "Enigma: 4 Clues, 1 Word · Last updated: 2026-12-29",
    sections: [
      { h: "Who is responsible", p: [`Enigma: 4 Clues, 1 Word is an Android game developed and published by JC Tools Dev, an independent development project. Contact: ${EMAIL}.`] },
      { h: "What the game stores", p: ["Your level, energy, language and settings are stored on your device. There is no sign-up in the game, and this data is not sent to any server of mine."] },
      { h: "Cloud save (Google Play Games)", p: ["If you sign in to Google Play Games, the game keeps a copy of your progress in your Google account using saved games: your progress in each language (level, level order and achievement data such as streaks or levels solved without help), energy, purchases already credited, whether you have Plus and whether you saw the tutorial. It lets you get your progress back when you change phones or reinstall.", `Google stores and processes that copy under its privacy policy (${GOOGLE_PRIVACY}). The game reads your player ID and player name only to know which account is used and to show it to you; they stay on your device. I have no servers and no access to your account. If you do not sign in, the game works the same, just without the cloud.`] },
      { h: "Ads (Google AdMob)", p: ["The game shows Google AdMob ads. To show and measure ads and prevent fraud, Google may collect the advertising ID, IP address (and from it an approximate location), device information, ad interactions and performance data. The game requests non-personalized ads.", `Where the law requires it, the game asks for your consent before showing ads, and you can change it in Settings. How Google uses this data: ${PARTNERS}`] },
      { h: "Purchases", p: ["Plus and the energy packs are bought through Google Play, which processes the payment. I never receive or store your payment details; the game only gets the purchase confirmation to turn on Plus or add the energy. When the game opens it asks Google Play which purchases are still valid: if Plus is refunded or voided, the game removes it."] },
      { h: "Permissions", list: ["Internet and network state: ads, purchases and cloud save.", "Vibration: in-game feedback.", "Advertising ID (AD_ID): used by ads.", "Notifications and start with the phone: only if you turn on reminders. Your phone creates them, nothing is sent, and you can turn them off in Settings.", "Google Play billing: Plus and energy purchases.", "The game does not access your microphone, camera, contacts, files or precise location."] },
      { h: "Deleting your data", p: ["Clear the app’s data in Android settings or uninstall it. You can also start over inside the game, in Settings → “Manage progress”: it erases the levels and achievements of one language or all of them, on the device and in the cloud. The whole cloud copy is deleted from the Google Play Games settings or your Google account. You can also reset or delete your advertising ID in Android settings."] },
      { h: "Children", p: ["The game is intended for people over 13, and I do not knowingly collect data from younger children."] },
      { h: "Changes", p: ["If this policy changes, I will publish the new version on this page with its update date."] },
      { h: "Contact", p: [EMAIL] },
    ],
    more: "Full policies on the website",
    links: [
      { label: "Privacy policy", url: `${SITE}/privacy` },
      { label: "Terms of use", url: `${SITE}/terms` },
      { label: "Help and contact", url: `${SITE}/support` },
    ],
  },
};
