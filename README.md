# Cabin at 68 north

A cozy little cabin in northern Sweden you can leave running in a browser tab. The sky, the weather and the radio are real. The cabin isn't.

**[cabin.benneely.com](https://cabin.benneely.com)**

![The cabin at night with northern lights over the lake](docs/northern-lights.jpg)

The idea comes from [Kvartira 47](https://kv47.pages.dev) by [derzelass](https://derzelass.itch.io/kvartira-47), a post-Soviet apartment that runs by itself in a tab. Go look at that one first. I wanted the same kind of thing for somewhere else.

I live in Charleston, SC and my office already looks out on the water, so I picked somewhere far from my normal. In winter I usually end up thinking about the great white north anyway. Think Lansing's *Endurance* (wrong pole, I know) and *The Terror*. This one has a stove and nobody gets eaten.

## What it does

The window is set near Abisko, Sweden, and faces south.

- **Sun and moon.** Both are calculated from the actual date, time and location, including the moon's phase. In late December the sun never rises, but around noon it gets close enough to turn the sky pink. In June it never sets.
- **Weather.** Snow, rain, fog, wind and temperature come from [MET Norway](https://api.met.no), with [Open-Meteo](https://open-meteo.com) as a backup. Low, middle and high clouds are drawn separately, and they dim and grey the light in the room.
- **Northern lights.** They show up when it's dark, get brighter with NOAA's Kp index, and can be hidden by clouds.
- **Seasons.** Snow and ice in winter, open water and green birches in summer, gold birches in September.
- **Stove and lamp.** The stove burns when it's below 8 °C and the lamp comes on when it's dark. Both flicker. Tap either one to change it.
- **Firewood.** Tap the woodbox to switch between birch and pine. Birch burns steady with a soft crackle. Pine is full of resin, so it burns brighter, jumps more, and pops. Now and then a jet of burning resin shoots out of a log.
- **Map.** Tap the map of Sweden to see where you are.
- **Books.** Tap the shelf. There's a 1923 encyclopedia entry on Abisko, a chapter of *Nils Holgersson*, and New Year aboard the *Vega*, frozen in near the Bering Strait. They're in Swedish. It is a Swedish cabin.
- **Radio.** Tap it for live [Sveriges Radio](https://om.sverigesradio.se/lankar-till-ljudstrommar-for-alla-kanaler): SR Sápmi, P4 Norrbotten, P2 and P4 Plus.
- **Sound.** Wind that follows the real wind speed, rain, and a crackling fire. These are off until you press Sound. They have their own volume, and so does the radio.
- **Your time or theirs.** Tap the clock to switch. Abisko is six hours ahead of me for most of the year, so in winter my afternoon is their night.

If you watch long enough after dark, there's a neighbor across the lake and an occasional snowmobile.

| | |
|---|---|
| ![Pink twilight over snow](docs/december-noon.jpg) | ![Green birches and blue water](docs/june.jpg) |
| Noon in late December | June |
| ![Gold birches by the lake](docs/september.jpg) | ![Northern lights](docs/northern-lights.jpg) |
| September | A good night |

To see all of this without waiting a year, open Settings and pick the month, hour and weather yourself. You can also set the northern lights to Strong.

## What it doesn't do

- The view isn't a picture of the real Abisko. The lake and mountain are made up.
- Kp is a single number for the whole planet, updated every three hours. A bright aurora here means conditions are good, not that someone in Abisko is looking at one.
- The dates when the ice melts, the birches turn and the snow comes back are my guesses.
- The height of the sun and moon is squeezed so they fit in the window.
- If the weather can't be loaded, the page makes some up and says "simulated".

## Ideas and problems

If something looks wrong or you have an idea, [open an issue](https://github.com/neely/cabin/issues). Better fire, better wind, a station I should add, something that ought to wander past the window: all welcome. If it's a display problem, say which browser and device you're on, and a screenshot helps.

Still to come:

- [ ] A dog, asleep on the rug at night and sitting up by day
- [ ] [Lovikka mittens](https://en.wikipedia.org/wiki/Lovikkavante) by the stove, in place of the generic ones, with a note about where they come from

## Running it

It's plain JavaScript and one WebGL2 shader, with no framework and no build step. The whole site is in `site/`.

```
python3 -m http.server -d site
```

It deploys to Cloudflare from this repo. `wrangler.jsonc` tells it to serve `site/`.

The original pictures are in `source/`, and the scripts in `tools/` cut them into the layers the site uses:

```
pip install opencv-python numpy
python3 tools/map.py <folder of Natural Earth files>   # only to redraw the maps
python3 tools/room.py source site/art
python3 tools/view.py source site/art
```

`tools/shots.py` renders a set of test scenes and checks the radio and weather code against fake feeds. It needs Playwright.

```
mkdir -p out && python3 tools/shots.py site out
```

To move the cabin somewhere else, change the coordinates, time zone, season dates, stations and place name in `site/app.js`, then make new summer and winter views. The outlines in `tools/view.py` were traced for this scene and would need redoing.

## Credits and license

Weather data is from MET Norway (CC BY 4.0) and Open-Meteo, the Kp index is from NOAA, and the radio belongs to Sveriges Radio. The maps are drawn from [Natural Earth](https://www.naturalearthdata.com), and the book passages come from [Project Runeberg](https://runeberg.org). The pictures were made with an image generator and the code was written with Claude.

Thanks to [Magnus Palmblad](https://github.com/magnuspalmblad) for the firewood, the books, and pointing out which mittens belong on a wall in the north of Sweden.

The code and pictures in this repo are under the [MIT license](LICENSE).
