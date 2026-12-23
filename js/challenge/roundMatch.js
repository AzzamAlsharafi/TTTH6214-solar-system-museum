/* Round 4 — Match the moon: drag each moon onto the world it orbits. */
import { BODY_BY_ID, FAMOUS_MOONS } from '../data/bodies.js';
import { h, esc, sphereHTML, sample, shuffle } from '../ui/dom.js';
import { DragGame } from './drag.js';

export default {
  id: 'match',
  title: 'Match the Moon',
  icon: 'moon',
  instruction: 'Every moon has a home. Drag each moon onto the world it travels around.',
  mount(area, api) {
    const worlds = sample(Object.keys(FAMOUS_MOONS), 4);
    const pairs = worlds.map((w) => ({ world: w, moon: sample(FAMOUS_MOONS[w], 1)[0] }));
    const el = h(`<div class="game game-match">
      <div class="worlds">
        ${pairs.map((p) => `<div class="world drop-target" data-world="${p.world}" tabindex="0" role="button" aria-label="${esc(BODY_BY_ID[p.world].name)}">
          ${sphereHTML(p.world, { size: 78 })}<span class="token-name">${esc(BODY_BY_ID[p.world].name)}</span><div class="world-moon"></div></div>`).join('')}
      </div>
      <div class="tray">
        ${shuffle(pairs).map((p) => `<button class="token moon-token" type="button" data-world="${p.world}" data-id="${p.moon.id}">${sphereHTML(p.moon.id, { size: 46, kind: 'moon' })}<span class="token-name">${esc(p.moon.name)}</span></button>`).join('')}
      </div>
    </div>`);
    area.appendChild(el);
    let placed = 0;
    const game = new DragGame(el, {
      tokenSelector: '.moon-token',
      targetSelector: '.world',
      onDrop: (token, world) => {
        if (token.dataset.world !== world.dataset.world) { api.mistake(world); api.mistake(token, true); return false; }
        token.classList.add('placed');
        world.classList.add('full');
        world.querySelector('.world-moon').appendChild(token);
        api.correct(world);
        placed += 1;
        if (placed === pairs.length) setTimeout(() => api.complete(), 800);
        return true;
      },
    });
    return () => game.dispose();
  },
};
