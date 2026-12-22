/* ==========================================================
   QUICK VIEW — every chapter on one plain page, for visitors in a
   hurry, screen readers and browsers without WebGL. The text is
   copied from the chapter cards, so index.html stays the only source.
   ========================================================== */
import { $, $$ } from '../utils.js';

// call before the cards are restyled/hidden by the story; setLenis() later so the page behind stops scrolling
export function initQuickView() {
  const dlg = $('#quick');
  const html = (sel, root = document) => $(sel, root)?.innerHTML ?? '';
  const about = $('#about');
  const projects = $$('.proj').map((p) => `<article class="q-proj"><div>${html('.meta', p)}<h3>${html('h3', p)}</h3>
    <p>${html('.proj-info > p:not(.meta)', p)}</p><ul class="tags">${html('.tags', p)}</ul>${$('a.open', p)?.outerHTML ?? ''}</div>${$('.preview img', p)?.outerHTML ?? ''}</article>`).join('');
  const links = $$('#contact .apps a').map((a) => `<a href="${a.getAttribute('href').replace(/&/g, '&amp;')}" target="_blank" rel="noopener">${a.textContent.trim()}</a>`).join('');
  const mail = $('#contact .ph-dock').getAttribute('href');

  dlg.innerHTML = `
    <div class="q-top"><a href="#q-work">Projects</a><a href="#q-skills">Skills</a><a href="#q-contact">Contact</a><button class="q-close" autofocus>Back to the journey</button></div>
    <section class="q-about"><div><h1 id="quick-title">Sean Lorico</h1>${$$('p:not(.label)', about).map((p) => `<p>${p.innerHTML}</p>`).join('')}
      <ul class="q-facts">${html('.facts', about)}</ul></div>${$('.portrait img', about).outerHTML}</section>
    <section id="q-work"><h2>Projects</h2>${projects}</section>
    <section id="q-skills"><h2>Skills</h2><ul class="q-skills">${$$('#skills .stack-grid').map((u) => u.innerHTML).join('')}</ul></section>
    <section><h2>Off the clock</h2><ul class="q-hobbies">${$$('#hobbies .hobby-grid li').map((li) => `<li><b>${html('b', li).toLowerCase()}</b>${html('span:not(.h-icon)', li)}</li>`).join('')}</ul></section>
    <section id="q-contact"><h2>Get in touch</h2><div class="q-links"><a href="${mail}">${mail.replace('mailto:', '')}</a>${links}</div></section>`;
  $$('.r', dlg).forEach((e) => e.classList.remove('r'));                   // the story animates .r

  let lenis = null, wasRunning = false;
  $$('[data-quick]').forEach((b) => b.addEventListener('click', () => {
    wasRunning = !!lenis && !lenis.isStopped;
    if (wasRunning) lenis.stop();
    document.documentElement.classList.add('quick-open');                  // brings the normal mouse pointer back
    dlg.showModal(); dlg.scrollTop = 0;
  }));
  $$('.q-top a', dlg).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); $(a.getAttribute('href')).scrollIntoView({ behavior: 'smooth' }); }));
  $('.q-close', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { document.documentElement.classList.remove('quick-open'); if (wasRunning) lenis.start(); });
  return { setLenis(l) { lenis = l; } };
}
