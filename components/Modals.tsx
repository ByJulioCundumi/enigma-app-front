import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Image, Linking, Pressable, StyleSheet, Switch, View } from "react-native";

import { ACHIEVEMENTS, unlockedCount } from "@/data/achievements";
import { LANGUAGES, type LanguageCode } from "@/data/languages";
import { getLevel, TOTAL_LEVELS } from "@/data/levels";
import { useProgress } from "@/hooks/useProgress";
import { useShareImage } from "@/hooks/useShareImage";
import { useStreak } from "@/hooks/useStreak";
import { useText } from "@/i18n/useText";
import { showPrivacyOptions } from "@/services/ads";
import { feel } from "@/services/haptics";
import { playEffect } from "@/services/sound";
import { askReminders, remindersAvailable } from "@/services/reminders";
import { openStorePage } from "@/services/review";
import { shareWithLink } from "@/services/share";
import { countShare } from "@/store/actions";
import { closeModal, finishTutorial, openModal, remindersAsked, setLanguage, setReminders, toggleMusic, togglePref } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import AchievementsModal from "./AchievementsModal";
import { CloudPanel } from "./CloudStatus";
import EnergyModal from "./EnergyModal";
import FinishedModal from "./FinishedModal";
import { FLAGS } from "./flags";
import Icon, { type IconName } from "./Icon";
import Popup from "./Popup";
import RemindersModal from "./RemindersModal";
import { AccountModal, ProgressModal } from "./ProgressModals";
import StreakModal from "./StreakModal";
import Tutorial from "./Tutorial";
import Txt from "./Txt";
import VipModal from "./VipModal";
import { colors, formatLevel } from "./theme";

const MODALS = {
  energy: EnergyModal, vip: VipModal, settings: SettingsModal, language: LanguageModal, tutorial: TutorialModal, games: GamesModal,
  progress: ProgressModal, achievements: AchievementsModal, streak: StreakModal, account: AccountModal,
  finished: FinishedModal, reminders: RemindersModal, preferences: PreferencesModal,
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
  // La imagen del juego muestra el nivel 253 en el orden original: impone más que el primero. Dos de sus pistas van
  // tapadas, en diagonal: arriba a la izquierda y abajo a la derecha.
  const shareGame = () => {
    const level = getLevel(language, 252);
    const clues = level.clues.map((clue, i) => (i % 2 ? clue : "?"));
    share({ kind: "game", level: level.number, clues, letters: level.letters.length }, t("share"), () =>
      shareWithLink(t("shareMessage"), t("share")),
      () => dispatch(countShare())
    );
  };
  const progress = useProgress();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const privacyOptions = useAppSelector((s) => s.ui.privacyOptions);
  const { days } = useStreak();

  return (
    <Popup icon="settings" title={t("settings")} onClose={onClose}>
      {/* Lo primero, y siempre a la vista: los logros, la racha de días y si el progreso está a salvo en la nube. */}
      <View style={styles.group}>
        <Option
          icon="trophy" text={t("achievements")} detail={`${unlockedCount(progress)} / ${ACHIEVEMENTS.length}`}
          onPress={() => dispatch(openModal("achievements"))}
        />
        <Option divided icon="flame" text={t("streak")} detail={formatLevel(days)} onPress={() => dispatch(openModal("streak"))} />
      </View>
      <CloudSection />
      <View style={styles.group}>
        <Option icon="options" text={t("preferences")} onPress={() => dispatch(openModal("preferences"))} />
      </View>
      <View style={styles.group}>
        <Option icon="help" text={t("howToPlay")} onPress={() => dispatch(openModal("tutorial"))} />
        <Option divided icon="share" text={t("share")} onPress={shareGame} />
        <Option divided icon="star" text={t("rateGame")} onPress={openStorePage} />
        <Option divided icon="grid" text={t("moreGames")} onPress={() => dispatch(openModal("games"))} />
        <Option
          divided
          icon="shield"
          text={t("privacyPolicy")}
          onPress={() => {
            dispatch(closeModal());
            router.push("/privacy");
          }}
        />
        {privacyOptions && <Option divided icon="lock" text={t("privacyOptions")} onPress={showPrivacyOptions} />}
      </View>
      {stage}
    </Popup>
  );
}

/** Lo que cada jugador enciende o apaga a su gusto, en su propia ventana para no llenar la de Ajustes. */
function PreferencesModal({ onClose }: ModalProps) {
  const t = useText();
  const dispatch = useAppDispatch();
  const musicEnabled = useAppSelector((s) => s.music.enabled);
  const prefs = useAppSelector((s) => s.prefs);
  /** Al encenderla, se nota en la mano. */
  const toggleVibration = () => {
    dispatch(togglePref("vibration"));
    if (!prefs.vibration) setTimeout(() => feel("finale"), 60);
  };
  const reminders = useAppSelector((s) => s.reminders.enabled);
  const toggleReminders = async () => {
    dispatch(remindersAsked());
    dispatch(setReminders(!reminders && (await askReminders(t("reminders")))));
  };

  return (
    <Popup icon="options" title={t("preferences")} onClose={onClose}>
      <View style={styles.group}>
        <Toggle icon="music" text={t("music")} value={musicEnabled} onChange={() => dispatch(toggleMusic())} />
        <Toggle divided icon="sound" text={t("sounds")} value={prefs.sounds} onChange={() => dispatch(togglePref("sounds"))} />
        <Toggle divided icon="vibration" text={t("vibration")} value={prefs.vibration} onChange={toggleVibration} />
        {remindersAvailable() && <Toggle divided icon="bell" text={t("notifications")} value={reminders} onChange={toggleReminders} />}
        <Toggle divided icon="gary" text={t("garyMate")} value={prefs.gary} onChange={() => dispatch(togglePref("gary"))} />
      </View>
    </Popup>
  );
}

/** Progreso en la nube con Google Play Juegos y, debajo, la entrada a gestionarlo: cambiar de cuenta y empezar de cero. */
function CloudSection() {
  const t = useText();
  const dispatch = useAppDispatch();
  const cloudBusy = useAppSelector((s) => s.ui.cloudBusy);
  return (
    <View style={styles.group}>
      <CloudPanel title={t("cloudTitle")} />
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

/** `gary`: su cara, en vez de un icono. */
function IconTile({ icon }: { icon: IconName | "gary" }) {
  return (
    <View style={styles.tile}>
      {icon === "gary" ? (
        <Image source={require("@/assets/images/gary/idle.webp")} style={styles.garyFace} fadeDuration={0} />
      ) : (
        <Icon name={icon} size={18} color={icon === "trophy" ? colors.gold : colors.sky} />
      )}
    </View>
  );
}

type RowProps = {
  icon: IconName | "gary";
  text: string;
  /** Va debajo de otra fila. */
  divided?: boolean;
};

function Toggle({ icon, text, divided, value, onChange }: RowProps & { value: boolean; onChange: () => void }) {
  return (
    <View style={[styles.line, divided && styles.divider]}>
      <IconTile icon={icon} />
      <Txt style={styles.lineText} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
        {text}
      </Txt>
      <Switch accessibilityLabel={text} value={value} onValueChange={onChange} trackColor={{ false: "#081866", true: colors.green }} thumbColor="#fff" />
    </View>
  );
}

function Option({ icon, text, detail, divided, onPress }: RowProps & { /** Un dato a la derecha. */ detail?: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${text}: ${detail}` : text}
      onPress={() => {
        playEffect("wind");
        onPress();
      }}
      style={({ pressed }) => [styles.line, divided && styles.divider, pressed && styles.pressed]}
    >
      <IconTile icon={icon} />
      <Txt style={styles.lineText}>{text}</Txt>
      {detail && <Txt style={styles.lineDetail}>{detail}</Txt>}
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
  line: { minHeight: 50, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  lineText: { flex: 1, minWidth: 0, color: colors.text, fontSize: 15, fontWeight: "800" },
  lineDetail: { color: colors.gold, fontSize: 14, fontWeight: "900", fontVariant: ["tabular-nums"] },
  tile: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#3f86ff4d" },
  pressed: { opacity: 0.7 },
  garyFace: { width: 34, height: 34, marginTop: 2 },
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
