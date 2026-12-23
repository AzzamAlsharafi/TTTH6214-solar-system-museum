/*
 * Content for every body in the museum.
 *
 * Numbers come from the NASA Planetary Fact Sheet
 * (https://nssdc.gsfc.nasa.gov/planetary/factsheet/, last updated 13 Nov 2026)
 * and the NASA Sun Fact Sheet (sunfact.html), plus NASA Science pages for moons.
 * Uranus moon count includes S/2025 U1 (found by the James Webb Space Telescope in 2025).
 * See CREDITS.md for the full source list.
 */

export const EARTH_GRAVITY = 9.8; // m/s², as printed on the NASA fact sheet

const T = 'assets/textures/';

export const BODIES = [
  {
    id: 'sun',
    name: 'Sun',
    type: 'star',
    typeLabel: 'Star (yellow dwarf)',
    diameterKm: 1391400, // 2 × 695,700 km volumetric mean radius
    distanceMkm: 0,
    distanceText: 'At the centre — about 150 million km from Earth',
    dayText: 'Spins once in about 25 Earth days (at its middle)',
    yearText: 'Circles the centre of our galaxy every 230 million years',
    tempText: 'About 5,500 °C on the surface, 15 million °C in the core',
    gravity: 274.0,
    moons: 0,
    moonText: 'No moons — but 8 planets, 5 dwarf planets and millions of asteroids and comets orbit it!',
    funFacts: [
      'About 1.3 million Earths could fit inside the Sun.',
      'Sunlight takes about 8 minutes to reach Earth.',
      'The Sun is a giant ball of hot glowing gas, mostly hydrogen and helium.',
    ],
    texture: T + 'sun.jpg',
    thumb: T + 'thumbs/sun.jpg',
    color: '#ffb340',
    hub: { r: 4.6, dist: 0 },
    tilt: 7.25,
    spinHours: 609.12,
    periodDays: 0,
    narrationId: 'sun',
  },
  {
    id: 'mercury',
    name: 'Mercury',
    type: 'rocky',
    typeLabel: 'Rocky planet',
    diameterKm: 4879,
    distanceMkm: 57.9,
    dayText: '176 Earth days from one sunrise to the next',
    yearText: '88 Earth days',
    tempText: 'From about 430 °C in the day to −180 °C at night',
    gravity: 3.7,
    moons: 0,
    moonText: 'Mercury has no moons.',
    funFacts: [
      'Mercury is the smallest planet and the closest to the Sun.',
      'It has almost no air, so heat escapes fast at night.',
      'A year on Mercury (88 days) is shorter than one of its days (176 days)!',
    ],
    texture: T + 'mercury.jpg',
    thumb: T + 'thumbs/mercury.jpg',
    color: '#a8a29a',
    hub: { r: 0.42, dist: 8.6 },
    orbit: { incl: 7.0, node: 48.33 }, // orbital inclination to the ecliptic and longitude of ascending node (°, NASA/JPL J2000)
    tilt: 0.03,
    spinHours: 1407.6,
    periodDays: 88.0,
    atmosphere: null,
    narrationId: 'mercury',
  },
  {
    id: 'venus',
    name: 'Venus',
    type: 'rocky',
    typeLabel: 'Rocky planet',
    diameterKm: 12104,
    distanceMkm: 108.2,
    dayText: '117 Earth days from one sunrise to the next',
    yearText: '225 Earth days',
    tempText: 'About 464 °C — hot enough to melt lead',
    gravity: 8.9,
    moons: 0,
    moonText: 'Venus has no moons.',
    funFacts: [
      'Venus is the hottest planet, even though Mercury is closer to the Sun.',
      'Its thick clouds trap heat like a giant greenhouse.',
      'Venus spins backwards, so the Sun rises in the west there.',
    ],
    texture: T + 'venus_atmosphere.jpg',
    thumb: T + 'thumbs/venus_atmosphere.jpg',
    color: '#e8c88a',
    hub: { r: 0.78, dist: 11.6 },
    orbit: { incl: 3.39, node: 76.68 },
    tilt: 177.4,
    spinHours: -5832.5,
    periodDays: 224.7,
    atmosphere: { color: '#ffd9a0', intensity: 1.0 },
    narrationId: 'venus',
  },
  {
    id: 'earth',
    name: 'Earth',
    type: 'rocky',
    typeLabel: 'Rocky planet',
    diameterKm: 12756,
    distanceMkm: 149.6,
    dayText: '24 hours',
    yearText: '365 days',
    tempText: 'About 15 °C on average',
    gravity: 9.8,
    moons: 1,
    moonText: 'Earth has 1 moon: the Moon.',
    funFacts: [
      'Earth is the only planet we know of with life.',
      'About 71% of Earth’s surface is covered by water.',
      'Earth is the only planet not named after a Greek or Roman god.',
    ],
    texture: T + 'earth_daymap.jpg',
    thumb: T + 'thumbs/earth_daymap.jpg',
    color: '#4a8fe0',
    hub: { r: 0.82, dist: 15.0 },
    orbit: { incl: 0, node: 0 }, // the ecliptic IS Earth's orbit plane
    tilt: 23.4,
    spinHours: 23.9,
    periodDays: 365.2,
    atmosphere: { color: '#6fb6ff', intensity: 1.25 },
    narrationId: 'earth',
  },
  {
    id: 'mars',
    name: 'Mars',
    type: 'rocky',
    typeLabel: 'Rocky planet',
    diameterKm: 6792,
    distanceMkm: 228.0,
    dayText: '24 hours 40 minutes',
    yearText: '687 Earth days',
    tempText: 'About −65 °C on average',
    gravity: 3.7,
    moons: 2,
    moonText: 'Mars has 2 small moons: Phobos and Deimos.',
    funFacts: [
      'Mars is red because its dust contains rusty iron.',
      'Olympus Mons on Mars is the biggest volcano in the Solar System — about 2.5 times taller than Mount Everest.',
      'Robot rovers are exploring Mars right now.',
    ],
    texture: T + 'mars.jpg',
    thumb: T + 'thumbs/mars.jpg',
    color: '#d0643a',
    hub: { r: 0.56, dist: 18.6 },
    orbit: { incl: 1.85, node: 49.56 },
    tilt: 25.2,
    spinHours: 24.6,
    periodDays: 687.0,
    atmosphere: { color: '#ff9a6a', intensity: 0.55 },
    narrationId: 'mars',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    type: 'gas',
    typeLabel: 'Gas giant',
    diameterKm: 142984,
    distanceMkm: 778.5,
    dayText: 'About 10 hours — the shortest day of any planet',
    yearText: '12 Earth years',
    tempText: 'About −110 °C at the cloud tops',
    gravity: 23.1,
    moons: 95,
    moonText: 'Jupiter has 95 known moons.',
    funFacts: [
      'Jupiter is the biggest planet — more than twice as heavy as all the other planets put together.',
      'The Great Red Spot is a storm bigger than Earth that has lasted hundreds of years.',
      'Jupiter has faint rings that are very hard to see.',
    ],
    texture: T + 'jupiter.jpg',
    thumb: T + 'thumbs/jupiter.jpg',
    color: '#d8b48a',
    hub: { r: 2.45, dist: 26.0 },
    orbit: { incl: 1.3, node: 100.46 },
    tilt: 3.1,
    spinHours: 9.9,
    periodDays: 4331,
    atmosphere: { color: '#ffe2b8', intensity: 0.8 },
    narrationId: 'jupiter',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    type: 'gas',
    typeLabel: 'Gas giant',
    diameterKm: 120536,
    distanceMkm: 1432.0,
    dayText: 'About 10 hours 40 minutes',
    yearText: '29 Earth years',
    tempText: 'About −140 °C at the cloud tops',
    gravity: 9.0,
    moons: 274,
    moonText: 'Saturn has 274 known moons — more than any other planet.',
    funFacts: [
      'Saturn’s rings are made of billions of pieces of ice and rock, from tiny grains of dust to chunks as big as a mountain.',
      'The main rings are wider than 20 Earths side by side, but in most places only about 10 metres thick.',
      'Saturn is so light for its size that it would float in a giant bathtub!',
    ],
    texture: T + 'saturn.jpg',
    thumb: T + 'thumbs/saturn.jpg',
    color: '#e3c98f',
    hub: { r: 2.05, dist: 34.0 },
    orbit: { incl: 2.49, node: 113.67 },
    tilt: 26.7,
    spinHours: 10.7,
    periodDays: 10747,
    rings: { inner: 1.24, outer: 2.27, texture: T + 'saturn_ring_alpha.png' },
    atmosphere: { color: '#ffe9b8', intensity: 0.7 },
    narrationId: 'saturn',
  },
  {
    id: 'uranus',
    name: 'Uranus',
    type: 'ice',
    typeLabel: 'Ice giant',
    diameterKm: 51118,
    distanceMkm: 2867.0,
    dayText: 'About 17 hours',
    yearText: '84 Earth years',
    tempText: 'About −195 °C at the cloud tops',
    gravity: 8.7,
    moons: 29,
    moonText: 'Uranus has 29 known moons. The newest was found by the James Webb Space Telescope in 2025.',
    funFacts: [
      'Uranus spins on its side, like a ball rolling around the Sun.',
      'Its blue-green colour comes from methane gas.',
      'Most of its moons are named after characters from Shakespeare’s plays.',
    ],
    texture: T + 'uranus.jpg',
    thumb: T + 'thumbs/uranus.jpg',
    color: '#9fe3e8',
    hub: { r: 1.35, dist: 41.0 },
    orbit: { incl: 0.77, node: 74.01 },
    tilt: 97.8,
    poleSunward: true, // Uranus nears its 2028 northern solstice: north pole faces the Sun in the 2020s
    spinHours: -17.2,
    periodDays: 30589,
    atmosphere: { color: '#a8f4ff', intensity: 1.0 },
    narrationId: 'uranus',
  },
  {
    id: 'neptune',
    name: 'Neptune',
    type: 'ice',
    typeLabel: 'Ice giant',
    diameterKm: 49528,
    distanceMkm: 4515.0,
    dayText: 'About 16 hours',
    yearText: '165 Earth years',
    tempText: 'About −200 °C at the cloud tops',
    gravity: 11.0,
    moons: 16,
    moonText: 'Neptune has 16 known moons.',
    funFacts: [
      'Neptune has the fastest winds in the Solar System — over 2,000 km/h.',
      'It was the first planet found using maths before anyone saw it.',
      'Since it was found in 1846, Neptune has gone around the Sun only once.',
    ],
    texture: T + 'neptune.jpg',
    thumb: T + 'thumbs/neptune.jpg',
    color: '#4f73e8',
    hub: { r: 1.3, dist: 47.5 },
    orbit: { incl: 1.77, node: 131.78 },
    tilt: 28.3,
    spinHours: 16.1,
    periodDays: 59800,
    atmosphere: { color: '#6f9bff', intensity: 1.1 },
    narrationId: 'neptune',
  },
  {
    id: 'pluto',
    name: 'Pluto',
    type: 'dwarf',
    typeLabel: 'Dwarf planet',
    diameterKm: 2376,
    distanceMkm: 5906.4,
    dayText: 'About 6.4 Earth days',
    yearText: '248 Earth years',
    tempText: 'About −225 °C',
    gravity: 0.62,
    moons: 5,
    moonText: 'Pluto has 5 known moons. The biggest is Charon.',
    funFacts: [
      'Pluto was called the ninth planet until 2006. Then scientists decided it is a dwarf planet, because it shares its orbit with lots of other icy objects.',
      'Pluto has a giant heart-shaped plain of nitrogen ice.',
      'The New Horizons spacecraft flew past Pluto in 2015 and took the first close-up pictures.',
    ],
    texture: T + 'pluto.jpg',
    thumb: T + 'thumbs/pluto.jpg',
    color: '#d9b9a0',
    hub: { r: 0.32, dist: 53.0 },
    orbit: { incl: 17.16, node: 110.3 },
    tilt: 122.5,
    poleSunward: true, // Pluto's north pole has been sunlit since before the 2015 New Horizons flyby (the mapped hemisphere)
    spinHours: -153.3,
    periodDays: 90560,
    atmosphere: { color: '#8fb8ff', intensity: 0.45 },
    narrationId: 'pluto',
  },
];

/*
 * Famous moons: shown as tappable 3D moons with a short fact.
 * diameterKm and orbitKm from NASA Science moon pages / JPL.
 */
export const FAMOUS_MOONS = {
  earth: [
    { id: 'moon', name: 'The Moon', diameterKm: 3475, orbitKm: 384400,
      fact: 'The only other world people have walked on — 12 astronauts visited between 1969 and 1972.' },
  ],
  mars: [
    { id: 'phobos', name: 'Phobos', diameterKm: 22.5, orbitKm: 9376,
      fact: 'Phobos creeps closer to Mars every year. In about 50 million years it may crash or break into a ring.' },
    { id: 'deimos', name: 'Deimos', diameterKm: 12.4, orbitKm: 23460,
      fact: 'Deimos is tiny — only about 12 km across. It goes around Mars every 30 hours.' },
  ],
  jupiter: [
    { id: 'io', name: 'Io', diameterKm: 3643, orbitKm: 421800,
      fact: 'Io is the most volcanic world in the Solar System, with about 400 active volcanoes.' },
    { id: 'europa', name: 'Europa', diameterKm: 3122, orbitKm: 671100,
      fact: 'Under its icy shell is a salty ocean with about twice as much water as all of Earth’s oceans.' },
    { id: 'ganymede', name: 'Ganymede', diameterKm: 5268, orbitKm: 1070400,
      fact: 'The biggest moon in the Solar System — it is even wider than the planet Mercury!' },
    { id: 'callisto', name: 'Callisto', diameterKm: 4821, orbitKm: 1882700,
      fact: 'Callisto is covered in craters — one of the most cratered places in the Solar System.' },
  ],
  saturn: [
    { id: 'mimas', name: 'Mimas', diameterKm: 396, orbitKm: 185540,
      fact: 'Mimas has a giant crater called Herschel that is about one third as wide as the whole moon.' },
    { id: 'enceladus', name: 'Enceladus', diameterKm: 504, orbitKm: 238040,
      fact: 'Enceladus shoots fountains of icy water into space from cracks near its south pole.' },
    { id: 'titan', name: 'Titan', diameterKm: 5150, orbitKm: 1221870,
      fact: 'Titan has a thick orange sky and lakes of liquid methane. It is bigger than Mercury!' },
  ],
  uranus: [
    { id: 'miranda', name: 'Miranda', diameterKm: 472, orbitKm: 129900,
      fact: 'Miranda has a cliff called Verona Rupes that may be about 20 km tall — one of the tallest cliffs known.' },
    { id: 'titania', name: 'Titania', diameterKm: 1578, orbitKm: 435910,
      fact: 'Titania is the biggest moon of Uranus, about 1,580 km across, with huge canyons.' },
  ],
  neptune: [
    { id: 'triton', name: 'Triton', diameterKm: 2707, orbitKm: 354760,
      fact: 'Triton goes around Neptune backwards, and it has geysers that shoot dark dust high into the sky.' },
  ],
  pluto: [
    { id: 'charon', name: 'Charon', diameterKm: 1212, orbitKm: 19591,
      fact: 'Charon is about half as wide as Pluto. Pluto and Charon always show each other the same face.' },
  ],
};

export const BODY_BY_ID = Object.fromEntries(BODIES.map((b) => [b.id, b]));
export const PLANET_IDS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
export const STAMP_IDS = BODIES.map((b) => b.id); // sun + 8 planets + pluto = 10

export const ALL_FAMOUS_MOONS = Object.entries(FAMOUS_MOONS).flatMap(([planetId, list]) =>
  list.map((m) => ({ ...m, planetId }))
);

/** Moons that are not in the famous list (rendered as tiny dots). */
export function smallMoonCount(bodyId) {
  const b = BODY_BY_ID[bodyId];
  return Math.max(0, b.moons - (FAMOUS_MOONS[bodyId]?.length || 0));
}

export function formatNumber(n) {
  return Math.round(n).toLocaleString('en-US');
}

/** Short, friendly size line used in the facts panel. */
export function sizeText(b) {
  const ratio = b.diameterKm / BODY_BY_ID.earth.diameterKm;
  let rel;
  if (b.id === 'earth') rel = 'our home size';
  else if (ratio >= 1.15) rel = `${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)} × wider than Earth`;
  else if (ratio > 0.9) rel = 'almost the same as Earth';
  else rel = `about ${Math.round(ratio * 100)}% of Earth’s width`;
  return { main: `${formatNumber(b.diameterKm)} km wide`, rel };
}

export function distanceText(b) {
  if (b.distanceText) return b.distanceText;
  const au = b.distanceMkm / 149.6;
  const mk = b.distanceMkm >= 1000
    ? `${(b.distanceMkm / 1000).toFixed(1)} billion km`
    : `${Math.round(b.distanceMkm)} million km`;
  return `${mk} (${au < 10 ? au.toFixed(1) : Math.round(au)} × Earth’s distance)`;
}

export function gravityRatio(b) {
  return b.gravity / EARTH_GRAVITY;
}

export const FACT_SOURCES = [
  { label: 'NASA Planetary Fact Sheet (updated 13 Nov 2026)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/' },
  { label: 'NASA Sun Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html' },
  { label: 'NASA Science: Solar System', url: 'https://science.nasa.gov/solar-system/' },
];
