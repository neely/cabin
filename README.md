# Cabin at 68 north

A lo-fi room to leave running: a small timber cabin near Abisko, in northern Sweden, with a window over a lake.

**Live:** not deployed yet (planned: cabin.benneely.com)

## What it does
- The sun, moon and moon phase follow their real positions over Abisko. Tap the clock to switch between Abisko time and your own.
- Weather comes from [MET Norway](https://api.met.no), with [Open-Meteo](https://open-meteo.com) as backup. Low, middle and high cloud are drawn separately and change the light. Northern lights follow NOAA's Kp index. If neither weather feed can be reached, the page makes up its own and says "simulated".
- The view changes by date: snow, summer, and gold birches in September.
- The stove burns when it's cold (below 8 °C) and the lamp is lit when it's dark. Tap either to change it. Tap the radio for live [Sveriges Radio](https://om.sverigesradio.se/lankar-till-ljudstrommar-for-alla-kanaler): SR Sápmi, P4 Norrbotten, P2 and P4 Plus.
- Settings has any hour, month, weather or season, wind and fire sounds, and a lite mode for slow screens.

## Structure
- `site/` is the whole website. No build step, no framework.
  - `app.js`: time, sky, weather, radio, controls
  - `shader.js`: everything you see, in one WebGL2 fragment shader
  - `art/`: layers cut from the source images
- `source/`: the original generated images
- `tools/`: scripts that cut `source/` into `site/art/`, and a test

## Running
```
python3 -m http.server -d site
```

Recut the art after changing a source image (needs `opencv-python` and `numpy`):
```
python3 tools/room.py source site/art
python3 tools/view.py source site/art
```

Render test scenes and check the radio and weather paths against stand-in feeds (needs `playwright`):
```
mkdir -p out && python3 tools/shots.py site out
```

## Deploying
Cloudflare Pages, connected to this repo: no build command, output directory `site`.

## Another location
Change `LAT`, `LON`, the `Europe/Stockholm` time zone, the season dates and the stations in `app.js`, and the word "Abisko" in the text. Then make new winter and summer views. The ridge line and tree outlines in `tools/view.py` are drawn by hand for this scene.

## Still to do
- The dog: asleep and sitting, on a flat green background.
