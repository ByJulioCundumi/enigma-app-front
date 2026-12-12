import { ENERGY_COST } from "@/data/energy";
import { consumeEnergy, openModal, refreshEnergy } from "./slices";
import type { AppThunk } from "./store";

/** Cobra energía. Si no alcanza, abre la ventana de energía y devuelve false. */
export const spendEnergy = (): AppThunk<boolean> => (dispatch, getState) => {
  if (getState().vip.isVip) return true;
  dispatch(refreshEnergy());
  if (getState().energy.energy < ENERGY_COST) {
    dispatch(openModal("energy"));
    return false;
  }
  dispatch(consumeEnergy());
  return true;
};
