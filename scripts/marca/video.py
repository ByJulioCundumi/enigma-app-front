"""Junta los fotogramas y los sonidos que graba video.mjs en un MP4 (H.264 y AAC), con los sonidos del juego en su sitio.
Uso: D:\\sep_prueba\\venv\\Scripts\\python.exe scripts/marca/video.py <carpeta de video.mjs> <salida.mp4>"""
import json
import sys
from fractions import Fraction
from pathlib import Path
from urllib.parse import unquote

import av
import numpy as np

RATE = 44100
folder, out = Path(sys.argv[1]), sys.argv[2]
sounds_dir = Path(__file__).resolve().parents[2] / "assets/sounds"
data = json.loads((folder / "sonidos.json").read_text(encoding="utf8"))
zero, seconds = data["zero"], data["seconds"]
total = int(seconds * RATE)
cache = {}


def load(name):
    if name not in cache:
        with av.open(str(sounds_dir / name)) as c:
            to = av.AudioResampler(format="fltp", layout="stereo", rate=RATE)
            parts = [f.to_ndarray() for frame in c.decode(audio=0) for f in to.resample(frame)]
            parts += [f.to_ndarray() for f in to.resample(None)]
        cache[name] = np.concatenate(parts, axis=1)
    return cache[name]


mix = np.zeros((2, total), np.float32)


def put(name, start, stop, pos, loop, volume):
    """Suena de start a stop (segundos del video), desde el segundo pos del archivo."""
    clip = load(name)
    if start < 0:
        pos, start = pos - start, 0
    a, b = int(start * RATE), min(total, int(stop * RATE))
    i = int(pos * RATE)
    if b <= a or (not loop and i >= clip.shape[1]):
        return
    take = np.arange(i, i + b - a)
    piece = clip[:, take % clip.shape[1]] if loop else clip[:, take[take < clip.shape[1]]]
    piece = piece * volume
    # Al cortar un sonido a medias, un desvanecido corto evita el chasquido.
    n = min(400, piece.shape[1])
    if loop or piece.shape[1] == b - a:
        piece[:, -n:] *= np.linspace(1, 0, n)
    mix[:, a : a + piece.shape[1]] += piece


playing, used = {}, {}
events = sorted(data["sounds"], key=lambda e: e["t"]) + [{"t": zero + seconds * 1000, "what": "end", "id": k} for k in {e["id"] for e in data["sounds"]}]
for e in events:
    before = playing.pop(e["id"], None)
    if before:
        name = Path(unquote(before["src"]).split("?")[-1].split("&")[0]).name
        put(name, (before["t"] - zero) / 1000, (e["t"] - zero) / 1000, before["at"], before["loop"], before["volume"])
        used.setdefault(name, round((before["t"] - zero) / 1000, 2))
    if e["what"] in ("play", "volume"):
        playing[e["id"]] = e
fade = int(1.4 * RATE)
mix[:, -fade:] *= np.linspace(1, 0, fade) ** 1.5
peak = float(np.abs(mix).max())
mix *= min(2.5, 0.8 / peak) if peak else 1
print("sonidos:", used, "pico", round(peak, 2))

with av.open(out, "w", options={"movflags": "+faststart"}) as c:
    fps = Fraction(str(data["fps"]))
    v = c.add_stream("libx264", rate=fps, options={"crf": "21", "preset": "medium", "colorprim": "bt709", "trc": "bt709", "colormatrix": "bt709"})
    v.width, v.height, v.pix_fmt = 1920, 1080, "yuv420p"
    a = c.add_stream("aac", rate=RATE)
    a.bit_rate = 192000
    for n, path in enumerate(sorted((folder / "fotogramas").glob("*.jpg"))):
        with av.open(str(path)) as image:
            for shot in image.decode(video=0):
                frame = shot.reformat(1920, 1080, "yuv420p", src_colorspace="ITU601", dst_colorspace="ITU709", src_color_range="JPEG", dst_color_range="MPEG")
                frame.pts, frame.time_base = n, 1 / fps
                frame.pict_type = 0  # si no, cada foto entra como fotograma completo y el video pesa diez veces más
                c.mux(v.encode(frame))
    c.mux(v.encode(None))
    for i in range(0, total, 1024):
        part = mix[:, i : i + 1024].copy(order="C")
        frame = av.AudioFrame.from_ndarray(part, format="fltp", layout="stereo")
        frame.sample_rate, frame.pts, frame.time_base = RATE, i, Fraction(1, RATE)
        c.mux(a.encode(frame))
    c.mux(a.encode(None))
print(out, round(Path(out).stat().st_size / 1e6, 1), "MB", seconds, "s")
