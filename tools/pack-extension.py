import json
import os
import re
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "..", "extension")
OUT_DIR = os.path.join(ROOT, "..", "site", "download")

# 版本号只认 manifest.json，避免脚本、文档、包名三处各写一个版本然后悄悄漂移
with open(os.path.join(SRC, "manifest.json"), encoding="utf-8") as fh:
    VERSION = json.load(fh)["version"]

OUT = os.path.join(OUT_DIR, f"bookmark-cleanup-{VERSION}.zip")

os.makedirs(OUT_DIR, exist_ok=True)

# 清掉旧版本的包，站点上只留当前版本（历史版本在 GitHub Releases 里）
for name in os.listdir(OUT_DIR):
    if re.fullmatch(r"bookmark-cleanup-\d+\.\d+\.\d+\.zip", name) and name != os.path.basename(OUT):
        os.remove(os.path.join(OUT_DIR, name))
        print(f"removed stale {name}")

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
