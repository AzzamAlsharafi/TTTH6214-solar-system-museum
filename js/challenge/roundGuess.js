/* Round 2 — Guess the planet: identify a world from a telescope close-up of its surface. */
import { BODY_BY_ID } from '../data/bodies.js';
import { h, esc, sphereHTML, sample, shuffle } from '../ui/dom.js';
import { sfx } from '../audio/sfx.js';
import { reducedMotion } from '../state.js';

const POOL = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const QUESTIONS = 3;
const ZOOMS = [520, 330, 190]; // background-size % — zooms out after each wrong guess

export default {
  id: 'guess',
  title: 'Guess the Planet',
  icon: 'target',
  instruction: 'Look through the telescope. Which world is this? Wrong guesses zoom out to help you.',
  mount(area, api) {
    const answers = sample(POOL, QUESTIONS);
    let q = 0;
    const el = h(`<div class="game game-guess">
      <div class="scope-wrap">
        <div class="scope"><div class="scope-img"></div><div class="scope-cross"></div><div class="scope-reveal"></div></div>
        <div class="scope-count"></div>
      </div>
      <div class="options"></div>
    </div>`);
    area.appendChild(el);
    const img = el.querySelector('.scope-img');
    const opts = el.querySelector('.options');
    let zoomIdx = 0;
    let drift = null;

    const show = () => {
      const id = answers[q];
      const b = BODY_BY_ID[id];
      zoomIdx = 0;
      el.querySelector('.scope-count').textContent = `Close-up ${q + 1} of ${QUESTIONS}`;
      el.querySelector('.scope-reveal').innerHTML = '';
      el.querySelector('.scope').classList.remove('revealed');
      img.style.backgroundImage = `url('${b.texture}')`;
      img.style.backgroundSize = `${ZOOMS[0]}% auto`;
      const x = 10 + Math.random() * 80;
      const y = id === 'earth' ? 35 + Math.random() * 30 : 30 + Math.random() * 40;
      img.style.backgroundPosition = `${x}% ${y}%`;
      drift?.kill();
      if (!reducedMotion()) {
        drift = window.gsap.to(img, { backgroundPosition: `${x + 8}% ${y + 3}%`, duration: 9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      }
      const choices = shuffle([id, ...sample(POOL.filter((p) => p !== id), 3)]);
      // names only: showing the planets' pictures here would give the answer away
      opts.innerHTML = choices.map((c) => `<button class="btn option" type="button" data-id="${c}">${esc(BODY_BY_ID[c].name)}</button>`).join('');
      if (!reducedMotion()) window.gsap.fromTo(opts.children, { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.35, ease: 'back.out(2)', clearProps: 'transform,opacity' });
      window.gsap.fromTo(el.querySelector('.scope'), { scale: 0.85, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.6)' });
    };

    const onClick = (e) => {
      const btn = e.target.closest('.option');
      if (!btn || btn.disabled || el.classList.contains('locked')) return;
      const id = answers[q];
      if (btn.dataset.id !== id) {
        btn.disabled = true;
        btn.classList.add('ruled-out');
        api.mistake(btn);
        zoomIdx = Math.min(ZOOMS.length - 1, zoomIdx + 1);
        window.gsap.to(img, { backgroundSize: `${ZOOMS[zoomIdx]}% auto`, duration: 0.8, ease: 'power2.out' });
        return;
      }
      api.correct(btn);
      el.classList.add('locked');
      const scope = el.querySelector('.scope');
      scope.classList.add('revealed');
      el.querySelector('.scope-reveal').innerHTML = `${sphereHTML(id, { size: 150 })}<span>${esc(BODY_BY_ID[id].name)}!</span>`;
      window.gsap.from(el.querySelector('.scope-reveal .sphere'), { scale: 0.3, opacity: 0, duration: 0.6, ease: 'back.out(1.8)' });
      setTimeout(() => {
        el.classList.remove('locked');
        q += 1;
        if (q >= QUESTIONS) api.complete();
        else { sfx.open(); show(); }
      }, 1500);
    };
    el.addEventListener('click', onClick);
    show();
    return () => { drift?.kill(); el.removeEventListener('click', onClick); };
  },
};
