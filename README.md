# Solar System Museum

An interactive 3D digital museum of the Solar System for curious explorers aged 10–15.
Visitors fly around a 3D model of the Sun, the eight planets and Pluto, discover facts, try hands-on tools,
collect a stamp for every world they visit, and unlock a Space Challenge of visual mini-games.

TTTH 6214 Visual Thinking and Multimedia, Individual Final Project (30% — theme: interactive museum / digital exhibition).
**Student:** Azzam Mohammed Mohammed Alsharafi (Matric No: `P162760`, UKM)

**Live site:** <https://azzamalsharafi.github.io/TTTH6214-solar-system-museum/>  
**Source repository:** <https://github.com/AzzamAlsharafi/TTTH6214-solar-system-museum>

---

## How to run

The museum is plain HTML, CSS and JavaScript. There is no build step and no package manager. It must be opened through a web server (not by double-clicking `index.html`), because browsers block 3D textures and JavaScript modules on `file://` pages.

**Option A: Python (already on most computers)**

```bash
cd path/to/this/folder
python3 -m http.server 8000
```

Then open <http://localhost:8000> in a browser.

**Option B: VS Code.** Install the "Live Server" extension, right-click `index.html` and choose **Open with Live Server**.

An internet connection is needed the first time, because the two libraries (Three.js and GSAP) load from a CDN.

## Browser requirements

- A recent version of Chrome, Edge, Firefox or Safari (2023 or newer) with WebGL 2 enabled.
- Works on laptops, tablets and phones, with mouse or touch.
- Settings → Graphics → **Fast** turns off the glow effects for older or slower devices. **Auto** (the default) already lowers quality on phones and tablets.

## Controls (operational manual)

| What | Mouse / trackpad | Touch |
| --- | --- | --- |
| Look around | Drag | Drag with one finger |
| Zoom | Scroll wheel | Pinch |
| Visit a world | Click the planet or its name label | Tap the planet or its name label |
| Meet a moon | Hover or click a moon, its label, or its chip in the panel | Tap the moon, its label or its chip |
| Go back | **← Solar System** button (or Esc) | **← Solar System** button |
| Facts panel on a phone | — | Tap or drag the handle to make the bottom sheet bigger or smaller |

**Top-right buttons:** sound on/off · **gear** (Settings).

### How the museum works

1. **Welcome screen.** Choose **Start tour** (or **Continue tour** if you have stamps).
2. **Solar System hub.** The Sun is in the middle with every planet and Pluto on its real orbit plane (slightly tilted, as in reality). The model is *not* to scale: sizes and distances are squeezed so every world fits on screen (each world's **Compare** tab shows true sizes). Your **stamp card** is in the corner. On your first visit, Orbi the guide flies in and welcomes you. Orbi only appears in the Solar System view when there is something to say (the welcome, when the Space Challenge is still locked, and when it unlocks).
3. **World view.** Click any world. The camera zooms straight in, in one continuous move, and frames the world with all its main moon orbits. You can spin it, zoom, and hover or tap its moons. The world is lit by the Sun, and a soft fill light keeps the side facing away from the Sun dimly visible. **Orbi tells you about the world** in the speech bubble (the words type in with a soft typing sound). In a world view Orbi stays on screen: tap Orbi to hear the story again. The panel has:
   - **Facts:** type, size, distance from the Sun, day and year length, temperature, gravity, moons and fun facts (NASA data).
   - **My Weight:** type your weight on Earth in kg and press **Weigh me!** to see what you would weigh there.
   - **Compare:** pick another world to see both side by side at their true relative sizes.
4. **Stamps.** When Orbi has told you about a world you have not visited before, press **Got it** and the stamp is pressed onto your card. Collect all 10 (Sun, 8 planets, Pluto) in any order.
5. **Space Challenge.** It unlocks when the stamp card is full and has 4 rounds: order the planets, guess the planet from a telescope close-up, sort rocky vs giant planets, and match moons to planets. Drag the pieces, or tap a piece and then tap where it goes. Each round gives 1–3 stars (3 = no mistakes, 2 = one or two mistakes, 1 = finished). The results screen shows your total out of 12.
6. **Settings (gear).** Sound effects, motion (Auto follows the device's "reduce motion" setting; Calm = gentler animations), graphics quality, **Reset progress** (clears stamps and stars after you confirm) and **Fill all stamps** (a demo shortcut that completes the card so the Space Challenge opens).

Progress and settings are saved in the browser (localStorage), so they survive a reload.

## Libraries (exact versions, loaded from CDN)

| Library | Version | Use | Licence |
| --- | --- | --- | --- |
| [Three.js](https://threejs.org) | **0.187.0** (r187) | 3D rendering, OrbitControls, post-processing (EffectComposer, UnrealBloomPass, OutputPass, ShaderPass) | MIT |
| [GSAP](https://gsap.com) | **3.15.1** | All UI and camera animation | GSAP Standard License (free) |

CDN: `cdn.jsdelivr.net` (see the import map in `index.html`).

## Folder structure

```
index.html              entry page (import map + library links)
css/fonts.css           self-hosted font faces
css/main.css            layout, components and the Holo Deck style (CSS variables)
js/main.js              app flow: loading → welcome → hub ↔ world view → challenge
js/state.js             progress + settings (localStorage), reduced-motion helper
js/data/bodies.js       all facts (NASA), moons, orbits, hub sizes
js/data/narration.js    everything Orbi says (13 lines)
js/data/themes.js       3D/sound settings for the style
js/three/…              engine, hub, world view, body factory, shaders, textures
js/ui/…                 guide, labels, stamps, panels, settings, modals, confetti, icons
js/challenge/…          challenge controller + one file per round + drag & drop
js/audio/sfx.js         sound effects synthesised with the Web Audio API
assets/textures/        planet maps (+ thumbs/ for 2D tokens)
assets/fonts/           woff2 fonts
assets/icons/           favicon
CREDITS.md              every asset, source and licence
BUILD_SUMMARY.md        what was built, defaults chosen, known limitations
```

## Credits

See [CREDITS.md](CREDITS.md) for all textures, fonts, libraries, data sources and licences.
Planet textures © [Solar System Scope](https://www.solarsystemscope.com/textures/) (CC BY 4.0). Pluto map: NASA / JHUAPL / SwRI (public domain). Moon maps: NASA / JPL / USGS Astrogeology global mosaics from Voyager, Galileo, Cassini, Viking, Mars Express and New Horizons (public domain). How each one was prepared is listed in CREDITS.md.
