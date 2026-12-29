import { useEffect, useRef } from "react";

import { useAppActive } from "@/hooks/useAppActive";
import { useReminders } from "@/hooks/useReminders";
import { startAds } from "@/services/ads";
import { backOnline, markCloudDirty, saveToCloud, startCloud } from "@/services/cloud";
import { setVibrationEnabled } from "@/services/haptics";
import { watchNetwork } from "@/services/network";
import { setMusicEnabled, setSoundsEnabled, startSound } from "@/services/sound";
import { startStore } from "@/services/vip";
import { refreshEnergy, setOnline, setPrivacyOptions } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";

/** Arranca los servicios y vigila la espera de energía. No dibuja nada. */
export default function AppManager() {
  const dispatch = useAppDispatch();
  const active = useAppActive();
  const isVip = useAppSelector((s) => s.vip.isVip);
  const musicEnabled = useAppSelector((s) => s.music.enabled);
  const soundsEnabled = useAppSelector((s) => s.prefs.sounds);
  const vibration = useAppSelector((s) => s.prefs.vibration);
  const cooldownEndsAt = useAppSelector((s) => s.energy.cooldownEndsAt);
  // Lo que se guarda en la nube: si cambia, se sube unos segundos después.
  const langs = useAppSelector((s) => s.progress.langs);
  const energy = useAppSelector((s) => s.energy.energy);
  const credited = useAppSelector((s) => s.energy.credited);
  const seen = useAppSelector((s) => s.tutorial.seen);

  useReminders();
  useEffect(() => startSound(), []);
  useEffect(() => setMusicEnabled(musicEnabled), [musicEnabled]);
  useEffect(() => setSoundsEnabled(soundsEnabled), [soundsEnabled]);
  useEffect(() => setVibrationEnabled(vibration), [vibration]);

  useEffect(() => {
    dispatch(startStore());
  }, [dispatch]);

  // Google Play Juegos: al abrir la app y al volver a ella, sesión y sincronización; al salir, se guarda.
  useEffect(() => {
    if (active) dispatch(startCloud());
    else dispatch(saveToCloud());
  }, [active, dispatch]);

  // Sin internet se avisa de lo que falta por guardar; al volver, se sube solo.
  const online = useAppSelector((s) => s.ui.online);
  const wasOnline = useRef(online);
  useEffect(() => watchNetwork((now) => dispatch(setOnline(now))), [dispatch]);
  useEffect(() => {
    if (online && !wasOnline.current) dispatch(backOnline());
    wasOnline.current = online;
  }, [online, dispatch]);

  useEffect(() => {
    dispatch(markCloudDirty());
    const timeout = setTimeout(() => dispatch(saveToCloud()), 5000);
    return () => clearTimeout(timeout);
  }, [langs, energy, credited, isVip, seen, dispatch]);

  useEffect(() => {
    if (!isVip) startAds((required) => dispatch(setPrivacyOptions(required)));
  }, [dispatch, isVip]);

  useEffect(() => {
    if (!active) return;
    dispatch(refreshEnergy());
    if (cooldownEndsAt === null) return;
    const wait = Math.max(0, cooldownEndsAt - Date.now()) + 50;
    const timeout = setTimeout(() => dispatch(refreshEnergy()), wait);
    return () => clearTimeout(timeout);
  }, [active, cooldownEndsAt, dispatch]);

  return null;
}
