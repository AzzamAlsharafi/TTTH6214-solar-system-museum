/* Round 1 — Order the planets: drag 4 planets into their order from the Sun. */
import { BODY_BY_ID, PLANET_IDS } from '../data/bodies.js';
import { h, esc, sphereHTML, sample, shuffle } from '../ui/dom.js';
import { DragGame } from './drag.js';

export default {
  id: 'order',
  title: 'Order the Planets',
  icon: 'orbit',
  instruction: 'Drag each planet to its place, from closest to the Sun (1) to farthest (4).',
  mount(area, api) {
    const picks = sample(PLANET_IDS, 4).sort((a, b) => BODY_BY_ID[a].distanceMkm - BODY_BY_ID[b].distanceMkm);
    const el = h(`<div class="game game-order">
      <div class="order-track">
        <div class="order-sun">${sphereHTML('sun', { size: 120 })}<span>Sun</span></div>
        <div class="order-slots">
          ${picks.map((id, i) => `<div class="slot drop-target" data-index="${i}" tabindex="0" role="button" aria-label="Position ${i + 1}">
            <span class="slot-num">${i + 1}</span><span class="slot-hint">${i === 0 ? 'closest' : i === 3 ? 'farthest' : ''}</span></div>`).join('')}
        </div>
      </div>
      <div class="tray">
        ${shuffle(picks).map((id) => `<button class="token" type="button" data-id="${id}">${sphereHTML(id, { size: 66 })}<span class="token-name">${esc(BODY_BY_ID[id].name)}</span></button>`).join('')}
      </div>
    </div>`);
    area.appendChild(el);
    let placed = 0;
    const game = new DragGame(el, {
      tokenSelector: '.token',
      targetSelector: '.slot',
      onDrop: (token, slot) => {
        const want = picks[Number(slot.dataset.index)];
        if (token.dataset.id !== want) {
          api.mistake(slot);
          api.mistake(token, true);
          return false;
        }
        token.classList.add('placed');
        slot.classList.add('full');
        slot.appendChild(token);
        api.correct(slot);
        placed += 1;
        if (placed === picks.length) setTimeout(() => api.complete(), 700);
        return true;
      },
    });
    return () => game.dispose();
  },
};
