"""Read-only Wasgij archive health report. Run at repository root."""
import argparse
import csv
import hashlib
import html
import http.client
import io
import json
import os
import re
import subprocess
import time
import warnings
from collections import defaultdict
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from PIL import Image, ImageCms

HOSTS = {"wasgij.com", "www.wasgij.com", "web.archive.org", "www.kevinsimon.co.uk"}


def allowed(url):
    parts = urlsplit(url)
    return parts.scheme == "https" and parts.netloc in HOSTS and "\\" not in url


class SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl):
            raise ValueError("Redirect outside approved hosts")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def references():
    md = Path("HINTS_COLLECTION.md").read_text(encoding="utf8")
    urls = {}
    for url in re.findall(r'\]\((https?://[^)\s]+)\)', md):
        urls[url] = "page"
    for url in re.findall(r'<img [^>]*src="(https?://[^"]+)"', md):
        urls[url] = "image"
    with open("catalogue.csv", encoding="utf8", newline="") as f:
        for row in csv.DictReader(f):
            url = row["Reference Image"]
            if url.startswith(("http:", "https:")):
                urls[url] = "image"
    return urls


def probe(opener, url, kind):
    if not allowed(url):
        return "Skipped: non-HTTPS or unknown host"
    req = Request(url, headers={"User-Agent": "WasgijArchiveLinkCheck/1.0"})
    try:
        with opener.open(req, timeout=8) as response:
            if kind == "image" and response.headers.get_content_maintype() != "image":
                return "Expected an image, received "+response.headers.get_content_type()
            if not response.read(64):
                return "Empty response"
            return "OK"
    except HTTPError as error:
        error.close()
        return "HTTP "+str(error.code)
    except (OSError, ValueError, EOFError, http.client.HTTPException) as error:
        return str(error)


def check_links(urls):
    opener = build_opener(SafeRedirect())
    results = {}
    paused = set()
    failures = defaultdict(int)
    deadline = time.monotonic()+1200
    for url, kind in sorted(urls.items()):
        host = urlsplit(url).netloc
        if host in paused or time.monotonic() > deadline:
            results[url] = "Skipped: host paused or time limit"
            continue
        status = probe(opener, url, kind)
        results[url] = status
        failures[host] = failures[host]+1 if status != "OK" else 0
        if status in ("HTTP 429", "HTTP 403") or failures[host] >= 5:
            paused.add(host)
        time.sleep(0.4)
    return results


def git(*args):
    return subprocess.check_output(["git", *args]).decode("utf8")


def tree(ref):
    entries = {}
    for line in git("ls-tree", "-rlz", ref, "--", "images").split("\0"):
        if line:
            meta, path = line.split("\t", 1)
            mode, kind, sha, size = meta.split()
            if kind == "blob":
                entries[path] = (sha, int(size))
    return entries


def inspect_image(path):
    with Image.open(path) as image:
        image.verify()
    with Image.open(path) as image:
        image.load()
        expected = "WEBP" if path.suffix.lower()==".webp" else "JPEG"
        if image.format != expected:
            raise ValueError("Expected "+expected+", decoded "+str(image.format))
        icc = image.info.get("icc_profile")
        profile = "untagged"
        if icc:
            try:
                profile = ImageCms.getProfileDescription(ImageCms.ImageCmsProfile(io.BytesIO(icc))).strip()
            except (OSError, ValueError, ImageCms.PyCMSError):
                profile = "unreadable ICC"
        elif image.getexif().get_ifd(34665).get(40961)==1:
            profile = "EXIF sRGB"
        return {"width": image.width, "height": image.height, "mode": image.mode, "profile": profile}


def audit(base):
    current, before = tree("HEAD"), tree(base)
    report = {"commit": git("rev-parse", "HEAD").strip(), "baseline": base,
              "bytes": sum(v[1] for v in current.values()),
              "previous_bytes": sum(v[1] for v in before.values()),
              "images": {}, "review": [], "errors": []}
    review, errors = report["review"], report["errors"]
    for name in sorted(before):
        if name not in current:
            review.append("Removed or renamed: "+name)
        elif before[name][0] != current[name][0]:
            review.append("Replaced: "+name)
    hashes = defaultdict(list)
    warnings.simplefilter("error", Image.DecompressionBombWarning)
    for name, (blob, size) in sorted(current.items()):
        path = Path(name)
        if path.suffix.lower() not in (".jpg", ".jpeg", ".webp"):
            continue
        try:
            if path.is_symlink() or not path.resolve().is_relative_to(Path("images").resolve()):
                raise ValueError("Unexpected image path")
            raw = path.read_bytes()
            if hashlib.sha1(b"blob %d\0" % len(raw)+raw).hexdigest()!=blob:
                raise ValueError("Working file differs from committed blob")
            digest = hashlib.sha256(raw).hexdigest()
            hashes[digest].append(name)
            data = inspect_image(path)
            report["images"][name] = dict(data, sha256=digest, bytes=size)
            if data["mode"]!="RGB" or (data["profile"]!="untagged" and "srgb" not in data["profile"].lower()):
                review.append("Check colour: "+name+" ("+data["mode"]+", "+data["profile"]+")")
            if name.startswith("images/thumbnails/"):
                if max(data["width"], data["height"])>768:
                    review.append("Oversized thumbnail: "+name)
            elif max(data["width"], data["height"])<1000:
                review.append("Check resolution: "+name)
        except Exception as error:
            errors.append(name+": "+str(error))
    if not report["images"]:
        errors.append("No images decoded")
    for names in hashes.values():
        if len(names)>1:
            review.append("Identical files: "+" / ".join(names))
    return report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", help="PR base SHA, otherwise compare with 35 days ago")
    parser.add_argument("--links", action="store_true")
    args = parser.parse_args()
    base = args.base or git("rev-list","-1","--first-parent","--before=35 days ago","HEAD").strip()
    if not base:
        base = git("rev-list","--first-parent","HEAD").splitlines()[-1]
    report = audit(base)
    urls = references()
    report["links"] = check_links(urls) if args.links else {}
    issues = [status+" "+url for url,status in report["links"].items() if status!="OK"]
    images = report["images"]
    summary = ["## Wasgij archive health", "",
               f"Compared with {base}. {len(images)} images decoded.",
               f"Tracked image folder: {report['bytes']/1e6:.2f} MB ({(report['bytes']-report['previous_bytes'])/1e6:+.2f} MB).",
               f"Untagged images: {sum(v['profile']=='untagged' for v in images.values())}. Colour space unconfirmed.",
               f"External references: {len(urls)} unique. "+(f"{len(issues)} require review or were skipped." if args.links else "Network checks off for PRs.")]
    for label, items in [("Errors",report["errors"]),("File review",report["review"]),("Link review",issues)]:
        summary += ["",f"### {label} ({len(items)})"]
        summary += ["- "+html.escape(item).replace("\n"," ") for item in items[:15]]
    summary += ["","See archive-health.json in the workflow artifacts for full details."]
    Path("archive-health.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf8")
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"],"a",encoding="utf8") as f:
            f.write("\n".join(summary)+"\n")
    print("\n".join(summary))
    if issues or report["review"]:
        print("::warning::Review archive health findings in the job summary")
    return int(bool(report["errors"]))


if __name__ == "__main__":
    raise SystemExit(main())
