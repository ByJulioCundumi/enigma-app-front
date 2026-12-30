import * as Sharing from "expo-sharing";
import { useEffect, useEffectEvent, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { captureRef } from "react-native-view-shot";

import ShareCard, { shareSize, type ShareContent } from "@/components/ShareCard";

type Job = { content: ShareContent; title: string; fallback: () => Promise<boolean>; onShared?: () => void };
type Share = (content: ShareContent, title: string, fallback: Job["fallback"], onShared?: () => void) => void;

/**
 * Compartir como publicación: monta la tarjeta invisible, la guarda como imagen y abre el menú de compartir.
 * Si no se puede compartir una imagen (web, sin app que la reciba…) llama a `fallback` (compartir texto).
 * `onShared`: al volver, si llegó a abrirse el menú. `stage` hay que dibujarlo en la pantalla o ventana que comparte.
 */
export function useShareImage(): { share: Share; stage: ReactNode } {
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
      const uri = await captureRef(ref, { format: "png", ...shareSize(job.content), result: "tmpfile" });
      if (!(await Sharing.isAvailableAsync())) throw new Error("sharing unavailable");
      if (!mounted.current) return;
      await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: job.title });
      job.onShared?.();
    } catch {
      if (mounted.current && (await job.fallback())) job.onShared?.();
    } finally {
      if (mounted.current) setJob(null);
    }
  };

  // Por si el logo no avisa de que cargó: se captura igual al poco rato.
  // Solo depende de `job`: la partida se redibuja con el reloj y, si no, la espera empezaría de nuevo cada vez.
  const sendAnyway = useEffectEvent(() => void send());
  useEffect(() => {
    if (!job) return;
    const timeout = setTimeout(() => sendAnyway(), 1500);
    return () => clearTimeout(timeout);
  }, [job]);

  const share: Share = (content, title, fallback, onShared) => {
    if (job) return;
    started.current = false;
    setJob({ content, title, fallback, onShared });
  };

  const stage = job ? (
    <View style={styles.stage} pointerEvents="none">
      <ShareCard ref={ref} content={job.content} onReady={send} />
    </View>
  ) : null;

  return { share, stage };
}

const styles = StyleSheet.create({
  // Invisible: se captura sin que el jugador la vea.
  stage: { position: "absolute", top: 0, left: 0, opacity: 0 },
});
