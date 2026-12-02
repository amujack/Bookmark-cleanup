import os
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "..", "extension")
OUT_DIR = os.path.join(ROOT, "..", "site", "download")
VERSION = "1.0.0"
OUT = os.path.join(OUT_DIR, f"bookmark-cleanup-{VERSION}.zip")

os.makedirs(OUT_DIR, exist_ok=True)
if os.path.exists(OUT):
    os.remove(OUT)

count = 0
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for root, dirs, files in os.walk(SRC):
        dirs[:] = [d for d in dirs if d != "tests"]
        for name in files:
            full = os.path.join(root, name)
            rel = os.path.relpath(full, SRC).replace("\\", "/")
            z.write(full, f"bookmark-cleanup-{VERSION}/{rel}")
            count += 1

print(f"{OUT} — {count} files, {os.path.getsize(OUT)} bytes")
