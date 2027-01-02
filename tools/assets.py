"""サイトの絵と書体を作る。

    uv run --with pillow --with fonttools --with brotli tools/assets.py <外板のクリップ> <本編> <静止画> <書体のフォルダ>

書体は Zen Kaku Gothic New（OFL）の Medium と Bold。ページと home.js にある文字だけを残すので、
文章を変えたら `--fonts-only <書体のフォルダ>` で作り直す。
"""

import re
import subprocess
import sys
import tempfile
from pathlib import Path

from fontTools import subset
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
FIRST, LAST, STEP = 24, 212, 2  # 外板のクリップのうち使うコマ
SHOTS = {"engine": 30.0, "gearbox": 95.0, "tunnel": 96.3, "coast": 115.6}


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


def save(picture, path, wide, quality):
    tall = round(picture.height * wide / picture.width)
    picture.convert("RGB").resize((wide, tall), Image.LANCZOS).save(path, quality=quality, method=6)


def build_frames(clip):
    """スクロールで組み上がるコマ。広い画面用と狭い画面用"""
    with tempfile.TemporaryDirectory() as work:
        pick = f"select='between(n,{FIRST},{LAST})*not(mod(n-{FIRST},{STEP}))'"
        ffmpeg("-i", clip, "-vf", pick, "-fps_mode", "vfr", f"{work}/%03d.png")
        for number, source in enumerate(sorted(Path(work).glob("*.png"))):
            with Image.open(source) as picture:
                save(picture, ASSETS / f"build/{number:03}.webp", 1600, 74)
                save(picture, ASSETS / f"build-s/{number:03}.webp", 900, 68)


def stills(film, poster):
    with tempfile.TemporaryDirectory() as work:
        for name, second in SHOTS.items():
            ffmpeg("-ss", second, "-i", film, "-frames:v", 1, f"{work}/{name}.png")
            with Image.open(f"{work}/{name}.png") as picture:
                save(picture, ASSETS / f"img/{name}.webp", 1600, 80)
    with Image.open(poster) as picture:
        save(picture, ASSETS / "img/car.webp", 1920, 82)
        picture.convert("RGB").resize((1200, 675), Image.LANCZOS).crop((0, 22, 1200, 652)).save(
            ASSETS / "img/og.jpg", quality=86)


def fonts(folder):
    pages = "".join(re.sub(r"<[^>]+>", "", p.read_text()) for p in ROOT.glob("*.html"))
    pages += "".join(p.read_text() for p in ROOT.glob("*.js"))
    letters = set(pages) | {chr(c) for c in range(32, 127)}
    for weight in ("Medium", "Bold"):
        options = subset.Options(flavor="woff2", layout_features=["*"])
        font = subset.load_font(str(Path(folder) / f"ZenKakuGothicNew-{weight}.ttf"), options)
        cutter = subset.Subsetter(options)
        cutter.populate(text="".join(sorted(letters)))
        cutter.subset(font)
        subset.save_font(font, str(ASSETS / f"fonts/zen-{weight.lower()}.woff2"), options)


if __name__ == "__main__":
    if sys.argv[1] == "--fonts-only":
        fonts(sys.argv[2])
    else:
        clip, film, poster, folder = sys.argv[1:]
        build_frames(clip)
        stills(film, poster)
        fonts(folder)
