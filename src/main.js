/* ==========================================================
   JOURNEY OF SEAN — entry point.
   One Three.js canvas, four worlds, one scroll timeline.

   Where things live:
     config.js            pacing knobs (scroll length, ride length, hold time)
     story/timeline.js    the order and timing of every scene
     story/stages/*.js    what happens in each world, frame by frame
     three/world/*.js     how each world is built
     three/sean.js        the 3D character and his walk
     audio/sound.js       synthesized sound effects
     index.html           all the portfolio text, projects and links
   ========================================================== */
import './styles/index.css';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $ } from './utils.js';
import { W } from './story/state.js';
import { createRenderer } from './story/renderer.js';
import { buildWorlds } from './story/worlds.js';
import { setupCards } from './story/surfaces.js';
import { buildTimeline } from './story/timeline.js';
import { createLenis, bindScroll } from './story/scroll.js';
import { createFrameLoop } from './story/frame.js';
import { initHud } from './ui/hud.js';
import { initGate, startLoadingCounter, gateNote } from './ui/gate.js';
import { initQuickView } from './ui/quickview.js';
import { initMailLinks } from './ui/mail.js';
import { initPointer } from './ui/pointer.js';

document.documentElement.classList.remove('no-js');
gsap.registerPlugin(ScrollTrigger);
THREE.ColorManagement.legacyMode = false;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

function start() {
  const quick = initQuickView();                 // works even if WebGL doesn't
  initMailLinks();   // after the quick view has copied the links
  const lenis = createLenis();
  quick.setLenis(lenis);

  let gfx;
  try {
    gfx = createRenderer($('#gl'));
  } catch {
    document.body.classList.add('no-webgl');
    gateNote.textContent = "Your browser can't run the 3D world (WebGL is off). The quick version below has everything.";
    return;
  }

  const cards = setupCards();

  const loading = startLoadingCounter();
  buildWorlds(gfx.renderer, gfx.camera)
    .then(() => loading.done())
    .catch((e) => { console.error(e); gateNote.textContent = 'The 3D world failed to load. Refresh to try again, or read the quick version.'; });

  const { tl, rest, cardInAt, capAt } = buildTimeline(cards);
  const { st, scrollToTime } = bindScroll(tl, lenis, rest);
  initHud({ tl, cards, rest, cardInAt, capAt, scrollToTime });
  gsap.ticker.add(createFrameLoop({ ...gfx, tl, st, cards }));

  initGate({ lenis, isReady: () => W.ready });
  $('#rewind').addEventListener('click', () => scrollToTime(0, 6));
  initPointer();
}

start();
