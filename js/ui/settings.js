/* Settings: sound, motion, graphics quality, progress (reset, and a demo shortcut to fill the stamp card). */
import { h, esc } from './dom.js';
import { icon } from './icons.js';
import { openModal, confirmModal, toast } from './modal.js';
import { store } from '../state.js';
import { STAMP_IDS } from '../data/bodies.js';
import { sfx } from '../audio/sfx.js';

function segmented(name, options, value) {
  return `<div class="segmented" role="radiogroup" data-setting="${name}">
    ${options.map(([v, label]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${v === value}">${esc(label)}</button>`).join('')}
  </div>`;
}

export function openSettings({ onReset, onFillStamps } = {}) {
  const s = store.settings;
  const content = h(`<div class="settings">
    <section class="settings-grid">
      <div><h3>${icon('soundOn')} Sound effects</h3>${segmented('sound', [['on', 'On'], ['off', 'Off']], s.sound ? 'on' : 'off')}</div>
      <div><h3>${icon('sparkle')} Motion</h3>${segmented('motion', [['auto', 'Auto'], ['full', 'Full'], ['reduced', 'Calm']], s.motion)}</div>
      <div><h3>${icon('globe')} Graphics</h3>${segmented('quality', [['auto', 'Auto'], ['high', 'High'], ['low', 'Fast']], s.quality)}</div>
    </section>
    <section class="danger-zone">
      <h3>${icon('reset')} Progress</h3>
      <p class="hint">Stamps collected: <strong>${store.stampCount()} / 10</strong>${store.progress.bestStars ? ` · Best challenge: <strong class="inline-stars">${store.progress.bestStars} ${icon('star')}</strong>` : ''}</p>
      <div class="row">
        <button class="btn danger reset-btn" type="button">${icon('reset')} Reset progress</button>
        <button class="btn fill-btn" type="button" ${store.allStamps() ? 'disabled' : ''}>${icon('stamp')} Fill all stamps</button>
      </div>
      <p class="hint">"Fill all stamps" is a demo shortcut: it completes the stamp card so the Space Challenge opens.</p>
    </section>
  </div>`);
  content.querySelectorAll('.segmented').forEach((seg) => {
    seg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      const key = seg.dataset.setting;
      const v = b.dataset.v;
      store.setSetting(key, key === 'sound' ? v === 'on' : v);
      seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      sfx.click();
    }));
  });
  const m = openModal({ title: 'Settings', icon: 'gear', content, className: 'modal-settings' });
  content.querySelector('.reset-btn').addEventListener('click', async () => {
    const ok = await confirmModal({
      title: 'Reset progress?',
      text: 'This removes all your stamps and challenge stars, so you can start the tour again. Your sound and motion choices stay.',
      yes: 'Yes, reset', no: 'Keep my stamps', danger: true,
    });
    if (ok) {
      store.resetProgress();
      m.close();
      toast('Progress reset. Your stamp card is empty again.');
      onReset?.();
    }
  });
  content.querySelector('.fill-btn').addEventListener('click', () => {
    sfx.click();
    const now = Date.now();
    STAMP_IDS.forEach((id) => { if (!store.progress.stamps[id]) store.progress.stamps[id] = now; });
    store.saveProgress();
    m.close();
    toast('All 10 stamps filled (demo shortcut).');
    onFillStamps?.();
  });
  return m;
}
