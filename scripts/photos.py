"""Process the owner's session photos into responsive web assets.

Reads source/photos/*.{jpg,webp}, strips metadata, resizes to the widths below,
writes WebP + JPEG fallbacks to public/photos/, and 4:5 portrait crops for the
hero tunnel to public/photos/cards/. Run: python3 -I scripts/photos.py
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'source' / 'photos', ROOT / 'public' / 'photos'
WIDTHS = (480, 768, 1200, 1440)
CARD_WIDTHS = (400, 720)
manifest = json.loads((ROOT / 'photo-manifest.json').read_text())
by_file = {m['file']: m for m in manifest}

def save(im, path, q):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.suffix == '.webp': im.save(path, 'WEBP', quality=q, method=6)
    else: im.save(path, 'JPEG', quality=q, optimize=True, progressive=True)

for f in sorted(SRC.iterdir()):
    if f.suffix.lower() not in ('.jpg', '.jpeg', '.webp', '.png'): continue
    meta = by_file.get(f.name)
    if not meta or not meta.get('approvedForPublic'): print('skip', f.name); continue
    im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')  # drops EXIF/GPS
    stem = f.stem
    meta['width'], meta['height'] = im.size
    for w in WIDTHS:
        if w > im.width and w != WIDTHS[0]: continue
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        save(r, OUT / f'{stem}-{w}.webp', 78); save(r, OUT / f'{stem}-{w}.jpg', 80)
    if meta.get('card'):
        fx, fy = meta.get('focalPoint', [0.5, 0.5])
        cw, ch = (im.width, round(im.width * 5 / 4)) if im.width / im.height < 0.8 else (round(im.height * 4 / 5), im.height)
        x0 = min(max(round(im.width * fx - cw / 2), 0), im.width - cw)
        y0 = min(max(round(im.height * fy - ch / 2), 0), im.height - ch)
        crop = im.crop((x0, y0, x0 + cw, y0 + ch))
        for w in CARD_WIDTHS:
            r = crop.resize((w, round(w * 5 / 4)), Image.LANCZOS)
            save(r, OUT / 'cards' / f'{stem}-{w}.webp', 80)
    print('ok', f.name, im.size)
(ROOT / 'photo-manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
