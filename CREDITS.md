# Credits and sources

## Libraries

| Library | Version | Licence | Link |
| --- | --- | --- | --- |
| Three.js (incl. OrbitControls, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass) | 0.187.0 | MIT | https://github.com/mrdoob/three.js |
| GSAP (GreenSock Animation Platform) | 3.15.1 | GSAP Standard "No Charge" License | https://gsap.com/licensing/ |

Both are loaded from the jsDelivr CDN (https://www.jsdelivr.com).

## Textures

| File(s) | Source | Licence | Changes |
| --- | --- | --- | --- |
| `sun.jpg`, `mercury.jpg`, `venus_atmosphere.jpg`, `earth_daymap.jpg`, `earth_nightmap.jpg`, `earth_clouds.jpg`, `moon.jpg`, `mars.jpg`, `jupiter.jpg`, `saturn.jpg`, `saturn_ring_alpha.png`, `uranus.jpg`, `neptune.jpg`, `stars_milky_way.jpg` | Solar System Scope, https://www.solarsystemscope.com/textures/ (based on NASA elevation and imagery data) | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ | Re-saved as JPEG (quality 84); small copies in `thumbs/` |
| `pluto.jpg` | "Pluto color mapmosaic.jpg", New Horizons Ralph/MVIC colour mosaic (2015 flyby), NASA / Johns Hopkins University Applied Physics Laboratory / Southwest Research Institute, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Pluto_color_mapmosaic.jpg | Public domain (NASA) | Resized to 2048×1024. The southern area New Horizons could not see (≈30% of the map, in winter darkness in 2015) is filled with a smooth blend of the surrounding colours, with no invented features. |

### Moon maps (`assets/textures/moons/`)

All are real global maps from spacecraft images. Licence: NASA/USGS works are public domain in the US. NASA's 3D Resources collection states its assets are "free and without copyright".

How they were prepared (scripts kept in `.devtools/`, dev-only):
1. Downsampled to 1024×512 (Charon 2048×1024). "No data" pixels were masked first, so they do not darken the edges.
2. **Areas never photographed** are filled with a smooth blend of the surrounding real colours. No craters or features are invented, so unknown areas look soft and plain.
3. **Black-and-white mosaics are colourised** with a dark-to-bright colour ramp taken from true-colour NASA images of that moon. The detail is real; the exact colour is an approximation.
4. Every map is centred on 0° longitude (checked from GeoTIFF georeferencing, by cross-correlating against a georeferenced map, or from named surface features). On these moons 0° is the point facing the planet, so each moon shows its planet the correct face (tidal locking).

| Moon | Source map | Data | Gaps filled | Colour |
| --- | --- | --- | --- | --- |
| Phobos | USGS Astrogeology, *Phobos ME SRC Global Mosaic 16ppd* (ESA Mars Express SRC; processed by DLR/USGS) | Mars Express | 0.5% | colourised (dark brownish grey) |
| Deimos | NASA/JPL Solar System Simulator via NASA 3D Resources ("From Viking images, processed at the USGS") | Viking | none | colourised (brownish grey) |
| Io | USGS, *Io Galileo SSI–Voyager Global Mosaic ClrMerge 1km* | Galileo + Voyager | none | real colour |
| Europa | USGS, *Europa Voyager–Galileo SSI Global Mosaic 500m* | Galileo + Voyager | 4.3% (south pole) | colourised (cream with reddish-brown cracks) |
| Ganymede | USGS, *Ganymede Voyager–Galileo SSI Global ClrMosaic 1435m* | Galileo + Voyager | 3.5% (poles) | real colour |
| Callisto | USGS, *Callisto Voyager–Galileo SSI Global Mosaic 1km* | Galileo + Voyager | 3.7% | colourised (dark brown-grey, bright craters) |
| Mimas | NASA/JPL-Caltech/Space Science Institute, *Mimas Global Map – June 2017* (PIA17214) | Cassini | none | colourised (neutral grey) |
| Enceladus | USGS, *Enceladus Cassini ISS Global Mosaic 100m HPF* | Cassini | none | white ice (the high-pass mosaic's detail on Enceladus's bright white) |
| Titan | USGS, *Titan ISS P19658 Global Mosaic 4km* (Cassini near-infrared surface map) | Cassini | none | Real surface map shown faintly through an orange haze tint, because in visible light Titan's thick haze hides its surface. |
| Miranda | NASA/JPL & USGS (Tammy Becker), Voyager 2 mosaic, via NASA 3D Resources | Voyager 2 (1986) | 57% (northern half was in darkness during the flyby) | colourised (neutral grey) |
| Titania | NASA/JPL & USGS (Tammy Becker), Voyager 2 mosaic, via NASA 3D Resources | Voyager 2 (1986) | 62% (northern half in darkness) | colourised (grey) |
| Triton | USGS, *Triton Voyager 2 ClrMosaic GlobalFill 600m* | Voyager 2 (1989) | 38% (north in darkness) | real Voyager colour |
| Charon | USGS, *Charon New Horizons Global Mosaic 300m (Jul 2017)* | New Horizons (2015) | 34% (south in darkness) | colourised (grey, reddish-brown dark north polar region, as New Horizons saw it) |
| The Moon | Solar System Scope `moon.jpg` (see above) | LRO-based | none | as published |

Source links: USGS Astrogeology mosaics are at https://astrogeology.usgs.gov (files served from https://planetarymaps.usgs.gov/mosaic/). NASA 3D Resources: https://github.com/nasa/NASA-3D-Resources and https://science.nasa.gov/3d-resources/. PIA17214: https://science.nasa.gov/photojournal/mimas-global-map-june-2017/.

Rejected sources, not used because they are not real data: NASA 3D Resources' "Pluto – Charon" map ("fictional texture map faked from some Magellan images", per JPL's Solar System Simulator notes) and its "Saturn – Titan" map ("fictitious Titan concept").

## Fonts (self-hosted in `assets/fonts/`, from Google Fonts)

All fonts use the SIL Open Font License 1.1 (https://openfontlicense.org).

| Font | Designer | Used for |
| --- | --- | --- |
| Orbitron | Matt McInerney | Headings, buttons |
| Exo 2 | Natanael Gama | Body text |

## Icons, guide character, stamps and sounds

- **Icons** (`js/ui/icons.js`): original inline SVG drawn for this project.
- **Orbi the guide:** original character drawn in SVG for this project.
- **Stamp designs:** original SVG artwork made for this project.
- **Sound effects:** synthesised live in the browser with the Web Audio API (`js/audio/sfx.js`), so there are no audio files to credit.

## Fact sources

- NASA Planetary Fact Sheet (Dr. David R. Williams, NASA Goddard Space Flight Center; page last updated 13 Nov 2026): https://nssdc.gsfc.nasa.gov/planetary/factsheet/
  (diameters, gravity, length of day, distance from the Sun, orbital period, mean temperature, number of moons).
- NASA Sun Fact Sheet: https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html
- NASA Science, Solar System and planet/moon pages: https://science.nasa.gov/solar-system/
- NASA Science, "NASA's Webb Telescope Discovers New Moon Orbiting Uranus" (S/2025 U1, Aug 2025; Uranus = 29 known moons): https://science.nasa.gov/
- ESA, "New moon of Uranus" (Aug 2025): https://www.esa.int/ESA_Multimedia/Images/2025/08/New_moon_of_Uranus
- IAU 2006 Resolution B5/B6 (definition of planet; Pluto as dwarf planet): https://www.iau.org/
