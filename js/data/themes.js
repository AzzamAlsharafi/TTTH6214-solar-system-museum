/*
 * The museum's visual style (Holo Deck). CSS lives in css/main.css; this file holds the matching
 * settings for the 3D scene (post-processing grade, bloom, orbit colours) and the sound flavour.
 */
export const THEME = {
  id: 'holo',
  name: 'Holo Deck',
  grade: { saturation: 1.05, contrast: 1.04, vignette: 0.45, tint: [0.92, 1.0, 1.06] },
  bloom: { strength: 0.7, radius: 0.4 },
  orbitColor: '#2fd9ff', orbitOpacity: 0.28,
  highlightColor: '#29e7ff',
  starTint: [0.85, 0.95, 1.1],
  sky: 0.55,
  sound: { wave: 'sine', echo: 0.28, bright: 1.0 },
};
