import AsyncStorage from "@react-native-async-storage/async-storage";
import { combineReducers, configureStore, type ThunkAction, type UnknownAction } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { persistReducer, persistStore } from "redux-persist";

import { migrateSavedGame, SAVE_VERSION } from "./migrate";
import { randomSeed } from "@/data/levels";
import { accountReducer, deviceLanguage, diaryReducer, energyReducer, helpsReducer, languageReducer, musicReducer, prefsReducer, progressReducer, remindersReducer, reviewReducer, triesReducer, tutorialReducer, uiReducer, usedReducer, vipReducer } from "./slices";

const rootReducer = combineReducers({
  account: accountReducer,
  diary: diaryReducer,
  energy: energyReducer,
  helps: helpsReducer,
  language: languageReducer,
  music: musicReducer,
  prefs: prefsReducer,
  progress: progressReducer,
  reminders: remindersReducer,
  review: reviewReducer,
  tries: triesReducer,
  tutorial: tutorialReducer,
  used: usedReducer,
  vip: vipReducer,
  ui: uiReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

const persistedReducer = persistReducer<RootState>(
  {
    key: "root",
    version: SAVE_VERSION,
    storage: AsyncStorage,
    // "ui" queda fuera: ninguna ventana debe reaparecer al abrir la app.
    whitelist: ["account", "diary", "energy", "helps", "language", "music", "prefs", "progress", "reminders", "review", "tries", "tutorial", "used", "vip"],
    migrate: async (saved) => migrateSavedGame(saved, randomSeed(), deviceLanguage()) as any,
  },
  rootReducer as any
);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefault) => getDefault({ serializableCheck: false }),
});

export const persistor = persistStore(store);

export type AppDispatch = typeof store.dispatch;
export type AppThunk<T = void> = ThunkAction<T, RootState, unknown, UnknownAction>;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
