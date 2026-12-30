"""La melodía de Enigma, la misma de los videos de Enigma Shorts (motor/piezas.js, estilo «sigilo»): cuerdas pellizcadas
y marimba, sin batería ni bajo, a 120 golpes por minuto; en la menor cuando hay misterio y en do mayor cuando se resuelve.
- assets/sounds/musicHome.mp3: inicio. Empieza con el misterio y pasa a la parte alegre; se repite sin cortes.
- assets/sounds/musicWin.mp3: nivel superado. Solo la parte alegre, con más cuerpo; se repite sin cortes.
- assets/sounds/musicGame.mp3: partida. El misterio sin maracas, para no mezclarse con los golpes del reloj, y muy
  bajo: el protagonista es el tic tac (tictac.py).
- assets/sounds/star1.mp3, star2.mp3, star3.mp3: cada estrella al caer, cada una más aguda.
- assets/sounds/garyTalk.mp3, garyRead.mp3, garyCheer.mp3, garySad.mp3, garyPanic.mp3, garyHello.mp3, garyLaugh.mp3, garyWow.mp3,
  garyAngry.mp3, garyDizzy.mp3, garySing.mp3, garyYawn.mp3, garyWhisper.mp3: el murmullo de Gary, como en los videos cuando no hay voz grabada.
- assets/sounds/fanfare.mp3: el remate cuando ya cayeron todas, en el tono de la música que sigue.
Uso: python scripts/marca/melodia.py  (necesita numpy y soundfile: guarda el MP3 con la marca que permite repetirlo sin
silencio entre vueltas)."""
from pathlib import Path

import numpy as np
import soundfile

SOUNDS = Path(__file__).resolve().parent.parent.parent / "assets" / "sounds"
SR = 48000
BEAT = 0.5
# Volumen medio de cada una (dB). En el inicio y al ganar, por debajo de los efectos y sin tapar la voz de Gary; en la partida
# se oye de fondo, unos 8 dB por debajo del reloj.
HOME_LEVEL, WIN_LEVEL, GAME_LEVEL = -28, -26.5, -38

# Cuatro compases por vuelta. Misterio: La menor; alegre: Do mayor.
MINOR = [[57, 60, 64], [57, 60, 64], [50, 53, 57], [52, 56, 59]]
MAJOR = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
# Ocho corcheas por compás; 0 es silencio.
MINOR_TUNE = [[76, 0, 72, 0, 69, 0, 72, 75], [76, 0, 72, 69, 0, 68, 69, 0], [77, 0, 74, 0, 69, 0, 74, 76], [71, 0, 68, 0, 64, 68, 71, 74]]
MAJOR_TUNE = [[79, 0, 76, 79, 0, 76, 72, 0], [76, 0, 72, 76, 0, 72, 69, 0], [77, 0, 72, 77, 0, 81, 77, 0], [79, 0, 74, 79, 0, 83, 86, 0]]


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


class Mix:
    """Una pista estéreo. En bucle, lo que suena pasado el final cae sobre el principio."""

    def __init__(self, seconds, loop=False):
        self.n = round(seconds * SR)
        self.loop = loop
        self.x = np.zeros((self.n, 2))
        self.rng = np.random.default_rng(7)

    def put(self, at, wave, level, pan=0.0):
        i = np.arange(len(wave)) + round(at * SR)
        keep = i >= 0 if self.loop else (i >= 0) & (i < self.n)
        both = np.column_stack([wave * level * min(1, 1 - pan), wave * level * min(1, 1 + pan)])
        np.add.at(self.x, i[keep] % self.n, both[keep])

    def pluck(self, at, midi, level, length, bright, pan=0.0, attack=0.0):
        """Cuerda pellizcada (Karplus-Strong), calculada vuelta a vuelta. `attack`: segundos que tarda en entrar, para que no golpee."""
        f = hz(midi)
        size = max(2, round(SR / f))
        string, low = np.empty(size), 0.0
        for i, noise in enumerate(self.rng.uniform(-1, 1, size)):
            low += (noise - low) * bright
            string[i] = low
        loss = np.exp(-3.2 / (length * f)) * 0.5
        total = round(length * 1.3 * SR)
        turns = []
        for _ in range(total // size + 1):
            turns.append(string)
            fresh = np.empty(size)
            fresh[:-1] = (string[:-1] + string[1:]) * loss
            fresh[-1] = (string[-1] + fresh[0]) * loss
            string = fresh
        wave = np.concatenate(turns)[:total]
        if attack:
            wave = wave * np.sin(np.pi / 2 * np.minimum(1, np.arange(total) / (attack * SR))) ** 2
        self.put(at, wave * (1 - np.arange(total) / total) ** 0.6, level * 2, pan)

    def marimba(self, at, midi, level, pan=0.0, ring=9.0):
        f, t = hz(midi), np.arange(round(0.45 * 9 / ring * SR)) / SR
        wave = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 40)
        self.put(at, wave * np.exp(-t * ring) * np.minimum(1, t * 900) * np.minimum(1, (t[-1] - t) * 100), level, pan)

    def ding(self, at, midi, level, pan=0.0):
        f, t = hz(midi), np.arange(round(1.1 * SR)) / SR
        wave = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 5)
        self.put(at, wave * np.exp(-t * 4.5) * np.minimum(1, t * 900) * np.minimum(1, (t[-1] - t) * 20), level, pan)

    def kick(self, at, level):
        t = np.arange(round(0.22 * SR)) / SR
        self.put(at, np.sin(2 * np.pi * np.cumsum(45 + 110 * np.exp(-t * 38)) / SR) * np.exp(-t * 16), level)

    def noise(self, seconds, cut, low):
        y = z = 0.0
        out = np.empty(round(seconds * SR))
        for i, x in enumerate(self.rng.uniform(-1, 1, len(out))):
            y += (x - y) * cut
            z += (y - z) * low
            out[i] = y - z
        return out, np.arange(len(out)) / SR

    def shaker(self, at, level):
        wave, t = self.noise(0.06, 1, 0.5)
        self.put(at, wave * np.exp(-t * 70), level)

    def snap(self, at, level):
        wave, t = self.noise(0.12, 0.6, 0.15)
        self.put(at, wave * (np.exp(-t * 60) + 0.6 * np.exp(-np.abs(t - 0.018) * 200)), level)

    def save(self, name, loudness):
        """Compresión suave, para que no haya golpes sueltos, y el volumen medio pedido (dB)."""
        x = np.tanh(self.x * 2)
        active = x[np.abs(x).max(axis=1) > 1e-3]
        x *= 10 ** (loudness / 20) / np.sqrt(np.mean(active**2))
        peak = np.abs(x).max()
        assert peak < 0.95, (name, peak)
        if not self.loop:
            x[-960:] *= np.linspace(1, 0, 960)[:, None]
        soundfile.write(SOUNDS / name, x, SR, format="MP3", subtype="MPEG_LAYER_III")
        back, _ = soundfile.read(SOUNDS / name)
        print(f"{name}: {self.n / SR:.2f} s, pico {peak:.2f}, {(SOUNDS / name).stat().st_size // 1024} KB, "
              f"muestras {self.n} -> {len(back)}")


def song(parts, name, loudness):
    """`parts`: una letra por vuelta de cuatro compases: m misterio, s misterio más suave, t igual y sin maracas, a alegre, A alegre con más cuerpo."""
    mix = Mix(len(parts) * 16 * BEAT, loop=True)
    for b in range(len(parts) * 16):
        part, bar, at = parts[b // 16], b // 4 % 4, b * BEAT
        happy, soft, full = part in "aA", part in "st", part == "A"
        chord = (MAJOR if happy else MINOR)[bar]
        tune = (MAJOR_TUNE if happy else MINOR_TUNE)[bar]
        # Sin batería ni bajo: un golpe grave en cada pulso cansaba («tun, tun, tun»). El acorde, suave y entre pulsos.
        for n in chord:
            mix.pluck(at + BEAT / 2, n + 12, 0.035 if soft else 0.055, 0.22, 0.45, (n % 3 - 1) * 0.4, attack=0.012)
        for k in range(2):
            if part != "t":
                mix.shaker(at + k * BEAT / 2, 0.07 if k else 0.04)
            n = tune[b % 4 * 2 + k]
            if n:
                mix.marimba(at + k * BEAT / 2, n, 0.1 if soft else 0.15, 0.15)
                if full:
                    # La fiesta: la melodía también una octava arriba y a la otra oreja.
                    mix.marimba(at + k * BEAT / 2, n + 12, 0.05, -0.35)
    mix.save(name, loudness)


def star(i):
    """Un golpe de madera y dos campanas: do, mi, sol."""
    mix, n = Mix(1.0), [72, 76, 79][i]
    mix.kick(0, 0.3)
    mix.marimba(0, n, 0.3, ring=6)
    mix.marimba(0.07, n + 12, 0.24, 0.2, ring=6)
    mix.ding(0.07, n + 12, 0.1, -0.2)
    mix.save(f"star{i + 1}.mp3", -17)


def fanfare():
    """«Ta-ta-ta-chán»: tres notas seguidas y el acorde de do mayor, que cae con el confeti."""
    mix = Mix(1.9)
    for k, notes in enumerate([(67, 72), (71, 74), (74, 79)]):
        for n in notes:
            mix.marimba(k * 0.125, n, 0.22, (k - 1) * 0.3)
            mix.pluck(k * 0.125, n, 0.14, 0.3, 0.8)
        mix.snap(k * 0.125, 0.12)
    mix.kick(0.375, 0.6)
    mix.snap(0.375, 0.3)
    mix.pluck(0.375, 36, 0.5, 1.2, 0.4)
    mix.pluck(0.375, 48, 0.4, 1.2, 0.5)
    for k, n in enumerate([60, 64, 67, 72, 76, 79, 84]):
        mix.marimba(0.375 + k * 0.012, n, 0.17, (k % 3 - 1) * 0.4, ring=3.4)
        mix.pluck(0.375 + k * 0.012, n, 0.12, 1.0, 0.7, (1 - k % 3) * 0.4)
    for k, n in enumerate([84, 88, 91, 96, 100]):
        mix.ding(0.46 + k * 0.055, n, 0.06, (k % 3 - 1) * 0.5)
    mix.save("fanfare.mp3", -16)


def gary(name, notes, step=0.13, base=130, loudness=-21):
    """Habla sin palabras (babble, en motor/motor.js): un zumbido que cambia de vocal en cada sílaba."""
    mix = Mix(0.12 + len(notes) * step)
    for i, note in enumerate(notes):
        form = [700, 420, 550, 900, 350][i % 5] / SR * 6
        n = round(step * 0.92 * SR)
        s, p = np.arange(n) / SR, np.arange(n) / n
        phase = np.cumsum(base * 2 ** (note / 12) * (1 + 0.02 * np.sin(40 * s)) / SR) % 1
        out, y, y2 = np.empty(n), 0.0, 0.0
        for j, x in enumerate(np.where(phase < 0.28, 1, -0.3)):
            y += (x - y) * form * (0.7 + p[j])
            y2 += (y - y2) * form
            out[j] = y - y2 * 0.4
        mix.put(i * step, out * np.sin(np.pi * p) ** 0.5, 0.3)
    mix.save(f"{name}.mp3", loudness)


def slide(name, start, end, seconds):
    """Gary al asomarse o esconderse: un silbido que se desliza con un soplo de aire, y un golpecito al llegar arriba."""
    mix = Mix(seconds + 0.16)
    n = round(seconds * SR)
    p = np.arange(n) / n
    shape = np.sin(np.pi * p ** 0.7) ** 1.2
    phase = np.cumsum(hz(start) * (hz(end) / hz(start)) ** (p ** 0.8)) / SR * 2 * np.pi
    mix.put(0, (np.sin(phase) + 0.25 * np.sin(2 * phase)) * shape, 0.26)
    air = mix.rng.uniform(-1, 1, n)
    mix.put(0, np.convolve(air, np.ones(14) / 14, "same") * shape, 0.35)
    if end > start:
        mix.marimba(seconds * 0.85, end - 12, 0.12, ring=14)
    mix.save(f"{name}.mp3", -24)


def sling():
    """El tirachinas de Gary: la goma que se suelta («tuang») y el soplo de lo que sale volando."""
    mix = Mix(0.34)
    n = round(0.26 * SR)
    t = np.arange(n) / SR
    pitch = hz(57) * (1 + 0.5 * np.exp(-t * 45)) * (1 + 0.05 * np.sin(2 * np.pi * 34 * t))
    phase = np.cumsum(pitch) / SR * 2 * np.pi
    mix.put(0, (np.sin(phase) + 0.5 * np.sin(2 * phase) + 0.25 * np.sin(3 * phase)) * np.exp(-t * 15), 0.4)
    air = np.convolve(mix.rng.uniform(-1, 1, n), np.ones(8) / 8, "same")
    mix.put(0.02, air * np.exp(-((t - 0.07) ** 2) * 700), 0.4)
    mix.snap(0, 0.2)
    mix.save("garySling.mp3", -21)


def toss():
    """Gary lanza una letra: un soplo que sube."""
    mix = Mix(0.36)
    n = round(0.3 * SR)
    p = np.arange(n) / n
    shape = np.sin(np.pi * p) ** 1.5
    phase = np.cumsum(hz(60) * 2 ** (p * 1.1)) / SR * 2 * np.pi
    mix.put(0, np.sin(phase) * shape, 0.16)
    mix.put(0, np.convolve(mix.rng.uniform(-1, 1, n), np.ones(10) / 10, "same") * shape, 0.6)
    mix.save("garyToss.mp3", -24)


def whack():
    """El palo de Gary contra una tarjeta: un «¡poc!» de coco hueco, de dibujos animados."""
    mix = Mix(0.42)
    mix.snap(0, 0.4)
    n = round(0.3 * SR)
    t = np.arange(n) / SR
    phase = np.cumsum(hz(62) * (1 + 0.9 * np.exp(-t * 55))) / SR * 2 * np.pi
    mix.put(0, (np.sin(phase) + 0.4 * np.sin(2.4 * phase) * np.exp(-t * 30)) * np.exp(-t * 19), 0.6)
    mix.kick(0, 0.45)
    mix.save("garyWhack.mp3", -17)


def bubble(mix, at, midi, level):
    """Un «plop» que sube: el palo al salir de un tirón."""
    n = round(0.1 * SR)
    t = np.arange(n) / SR
    phase = np.cumsum(hz(midi) * 2 ** (np.minimum(1, t / 0.06) * 0.9)) / SR * 2 * np.pi
    mix.put(at, np.sin(phase) * np.minimum(1, t * 700) * np.exp(-t * 34), level)


def stick():
    """Los demás sonidos del palo: los tirones, el muelle, el trozo que sube silbando y cae, y el toquecito."""
    mix = Mix(0.3)
    bubble(mix, 0, 57, 0.5)
    bubble(mix, 0.13, 62, 0.5)
    mix.save("garyTug.mp3", -21)

    mix = Mix(0.18)
    bubble(mix, 0, 67, 0.5)
    mix.save("garyPop.mp3", -21)

    # «¡Boing-oing-oing!»: el tono tiembla cada vez más deprisa y se apaga.
    mix = Mix(0.95)
    n = round(0.9 * SR)
    t = np.arange(n) / SR
    wobble = np.sin(2 * np.pi * np.cumsum(9.4 + 5 * t) / SR)
    phase = np.cumsum(hz(50) * 2 ** (0.42 * wobble * np.exp(-t * 1.6))) / SR * 2 * np.pi
    mix.put(0, (np.sin(phase) + 0.5 * np.sin(2 * phase) + 0.3 * np.sin(3 * phase)) * np.minimum(1, t * 400) * np.exp(-t * 4.2), 0.4)
    mix.save("garyBoing.mp3", -22)

    # Crac, el silbido sube y baja con el trozo, y a los 780 ms, clonc.
    mix = Mix(1.25)
    mix.snap(0, 0.5)
    mix.snap(0.035, 0.35)
    n = round(0.72 * SR)
    p = np.arange(n) / n
    phase = np.cumsum(hz(74) * 2 ** (np.where(p < 0.42, 1 - (1 - p / 0.42) ** 2, 1 - 1.6 * np.maximum(0, (p - 0.42) / 0.58) ** 1.6))) / SR * 2 * np.pi
    mix.put(0.05, (np.sin(phase) + 0.15 * np.sin(2 * phase)) * np.sin(np.pi * p ** 0.8) ** 0.6, 0.13)
    mix.snap(0.78, 0.25)
    mix.marimba(0.78, 69, 0.6, ring=15)
    mix.marimba(0.782, 76, 0.3, ring=18)
    for i, note in enumerate((88, 91, 95)):
        mix.ding(0.86 + i * 0.09, note, 0.05)
    mix.save("garySnap.mp3", -21)

    mix = Mix(0.3)
    bubble(mix, 0, 74, 0.45)
    mix.marimba(0.02, 74, 0.25, ring=22)
    mix.save("garyPoke.mp3", -22)


# El volumen de cada voz, para que al oído todas suenen igual: las graves se oyen menos.
def voices():
    slide("garyUp", 62, 81, 0.24)
    slide("garyDown", 79, 58, 0.24)
    sling()
    toss()
    whack()
    stick()
    # Las sílabas y su duración, las mismas que VOICES en components/Gary.tsx: así la boca va con la voz.
    gary("garyTalk", [4, 7, 5, 9, 7, 4, 8, 12], loudness=-18)
    gary("garyRead", [5, 7, 4, 7, 2, 5, 4, 0, 4, 5, 7, 9, 8, 13], loudness=-18)
    gary("garyCheer", [7, 12, 9, 12, 16, 12, 16, 19], 0.12, 140, -20.5)
    gary("garySad", [7, 5, 6, 2, 0, -3], 0.18, 118, -16.5)
    gary("garyPanic", [12, 15, 12, 15, 13, 16, 14, 17], 0.1, 150, -23)
    gary("garyHello", [7, 12, 9, 14, 11, 16, 14], 0.13, 130, -19.5)
    gary("garyLaugh", [12, 9, 12, 9, 11, 8, 10, 7], 0.11, 140, -19)
    gary("garyWow", [4, 14, 19], 0.17, 140, -20)
    gary("garyAngry", [-2, 0, -2, 3, -3, -5], 0.13, 112, -15.5)
    gary("garyDizzy", [9, 5, 8, 3, 5, 0, -4], 0.17, 122, -17)
    gary("garySing", [7, 11, 14, 11, 16, 14, 11, 14, 19], 0.2, 130, -19.5)
    gary("garyYawn", [2, 9, 12, 7, 0, -6], 0.24, 112, -18)
    gary("garyWhisper", [4, 6, 4, 8, 6, 4, 6, 3, 6, 9], 0.11, 124, -24)


def songs():
    song("mmaasA", "musicHome.mp3", HOME_LEVEL)
    song("AaAA", "musicWin.mp3", WIN_LEVEL)
    song("tttt", "musicGame.mp3", GAME_LEVEL)


if __name__ == "__main__":
    voices()
    songs()
    for i in range(3):
        star(i)
    fanfare()
