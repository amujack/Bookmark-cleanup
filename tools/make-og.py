from PIL import Image, ImageDraw, ImageFont
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "site", "assets", "img")
os.makedirs(OUT, exist_ok=True)

W, H = 1200, 630
BG = (13, 17, 23)
CARD = (21, 26, 33)
LINE = (35, 42, 52)
WHITE = (238, 241, 245)
GRAY = (125, 135, 148)
ACCENT = (53, 224, 161)

WIN = "C:/Windows/Fonts/"


def font(name, size):
    path = os.path.join(WIN, name)
    if os.path.exists(path):
        return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def rounded(d, box, r, fill, outline=None, width=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)


def build(lang):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    # soft corner accent
    d.ellipse([900, -260, 1500, 340], fill=(16, 30, 26))

    f_small = font("segoeuib.ttf", 22) if lang == "en" else font("msyhbd.ttc", 24)
    f_title = font("segoeuib.ttf", 62) if lang == "en" else font("msyhbd.ttc", 62)
    f_sub = font("segoeui.ttf", 26) if lang == "en" else font("msyh.ttc", 26)
    f_card = font("segoeui.ttf", 20) if lang == "en" else font("msyh.ttc", 20)

    x = 78
    if lang == "en":
        d.text((x, 92), "BOOKMARK-CLEANUP.MYNAV.TOP", font=f_small, fill=ACCENT)
        d.text((x, 148), "Clean up your", font=f_title, fill=WHITE)
        d.text((x, 220), "bookmarks like", font=f_title, fill=WHITE)
        d.text((x, 292), "scrolling videos.", font=f_title, fill=ACCENT)
        d.text((x, 400), "One at a time. Swipe to delete or keep.", font=f_sub, fill=GRAY)
        d.text((x, 442), "Free for Chrome and Edge.", font=f_sub, fill=GRAY)
    else:
        d.text((x, 92), "BOOKMARK-CLEANUP.MYNAV.TOP", font=f_small, fill=ACCENT)
        d.text((x, 150), "像刷短视频一样", font=f_title, fill=WHITE)
        d.text((x, 224), "清理浏览器书签", font=f_title, fill=ACCENT)
        d.text((x, 330), "一次一张 · 上滑删除 · 下滑保留", font=f_sub, fill=GRAY)
        d.text((x, 372), "Chrome 与 Edge 免费使用", font=f_sub, fill=GRAY)

    # card mock, right side
    cx, cy, cw, ch = 760, 168, 360, 300
    rounded(d, [cx, cy, cx + cw, cy + ch], 20, CARD, LINE, 2)
    rounded(d, [cx + 18, cy + 18, cx + cw - 18, cy + 150], 12, (26, 32, 41))
    # fake text lines in preview
    d.rectangle([cx + 44, cy + 62, cx + 170, cy + 74], fill=(60, 70, 84))
    d.rectangle([cx + 44, cy + 86, cx + 120, cy + 96], fill=(45, 54, 66))
    # meta
    d.rectangle([cx + 20, cy + 176, cx + 300, cy + 190], fill=(72, 84, 99))
    d.rectangle([cx + 20, cy + 200, cx + 210, cy + 210], fill=(48, 57, 69))
    # action pills
    pill_w = (cw - 40 - 16) / 3
    for i in range(3):
        px = cx + 20 + i * (pill_w + 8)
        fill = (46, 26, 26) if i == 0 else (18, 34, 26) if i == 2 else (24, 29, 37)
        rounded(d, [px, cy + 234, px + pill_w, cy + 274], 8, fill, LINE, 1)

    img.save(os.path.join(OUT, f"og-{lang}.png"))


build("en")
build("zh")
print("og images written")
