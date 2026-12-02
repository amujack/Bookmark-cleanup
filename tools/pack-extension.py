import json
import os
import re
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "..", "extension")
OUT_DIR = os.path.join(ROOT, "..", "site", "download")
# 商店提交要用“清单在压缩包最外层”的包：Chrome Web Store / Edge 加载项
# 都要求 zip 根目录直接是 manifest.json，多一层文件夹会被判成清单缺失。
DIST_DIR = os.path.join(ROOT, "..", "dist")

# 版本号只认 manifest.json，避免脚本、文档、包名三处各写一个版本然后悄悄漂移
with open(os.path.join(SRC, "manifest.json"), encoding="utf-8") as fh:
    VERSION = json.load(fh)["version"]

OUT = os.path.join(OUT_DIR, f"bookmark-cleanup-{VERSION}.zip")
STORE_OUT = os.path.join(DIST_DIR, f"bookmark-cleanup-{VERSION}-store.zip")

os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(DIST_DIR, exist_ok=True)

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

# 同一份文件，根目录不留文件夹，专供商店后台直接上传
with zipfile.ZipFile(STORE_OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for root, dirs, files in os.walk(SRC):
        dirs[:] = [d for d in dirs if d != "tests"]
        for name in files:
            full = os.path.join(root, name)
            rel = os.path.relpath(full, SRC).replace("\\", "/")
            z.write(full, rel)

with zipfile.ZipFile(STORE_OUT) as z:
    names = z.namelist()
    assert "manifest.json" in names, "store zip must have manifest.json at the root"
    print(f"{STORE_OUT} — {len(names)} files, {os.path.getsize(STORE_OUT)} bytes, manifest at root")
