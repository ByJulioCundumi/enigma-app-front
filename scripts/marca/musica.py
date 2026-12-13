"""Compone la música de Enigma: jazz de detective en re menor, en bucle sin cortes.
- assets/sounds/musicHome.mp3: portada. Piano eléctrico, contrabajo que camina, escobillas y vibráfono.
- assets/sounds/musicGame.mp3: partida. Lo mismo más ágil, con pizzicato y un pulso que recuerda al reloj.
Uso: python scripts/marca/musica.py  (necesita numpy y lameenc)."""
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent.parent
SOUNDS = ROOT / "assets" / "sounds"
SR = 44100


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


# Re menor: Rem9 · Sibmaj7 · Solm9 · La7(b9), dos compases cada uno (sin la fundamental: la pone el bajo).
CHORDS = [[53, 57, 60, 64], [50, 53, 57, 60], [53, 57, 58, 62], [55, 58, 61, 64]]
# Contrabajo: una negra por pulso, ocho por acorde, acercándose al siguiente por semitono.
WALK = [
    [38, 41, 45, 41, 38, 40, 41, 45],
    [34, 38, 41, 45, 46, 45, 41, 44],
    [43, 46, 50, 53, 50, 46, 43, 44],
    [45, 49, 52, 55, 57, 55, 52, 49],
]
# Melodía del vibráfono para una vuelta de ocho compases: (pulso, nota, duración en pulsos).
MELODY = [
    (0, 69, 1), (1, 72, 0.5), (1.5, 74, 0.5), (2, 76, 1.5), (4, 74, 0.5), (4.5, 72, 0.5), (5, 69, 2),
    (8, 70, 1), (9, 72, 0.5), (9.5, 74, 0.5), (10, 77, 1.5), (12, 76, 0.5), (12.5, 74, 0.5), (13, 72, 2),
    (16, 70, 1), (17, 74, 0.5), (17.5, 77, 0.5), (18, 79, 1.5), (20, 77, 0.5), (20.5, 76, 0.5), (21, 74, 2),
    (24, 73, 1), (25, 76, 0.5), (25.5, 79, 0.5), (26, 82, 1.5), (28, 81, 0.5), (28.5, 79, 0.5), (29, 76, 0.5),
    (29.5, 73, 0.5), (30, 69, 2),
]


def envelope(t, attack, decay):
    return np.minimum(1, t / attack) * np.exp(-t / decay)


def release(t, dur, fade):
    return np.where(t > dur, np.clip(1 - (t - dur) / fade, 0, 1) ** 2, 1)


def rhodes(freq, dur, vel):
    """Piano eléctrico por FM: ataque con campana y cola cálida."""
    t = np.arange(int((dur + 2.0) * SR)) / SR
    mod = np.sin(2 * np.pi * freq * t) * 1.3 * vel * np.exp(-t * 3.2)
    tone = np.sin(2 * np.pi * freq * t + mod) + 0.12 * np.sin(2 * np.pi * freq * 3.98 * t) * np.exp(-t * 9)
    return tone * envelope(t, 0.006, 1.3) * release(t, dur, 1.2) * vel


def vibes(freq, dur, vel):
    """Vibráfono: fundamental con su parcial alto y el trémolo del motor."""
    t = np.arange(int((dur + 2.5) * SR)) / SR
    tone = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 4.0 * t) * np.exp(-t * 6)
    tremolo = 1 + 0.18 * np.sin(2 * np.pi * 5.2 * t)
    return tone * tremolo * envelope(t, 0.003, 1.6) * release(t, dur, 1.4) * vel


def upright(freq, dur, vel):
    """Contrabajo pulsado: armónicos que se apagan pronto, golpe de dedo y una pizca de desafinación al soltar."""
    t = np.arange(int((dur + 0.4) * SR)) / SR
    bend = 1 + 0.004 * np.exp(-t * 30)
    phase = 2 * np.pi * freq * np.cumsum(bend) / SR
    tone = np.sin(phase) + 0.45 * np.sin(2 * phase) * np.exp(-t * 5) + 0.2 * np.sin(3 * phase) * np.exp(-t * 9)
    thump = np.sin(2 * np.pi * 70 * t) * np.exp(-t * 40) * 0.5
    return (tone + thump) * envelope(t, 0.004, 0.9) * release(t, dur, 0.12) * vel


def pizz(freq, vel):
    """Pizzicato de cuerda: un pellizco corto y redondo."""
    t = np.arange(int(0.7 * SR)) / SR
    tone = sum(a * np.sin(2 * np.pi * freq * k * t) * np.exp(-t * (7 + 5 * k)) for k, a in [(1, 1), (2, 0.5), (3, 0.25), (4, 0.12)])
    return tone * np.minimum(1, t / 0.002) * vel


def noise_hit(length, decay, brightness, vel, rng):
    """Ruido filtrado: escobilla, charles o chasquido, según cuánto brillo y cuánto dura."""
    t = np.arange(int(length * SR)) / SR
    noise = rng.normal(0, 1, len(t))
    # Restar el ruido suavizado deja solo los agudos; `brightness` decide cuánto se suaviza.
    smooth = np.convolve(noise, np.ones(brightness) / brightness, mode="same")
    return (noise - smooth) * np.exp(-t / decay) * vel


def kick(vel):
    t = np.arange(int(0.35 * SR)) / SR
    freq = 48 + 70 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 9) * vel


def compose(name, bpm, swing, game, level):
    beat = 60 / bpm
    bars = 16
    length = int(beat * 4 * bars * SR)
    mix = np.zeros(length + int(3 * SR))
    rng = np.random.default_rng(11 if game else 5)

    def add(start, signal, gain):
        i = max(0, int(start * SR))
        end = min(len(mix), i + len(signal))
        mix[i:end] += signal[: end - i] * gain

    def at(position):
        """Segundos de un pulso dado; las corcheas a contratiempo se retrasan con el swing."""
        whole = np.floor(position)
        frac = position - whole
        return (whole + (swing if abs(frac - 0.5) < 1e-6 else frac)) * beat + rng.normal(0, 0.004)

    for bar in range(bars):
        chord_index = (bar // 2) % 4
        chord = CHORDS[chord_index]
        first = bar % 2 == 0
        start_beat = bar * 4
        walk = WALK[chord_index][0 if first else 4 :][:4]

        # Bajo: caminando en la portada; corto y saltarín en la partida.
        for i, note in enumerate(walk):
            vel = (0.95 if i == 0 else 0.8) * rng.uniform(0.9, 1.05)
            add(at(start_beat + i), upright(hz(note), beat * (0.55 if game else 0.92), vel), 0.42)

        # Piano: acorde al empezar y un toque a contratiempo («charleston»).
        comp = [(0, 1.4, 0.5), (1.5, 0.45, 0.32)] if first else [(0.5, 0.4, 0.3), (2.5, 1.2, 0.38)]
        for offset, length_beats, vel in comp:
            for k, note in enumerate(chord):
                add(at(start_beat + offset) + k * 0.006, rhodes(hz(note), beat * length_beats, vel), 0.09)

        # Percusión.
        for step in range(8):
            pos = start_beat + step / 2
            on_beat = step % 2 == 0
            if game:
                add(at(pos), noise_hit(0.05, 0.012, 3, 0.5 if on_beat else 0.32, rng), 0.10)
                if step in (0, 4):
                    add(at(pos), kick(0.8), 0.30)
            else:
                # Escobilla: un barrido continuo con acento en 2 y 4 (swing en los contratiempos).
                accent = 0.55 if step in (2, 6) else 0.3 if on_beat else 0.22
                add(at(pos), noise_hit(0.18, 0.06, 6, accent, rng), 0.10)
            if step in (2, 6):
                # Chasquido de dedos en 2 y 4: el gesto de detective.
                add(at(pos), noise_hit(0.08, 0.018, 2, 0.6, rng), 0.11 if game else 0.08)

        # Partida: un pizzicato que recorre el acorde en corcheas.
        if game:
            shape = [0, 2, 1, 3, 2, 1, 3, 2]
            for step in range(8):
                if rng.random() < 0.15 and step not in (0, 4):
                    continue
                note = chord[shape[(step + bar) % 8]] + 12
                vel = (0.7 if step % 2 == 0 else 0.5) * rng.uniform(0.85, 1.05)
                add(at(start_beat + step / 2), pizz(hz(note), vel), 0.085)

    # La melodía suena en la segunda vuelta: la primera deja respirar.
    for beat_pos, note, dur in MELODY:
        add(at(32 + beat_pos), vibes(hz(note), dur * beat, 0.75), 0.13 if game else 0.15)
    if game:
        # En la partida, un eco del motivo una octava abajo durante la primera vuelta.
        for beat_pos, note, dur in MELODY[:7] + MELODY[14:21]:
            add(at(beat_pos), vibes(hz(note - 12), dur * beat, 0.6), 0.08)

    # Reverberación de sala pequeña (convolución con ruido que se apaga) y filtro paso bajo suave.
    ir_t = np.arange(int(2.2 * SR)) / SR
    ir = rng.normal(0, 1, len(ir_t)) * np.exp(-ir_t / 0.5)
    ir = np.convolve(ir, np.ones(10) / 10, mode="same")
    ir[0] = 0
    ir /= np.sqrt(np.sum(ir**2))
    size = 1 << int(np.ceil(np.log2(len(mix) + len(ir))))
    spectrum = np.fft.rfft(mix, size)
    wet = np.fft.irfft(spectrum * np.fft.rfft(ir, size), size)[: len(mix)]
    signal = mix + wet * (0.35 if game else 0.45)
    freqs = np.fft.rfftfreq(size, 1 / SR)
    lowpass = 1 / np.sqrt(1 + (freqs / 7000) ** 4)
    signal = np.fft.irfft(np.fft.rfft(signal, size) * lowpass, size)[: len(mix)]

    # Bucle sin cortes: lo que suena pasado el final se suma al principio.
    loop = signal[:length].copy()
    loop[: len(signal) - length] += signal[length:]
    # Compresión suave para que no haya picos sueltos; `level` deja la música por debajo de los efectos.
    loop = np.tanh(loop / np.max(np.abs(loop)) * 1.2) / np.tanh(1.2)
    loop *= 10 ** (level / 20)

    import lameenc

    encoder = lameenc.Encoder()
    encoder.set_bit_rate(96)
    encoder.set_in_sample_rate(SR)
    encoder.set_channels(1)
    encoder.set_quality(2)
    data = encoder.encode((loop * 32767).astype(np.int16).tobytes()) + encoder.flush()
    out = SOUNDS / name
    out.write_bytes(data)
    print(f"{name}: {length / SR:.1f} s, {len(data) // 1024} KB", file=sys.stderr)


compose("musicHome.mp3", bpm=92, swing=0.64, game=False, level=-7)
compose("musicGame.mp3", bpm=118, swing=0.5, game=True, level=-8)
