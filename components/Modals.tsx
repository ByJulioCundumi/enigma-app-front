import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Switch, View } from "react-native";

import { unlockedCount } from "@/data/achievements";
import { LANGUAGES, type LanguageCode } from "@/data/languages";
import { getLevel, TOTAL_LEVELS } from "@/data/levels";
import { useProgress } from "@/hooks/useProgress";
import { useShareImage } from "@/hooks/useShareImage";
import { useText } from "@/i18n/useText";
import { showPrivacyOptions } from "@/services/ads";
import { playEffect } from "@/services/sound";
import { connectCloud, restoreCloudNow, saveCloudNow } from "@/services/cloud";
import { shareWithLink } from "@/services/share";
import { closeModal, finishTutorial, openModal, setLanguage, toggleMusic } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import AchievementsModal from "./AchievementsModal";
import Button from "./Button";
import CloudStatus from "./CloudStatus";
import EnergyModal from "./EnergyModal";
import FinishedModal from "./FinishedModal";
import { FLAGS } from "./flags";
import Icon, { type IconName } from "./Icon";
import Message from "./Message";
import Popup from "./Popup";
import { AccountModal, ProgressModal } from "./ProgressModals";
import Tutorial from "./Tutorial";
import Txt from "./Txt";
import VipModal from "./VipModal";
import { colors, formatLevel } from "./theme";

const MODALS = {
  energy: EnergyModal, vip: VipModal, settings: SettingsModal, language: LanguageModal, tutorial: TutorialModal, games: GamesModal,
  progress: ProgressModal, achievements: AchievementsModal, account: AccountModal,
  finished: FinishedModal,
};

/** Una sola ventana a la vez, montada únicamente mientras está abierta. */
export default function Modals() {
  const name = useAppSelector((s) => s.ui.modal);
  const dispatch = useAppDispatch();
  if (!name) return null;
  const Current = MODALS[name];
  return (
    <Current
      onClose={() => {
        playEffect("wind");
        dispatch(closeModal());
      }}
    />
  );
}

type ModalProps = { onClose: () => void };

function TutorialModal({ onClose }: ModalProps) {
  const dispatch = useAppDispatch();
  return (
    <Tutorial
      onClose={() => {
        dispatch(finishTutorial());
        onClose();
      }}
    />
  );
}

function SettingsModal({ onClose }: ModalProps) {
  const t = useText();
  const language = useAppSelector((s) => s.language.language);
  const { share, stage } = useShareImage();
  // La imagen del juego muestra el nivel 69 en el orden original: impone más que el primero. Dos de sus pistas van
  // tapadas, en diagonal: arriba a la izquierda y abajo a la derecha.
  const shareGame = () => {
    const level = getLevel(language, 68);
    const clues = level.clues.map((clue, i) => (i % 2 ? clue : "?"));
    share({ kind: "game", level: level.number, clues, letters: level.letters.length }, t("share"), () =>
      shareWithLink(t("shareMessage"), t("share"))
    );
  };
  const router = useRouter();
  const dispatch = useAppDispatch();
  const musicEnabled = useAppSelector((s) => s.music.enabled);
  const privacyOptions = useAppSelector((s) => s.ui.privacyOptions);

  return (
    <Popup icon="settings" title={t("settings")} onClose={onClose}>
      <View style={styles.option}>
        <IconTile icon="music" />
        <Txt style={styles.lineText}>{t("music")}</Txt>
        <Switch
          accessibilityLabel={t("music")}
          value={musicEnabled}
          onValueChange={() => {
            dispatch(toggleMusic());
          }}
          trackColor={{ false: "#081866", true: colors.green }}
          thumbColor="#fff"
        />
      </View>
      <CloudSection />
      <Option icon="trophy" text={t("achievements")} onPress={() => dispatch(openModal("achievements"))} />
      <Option icon="help" text={t("howToPlay")} onPress={() => dispatch(openModal("tutorial"))} />
      <Option icon="share" text={t("share")} onPress={shareGame} />
      <Option icon="grid" text={t("moreGames")} onPress={() => dispatch(openModal("games"))} />
      <Option
        icon="shield"
        text={t("privacyPolicy")}
        onPress={() => {
          dispatch(closeModal());
          router.push("/privacy");
        }}
      />
      {privacyOptions && <Option icon="options" text={t("privacyOptions")} onPress={showPrivacyOptions} />}
      {stage}
    </Popup>
  );
}

/** Progreso en la nube con Google Play Juegos: conectar, guardar ahora y recuperar. */
function CloudSection() {
  const t = useText();
  const dispatch = useAppDispatch();
  const { cloud, cloudBusy, cloudMessage } = useAppSelector((s) => s.ui);
  return (
    <View style={styles.group}>
      <View style={styles.line}>
        <IconTile icon="cloud" />
        <View style={styles.cloudTexts}>
          <Txt style={styles.lineText}>{t("cloudTitle")}</Txt>
          <Txt style={styles.cloudHint}>{t(cloud === "unavailable" ? "cloudUnavailable" : "cloudHint")}</Txt>
        </View>
        {cloudBusy && <ActivityIndicator color={colors.gold} />}
      </View>
      <View style={[styles.cloudStatus, styles.divider]}>
        <CloudStatus inline />
      </View>
      {cloud === "signedOut" && (
        <View style={[styles.cloudActions, styles.divider]}>
          <Button tight look="gold" icon="cloud" label={t("cloudConnect")} disabled={cloudBusy} onPress={() => dispatch(connectCloud())} />
        </View>
      )}
      {cloud === "ready" && (
        <View style={[styles.cloudActions, styles.cloudRow, styles.divider]}>
          <View style={styles.cloudButton}>
            <Button tight look="gold" icon="cloud" label={t("cloudSave")} disabled={cloudBusy} onPress={() => dispatch(saveCloudNow())} />
          </View>
          <View style={styles.cloudButton}>
            <Button tight look="soft" icon="retry" label={t("cloudRestore")} disabled={cloudBusy} onPress={() => dispatch(restoreCloudNow())} />
          </View>
        </View>
      )}
      {/* La cuenta donde se guarda, y empezar de cero en un idioma o en todos. */}
      <Pressable
        accessibilityRole="button"
        disabled={cloudBusy}
        onPress={() => {
          playEffect("wind");
          dispatch(openModal("progress"));
        }}
        style={({ pressed }) => [styles.line, styles.divider, pressed && styles.pressed]}
      >
        <IconTile icon="person" />
        <Txt style={styles.lineText}>{t("progressManage")}</Txt>
        <Icon name="next" size={18} color={colors.muted} />
      </Pressable>
      {cloudMessage && (
        <View style={styles.cloudMessage}>
          <Message text={t(cloudMessage.key)} ok={cloudMessage.ok} />
        </View>
      )}
    </View>
  );
}

function LanguageModal({ onClose }: ModalProps) {
  const t = useText();
  const dispatch = useAppDispatch();
  const current = useAppSelector((s) => s.language.language);

  return (
    <Popup icon="language" title={t("language")} subtitle={t("langHint")} onClose={onClose}>
      <View style={styles.languages}>
        {LANGUAGES.map(({ code, name }) => (
          <LanguageCard
            key={code}
            code={code}
            name={name}
            active={code === current}
            onPress={() => {
              dispatch(setLanguage(code));
              onClose();
            }}
          />
        ))}
      </View>
    </Popup>
  );
}

/** Un idioma con su avance: el nivel por el que va, sus logros y lo que lleva del total. */
function LanguageCard({ code, name, active, onPress }: { code: LanguageCode; name: string; active: boolean; onPress: () => void }) {
  const t = useText();
  const progress = useProgress(code);
  const finished = progress.level >= TOTAL_LEVELS;
  const level = finished ? t("finished") : t("level", { n: formatLevel(progress.level + 1) });
  const trophies = unlockedCount(progress);
  // Con pocos niveles la barra casi no se vería: en cuanto hay alguno, se ve un mínimo.
  const part = progress.level === 0 ? 0 : Math.max(4, (progress.level / TOTAL_LEVELS) * 100);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${name}. ${level}. ${t("achievements")}: ${trophies}`}
      accessibilityState={{ checked: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.language, active && styles.languageActive, pressed && styles.pressed]}
    >
      <View style={styles.languageTop}>
        <Image source={FLAGS[code]} style={styles.flag} fadeDuration={0} />
        <Txt style={styles.languageName} numberOfLines={1} adjustsFontSizeToFit>
          {name}
        </Txt>
        {/* Una corona si ya lo completó, aunque esté jugándolo otra vez. */}
        {(finished || progress.wins > 0) && <Icon name="crown" size={16} color={colors.gold} />}
      </View>
      <View style={styles.languageTop}>
        <Txt style={[styles.languageLevel, progress.level === 0 && styles.languageNew]} numberOfLines={1} adjustsFontSizeToFit>
          {level}
        </Txt>
        <Icon name="trophy" size={14} color={trophies > 0 ? colors.gold : "#ffffff59"} />
        <Txt style={[styles.languageTrophies, trophies === 0 && styles.languageNew]}>{trophies}</Txt>
      </View>
      <View style={styles.languageBar}>
        <View style={[styles.languageFill, { width: `${part}%` }]} />
      </View>
      {active && <Icon name="check" size={20} color={colors.gold} style={styles.check} />}
    </Pressable>
  );
}

function IconTile({ icon }: { icon: IconName }) {
  return (
    <View style={styles.tile}>
      <Icon name={icon} size={18} color={colors.sky} />
    </View>
  );
}


function Option({ icon, text, onPress }: { icon: IconName; text: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <IconTile icon={icon} />
      <Txt style={styles.lineText}>{text}</Txt>
      <Icon name="next" size={18} color={colors.muted} />
    </Pressable>
  );
}

/** Los otros juegos del estudio, con su ficha de Google Play. */
const GAMES = [
  {
    name: "WordAlign", about: "gameWordAlign", kind: "catPuzzle", icon: require("@/assets/images/games/wordalign.webp"),
    id: "com.wordalign.brain.puzzle",
  },
  {
    name: "Focus", about: "gameFocus", kind: "catBrain", icon: require("@/assets/images/games/focus.webp"),
    id: "com.focus.brain.challenge",
  },
] as const;

function GamesModal({ onClose }: ModalProps) {
  const t = useText();
  return (
    <Popup icon="grid" title={t("moreGames")} subtitle={t("freeOnPlay")} onClose={onClose}>
      <GameList />
    </Popup>
  );
}

/** Las tarjetas de los otros juegos: en «Otros juegos» de ajustes y en el anuncio propio, como en WordAlign. */
function GameList() {
  const t = useText();
  const open = (id: string) => {
    playEffect("wind");
    // El enlace de la web abre la app de Play Store en Android y la ficha en el navegador en los demás.
    Linking.openURL(`https://play.google.com/store/apps/details?id=${id}`).catch(() => {});
  };
  return (
    <>
      {GAMES.map((game) => (
        <Pressable
          key={game.id}
          accessibilityRole="link"
          accessibilityLabel={`${game.name}. ${t(game.about)}. ${t("download")}`}
          onPress={() => open(game.id)}
          style={({ pressed }) => [styles.game, pressed && styles.pressed]}
        >
          {/* Un brillo arriba: la tarjeta tiene relieve, como las fichas. */}
          <LinearGradient colors={["#ffffff26", "#ffffff00"]} style={styles.gameShine} pointerEvents="none" />
          <View style={styles.gameTop}>
            <View style={styles.gameIconFrame}>
              <Image source={game.icon} style={styles.gameIcon} fadeDuration={0} />
            </View>
            <View style={styles.gameTexts}>
              <Txt style={styles.gameName}>{game.name}</Txt>
              <Txt style={styles.gameAbout}>{t(game.about)}</Txt>
              <View style={styles.chip}>
                <Txt style={styles.chipText}>{t(game.kind)}</Txt>
              </View>
            </View>
          </View>
          <View style={styles.download}>
            <Icon name="play" size={18} color={colors.navy} />
            <Txt style={styles.downloadText} numberOfLines={1} adjustsFontSizeToFit>
              {t("download")}
            </Txt>
          </View>
        </Pressable>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  game: {
    gap: 12, padding: 14, borderRadius: 24, backgroundColor: "#0a1f66b3", overflow: "hidden",
    borderWidth: 1.5, borderColor: "#ffffff2e", borderBottomWidth: 4, borderBottomColor: "#06143f",
  },
  gameShine: { position: "absolute", left: 0, right: 0, top: 0, height: 60 },
  gameTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  chip: {
    alignSelf: "flex-start", marginTop: 6, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8, backgroundColor: "#ffffff1f",
  },
  chipText: { color: "#dbe6ff", fontSize: 12, fontWeight: "900" },
  // Marco blanco y sombra: el icono se ve como una ficha del juego.
  gameIconFrame: {
    borderRadius: 22, borderWidth: 3, borderColor: "#ffffffe6", boxShadow: "0 6px 12px #04103399",
    backgroundColor: colors.navy, overflow: "hidden",
  },
  gameIcon: { width: 72, height: 72 },
  gameTexts: { flex: 1, gap: 2 },
  gameName: { color: "#fff", fontSize: 20, fontWeight: "900" },
  gameAbout: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  download: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 11,
    borderRadius: 14, backgroundColor: colors.gold, borderBottomWidth: 4, borderBottomColor: colors.goldEdge,
  },
  downloadText: { color: colors.navy, fontSize: 16, fontWeight: "900" },
  group: { borderRadius: 20, backgroundColor: colors.well, paddingHorizontal: 14 },
  line: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  lineText: { flex: 1, color: colors.text, fontSize: 15, fontWeight: "800" },
  tile: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#3f86ff4d" },
  cloudTexts: { flex: 1, gap: 2 },
  cloudHint: { color: colors.muted, fontSize: 12, lineHeight: 16, fontWeight: "700" },
  cloudActions: { paddingVertical: 10 },
  cloudRow: { flexDirection: "row", gap: 8 },
  cloudButton: { flex: 1 },
  cloudMessage: { paddingBottom: 10 },
  cloudStatus: { paddingVertical: 10 },
  pressed: { opacity: 0.7 },
  option: {
    minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, backgroundColor: colors.well,
  },
  languages: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  language: {
    flexGrow: 1, flexBasis: "46%", minWidth: 128, gap: 7, paddingHorizontal: 11, paddingVertical: 10, borderRadius: 16, borderWidth: 2, borderColor: "transparent", backgroundColor: colors.well,
  },
  languageActive: { borderColor: colors.gold },
  languageTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  languageLevel: { flex: 1, color: colors.sky, fontSize: 13, fontWeight: "900", fontVariant: ["tabular-nums"] },
  languageTrophies: { color: colors.gold, fontSize: 13, fontWeight: "900", fontVariant: ["tabular-nums"] },
  languageNew: { color: "#ffffff8c" },
  languageBar: { height: 5, borderRadius: 3, overflow: "hidden", backgroundColor: colors.hole },
  languageFill: { height: "100%", borderRadius: 3, backgroundColor: colors.gold },
  check: { position: "absolute", top: -8, right: -6, borderRadius: 10, backgroundColor: colors.navy },
  flag: { width: 26, height: 19.5, borderRadius: 4 },
  languageName: { flex: 1, color: colors.text, fontSize: 14, fontWeight: "800" },
});
