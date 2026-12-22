/* ==========================================================
   HUD — chapter label, the route-map chapter nav (← → keys work too), and sound cues
   fired as the timeline plays forward.
   ========================================================== */
import { $, $$, pad } from '../utils.js';
import { Sound } from '../audio/sound.js';

export function initHud({ tl, cards, rest, cardInAt, capAt, scrollToTime }) {
  const L = tl.labels;
  const chapters = [
    { t: 0, n: '00', name: 'The room', nav: 'The room' },
    { t: L.boot, n: '01', name: 'Boot sequence', nav: 'Boot' },
    { t: L.street, n: '02', name: 'The journey', nav: 'The journey' },
    ...cards.map((c, i) => ({
      t: L[`card${i}`], n: pad(i + 3),
      name: c.dataset.kicker,
      nav: c.dataset.kicker.replace(' · ', ': '),
      jump: rest[i].rest
    })),
    { t: L.off, n: pad(cards.length + 3), name: 'Power off', nav: 'Power off', jump: L.lampOff + 1.5 }
  ];

  const go = (c) => scrollToTime(c.jump != null ? c.jump : c.t + 0.5, 3);
  const nav = $('#chapters'), jeep = $('#route-jeep'), routeFill = $('.route i', nav);
  chapters.forEach((c) => {
    const b = document.createElement('button');
    b.innerHTML = `<span>${c.nav}</span>`;
    b.setAttribute('aria-label', `Go to ${c.nav}`);
    b.addEventListener('click', () => go(c));
    nav.appendChild(b);
  });
  const navBtns = $$('button', nav);

  // ← → hop between chapters
  addEventListener('keydown', (e) => {
    if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.altKey || e.ctrlKey || e.metaKey || $('#gate') || $('#quick').open) return;
    e.preventDefault();
    const next = chapters[Math.max(0, chapIdx) + (e.key === 'ArrowRight' ? 1 : -1)];
    if (next) go(next);
  });

  // [timeline time, sound] — played once each time the playhead crosses it going forward
  const cues = [
    [L.lamp, () => Sound.click()],
    [L.monitor, () => Sound.powerOn()],
    ...Array.from({ length: 7 }, (_, i) => [L.boot + 0.6 + i * 1.05, () => Sound.key()]),
    [L.street - 0.7, () => Sound.whoosh()],
    [L.street + 0.6, () => Sound.start()],
    [L.exit + 0.5, () => Sound.click()],
    [L.jeepIn + 5.2, () => Sound.horn()],
    ...[30, 78, 126, 174].map((x) => [capAt(x), () => Sound.chime()]),
    [L.alight - 2.2, () => Sound.talk()],
    [L.arrive + 0.3, () => Sound.talk()],
    [L.arrive + 1.8, () => Sound.door()],
    [L.hall - 0.7, () => Sound.whoosh()],
    ...cards.map((_, i) => [cardInAt[i], () => Sound.open()]),
    [L.cls + 5, () => Sound.click()],
    [L.off + 0.7, () => Sound.off()],
    [L.lampOff, () => Sound.click()]
  ];

  const chapterEl = $('#chapter'), progressEl = $('#progress');
  const jeepLeft = parseFloat(getComputedStyle(jeep).left) || 0;
  let chapIdx = -1, lastT = 0;
  tl.eventCallback('onUpdate', () => {
    const t = tl.time();
    if (t > lastT) for (const [ct, fn] of cues) if (lastT < ct && t >= ct) fn();
    lastT = t;
    let i = 0;
    for (let k = 0; k < chapters.length; k++) if (t >= chapters[k].t - 0.001) i = k;
    // the little jeepney drives from stop to stop
    const end = i < chapters.length - 1 ? chapters[i + 1].t : tl.duration(), last = chapters.length - 1;
    const at = Math.min(1, (i + (i < last ? (t - chapters[i].t) / (end - chapters[i].t) : 0)) / last);
    const a = navBtns[0].offsetLeft + navBtns[0].offsetWidth / 2, b = navBtns[last].offsetLeft + navBtns[last].offsetWidth / 2;
    jeep.style.transform = `translateX(${a + (b - a) * at - jeep.clientWidth / 2 - jeepLeft}px)`;
    routeFill.style.transform = `scaleX(${at})`;
    if (i !== chapIdx) {
      chapIdx = i;
      chapterEl.textContent = chapters[i].name;
      progressEl.textContent = `, chapter ${i + 1} of ${chapters.length}`;
      navBtns.forEach((b, k) => { b.classList.toggle('done', k <= i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    }
  });
}
