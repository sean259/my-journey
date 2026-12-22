/* ==========================================================
   EMAIL LINKS — many computers have no email app set up, so a
   mailto: link does nothing there. With a mouse, open a Gmail
   message in a new tab instead; phones keep their mail app.
   ========================================================== */
import { $$ } from '../utils.js';
import { finePointer } from '../config.js';

export function initMailLinks() {
  if (!finePointer) return;
  $$('a[href^="mailto:"]').forEach((a) => {
    const to = a.getAttribute('href').replace('mailto:', '');
    a.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}`;
    a.target = '_blank'; a.rel = 'noopener';
  });
}
