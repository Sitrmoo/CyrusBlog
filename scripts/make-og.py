"""
生成社交分享图（1200x630）。

默认输出站点通用图；也可以用它给文章做封面：
    python scripts/make-og.py
    python scripts/make-og.py --out public/demo-cover.png \
        --name 生日快乐 --latin "A BIRTHDAY PAGE" \
        --tagline "写于一个需要一点颜色的日子。"

字体用系统里的 Noto Serif SC 可变字重版（和站点正文同族），
所以分享图和文章页是同一套气质。
"""

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
MARGIN = 76

BG = (249, 248, 246)
INK = (33, 31, 28)
MUTED = (33, 31, 28, 132)
FAINT = (33, 31, 28, 100)
LINE = (33, 31, 28, 26)

FONT_PATH = Path("C:/Windows/Fonts/NotoSerifSC-VF.ttf")

DEFAULTS = {
    "out": "public/og-default.png",
    "label": "BLOG / 日志",
    "name": "流月",
    "latin": "CYRUS LUO",
    "tagline": "来自重庆的高中生，Vibe Coding 爱好者。",
    "site": "SITRMOO.COM",
}


def load(size: int, weight: int | None = None) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(str(FONT_PATH), size)
    if weight is not None:
        try:
            font.set_variation_by_axes([weight])
        except Exception:
            pass
    return font


def tracked(draw, xy, text, font, fill, tracking=0.0, anchor="lt"):
    """逐字绘制以模拟 letter-spacing（Pillow 没有原生字距）。"""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill, anchor=anchor)
        x += draw.textlength(ch, font=font) + tracking
    return x


def render(out: Path, label: str, name: str, latin: str, tagline: str, site: str) -> None:
    image = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(image, "RGBA")

    # 细边框：让图在浅色时间线里也有边界
    draw.rectangle(
        [(MARGIN // 2, MARGIN // 2), (W - MARGIN // 2, H - MARGIN // 2)],
        outline=LINE,
        width=2,
    )

    label_font = load(20, 400)
    site_font = load(20, 400)
    name_font = load(196, 900)
    latin_font = load(24, 400)
    tagline_font = load(28, 400)

    tracked(draw, (MARGIN, MARGIN + 6), label, label_font, FAINT, tracking=6)

    site_w = sum(draw.textlength(c, font=site_font) for c in site) + 6 * len(site)
    tracked(
        draw,
        (W - MARGIN - site_w, MARGIN + 6),
        site,
        site_font,
        FAINT,
        tracking=6,
    )

    # 主体标题（负字距，呼应设计稿的 -0.05em）
    tracked(draw, (MARGIN - 4, 196), name, name_font, INK, tracking=-11)

    tracked(draw, (MARGIN, 424), latin, latin_font, MUTED, tracking=9)

    draw.text((MARGIN, 492), tagline, font=tagline_font, fill=MUTED, anchor="lt")

    out.parent.mkdir(parents=True, exist_ok=True)
    image.save(out, "PNG", optimize=True)
    print(f"{out}  {W}x{H}  {out.stat().st_size // 1024} KB")


def main() -> None:
    parser = argparse.ArgumentParser(description="生成 1200x630 社交分享图")
    parser.add_argument("--out", default=DEFAULTS["out"])
    parser.add_argument("--label", default=DEFAULTS["label"])
    parser.add_argument("--name", default=DEFAULTS["name"])
    parser.add_argument("--latin", default=DEFAULTS["latin"])
    parser.add_argument("--tagline", default=DEFAULTS["tagline"])
    parser.add_argument("--site", default=DEFAULTS["site"])
    args = parser.parse_args()

    render(
        Path(args.out),
        args.label,
        args.name,
        args.latin,
        args.tagline,
        args.site,
    )


if __name__ == "__main__":
    main()
