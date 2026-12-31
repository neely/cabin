# Cabin: notes for agents

A small finished toy, not a big build. Read README.md, make the change, push to `main`. No plan or journal files. What is left to do is in README.md, and the art prompts are in source/PROMPTS.md.

- Use the personal git identity already in the log, not a work one.
- Plain files in `site/`, no framework, no build step.
- Edit `source/` and rerun `tools/`; do not hand-edit `site/art/`.
- Keep README.md true when something it describes changes. It's written in Ben's voice: plain, first person, no em-dashes.

Things that look wrong but are intended:
- The window looks south, and altitudes are squeezed so a high moon still fits in the glass.
- Fog needs a fog weather code. Open-Meteo reported 340 m visibility under a clear sky on 2026-12-24.
- Radio audio does not go through Web Audio. A stream without CORS headers would play silent.
- Season dates in `season()` are a chosen look, not measured ice or snow dates.
- MET Norway asks websites to identify themselves by the Origin header, which browsers send, and to credit the data. Keep the credit line in Settings.
- `source/wallmap.png` and `site/art/map.svg` come from `tools/map.py`.
- Book passages in `site/books.js` were checked by eye against the page scans, because the site's OCR has errors. Check any new one the same way, and check the author and translator have been dead 70 years. Johan Turi's book is a link only, because the death date of one translator is not known.
- Open-Meteo has a daily limit per network, so a shared connection can run out.

Not checked yet: whether Sveriges Radio's now-playing API allows requests from another site. If not, the station name shows without the song.
