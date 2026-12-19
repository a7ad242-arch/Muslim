#!/usr/bin/env python3
"""Generates sw.js with the full list of app files to precache (run after editing files)."""
import os, json, hashlib
ROOT = os.path.dirname(os.path.abspath(__file__))
SKIP = {'sw.js', 'sw.template.js', 'build.py', 'README.md', 'netlify.toml', 'firestore.rules'}
names = sorted(n for n in os.listdir(ROOT) if os.path.isfile(os.path.join(ROOT, n)) and n not in SKIP and not n.startswith('.') and n.split('.')[-1] in ('html','js','css','png','svg','webmanifest'))
h = hashlib.sha1()
for n in names: h.update(open(os.path.join(ROOT, n), 'rb').read())
files = ['./'] + ['./' + n for n in names]
tpl = open(os.path.join(ROOT, 'sw.template.js'), encoding='utf-8').read()
open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8').write(tpl.replace('__VERSION__', h.hexdigest()[:10]).replace('__PRECACHE__', json.dumps(files, indent=2)))
print('sw.js written,', len(files), 'files')
