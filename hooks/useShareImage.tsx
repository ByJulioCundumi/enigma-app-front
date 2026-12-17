import * as Sharing from "expo-sharing";
import { useEffect, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { captureRef } from "react-native-view-shot";

import ShareCard from "@/components/ShareCard";

type CardProps = Omit<ComponentProps<typeof ShareCard>, "onReady" | "ref">;
type Job = { card: CardProps; title: string; fallback: () => void };

/**
 * Compartir como publicación: monta la tarjeta invisible, la guarda a 1080 × 1350 y abre el menú de compartir.
 * Si no se puede compartir una imagen (web, sin app que la reciba…) llama a `fallback` (compartir texto).
 * `stage` hay que dibujarlo en la pantalla o ventana que comparte.
 */
export function useShareImage(): { share: (card: CardProps, title: string, fallback: () => void) => void; stage: ReactNode } {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [job, setJob] = useState<Job | null>(null);
  const started = useRef(false);
  // Si el jugador sale de la pantalla a mitad de la captura, no se abre nada: ni la imagen ni el texto de reserva.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const send = async () => {
    if (!job || started.current) return;
    started.current = true;
    // Dos fotogramas para que la tarjeta termine de pintarse antes de capturarla.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (!mounted.current) return;
    try {
      const uri = await captureRef(ref, { format: "png", width: 1080, height: 1350, result: "tmpfile" });
      if (!(await Sharing.isAvailableAsync())) throw new Error("sharing unavailable");
      if (!mounted.current) return;
      await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: job.title });
    } catch {
      if (mounted.current) job.fallback();
    } finally {
      if (mounted.current) setJob(null);
    }
  };

  // Por si el logo no avisa de que cargó: se captura igual al poco rato.
  useEffect(() => {
    if (!job) return;
    const timeout = setTimeout(send, 1500);
    return () => clearTimeout(timeout);
  });

  const share = (card: CardProps, title: string, fallback: () => void) => {
    if (job) return;
    started.current = false;
    setJob({ card, title, fallback });
  };

  const stage = job ? (
    <View style={styles.stage} pointerEvents="none">
      <ShareCard ref={ref} {...job.card} onReady={send} />
    </View>
  ) : null;

  return { share, stage };
}

const styles = StyleSheet.create({
  // Invisible: se captura sin que el jugador la vea.
  stage: { position: "absolute", top: 0, left: 0, opacity: 0 },
});
