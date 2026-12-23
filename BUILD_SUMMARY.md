# Build summary (Phase 1)

Input for the report sections on implementation, references and the operational manual.

## What was built

A complete, static web app (HTML/CSS/JS, no framework, no build step) that runs from any static server and on GitHub Pages.

**Screens and flow:** loading screen → welcome (title, intro, Start / Continue) → 3D Solar System hub (on the first visit Orbi the guide flies in and welcomes the visitor) → world view for each of 10 bodies, where Orbi narrates in the speech bubble → stamp moment when the visitor presses "Got it" on a new world → Space Challenge (4 rounds) → results → back to the hub or play again.

**3D (Three.js r187)**
- Starfield: Milky Way sky sphere plus 3,000–5,500 twinkling star points that pop in on the welcome screen.
- Sun: animated surface shader (flowing noise over the texture, limb darkening), pulsing corona sprites and bloom. As the camera approaches it, the corona calms down and an animated flame shell fades in.
- Planets: textured spheres with a back-side **atmosphere halo** and a front **rim light**, both shaded by the Sun direction. Earth has a cloud layer and **city lights that appear only on the night side**. Saturn's rings use the ring texture, with the **planet's shadow cast onto the rings**.
- Hub: textbook-compressed sizes and distances (correct order and size ranking), asteroid belt, Kuiper belt, gentle orbit motion and axial spin. **Every orbit uses its real inclination and ascending node** (NASA/JPL J2000 elements): the planets lie almost in one plane, within 7° (Mercury is the most tilted planet), while Pluto's orbit is tilted 17°. Venus, Uranus and Pluto spin backwards because their axial tilt is over 90°. Uranus's and Pluto's north poles point sunward, as they do in the 2020s.
- World view: a large, rotatable, zoomable body, framed so all its main moon orbits fit beside the panel. Famous moons use **real NASA/USGS global maps** (Voyager, Galileo, Cassini, Viking, Mars Express, New Horizons). They are labelled, hoverable and tappable, and their orbits follow the planet's tilt: Uranus's moons circle its sideways equator, and Triton orbits backwards. Every moon is **tidally locked**, showing its planet the correct face, and Pluto and Charon face each other. The remaining small moons are GPU-animated dots (91 for Jupiter, 271 for Saturn, and so on).
- **Seamless camera:** the hub and the world view are the same 3D scene and use the same planet meshes. Opening a world is one continuous camera move from the hub to the world-view framing: the rest of the Solar System fades away, the view slides beside the panel and the moons appear, with no cut or swap. Going back is the same move in reverse. Camera moves travel in a **straight line** (no swinging around the target), at a geometric speed so huge zooms feel even.
- **Night side:** in a world view the planet is lit by the Sun, plus a soft fill light so the night side stays dimly visible (a little brighter when you look at the night side), so features on the dark side, such as Pluto's heart, can still be made out. While a planet is visited, the Sun's glow and the bloom are toned down, so a Sun behind the planet (Mercury, Venus) does not flood the view with orange.
- **No jitter in the world view ("floating origin"):** to share meshes, the whole Solar System is scaled up around the visited world. The camera always orbits the scene origin and the system is moved so the visited planet sits there, which keeps the numbers near the camera small, so 32-bit GPU maths stays precise. Orbit lines are recomputed every frame around the planet, with points packed densely next to it, so a line runs exactly through its planet even when zoomed right in.
- Post-processing: bloom, tone mapping and a colour-grade pass (cool tint, vignette).

**Interactions (more than the 3 required)**
1. 3D exploration (drag/pinch/zoom, hover/tap planets and moons).
2. My Weight Here (animated dial, counter, bars and a friendly comparison).
3. Compare With (true relative sizes side by side, "N times wider" and "N fit inside").
4. Stamp card collection (any order, persistent).
5. Space Challenge: four visual mini-games with drag & drop (or tap-to-place), instant feedback (green glow / shake), and 1–3 stars per round.

**Media types:** 3D models, text, graphics/animation, synthesised sound effects. Orbi "speaks" in text: the words type into the speech bubble with a soft typing sound. (Voice-over with ElevenLabs was tried at the voice-casting stage and dropped: no voice suited Orbi's mascot character, so the text-and-typing approach was kept.)

**Visual style:** one consistent "Holo Deck" style (sci-fi hologram glass, cyan neon, Orbitron + Exo 2). Buttons have chamfered corners whose outline is redrawn in the same cut shape, so the border stays intact. The compare dropdown is a custom styled list, not the browser's native menu. (Three other styles from the first build were removed at the reviewer's request.)

**Stamps:** crisp vector stamps in each world's ink colour (name, symbol, stars). Only Saturn's stamp has rings. The stamp moment presses the ink mark onto the card: it drops in, thumps, and an ink ring spreads out (no stamper tool).

**Persistence:** stamps, challenge best score and settings live in localStorage. Settings → Reset progress (with confirmation) clears them; Settings → Fill all stamps is a demo shortcut.

**Accessibility and motion:** all controls are buttons (keyboard and focus rings work); the games also work with tap-to-select or keyboard Enter; `prefers-reduced-motion` is respected (Motion: Auto/Full/Calm); touch targets are at least 42 px; text is 16–19 px.

## Defaults chosen (not specified in the brief)

| Topic | Default |
| --- | --- |
| Guide | "Orbi", an original friendly robot. Orbi has 13 lines in total (all in `js/data/narration.js`), typed into the speech bubble with a typing sound: the first-visit welcome, the 10 world stories, "challenge locked" (tapping the locked Space Challenge button) and "challenge unlocked". In the Solar System view Orbi is only on screen while speaking (flies in, flies out when the bubble closes; tapping Orbi does nothing). In a world view Orbi stays on screen, and tapping Orbi replays that world's story. On phones and tablets Orbi stays in one place (top left) and the bubble runs along the bottom of the screen. |
| When the stamp is given | When the visitor dismisses Orbi's narration on a new world ("Got it" or the close button). Leaving the world before that gives no stamp; the narration plays again next time. |
| Challenge content | Round 1: 4 random planets · Round 2: 3 close-ups, 4 name-only choices each (no pictures, which would give the answer away), zooming out after a wrong guess · Round 3: 6 planets (2–3 rocky) · Round 4: 4 moon–world pairs (Pluto/Charon can appear) |
| Stars | 0 mistakes = 3 ★, 1–2 = 2 ★, 3+ = 1 ★; total out of 12 |
| Weight tool | Accepts 5–250 kg; uses gravity relative to Earth (NASA fact sheet m/s² ÷ 9.8); giants at cloud tops; Sun included "just for fun" |
| Gravity values | Current NASA fact sheet (e.g. Jupiter 23.1 m/s² → 2.36 × Earth). Older sites often say 2.5 ×, so expect small differences. |
| Uranus moons | 29 (includes S/2025 U1 found by JWST in 2025; the fact sheet table still lists 28) |
| Venus look | Cloud-top texture (what you would actually see) |
| Moon sizes in the world view | True size ratio for big moons (the Moon, Charon); small moons enlarged so they stay visible; orbit distances compressed |
| Axis directions | Uranus and Pluto: north pole leans sunward (their real 2020s seasons, and the sides that were photographed). Other planets: tilt angle correct, direction of lean not modelled. |
| Sound | Synthesised effects (no files); off/on in Settings and the top bar |
| Graphics | Auto = high on desktop, medium on touch/small screens; "Fast" turns bloom off |

## Known limitations

- **Needs internet** for the two CDN libraries (Three.js, GSAP). Textures and fonts are local.
- **Tested** in headless Chromium (software WebGL) at 1440×900, 1280×800 and 390×844 (touch): no JavaScript errors, and the full challenge was played through with correct scoring. It has **not yet been tested on a real iPhone/iPad (Safari) or Android device**, so check on real devices before the presentation.
- **Maps with gaps.** Parts of some worlds have never been photographed: Pluto's and Charon's south, Triton's north, and the northern halves of Miranda and Titania (in darkness during the flybys). Those areas are a smooth blend of nearby colours, not real data, and look soft on purpose.
- **Colourised moons.** Several moon maps are black-and-white mosaics, colourised with a ramp from true-colour photos. Titan's surface is shown faintly through an orange haze tint. Details per moon are in CREDITS.md.
- Orbits are drawn as circles on their real tilted planes (real orbits are slightly elliptical; Pluto's is quite elliptical). Planet positions along the orbits are spread out for clarity, not today's real positions.
- In a world view the hub's other planets fade out, so they do not look like extra moons. The Sun stays, as the light source.
- Saturn's and Uranus's maps are smooth bands with no landmarks, so in the flat 2D planet icons (panels, Compare, games) faint drifting cloud streaks are added to show them turning. Everywhere Saturn appears, space is reserved for its rings.
- The hub is a museum model, **not to scale**: sizes and distances are compressed so every world fits on screen. (A Real Scale mode was built and later removed because the huge range of sizes made it hard to make smooth and reliable.) True relative sizes are shown in each world's **Compare** tab, and the distance fact gives each world's real distance from the Sun.
- After **Reset progress**, Orbi's first-time intro plays again the next time the tour is started from the welcome screen.
- The 3D view is a WebGL canvas, so screen readers get its label only; all facts are also available as text in the panel.
- `.devtools/` (dev-only headless test scripts, a Python virtual environment and screenshots) is not part of the website. It is ignored by `.gitignore` and can be deleted.

## Files to look at first

`js/main.js` (flow), `js/data/bodies.js` (facts), `js/data/narration.js` (scripts), `css/main.css` (the style), `js/challenge/` (one file per round: delete a round from `ROUNDS` in `challenge.js` to cut it).
