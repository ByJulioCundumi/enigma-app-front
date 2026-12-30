import { Linking } from "react-native";

import { reminderPlan } from "@/data/reminders";
import { loadNotifications } from "./notificationsNative";

/** Canal de Android: así el jugador también puede callarlos o cambiarlos desde los ajustes del teléfono. */
const CHANNEL = "reminders";
const ID = "reminder-";

type Notice = { title: string; body: string };
export type Reminder = Notice & {
  channel: string;
  /** El aviso de la noche en que se acabaría la racha, y la racha de la que habla. */
  streak: Notice & { days: number; lastDay: number };
};

/** En la web no hay avisos: no se ofrecen. */
export const remindersAvailable = () => loadNotifications() !== null;

export const remindersAllowed = async () => {
  const api = loadNotifications();
  if (!api) return false;
  return (await api.getPermissionsAsync().catch(() => null))?.granted === true;
};

/** Pide el permiso de Android. Si ya lo negó para siempre, Android no vuelve a preguntar: se abren los ajustes de la app. */
export const askReminders = async (channel: string): Promise<boolean> => {
  const api = loadNotifications();
  if (!api) return false;
  try {
    // En Android 13 la pregunta del sistema solo sale si ya existe un canal.
    await createChannel(api, channel);
    const now = await api.getPermissionsAsync();
    if (now.granted) return true;
    if (!now.canAskAgain) {
      Linking.openSettings().catch(() => {});
      return false;
    }
    return (await api.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
};

/** Importancia alta: el aviso asoma arriba un momento, como los de los mensajes. */
const createChannel = (api: NonNullable<ReturnType<typeof loadNotifications>>, name: string) =>
  api.setNotificationChannelAsync(CHANNEL, { name, importance: api.AndroidImportance.HIGH, vibrationPattern: [0, 160], showBadge: false });

let last: Promise<unknown> = Promise.resolve();
/** En orden: dos cambios seguidos nunca dejan avisos repetidos. */
const inOrder = (task: () => Promise<unknown>) => (last = last.then(task, task).catch(() => {}));

/**
 * Deja programados en el teléfono los avisos con el enigma pendiente, contando desde ahora, o los quita con null. Todos
 * llevan un nombre fijo: los nuevos sustituyen a los anteriores.
 */
export const scheduleReminders = (reminder: Reminder | null) =>
  inOrder(async () => {
    const api = loadNotifications();
    if (!api) return;
    await api.cancelAllScheduledNotificationsAsync();
    if (!reminder) return;
    // Los que ya salieron sobran: el jugador está aquí.
    await api.dismissAllNotificationsAsync();
    await createChannel(api, reminder.channel);
    for (const [i, { at: date, streak }] of reminderPlan(new Date(), reminder.streak).entries()) {
      const { title, body } = streak ? reminder.streak : reminder;
      await api.scheduleNotificationAsync({
        identifier: `${ID}${i}`,
        // Si no abre ninguno en varios días, se ven juntos y no uno debajo de otro.
        content: { title, body, threadIdentifier: CHANNEL },
        trigger: { type: api.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
      });
    }
  });
