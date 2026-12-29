/** Se carga al usarlo. En Expo Go los avisos del propio teléfono funcionan; solo faltan los que envía un servidor. */
export const loadNotifications = (): typeof import("expo-notifications") | null => require("expo-notifications");
