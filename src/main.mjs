import { $, all } from './ui.mjs';

if (location.pathname === '/' && location.hash === '#lab') {
  location.replace('/connect/' + location.search + '#lab');
}

const header = $('.site-header');
const hero = $('.hero');
const menu = $('.menu-toggle');
const nav = $('#navigation');
let menuOpen = false;
function toggleMenu(open, returnFocus = false) {
  menuOpen = open;
  menu?.setAttribute('aria-expanded', String(open));
  menu?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  nav?.classList.toggle('is-open', open);
  if (returnFocus) menu?.focus();
}
menu?.addEventListener('click', () => toggleMenu(!menuOpen));
nav?.addEventListener('click', (event) => {
  if (event.target.closest('a')) toggleMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuOpen) toggleMenu(false, true);
});
matchMedia('(min-width:768px)').addEventListener('change', () => toggleMenu(false));
function headerState() {
  if (!header) return;
  header.classList.toggle('is-scrolled', scrollY > 18);
}
headerState();
addEventListener('scroll', headerState, { passive: true });

const motion = window.gsap;
const trigger = window.ScrollTrigger;
if (motion && trigger) {
  motion.registerPlugin(trigger);
  const mm = motion.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const intro = all('[data-enter-item]');
    const art = $('.hero-art');
    const contact = $('.hero-contact');
    motion.from(intro, { y: 14, opacity: 0.65, duration: .72, ease: 'power3.out', stagger: .075, clearProps: 'opacity,transform' });
    if (art && contact) {
      motion.timeline({ defaults: { ease: 'power3.out' } })
        .from(art, { opacity: .5, y: 24, duration: 1.12, clearProps: 'opacity,transform' }, .12)
        .from(contact, { opacity: 0, scale: .35, duration: .55, clearProps: 'opacity,transform' }, .72);
    }
    const arches = $('.story-arches');
    if (arches) {
      motion.from(arches, { opacity: .55, y: 13, duration: 1.15, ease: 'power3.out', clearProps: 'opacity,transform', scrollTrigger: { trigger: '#complexity', start: 'top 88%', once: true } });
    }
    const aboutEmblem = $('.about-emblem');
    if (aboutEmblem) {
      motion.from(aboutEmblem, { opacity: .65, y: 18, duration: 1.06, ease: 'power3.out', clearProps: 'opacity,transform', scrollTrigger: { trigger: '.about-visual', start: 'top 87%', once: true } });
    }
  });
  mm.add('(min-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
    const visual = $('.hero-visual');
    if (!hero || !visual) return;
    motion.to(visual, {
      y: -14, ease: 'none',
      scrollTrigger: { trigger: hero, start: () => 'top ' + (header?.offsetHeight ?? 0) + 'px', end: 'bottom top', scrub: .8 },
    });
  });
}

const mounts = [
  ['#lab-app', './lab.mjs', 'mountLab'],
  ['#catalog-app', './catalog-ui.mjs', 'mountCatalog'],
  ['#ecosystem-app', './catalog-ui.mjs', 'mountEcosystem'],
  ['#builder-app', './builder.mjs', 'mountBuilder'],
  ['#discovery-app', './discovery.mjs', 'mountDiscovery'],
  ['#inquiry-app', './inquiry.mjs', 'mountInquiry'],
  ['#staff-app', './staff.mjs', 'mountStaff'],
];
const initialLabAnchor = location.hash === '#lab' ? $('#lab') : null;
const pendingMounts = [];
for (const [selector, file, mount] of mounts) {
  const element = $(selector);
  if (element) {
    const pending = import(file).then((mod) => mod[mount](element)).catch((error) => {
      console.error(error);
      element.innerHTML = '<p class="tool-note" role="alert">This tool could not load. Reload the page to try again.</p>';
    });
    pendingMounts.push(pending);
  }
}
if (initialLabAnchor) {
  Promise.all(pendingMounts).then(() => {
    if (location.hash === '#lab') initialLabAnchor.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
}

function approvedImage(src, alt) {
  const image = new Image();
  image.src = src;
  image.alt = alt;
  image.loading = 'lazy';
  return image;
}

if ($('[data-booking], [data-work-stage], [data-founder-art]')) {
  fetch('/api/config').then((response) => response.ok ? response.json() : null).then((config) => {
    if (!config) return;
    for (const link of all('[data-booking]')) {
      if (config.booking) {
        link.href = config.booking;
        link.hidden = false;
      }
    }
    for (const holder of all('[data-founder-art]')) {
      if (config.portrait) {
        holder.replaceChildren(approvedImage(config.portrait, 'Irfan Sadiq Mahi'));
        holder.removeAttribute('aria-hidden');
      }
    }
    for (const holder of all('[data-work-stage]')) {
      if (!config.desktop) continue;
      const preview = document.createElement('div');
      preview.className = 'preview';
      const image = approvedImage(config.desktop, 'FameWoven website, desktop view');
      if (config.mobile && location.pathname.startsWith('/work/')) {
        let mode = 'desktop';
        const select = document.createElement('div');
        select.className = 'pills';
        for (const [key, title] of [['desktop', 'Desktop view'], ['mobile', 'Mobile view']]) {
          const button = document.createElement('button');
          button.className = 'pill';
          button.type = 'button';
          button.textContent = title;
          button.setAttribute('aria-pressed', String(key === mode));
          button.addEventListener('click', () => {
            mode = key;
            preview.dataset.mode = mode;
            image.src = config[key];
            image.alt = 'FameWoven website, ' + mode + ' view';
            all('button', select).forEach((control) => control.setAttribute('aria-pressed', String(control === button)));
          });
          select.append(button);
        }
        preview.append(select);
      }
      preview.append(image);
      holder.replaceWith(preview);
    }
  }).catch(() => {});
}
