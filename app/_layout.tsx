import { NavigationBar } from "expo-navigation-bar";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";

import AchievementToast from "@/components/AchievementToast";
import AppManager from "@/components/AppManager";
import HouseAd from "@/components/HouseAd";
import Modals from "@/components/Modals";
import { colors } from "@/components/theme";
import { persistor, store } from "@/store/store";

export default function RootLayout() {
  return (
    <Provider store={store}>
      <PersistGate persistor={persistor}>
        <StatusBar hidden />
        <NavigationBar hidden />
        <AppManager />
        <Stack
          screenOptions={{
            headerShown: false,
            gestureEnabled: false,
            animation: "fade",
            contentStyle: { backgroundColor: colors.bg },
          }}
        />
        <AchievementToast />
        <Modals />
        <HouseAd />
      </PersistGate>
    </Provider>
  );
}
