import { useRouter } from "expo-router";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import Page from "@/components/Page";
import { colors, shadow } from "@/components/theme";
import { PRIVACY } from "@/i18n/privacy";
import { useText } from "@/i18n/useText";
import { useAppSelector } from "@/store/store";
import Icon from "@/components/Icon";

export default function Privacy() {
  const t = useText();
  const router = useRouter();
  const language = useAppSelector((s) => s.language.language);
  const policy = PRIVACY[language === "es" ? "es" : "en"];

  return (
    <Page>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("back")}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}
        >
          <Icon name="back" size={21} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>{t("privacyPolicy")}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.text}>{policy.updated}</Text>
        {policy.sections.map(({ h, p, list }) => (
          <View key={h} style={styles.section}>
            <Text style={styles.heading}>{h}</Text>
            {list?.map((item) => (
              <View key={item} style={styles.item}>
                <Text style={styles.text}>•</Text>
                <Text style={[styles.text, styles.itemText]}>{item}</Text>
              </View>
            ))}
            {p?.map((paragraph) => (
              <Text key={paragraph} style={styles.text} selectable>
                {paragraph}
              </Text>
            ))}
          </View>
        ))}
        {/* Las políticas completas (privacidad, términos y ayuda) en jctoolsdev.com. */}
        <View style={styles.section}>
          <Text style={styles.heading}>{policy.more}</Text>
          {policy.links.map(({ label, url }) => (
            <Pressable
              key={url}
              accessibilityRole="link"
              onPress={() => Linking.openURL(url).catch(() => {})}
              style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.linkLabel}>{label}</Text>
              <Text style={styles.linkUrl}>{url.replace("https://", "")}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingBottom: 12 },
  back: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.well, ...shadow,
    borderWidth: 1, borderColor: colors.line,
  },
  title: { flex: 1, color: colors.text, fontSize: 21, fontWeight: "900" },
  body: { width: "100%", maxWidth: 680, alignSelf: "center", gap: 18, paddingBottom: 24 },
  section: { gap: 6 },
  heading: { color: colors.text, fontSize: 17, fontWeight: "800" },
  text: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  item: { flexDirection: "row", gap: 8 },
  itemText: { flex: 1 },
  link: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.well, borderWidth: 1, borderColor: colors.line },
  linkLabel: { color: colors.text, fontSize: 15, fontWeight: "800" },
  linkUrl: { color: colors.muted, fontSize: 13, textDecorationLine: "underline" },
});
