"""Genera los iconos de la app desde icono.html.
Uso: python scripts/marca/generar.py  (necesita Chrome y Pillow)."""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT = ROOT / "assets" / "images"
STORE = ROOT / "docs" / "play"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


def chrome(url, w, h):
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / "x.png"
        subprocess.run([CHROME, "--headless=new", "--hide-scrollbars", "--disable-gpu", f"--user-data-dir={tmp}/p",
                        "--default-background-color=00000000", f"--window-size={max(w, 600)},{h + 200}",
                        f"--screenshot={png}", url], check=True, capture_output=True)
        return Image.open(png).convert("RGBA").crop((0, 0, w, h))


def icon(layer):
    return chrome(f"{(HERE / 'icono.html').as_uri()}?capa={layer}", 1024, 1024)


def logo():
    image = chrome(f"{(HERE / 'logo.html').as_uri()}", 1000, 300)
    image.save(OUT / "logo.webp", "WEBP", quality=92, method=6)


def main():
    STORE.mkdir(parents=True, exist_ok=True)
    full, front = icon("completo").convert("RGB"), icon("frente")
    full.save(OUT / "appIcon.png", optimize=True)
    full.resize((512, 512), Image.LANCZOS).save(STORE / "icono-512.png", optimize=True)
    icon("fondo").convert("RGB").save(OUT / "adaptive-background.png", optimize=True)
    front.save(OUT / "adaptive-foreground.png", optimize=True)
    icon("mono").save(OUT / "adaptive-monochrome.png", optimize=True)
    front.crop((207, 207, 817, 817)).resize((540, 540), Image.LANCZOS).save(OUT / "splash.png", optimize=True)


if __name__ == "__main__":
    logo() if "--logo" in sys.argv else main()
