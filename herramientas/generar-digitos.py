"""Build Skyward Digits from original 5x7 vector cell drawings, not another font.
Dependencies: fonttools[woff]==4.65.0 (optional local install documented below).
The font maps ONLY U+0030..U+0039, leaving letters and punctuation to fallback.
"""
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
LOCAL = ROOT / "referencia/fuentes/.dependencias"
if LOCAL.exists():
    sys.path.insert(0, str(LOCAL))
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable

OUT = ROOT / "src/arte/fuentes"
OUT.mkdir(parents=True, exist_ok=True)
# Each # is a 100-unit square; no imported glyphs, outlines or bitmap assets.
DIGITS = {
    "0": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
    "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    "5": ["#####", "#....", "#....", "####.", "....#", "....#", "####."],
    "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
    "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
    "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
    "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
}
UPM, CELL, ADVANCE, LSB = 1000, 100, 650, 75
NAMES = {str(i): f"digit{i}" for i in range(10)}

def glyph(rows):
    pen = TTGlyphPen(None)
    # Merge cells into horizontal runs. All edges stay orthogonal and on-grid.
    for row, cells in enumerate(rows):
        x = 0
        while x < len(cells):
            if cells[x] != "#":
                x += 1
                continue
            end = x + 1
            while end < len(cells) and cells[end] == "#":
                end += 1
            left, right = LSB + x * CELL, LSB + end * CELL
            bottom, top = (6 - row) * CELL, (7 - row) * CELL
            pen.moveTo((left, bottom))
            pen.lineTo((left, top))
            pen.lineTo((right, top))
            pen.lineTo((right, bottom))
            pen.closePath()
            x = end
    return pen.glyph()

font = FontBuilder(UPM, isTTF=True)
order = [".notdef", *NAMES.values()]
font.setupGlyphOrder(order)
font.setupCharacterMap({ord(k): v for k, v in NAMES.items()})
shapes = {".notdef": TTGlyphPen(None).glyph()}
shapes.update({NAMES[k]: glyph(rows) for k, rows in DIGITS.items()})
font.setupGlyf(shapes)
font.setupHorizontalMetrics({name: (ADVANCE, getattr(shapes[name], "xMin", 0)) for name in order})
font.setupHorizontalHeader(ascent=800, descent=-200, lineGap=0)
font.setupNameTable({
    "familyName": "Skyward Digits", "styleName": "Regular",
    "uniqueFontIdentifier": "SkywardDigits-Regular-1.000",
    "fullName": "Skyward Digits Regular", "psName": "SkywardDigits-Regular",
    "version": "Version 1.000",
    "copyright": "Copyright 2026 Skyward contributors",
    "licenseDescription": "SIL Open Font License 1.1. No Reserved Font Names.",
    "licenseInfoURL": "https://openfontlicense.org/",
})
font.setupOS2(sTypoAscender=800, sTypoDescender=-200, sTypoLineGap=0,
             usWinAscent=800, usWinDescent=200, sCapHeight=700, sxHeight=500,
             usWeightClass=400, fsSelection=0x40, fsType=0)
font.setupPost(isFixedPitch=1)
font.font["head"].created = 3872707200
font.font["head"].modified = 3872707200
font.font.recalcTimestamp = False
gasp = newTable("gasp")
gasp.gaspRange = {65535: 0x0A}  # Smooth pixel-grid vector outlines without fake bitmap data.
font.font["gasp"] = gasp
ttf = OUT / "skyward-digits.ttf"
font.save(ttf)
font.font.flavor = "woff2"
font.save(OUT / "skyward-digits.woff2")

check = TTFont(OUT / "skyward-digits.woff2")
assert set(check.getBestCmap()) == set(range(0x30, 0x3A))
assert len({check["hmtx"].metrics[n][0] for n in NAMES.values()}) == 1
assert DIGITS["2"][-1] == "#####"  # Full baseline and a descending diagonal.
assert DIGITS["8"][1:3] == ["#...#", "#...#"]
assert DIGITS["8"][4:6] == ["#...#", "#...#"]  # Two 3-by-2 open counters.
assert len({tuple(rows) for rows in DIGITS.values()}) == 10
report = {"family": "Skyward Digits", "version": "1.000", "unitsPerEm": UPM,
          "advanceWidth": ADVANCE, "height": 700, "grid": "5x7", "unicode": "U+0030-0039",
          "woff2Bytes": (OUT / "skyward-digits.woff2").stat().st_size,
          "allDigitsTabular": True, "distinctGlyphs": 10, "digits": DIGITS}
(OUT / "skyward-digits.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
print(f"Skyward Digits: 10 tabular glyphs; WOFF2 {report['woff2Bytes']} bytes; only ASCII digits mapped.")
