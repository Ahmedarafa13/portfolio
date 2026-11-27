#!/usr/bin/env python3
"""Copies the data/*.json files into data/bundle.js so the site also works when index.html is opened from disk (file://).
Run `python3 tools/make-bundle.py` after editing the JSON by hand. The published site ignores the bundle (it reads the JSON files),
so edits made in the /admin panel always win online."""
import json, os
d = os.path.join(os.path.dirname(__file__), '..', 'data')
names = ['site', 'en', 'ar', 'projects', 'logos', 'industries']
b = {n: json.load(open(os.path.join(d, n + '.json'), encoding='utf-8')) for n in names}
open(os.path.join(d, 'bundle.js'), 'w', encoding='utf-8').write('window.__SITE_DATA__=' + json.dumps(b, ensure_ascii=False, separators=(',', ':')) + ';\n')
import base64
root = os.path.join(os.path.dirname(__file__), '..')
def b64(f): return base64.b64encode(open(os.path.join(root, 'assets', 'fonts', f), 'rb').read()).decode()
css = ('@font-face{font-family:"Inter";src:url(data:font/woff2;base64,%s) format("woff2");font-weight:100 900;font-display:swap}\n'
       '@font-face{font-family:"Noto Sans Arabic";src:url(data:font/woff2;base64,%s) format("woff2");font-weight:100 900;font-display:swap;unicode-range:U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F,U+0660-0669}\n') % (b64('inter-latin-wght-normal.woff2'), b64('noto-sans-arabic-arabic-wght-normal.woff2'))
open(os.path.join(root, 'assets', 'css', 'fonts-file.css'), 'w').write(css)
print('wrote data/bundle.js and assets/css/fonts-file.css')
