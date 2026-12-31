# Cabin at 68 north

A cozy little cabin in northern Sweden you can leave running in a browser tab. There's a window over a lake, a wood stove, a lamp, and a radio.

It's at [cabin.benneely.com](https://cabin.benneely.com).

The idea comes from [Kvartira 47](https://kv47.pages.dev) by [derzelass](https://derzelass.itch.io/kvartira-47), a post-Soviet apartment that runs by itself in a tab. Go look at that one first. I wanted the same kind of thing for somewhere else.

I live in Charleston, SC and my office already looks out on the water, so I picked somewhere far from my normal. In winter I usually end up thinking about the great white north anyway. Think Lansing's *Endurance* (wrong pole, I know) and *The Terror*. This one has a stove and nobody gets eaten.

## What's real

The cabin isn't a real place, but it's set near Abisko, Sweden, and the window tries to match what's going on there. The sun and moon are where they should be. In late December the sun doesn't come up, and in June it doesn't go down.

The weather and clouds come from [MET Norway](https://api.met.no), or [Open-Meteo](https://open-meteo.com) if that's down. The northern lights follow NOAA's Kp index. If the weather won't load, the page makes some up and says "simulated".

The radio plays live stations from [Sveriges Radio](https://om.sverigesradio.se/lankar-till-ljudstrommar-for-alla-kanaler). SR Sápmi is the most local.

The seasons change with the date, but I guessed at when the ice goes out and the snow comes back.

## Using it

Tap the radio, the lamp, or the stove. The stove burns when it's below 8 °C and the lamp comes on when it's dark, unless you change them. Tap the clock to switch between Abisko time and yours. On a phone, drag to look around. The Sound button turns on the wind, rain and fire, which are off until you ask. They have their own volume slider, and so does the radio. Settings lets you pick the hour, month and weather, and has a lite mode for slow screens.

## Running it

It's plain JavaScript and one WebGL2 shader, with no build step. The site is everything in `site/`.

```
python3 -m http.server -d site
```

It deploys to Cloudflare from this repo. `wrangler.jsonc` tells it to serve `site/`, and there's nothing to build.

The original pictures are in `source/`, and the scripts in `tools/` cut them into the layers the site uses:

```
pip install opencv-python numpy
python3 tools/room.py source site/art
python3 tools/view.py source site/art
```

`tools/shots.py` renders a set of test scenes and checks the radio and weather code against fake feeds. It needs Playwright.

```
mkdir -p out && python3 tools/shots.py site out
```

To move the cabin, change the coordinates, time zone, season dates, stations and place name in `site/app.js`, then make new summer and winter views. The outlines in `tools/view.py` were traced for this scene and would need redoing.

## Credits

The pictures were made with an image generator and the code was written with Claude.
