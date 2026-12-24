"""Build an isolated Pages presentation tree; never modify archive sources."""
import argparse
import io
import json
import shutil
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

def build(source, output):
    source, output = source.resolve(), output.resolve()
    if output.exists() or output == source or output in source.parents:
        raise ValueError("Output must be a new directory, not an archive ancestor")
    output.mkdir(parents=True)
    profile = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB"))
    icc = profile.tobytes()
    for name in ("index.html", "inventory.csv", "catalogue.csv", ".nojekyll"):
        shutil.copy2(source / name, output / name)
    count = 0
    for path in sorted((source / "images").rglob("*")):
        if not path.is_file():
            continue
        relative = path.relative_to(source)
        dest = output / relative
        dest.parent.mkdir(parents=True, exist_ok=True)
        group = relative.parts[1]
        if group not in ("box", "puzzle") or path.suffix.lower() not in (".jpg", ".jpeg"):
            shutil.copy2(path, dest)
            continue
        limit = 1600 if group == "box" else 2048
        with Image.open(path) as original:
            image = ImageOps.exif_transpose(original)
            embedded = image.info.get("icc_profile")
            if embedded:
                image = ImageCms.profileToProfile(image, ImageCms.ImageCmsProfile(io.BytesIO(embedded)), profile, outputMode="RGB")
            else:
                image = image.convert("RGB")
            image.thumbnail((limit, limit), Image.Resampling.LANCZOS)
            image.save(dest, "JPEG", quality=85, optimize=True, icc_profile=icc)
            with Image.open(dest) as check:
                check.load()
                if check.size != image.size or check.info.get("icc_profile") != icc or check.getexif():
                    raise ValueError(f"Invalid presentation image: {relative}")
        count += 1
    size = sum(p.stat().st_size for p in output.rglob("*") if p.is_file())
    print(json.dumps({"photos": count, "deployment_bytes": size, "untagged_policy": "assume sRGB"}))
    if size >= 900_000_000:
        raise ValueError("Deployment exceeds 900 MB safety threshold")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=Path("."))
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    build(args.source, args.output)
