/* Round 3 — Sort them: drag planets into Rocky planets vs Giant planets (gas & ice). */
import { BODY_BY_ID, PLANET_IDS } from '../data/bodies.js';
import { h, esc, sphereHTML, sample, shuffle } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { DragGame } from './drag.js';

const ROCKY = PLANET_IDS.filter((id) => BODY_BY_ID[id].type === 'rocky');
const GIANT = PLANET_IDS.filter((id) => BODY_BY_ID[id].type !== 'rocky');

export default {
  id: 'sort',
  title: 'Sort Them',
  icon: 'globe',
  instruction: 'Is it a rocky planet or a giant planet made mostly of gas and ice? Drag each one into the right group.',
  mount(area, api) {
    const nRocky = 2 + Math.floor(Math.random() * 2); // 2–3 rocky, rest giants, total 6
    const picks = shuffle([...sample(ROCKY, nRocky), ...sample(GIANT, 6 - nRocky)]);
    const el = h(`<div class="game game-sort">
      <div class="bins">
        <div class="bin drop-target" data-group="rocky" tabindex="0" role="button" aria-label="Rocky planets">
          <div class="bin-head"><span class="bin-icon rocky"></span><div><strong>Rocky planets</strong><small>Solid ground you could stand on</small></div></div>
          <div class="bin-items"></div>
        </div>
        <div class="bin drop-target" data-group="giant" tabindex="0" role="button" aria-label="Giant planets">
          <div class="bin-head"><span class="bin-icon giant"></span><div><strong>Giant planets</strong><small>Huge balls of gas and ice</small></div></div>
          <div class="bin-items"></div>
        </div>
      </div>
      <div class="tray">
        ${picks.map((id) => `<button class="token" type="button" data-id="${id}">${sphereHTML(id, { size: 58 })}<span class="token-name">${esc(BODY_BY_ID[id].name)}</span></button>`).join('')}
      </div>
    </div>`);
    area.appendChild(el);
    let placed = 0;
    const game = new DragGame(el, {
      tokenSelector: '.token',
      targetSelector: '.bin',
      onDrop: (token, bin) => {
        const isRocky = BODY_BY_ID[token.dataset.id].type === 'rocky';
        const ok = (bin.dataset.group === 'rocky') === isRocky;
        if (!ok) { api.mistake(bin); api.mistake(token, true); return false; }
        token.classList.add('placed');
        bin.querySelector('.bin-items').appendChild(token);
        api.correct(token);
        placed += 1;
        if (placed === picks.length) setTimeout(() => api.complete(), 700);
        return true;
      },
    });
    return () => game.dispose();
  },
};

export { icon };
