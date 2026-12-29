import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import {
  AD_REWARD, COOLDOWN_MS, ENERGY_PACKS, MAX_ENERGY, packExtra, packPlays, VIP_COOLDOWN_MS, type EnergyPack,
} from "@/data/energy";
import { useCountdown } from "@/hooks/useCountdown";
import type { TextKey } from "@/i18n/texts";
import { useText } from "@/i18n/useText";
import { preloadRewarded } from "@/services/ads";
import { playEffect } from "@/services/sound";
import { buyPack } from "@/services/vip";
import { playRewarded } from "@/store/actions";
import { addEnergy, closeModal, openModal } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import FreeCard, { GiftCard } from "./FreeCard";
import Icon from "./Icon";
import Message from "./Message";
import PlusOffer from "./PlusOffer";
import Popup from "./Popup";
import Tile from "./Tile";
import Txt from "./Txt";
import { colors, formatLevel, formatTime } from "./theme";

/** Por debajo de esto, la ventaja de un paquete no merece un cartel. */
const MIN_EXTRA = 5;
/** El paquete más pedido va arriba, dorado y a todo el ancho; los demás, en una fila. */
const HERO = ENERGY_PACKS[1];
const ROW = ENERGY_PACKS.filter((p) => p !== HERO);
/** Cuántas fichas tiene su montón: crece con lo que dan. */
const pileLevel = (pack: EnergyPack) => ENERGY_PACKS.indexOf(pack) + 1;

/** Conseguir energía: la gratis (un anuncio o el regalo de Plus) y, debajo, la tienda. */
export default function EnergyModal({ onClose }: { onClose: () => void }) {
  const t = useText();
  const dispatch = useAppDispatch();
  const cooldownEndsAt = useAppSelector((s) => s.energy.cooldownEndsAt);
  const isVip = useAppSelector((s) => s.vip.isVip);
  const { packPrices, packValues, storeMessage, storeBusy } = useAppSelector((s) => s.ui);
  const seconds = useCountdown(cooldownEndsAt);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TextKey | null>(null);
  const waiting = cooldownEndsAt !== null;
  const wait = (isVip ? VIP_COOLDOWN_MS : COOLDOWN_MS) / 1000;

  useEffect(() => {
    if (!isVip) preloadRewarded();
  }, [isVip]);

  const watch = async () => {
    playEffect("wind");
    setBusy(true);
    setError(null);
    const result = await dispatch(playRewarded());
    setBusy(false);
    if (result === "unavailable") return setError("adFailed");
    if (result !== "earned") return setError("adClosed");
    playEffect("win");
    dispatch(addEnergy(AD_REWARD));
    dispatch(closeModal("energy"));
  };

  const cardProps = (pack: EnergyPack) => ({
    pack,
    price: packPrices[pack.id] ?? pack.price,
    extra: packExtra(pack, packValues),
    disabled: busy || storeBusy,
    onPress: () => {
      playEffect("wind");
      dispatch(buyPack(pack.id));
    },
  });

  return (
    <Popup icon="bolt" title={t("getEnergy")} closable={!busy && !storeBusy} onClose={onClose}>
      {/* Solo sin energía: cuánto falta para que vuelva. */}
      {waiting && (
        <View style={styles.refill}>
          <View style={styles.refillRow}>
            <Icon name="timer" size={17} color={colors.sky} />
            <Txt style={styles.refillText} numberOfLines={2}>{t("refillIn", { n: MAX_ENERGY })}</Txt>
            <Txt style={styles.countdown}>{formatTime(seconds)}</Txt>
          </View>
          <View style={styles.bar}>
            <View style={[styles.fill, { width: `${Math.min(100, Math.max(3, (1 - seconds / wait) * 100))}%` }]} />
          </View>
        </View>
      )}

      {/* Plus no ve anuncios: en su lugar, un regalo de energía que se reclama a mano cada cierto tiempo. */}
      {isVip ? (
        <GiftCard disabled={storeBusy} />
      ) : (
        <FreeCard
          icon="play"
          title={t("watchAd")}
          detail={t("adPitch")}
          reward={AD_REWARD}
          action={t("free")}
          label={`${t("watchAd")}. +${AD_REWARD} ${t("energy")}`}
          busy={busy}
          disabled={busy || storeBusy}
          onPress={watch}
        />
      )}
      {error && <Message text={t(error)} ok={false} />}

      <View style={styles.heading}>
        <View style={styles.headingLine} />
        <Txt style={styles.headingText}>{t("energyPacks")}</Txt>
        <View style={styles.headingLine} />
      </View>
      <HeroPack {...cardProps(HERO)} />
      <View style={styles.row}>
        {ROW.map((pack) => (
          <SmallPack key={pack.id} {...cardProps(pack)} />
        ))}
      </View>
      {storeBusy && <ActivityIndicator color={colors.gold} />}
      {storeMessage && <Message text={t(storeMessage.key)} ok={storeMessage.ok} />}
      {!isVip && <PlusOffer disabled={busy || storeBusy} onPress={() => dispatch(openModal("vip"))} />}
    </Popup>
  );
}

type PackProps = { pack: EnergyPack; price: string; extra: number; disabled?: boolean; onPress: () => void };

/** Los textos de un paquete, y la etiqueta con todo para el lector de pantalla. */
const usePackTexts = ({ pack, price, extra }: PackProps) => {
  const t = useText();
  const tag = "tag" in pack ? t(pack.tag) : "";
  const plays = t("packPlays", { n: formatLevel(packPlays(pack)) });
  const more = extra >= MIN_EXTRA ? t("packExtra", { p: extra }) : "";
  return { tag, plays, more, label: [tag, `+${pack.energy} ${t("energy")}`, plays, more, price].filter(Boolean).join(". ") };
};

/** El paquete más pedido: dorado, a todo el ancho, con su montón de fichas. */
function HeroPack(props: PackProps) {
  const { pack, price, disabled, onPress } = props;
  const { tag, plays, more, label } = usePackTexts(props);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.heroEdge, disabled && styles.dim]}>
      {({ pressed }) => (
        <LinearGradient colors={["#ffe27a", "#ffc928", "#ffab1a"]} style={[styles.heroFace, pressed && styles.pressed]}>
          <Pile level={pileLevel(pack)} size={38} />
          <View style={styles.heroTexts}>
            <Txt style={styles.heroTag} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{tag}</Txt>
            <Txt style={styles.heroAmount} numberOfLines={1} adjustsFontSizeToFit>{`+${formatLevel(pack.energy)}`}</Txt>
            <Txt style={styles.heroPlays} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{plays}</Txt>
          </View>
          <View style={styles.heroSide}>
            {!!more && (
              <View style={styles.extra}>
                <Txt style={styles.extraText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{more}</Txt>
              </View>
            )}
            <View style={styles.heroPrice}>
              <Txt style={styles.heroPriceText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{price}</Txt>
            </View>
          </View>
        </LinearGradient>
      )}
    </Pressable>
  );
}

/** Los demás paquetes, en fila y bajitos; lo que dan de más asoma por arriba. */
function SmallPack(props: PackProps) {
  const { pack, price, disabled, onPress } = props;
  const { plays, more, label } = usePackTexts(props);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.packEdge, disabled && styles.dim]}>
      {({ pressed }) => (
        <View style={[styles.packFace, pressed && styles.pressed]}>
          {!!more && (
            <View style={[styles.extra, styles.packExtra]}>
              <Txt style={styles.extraText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{more}</Txt>
            </View>
          )}
          <View style={styles.packPile}>
            <Pile level={pileLevel(pack)} size={20} />
          </View>
          <Txt style={styles.packAmount} numberOfLines={1} adjustsFontSizeToFit>{`+${formatLevel(pack.energy)}`}</Txt>
          <Txt style={styles.packPlays} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{plays}</Txt>
          <View style={styles.price}>
            <Txt style={styles.priceText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{price}</Txt>
          </View>
        </View>
      )}
    </Pressable>
  );
}

/** Dónde va cada ficha del montón, en partes de su lado: [x, y, giro]. La primera es la de delante, la única con rayo. */
const PILES = [
  [[0, 0, -6]],
  [[-0.18, 0.06, -8], [0.24, -0.08, 12]],
  [[0, 0.12, -4], [-0.36, -0.04, -16], [0.36, -0.06, 14]],
  [[0, 0.24, -5], [-0.4, 0.1, -18], [0.4, 0.08, 16], [-0.2, -0.3, -9], [0.22, -0.32, 11]],
] as const;

function Pile({ level, size }: { level: number; size: number }) {
  const tiles = PILES[level - 1];
  const box = { width: size * (level > 2 ? 1.75 : 1.5), height: size * (level > 3 ? 1.7 : 1.3) };
  return (
    <View style={[styles.pile, box]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[...tiles].reverse().map(([x, y, turn], i) => {
        const front = i === tiles.length - 1;
        return (
          <View key={i} style={[styles.pileTile, { transform: [{ translateX: x * size }, { translateY: y * size }, { rotate: `${turn}deg` }] }]}>
            <Tile size={size} look={front ? "gold" : BACK}>
              {front && <Icon name="bolt" size={size * 0.56} color={colors.navy} />}
            </Tile>
          </View>
        );
      })}
    </View>
  );
}
/** Las fichas de atrás, un tono más oscuras: el montón tiene fondo también sobre la tarjeta dorada. */
const BACK = { face: "#f5a30f", edge: "#b86f00", ink: colors.navy };

const styles = StyleSheet.create({
  pressed: { transform: [{ translateY: 3 }] },
  dim: { opacity: 0.5 },

  refill: {
    gap: 7, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 18, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.well,
  },
  refillRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  refillText: { flex: 1, color: colors.muted, fontSize: 14, lineHeight: 18, fontWeight: "800" },
  countdown: { color: colors.text, fontSize: 17, fontWeight: "900", fontVariant: ["tabular-nums"] },
  bar: { height: 7, borderRadius: 4, overflow: "hidden", backgroundColor: colors.hole },
  fill: { height: "100%", borderRadius: 4, backgroundColor: colors.gold },

  heading: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: -2 },
  headingLine: { flex: 1, height: 1, backgroundColor: colors.line },
  headingText: { color: colors.muted, fontSize: 13, fontWeight: "800", textTransform: "uppercase" },

  heroEdge: { borderRadius: 22, backgroundColor: colors.goldEdge, paddingBottom: 5 },
  heroFace: {
    flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 9, paddingLeft: 8, paddingRight: 9, borderRadius: 22, borderWidth: 2,
    borderColor: "#ffd34d",
  },
  heroTexts: { flex: 1 },
  heroTag: { color: "#7a4300", fontSize: 11, lineHeight: 14, fontWeight: "900", textTransform: "uppercase" },
  heroAmount: { color: colors.navy, fontSize: 26, lineHeight: 32, fontWeight: "900", fontVariant: ["tabular-nums"] },
  heroPlays: { color: colors.navy, fontSize: 12, lineHeight: 16, fontWeight: "800" },
  heroSide: { width: 84, gap: 6 },
  heroPrice: {
    alignItems: "center", paddingHorizontal: 6, paddingVertical: 7, borderRadius: 13, backgroundColor: colors.navy, borderBottomWidth: 3,
    borderBottomColor: "#0a1548",
  },
  heroPriceText: { color: "#fff", fontSize: 15, fontWeight: "900" },
  extra: { alignItems: "center", paddingHorizontal: 6, paddingVertical: 1, borderRadius: 9, backgroundColor: colors.red },
  extraText: { color: "#fff", fontSize: 11, lineHeight: 15, fontWeight: "900" },

  row: { flexDirection: "row", gap: 7, marginTop: 5 },
  packEdge: { flex: 1, borderRadius: 18, backgroundColor: colors.softEdge, paddingBottom: 4 },
  packFace: {
    alignItems: "center", paddingTop: 9, paddingBottom: 6, paddingHorizontal: 5, borderRadius: 18, backgroundColor: colors.soft, borderWidth: 2,
    borderColor: "#ffffff33",
  },
  packExtra: { position: "absolute", top: -10, maxWidth: "104%", zIndex: 1 },
  // La misma altura para todos: así las cifras de la fila quedan alineadas.
  packPile: { height: 34, justifyContent: "center" },
  packAmount: { color: "#fff", fontSize: 18, lineHeight: 23, fontWeight: "900", fontVariant: ["tabular-nums"] },
  packPlays: { color: "#dbe6ff", fontSize: 11, lineHeight: 14, fontWeight: "700", marginBottom: 5 },
  price: {
    alignSelf: "stretch", alignItems: "center", paddingHorizontal: 4, paddingVertical: 4, borderRadius: 11, backgroundColor: colors.gold,
    borderBottomWidth: 3, borderBottomColor: colors.goldEdge,
  },
  priceText: { color: colors.navy, fontSize: 14, lineHeight: 19, fontWeight: "900" },
  pile: { alignItems: "center", justifyContent: "center" },
  pileTile: { position: "absolute" },
});
