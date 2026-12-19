"""Genera las imágenes de la ficha de Google Play en español e inglés, en docs/play/<idioma>/:
capturas 1080x1920 con título (de las pantallas que guarda capturas.mjs) y el gráfico destacado de 1024x500.
Uso: node scripts/marca/capturas.mjs <carpeta>  y luego  python scripts/marca/graficos.py <carpeta>."""
import json
import re
import shutil
import sys
import tempfile
from pathlib import Path

from PIL import Image

from generar import ROOT, STORE, chrome

HERE = Path(__file__).resolve().parent
SCENES = ["1-inicio", "2-partida", "3-nivel", "4-plus", "5-idiomas", "6-energia"]


def icon_paths():
    text = (ROOT / "components" / "iconPaths.ts").read_text(encoding="utf8")
    return dict(re.findall(r'^  (\w+):\s*"([^"]+)"', text, re.M))


def main(shots: Path):
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / "ficha.html"
        page.write_text((HERE / "ficha.html").read_text(encoding="utf8").replace("/*ICONOS*/{}", json.dumps(icon_paths())),
                        encoding="utf8")
        logo = Path(tmp) / "logo.png"
        Image.open(ROOT / "assets" / "images" / "logo.webp").save(logo)
        # Los idiomas de los que hay capturas en la carpeta (es, en, pt, fr…).
        for lang in sorted({f.name.split("-")[0] for f in shots.glob("*-1-inicio.png")}):
            out = STORE / lang
            out.mkdir(parents=True, exist_ok=True)
            for n, scene in enumerate(SCENES):
                raw = shots / f"{lang}-{scene}.png"
                shutil.copy(raw, out / f"pantalla-{scene}.png")
                url = f"{page.as_uri()}?tipo=captura&n={n}&idioma={lang}&pantalla={raw.as_uri()}"
                chrome(url, 1080, 1920).convert("RGB").save(out / f"captura-{scene}.png", optimize=True)
            url = f"{page.as_uri()}?tipo=grafico&idioma={lang}&carpeta={shots.as_uri()}&logo={logo.as_uri()}"
            chrome(url, 1024, 500).convert("RGB").save(out / "grafico-destacado.png", optimize=True)
            print(lang, "listo")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
