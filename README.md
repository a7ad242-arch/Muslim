# Muslim — مسلم (v2)

Islamic family app (PWA): Quran, prayer times with Adhan & Iqama, Qibla compass, Athkar, lessons and quizzes, Quran memorisation and Khatm plan, parents panel with children profiles, owner panel, 15 languages. Works offline and only from the Home Screen.

## Files
All files are in ONE folder (no subfolders) so you can upload them from a phone.
- `config.js` — the only file you need to edit: your owner email + Firebase config.
- `firestore.rules` — security rules to paste into Firebase (replace PASTE_OWNER_UID_HERE).
- `netlify.toml` — Netlify settings (no build step).
- `build.py` / `sw.template.js` — only needed if you change files on a computer (regenerates `sw.js`).

## Deploy from a phone (free)
1. Upload all files to a new GitHub repository (Add file › Upload files).
2. Netlify › Add new site › Import from GitHub › pick the repo › Deploy.
3. Edit `config.js` on GitHub: set `OWNER_EMAIL`. Optional: paste your Firebase config to make accounts live.

Testing in a normal browser tab: add `?preview=1` to the link.
Without Firebase, accounts and children are stored on each phone.
