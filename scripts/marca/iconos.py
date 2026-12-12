"""Extrae de las tipografías de @expo/vector-icons solo los iconos que usa la app
y escribe components/iconPaths.ts. Así no se cargan 2,4 MB de fuentes al abrir.
Uso: npm i --no-save @expo/vector-icons && python scripts/marca/iconos.py  (necesita fonttools)."""
import json
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent.parent
SRC = ROOT / "node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons"
FAMILIES = {
    "ion": ("Ionicons.ttf", "Ionicons.json"),
    "fa": ("FontAwesome6_Solid.ttf", "FontAwesome6Free.json"),
    "mci": ("MaterialCommunityIcons.ttf", "MaterialCommunityIcons.json"),
}
ICONS = {
    "settings": ("ion", "settings"), "language": ("ion", "language"), "close": ("ion", "close"),
    "check": ("ion", "checkmark-circle"), "back": ("ion", "arrow-back"), "home": ("ion", "return-up-back-outline"),
    "retry": ("ion", "refresh"), "music": ("ion", "musical-notes"), "shield": ("ion", "shield-checkmark"),
    "help": ("ion", "help-circle"), "options": ("ion", "options"), "next": ("ion", "chevron-forward"),
    "add": ("ion", "add"), "infinite": ("ion", "infinite"), "ban": ("ion", "ban"), "alert": ("ion", "alert-circle"),
    "bolt": ("fa", "bolt-lightning"), "basket": ("fa", "basket-shopping"), "crown": ("mci", "crown"),
    "member": ("mci", "badge-account-outline"), "play": ("mci", "play-circle"), "undo": ("mci", "backup-restore"),
    "addTime": ("mci", "timer-plus"), "star": ("mci", "star"), "timer": ("mci", "timer-outline"),
    "hint": ("mci", "lightbulb-on"), "clearAll": ("mci", "delete-sweep"), "rank": ("fa", "ranking-star"),
    "prev": ("ion", "chevron-back"), "tag": ("ion", "pricetag"),
}
BOX = 480

fonts = {}
for key, (ttf, glyphs) in FAMILIES.items():
    font = TTFont(SRC / "Fonts" / ttf)
    fonts[key] = (font, font.getGlyphSet(), font.getBestCmap(), json.loads((SRC / "glyphmaps" / glyphs).read_text()))

lines = []
for name, (family, icon) in ICONS.items():
    font, glyphset, cmap, codes = fonts[family]
    glyph = glyphset[cmap[codes[icon]]]
    bounds = BoundsPen(glyphset)
    glyph.draw(bounds)
    x0, y0, x1, y1 = bounds.bounds
    # Mismo tamaño que en la tipografía, centrado en un cuadrado.
    side = max(font["head"].unitsPerEm, x1 - x0, y1 - y0)
    k = BOX / side
    pen = SVGPathPen(glyphset, ntos=lambda v: str(round(v)))
    glyph.draw(TransformPen(pen, (k, 0, 0, -k, BOX / 2 - k * (x0 + x1) / 2, BOX / 2 + k * (y0 + y1) / 2)))
    lines.append(f'  {name}:\n    "{pen.getCommands()}",')

(ROOT / "components/iconPaths.ts").write_text(
    "// Generado por scripts/marca/iconos.py. Ionicons (MIT), Material Design Icons (Apache 2.0)\n"
    "// y Font Awesome Free (CC BY 4.0).\n"
    f"export const ICON_BOX = {BOX};\n\nexport const ICON_PATHS = {{\n" + "\n".join(lines) + "\n};\n",
    encoding="utf8", newline="\n")
