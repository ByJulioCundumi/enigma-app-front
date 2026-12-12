import { useEffect } from "react";

import { useAppActive } from "@/hooks/useAppActive";
import { startAds } from "@/services/ads";
import { setMusicEnabled, startSound } from "@/services/sound";
import { startStore } from "@/services/vip";
import { refreshEnergy, setPrivacyOptions } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";

/** Arranca los servicios y vigila la espera de energía. No dibuja nada. */
export default function AppManager() {
  const dispatch = useAppDispatch();
  const active = useAppActive();
  const isVip = useAppSelector((s) => s.vip.isVip);
  const musicEnabled = useAppSelector((s) => s.music.enabled);
  const cooldownEndsAt = useAppSelector((s) => s.energy.cooldownEndsAt);

  useEffect(() => startSound(), []);
  useEffect(() => setMusicEnabled(musicEnabled), [musicEnabled]);

  useEffect(() => {
    dispatch(startStore());
  }, [dispatch]);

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
