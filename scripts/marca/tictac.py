"""Genera el tic tac del reloj de la partida: un reloj de mesa, seco y suave.
- assets/sounds/tick.wav: bucle de dos segundos, tic y tac, para cuando se compra tiempo extra (en WAV: el MP3 añade silencio y perdería el compás).
- assets/sounds/tickRun.mp3: los últimos 90 segundos, lo que dura el nivel más largo: así en un nivel normal no hay
  ningún corte. Va a un golpe por segundo y en los últimos 40 acelera de forma continua, sin escalones, hasta unos cinco golpes por segundo; a la vez sube poco a poco de volumen y de tono. Acaba en cero.
La duración y el empalme están en services/ticking.ts (RUN_MS, LOOP_MS).
Uso: python scripts/marca/tictac.py  (necesita numpy y ffmpeg o soundfile)."""
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np

SOUNDS = Path(__file__).resolve().parent.parent.parent / "assets" / "sounds"
SR = 44100
CALM = 50
RUN = 40.0
LAST_RATE = 5.0
LEVEL = 0.55


def knock(pitch, level):
    """Golpe de escape: un chasquido de ruido y la caja de madera, que resuena un instante. Siempre el mismo ruido."""
    rng = np.random.default_rng(7)
    t = np.arange(int(0.12 * SR)) / SR
    click = np.diff(rng.normal(0, 1, len(t) + 1)) * np.exp(-t / 0.0012) * 0.3
    body = sum(a * np.sin(2 * np.pi * pitch * r * t) * np.exp(-t / d)
               for r, a, d in ((1, 1, 0.018), (2.31, 0.55, 0.009), (3.87, 0.3, 0.005)))
    hit = (click + body) * np.minimum(1, t / 0.0006) * np.minimum(1, (t[-1] - t) / 0.02)
    return hit / np.max(np.abs(hit)) * level


def put(track, at, beat, push=0.0):
    """Un golpe en el segundo `at`; `push` (0 a 1) es la tensión: más volumen y hasta un tono y medio más agudo."""
    pitch = (1250 if beat % 2 == 0 else 930) * 2 ** (push * 3 / 12)
    hit = knock(pitch, (LEVEL + push * 0.33) * (1 if beat % 2 == 0 else 0.85))
    start = int(round(at * SR))
    end = min(len(track), start + len(hit))
    track[start:end] += hit[: end - start]


def run_beats():
    """Segundos de cada golpe: el ritmo crece de 1 a LAST_RATE por segundo, suave al principio y más al final."""
    t = np.linspace(0, RUN, 400001)
    rate = LAST_RATE ** ((t / RUN) ** 1.7)
    phase = np.concatenate([[0], np.cumsum((rate[1:] + rate[:-1]) / 2 * np.diff(t))])
    # Se ajusta un pelo para que el golpe siguiente al último cayera justo en el cero.
    total = round(phase[-1])
    phase *= total / phase[-1]
    return np.interp(np.arange(total), phase, t)


def pcm(track):
    return (np.clip(track, -1, 1) * 32767).astype("<i2").tobytes()


def save_wav(path, track):
    with wave.open(str(path), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(SR)
        out.writeframes(pcm(track))


loop = np.zeros(2 * SR)
put(loop, 0, 0)
put(loop, 1, 1)
save_wav(SOUNDS / "tick.wav", loop)

run = np.zeros(int((CALM + RUN) * SR))
for i in range(CALM):
    put(run, i, i)
beats = run_beats()
for i, at in enumerate(beats):
    put(run, CALM + at, i, (at / RUN) ** 1.7)
print("primeros intervalos", np.round(np.diff(beats)[:4], 3), "últimos", np.round(np.diff(beats)[-4:], 3), "golpes", len(beats))
target = SOUNDS / "tickRun.mp3"
if shutil.which("ffmpeg"):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-b:a", "48k", str(target)], input=pcm(run), check=True)
else:
    import soundfile

    soundfile.write(target, np.clip(run, -1, 1), SR, format="MP3", subtype="MPEG_LAYER_III", bitrate_mode="CONSTANT",
                    compression_level=0.97)
