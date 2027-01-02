#!/usr/bin/env python3
"""Builds the MAGIC 365 test copy: the same screens as public/m365, marked as a test build.

    python3 m365-test-build.py <output folder>

The copy can be opened by anyone who has its address, so it is kept out of search engines,
runs on sample data only, and installs to a phone's home screen without browser bars.
Nothing here talks to the registration service.
"""
import hashlib
import json
import pathlib
import shutil
import sys

SRC = pathlib.Path(__file__).parent / "public" / "m365"
IMG = pathlib.Path(__file__).parent / "public" / "img"
out = pathlib.Path(sys.argv[1])
MODE = sys.argv[2] if len(sys.argv) > 2 else "test"  # "live": the real app for checked-in people, entries kept on the phone
out.mkdir(parents=True, exist_ok=True)

files = ["app.css", "app.js", "i18n.js", "data.js"]
v = hashlib.md5(b"".join((SRC / f).read_bytes() for f in files)).hexdigest()[:8]

for f in ("i18n.js", "data.js", "app.css", "jitu.jpg"):
    shutil.copy(SRC / f, out / f)
shutil.copytree(SRC / "vb", out / "vb", dirs_exist_ok=True)  # sample pictures for the vision board
shutil.copytree(SRC / "music", out / "music", dirs_exist_ok=True)  # music for Visualise
# Browsers keep scripts for a while; the fingerprint makes each new build load fresh.
js = (SRC / "app.js").read_text()
for f in ("i18n.js", "data.js"):
    assert f"'./{f}'" in js
    js = js.replace(f"'./{f}'", f"'./{f}?v={v}'")
(out / "app.js").write_text(js)

head = f"""  <meta name="m365-mode" content="{MODE}" />
  <meta name="robots" content="noindex, nofollow" />
  <link rel="manifest" href="./manifest.json" />
  <link rel="icon" href="./icon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="MAGIC 365" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
"""
html = (SRC / "index.html").read_text()
start = html.index('  <meta name="claude:search"')
html = html[:start] + head + html[html.index("\n", start) + 1:]
html = html.replace("<title>MAGIC 365 home</title>", "<title>MAGIC 365</title>" if MODE == "live" else "<title>MAGIC 365 (test)</title>")
html = html.replace('href="./app.css"', f'href="./app.css?v={v}"').replace('src="./app.js"', f'src="./app.js?v={v}"')
assert f"app.js?v={v}" in html and "m365-mode" in html
(out / "index.html").write_text(html)

for f in ("icon.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"):
    shutil.copy(IMG / f, out / f)
(out / "manifest.json").write_text(json.dumps({
    "name": "MAGIC 365" if MODE == "live" else "MAGIC 365 (test)", "short_name": "MAGIC 365",
    "description": "MAGIC 365: your companion for 2027." if MODE == "live" else "Test build of the MAGIC 365 app. Sample data only.",
    "id": "./", "start_url": "./", "scope": "./",
    "display": "standalone", "orientation": "portrait",
    "background_color": "#06331a", "theme_color": "#0b4a24",
    "icons": [
        {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
        {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ],
}, indent=2) + "\n")
print(f"built {out} (v={v})")
