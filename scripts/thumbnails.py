"""Build missing local card previews only. Run from the archive root with Pillow."""
import csv
import re
from io import BytesIO
from pathlib import Path
from urllib.parse import unquote

from PIL import Image, ImageOps


def rows(path):
    with open(path, encoding="utf-8", newline="") as stream:
        yield from csv.DictReader(stream)


def sources():
    references = {r["Puzzle ID"]: r["Reference Image"] for r in rows("catalogue.csv")}
    for row in rows("inventory.csv"):
        key = row["Puzzle ID"]
        if not re.fullmatch(r"W[0-9]{4,}", key):
            raise ValueError(key)
        ref = references.get(key, "")
        if ref and not ref.startswith("images/"):
            continue
        path = Path(unquote(ref) if ref else row["Box Photo"])
        if not path.resolve().is_relative_to(Path("images").resolve()) or path.suffix.lower() != ".jpg":
            raise ValueError(path)
        yield key, path


def build():
    target = Path("images/thumbnails")
    target.mkdir(exist_ok=True)
    for key, source in sources():
        output = target / (key + ".webp")
        if output.exists():
            print("Already present", output)
            continue
        with Image.open(source) as original:
            image = ImageOps.exif_transpose(original)
            image.thumbnail((768, 768), Image.Resampling.LANCZOS)
            buffer = BytesIO()
            image.save(buffer, format="WEBP", quality=84, method=5)
        buffer.seek(0)
        with Image.open(buffer) as preview:
            preview.load()
            if preview.size != image.size:
                raise ValueError(output)
        with output.open("xb") as stream:
            stream.write(buffer.getvalue())
        print(key, source.stat().st_size, output.stat().st_size, image.size)


if __name__ == "__main__":
    build()
