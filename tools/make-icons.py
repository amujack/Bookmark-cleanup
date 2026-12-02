from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "extension", "assets", "icons")
os.makedirs(OUT, exist_ok=True)

S = 1024
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

d.rounded_rectangle([0, 0, S, S], radius=224, fill=(15, 18, 22, 255))

ribbon = [
    (300, 210), (640, 210), (640, 720), (470, 596), (300, 720)
]
d.polygon(ribbon, fill=(238, 241, 245, 255))

d.ellipse([600, 560, 880, 840], fill=(53, 224, 161, 255))
d.rounded_rectangle([670, 686, 810, 714], radius=14, fill=(6, 35, 26, 255))

for size in (128, 48, 32, 16):
    icon = img.resize((size, size), Image.LANCZOS)
    icon.save(os.path.join(OUT, f"icon-{size}.png"))

# site assets
site_dir = os.path.join(os.path.dirname(__file__), "..", "site", "assets", "img")
os.makedirs(site_dir, exist_ok=True)
img.resize((512, 512), Image.LANCZOS).save(os.path.join(site_dir, "icon-512.png"))
img.resize((180, 180), Image.LANCZOS).save(os.path.join(site_dir, "apple-touch-icon.png"))
print("icons written")
