import { $, all, sitePath, loadConfig } from './ui.mjs';

import { mountBuilder } from './builder.mjs';
import { mountCatalog, mountEcosystem } from './catalog-ui.mjs';
import { mountDiscovery } from './discovery.mjs';
import { mountInquiry } from './inquiry.mjs';
import { mountLab } from './lab.mjs';
import { mountStaff } from './staff.mjs';

const route = document.documentElement.dataset.route;
if (route === '/' && location.hash === '#lab') {
  location.replace(sitePath('/connect/' + location.search + '#lab'));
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
  const atLanding = route === '/' && scrollY <= 0;
  header.classList.toggle('is-scrolled', route === '/' ? !atLanding : scrollY > 18);
  if (atLanding && menuOpen) toggleMenu(false);
}
headerState();
addEventListener('pageshow', headerState);
addEventListener('scroll', headerState, { passive: true });

function paintAboutRoadmap(roadmap) {
  const canvas = $('canvas', roadmap);
  const { width, height, left, top } = canvas.getBoundingClientRect();
  if (!width || !height) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(dpr, dpr);

  const points = all('.about-roadmap-node', roadmap).map((node) => {
    const rect = node.getBoundingClientRect();
    return [rect.left + rect.width / 2 - left, rect.top + rect.height / 2 - top];
  });
  const anchors = [[0, points[0][1] + height * .14], ...points, [width, points.at(-1)[1] - height * .14]];
  const slopes = anchors.map((_, index) => {
    const [leftX, leftY] = anchors[Math.max(0, index - 1)];
    const [rightX, rightY] = anchors[Math.min(anchors.length - 1, index + 1)];
    return (rightY - leftY) / (rightX - leftX);
  });
  function trace() {
    context.beginPath();
    context.moveTo(...anchors[0]);
    anchors.slice(1).forEach(([x, y], index) => {
      const [previousX, previousY] = anchors[index];
      const bend = (x - previousX) / 3;
      context.bezierCurveTo(previousX + bend, previousY + bend * slopes[index], x - bend, y - bend * slopes[index + 1], x, y);
    });
  }

  const fill = context.createLinearGradient(0, 0, 0, height);
  fill.addColorStop(0, '#ff6b372b');
  fill.addColorStop(1, '#6b0f1205');
  trace();
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fillStyle = fill;
  context.fill();

  const stroke = context.createLinearGradient(0, 0, width, 0);
  stroke.addColorStop(0, '#702a1d');
  stroke.addColorStop(.26, '#ff5a1f');
  stroke.addColorStop(1, '#ff8b5c');
  trace();
  context.strokeStyle = stroke;
  context.lineWidth = 3;
  context.shadowColor = '#ff5a1f8a';
  context.shadowBlur = 12;
  context.stroke();
}

const aboutRoadmap = $('.about-roadmap-visual');
if (aboutRoadmap) {
  paintAboutRoadmap(aboutRoadmap);
  new ResizeObserver(() => paintAboutRoadmap(aboutRoadmap)).observe(aboutRoadmap);
}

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
    const aboutCore = $('.about-core');
    if (aboutCore) {
      motion.from(aboutCore, { opacity: .7, y: 10, duration: .86, ease: 'power3.out', clearProps: 'opacity,transform', scrollTrigger: { trigger: aboutCore, start: 'top 90%', once: true } });
    }
  });
  mm.add('(min-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
    const visual = $('.hero-visual');
    if (!hero || !visual) return;
    motion.to(visual, {
      y: -14, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .8 },
    });
  });
}

const mounts = [
  ['#lab-app', mountLab],
  ['#catalog-app', mountCatalog],
  ['#ecosystem-app', mountEcosystem],
  ['#builder-app', mountBuilder],
  ['#discovery-app', mountDiscovery],
  ['#inquiry-app', mountInquiry],
  ['#staff-app', mountStaff],
];
for (const [selector, mount] of mounts) {
  const element = $(selector);
  if (!element) continue;
  try {
    mount(element);
  } catch (error) {
    console.error(error);
    element.innerHTML = '<p class="tool-note" role="alert">This tool could not load. Reload the page to try again.</p>';
  }
}
if (location.hash === '#lab') $('#lab')?.scrollIntoView({ behavior: 'instant', block: 'start' });

function approvedImage(src, alt) {
  const image = new Image();
  image.src = sitePath(src);
  image.alt = alt;
  image.loading = 'lazy';
  return image;
}

if ($('[data-booking], [data-work-stage], [data-founder-art]')) {
  loadConfig().then((config) => {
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
      if (config.mobile && route.startsWith('/work/')) {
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
            image.src = sitePath(config[key]);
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
