import { mkdirSync, writeFileSync } from 'node:fs';
import { moduleById, moduleList } from './catalog.mjs';
import { relativeSitePath } from './paths.mjs';

const shapes = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  up: '<path d="M6 18 18 6M8 6h10v10"/>',
  down: '<path d="M12 4v15m-6-6 6 6 6-6"/>',
  menu: '<path d="M3 8h18M3 16h18"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  link: '<path d="M10 13a4 4 0 0 0 6 1l3-3a4 4 0 0 0-6-6l-1 1m2 5a4 4 0 0 0-6-1l-3 3a4 4 0 0 0 6 6l1-1"/>',
  spark: '<path d="M12 2c0 7-3 10-10 10 7 0 10 3 10 10 0-7 3-10 10-10-7 0-10-3-10-10Z"/>',
  code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  person: '<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
  graph: '<path d="M4 3v17h17M7 15l5-5 4 3 5-7"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  chat: '<path d="M20 11a8 8 0 0 1-8 8H4l1.5-3A8 8 0 1 1 20 11Z"/><path d="M8 11h8"/>',
};
const icon = (name = 'arrow') => `<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
const label = (copy) => `<p class="eyebrow"><span aria-hidden="true"></span>${copy}</p>`;
const action = (copy, href, style = 'primary', glyph = 'arrow') => `<a class="button button--${style}" href="${href}">${copy}${icon(glyph)}</a>`;
const mark = () => '<span class="brand-mark"><img src="/assets/monogram.png" alt="" width="120" height="190"></span>';
const brand = () => `<a class="brand inline-flex items-center" href="/" aria-label="SIXOLAB home">${mark()}<span>SIXOLAB<span class="brand-period">.</span></span></a>`;
const app = (id) => `<div id="${id}" class="app-mount min-w-0"></div>`;
const heading = (tag, title, intro = '') => `<header class="section-head">${label(tag)}<h2>${title}</h2>${intro ? `<p class="section-intro">${intro}</p>` : ''}</header>`;
const linkedin = 'https://www.linkedin.com/company/sixolab/';
const famewoven = 'https://famewoven.com/';

function nav(route) {
  const links = [['Work', '/work/'], ['Capabilities', '/capabilities/'], ['Company', '/company/'], ['Connect', '/connect/']];
  return `<header class="site-header sticky top-0 z-10"><div class="wrap nav-inner">${brand()}<nav class="nav-links" id="navigation" aria-label="Main navigation">
    ${links.map(([name, href]) => `<a href="${href}"${route.startsWith(href) || (name === 'Company' && route === '/ecosystem/') ? ' aria-current="page"' : ''}>${name}</a>`).join('')}
    <a class="mobile-builder" href="/build/">Build Your Business ${icon('up')}</a></nav>
    ${action('Build Your Business', '/build/', 'nav', 'up')}
    <button class="menu-toggle" type="button" aria-controls="navigation" aria-expanded="false" aria-label="Open menu">${icon('menu')}${icon('close')}</button></div></header>`;
}

function footer() {
  return `<footer class="site-footer"><div class="signature">
    <nav aria-label="Footer navigation"><a href="/">Home</a><a href="/work/">Projects</a><a href="/capabilities/">Solutions</a><a href="/connect/">Contact us</a></nav>
    <div><a href="${linkedin}" aria-label="SIXOLAB on LinkedIn"><b>in</b></a><span>Dhaka, Bangladesh</span><a href="/privacy/">Privacy</a><span>© SIXOLAB</span></div>
    <svg viewBox="0 0 1000 190" aria-hidden="true"><text x="0" y="158" textLength="992" lengthAdjust="spacingAndGlyphs">SIXOLAB</text></svg>
  </div></footer>`;
}

function page(route, title, description, body) {
  const home = route === '/';
  const root = '../'.repeat(route.split('/').filter(Boolean).length) || './';
  if (!home) mkdirSync(route.slice(1), { recursive: true });
  const html = `<!doctype html>
<html lang="en" data-type="service" data-motion="custom" data-root="${root}" data-route="${route}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#080808">
  ${route === "/staff/" ? '<meta name="robots" content="noindex,nofollow">' : ''}
  <meta name="page-type" content="service">
  <meta name="site-kind" content="tech">
  <meta name="description" content="${description}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:image" content="https://sixolab.com${home ? '/assets/hero-connection-2172.webp' : '/assets/sculpture.png'}">
  <link rel="canonical" href="https://sixolab.com${route}">
  <title>${title}</title>
  <link rel="icon" href="/assets/monogram.png" type="image/png">
  ${home ? '<link rel="preload" href="/assets/hero-connection-2172.webp" as="image" imagesrcset="/assets/hero-connection-1280.webp 1280w, /assets/hero-connection-2172.webp 2172w" imagesizes="(max-width: 620px) 620px, 100vw">' : ''}
  <link rel="stylesheet" href="/assets/tailwind.css">
  <link rel="stylesheet" href="/assets/site.css">
  <script defer src="/assets/vendor/gsap.min.js"></script>
  <script defer src="/assets/vendor/ScrollTrigger.min.js"></script>
  <script defer src="/assets/site.js"></script>
</head>
<body id="top" class="min-h-screen ${home ? 'home' : ''}">
  <a class="skip-link" href="#main">Skip to content</a>
  ${nav(route)}
  <noscript><nav class="no-script-nav wrap" aria-label="Mobile navigation"><a href="/work/">Work</a><a href="/capabilities/">Capabilities</a><a href="/company/">Company</a><a href="/connect/">Connect</a><a href="/build/">Build Your Business</a></nav></noscript>
  <main id="main" tabindex="-1">${body}</main>
  ${footer()}
  <noscript><p class="wrap no-script">Enable JavaScript to use the interactive tools.</p></noscript>
</body>
</html>
`;
  const output = html.replace(/\b(href|src|srcset|imagesrcset)="([^"]+)"/g, (attribute, name, value) => {
    if (!value.startsWith('/')) return attribute;
    const paths = value.replace(/(^|,\s*)(\/[^\s,]*)/g, (_, separator, path) => separator + relativeSitePath(path, root));
    return name + '="' + paths + '"';
  });
  writeFileSync(route.slice(1) + 'index.html', output);
}

const section = (id, body, variant = '') => `<section id="${id}" class="section ${variant}"><div class="wrap">${body}</div></section>`;
const intro = (tag, title, copy, actions = '') => `<section class="page-hero" data-enter><div class="wrap"><div data-enter-item>${label(tag)}</div><h1 data-enter-item>${title}</h1><p data-enter-item>${copy}</p>${actions ? `<div class="actions" data-enter-item>${actions}</div>` : ''}</div></section>`;

function cards(items) {
  return '<div class="split-detail">' + items.map(([glyph, title, copy, href]) => {
    const content = (glyph ? `<span class="panel-icon">${icon(glyph)}</span>` : '') + `<h3>${title}</h3><p>${copy}</p>`;
    return href ? `<a class="pillar pillar--link" href="${href}">${content}<span class="pillar-arrow">${icon('up')}</span></a>` : `<article class="pillar">${content}</article>`;
  }).join('') + '</div>';
}

const overview = () => cards([
  ['code', 'Technology', 'Software, websites, AI systems, and automation for the way your business operates.'],
  ['spark', 'Creative', 'Brand, digital experiences, and content that make your business easier to understand.'],
  ['target', 'Strategy', 'Systems analysis and delivery direction built around your business priorities.'],
]);

function caseStage() {
  return `<div class="work-stage" data-work-stage><span class="work-corner" aria-hidden="true">[ WEBSITE ]</span><div class="work-type"><strong>FameWoven<span>.</span></strong><p>Creator marketing agency</p></div><a class="work-open" href="${famewoven}" aria-label="Open the FameWoven website">${icon('up')}</a></div>`;
}


const storyArches = '<div class="story-arches" aria-hidden="true"><div class="story-arch story-arch--outer"><i></i><i></i></div><div class="story-arch story-arch--inner"><i></i><i></i><i></i></div></div>';

function disconnectedWorkflow() {
  const stages = [['person', 'Customer entry', 'Unstructured requests'], ['layers', 'Operations', 'Manual handoffs'], ['graph', 'Reporting', 'Isolated records']];
  return `<div class="workflow-grid">
    <div class="workflow-tile workflow-tile--title"><p class="eyebrow"><span aria-hidden="true"></span>Workflow view</p><h3>Disconnected workflow</h3></div>
    ${stages.map(([glyph, title, copy], index) => `<article class="workflow-tile workflow-tile--stage"><header class="workflow-tile-header"><h3>${title}</h3>${icon(glyph)}</header><div class="workflow-tile-body"><span class="workflow-tile-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><p>${copy}</p></div></article>`).join('')}
  </div>`;
}

function aboutSection() {
  const audience = [
    ['Teams using disconnected tools', 'Give requests, records, and handoffs a shared path.'],
    ['Teams doing repeat work by hand', 'Find the tasks that can move into a dependable workflow.'],
    ['Businesses improving customer experience', 'Make each step clear, from first contact to delivery.'],
    ['Leaders who need a clearer view', 'See what is moving, what is waiting, and who owns it.'],
  ];
  const steps = [
    ['Map the workflow', 'Requests and handoffs', 77],
    ['Design the experience', 'Customer and staff journeys', 65],
    ['Connect the tools', 'Software and automation', 60],
    ['Test the system', 'Real tasks and exceptions', 47],
    ['Plan the handoff', 'Ownership and next steps', 28],
  ];
  const capabilities = [['presence', 'window'], ['automation', 'flow'], ['brand', 'palette'], ['strategy', 'plan']];
  const fitCards = (items) => items.map(([title, description]) => `<article class="about-fit-card"><h3>${title}</h3><p>${description}</p><span class="about-card-ticks" aria-hidden="true"></span></article>`).join('');

  return `<section id="connection" class="section section--about" aria-labelledby="about-title">
    <div class="wrap about-layout" id="about">
      <header class="about-intro">
        ${label('About SIXOLAB')}
        <h2 id="about-title">Business systems<br><em>that work together.</em></h2>
        <p class="section-intro">SIXOLAB brings technology, creative work, and strategic direction together to build websites, software, brands, and workflows.</p>
      </header>
      <div class="about-audience">
        <div class="about-fit-column">${fitCards(audience.slice(0, 2))}</div>
        <div class="about-core">
          <h3>A connected workflow</h3>
          <ol class="about-core-flow" role="list">
            <li>${icon('person')}<span>Request</span></li>
            <li>${icon('layers')}<span>Delivery</span></li>
            <li>${icon('graph')}<span>Reporting</span></li>
          </ol>
        </div>
        <div class="about-fit-column">${fitCards(audience.slice(2))}</div>
      </div>

      <div class="about-roadmap">
        <h3>How we build<br>your system</h3>
        <div class="about-roadmap-visual">
          <canvas aria-hidden="true"></canvas>
          <ol class="about-roadmap-steps" role="list">
            ${steps.map(([title, description, level]) => `<li style="--step-y:${level}%"><div class="about-roadmap-caption"><h4>${title}</h4><p>${description}</p></div><span class="about-roadmap-node" aria-hidden="true"></span></li>`).join('')}
          </ol>
        </div>
        <div class="actions">${action('Assess a Workflow', '/discover/', 'primary')}${action('Explore Our Company', '/company/', 'secondary', 'up')}</div>
      </div>

      <div class="about-build">
        <h3>What we build</h3>
        <div class="about-capabilities">
          ${capabilities.map(([id, visual]) => {
            const { title, outcome } = moduleById[id];
            return `<a class="about-capability" href="/capabilities/${id}/"><div class="about-capability-copy"><h4>${title}</h4><p>${outcome}</p></div><span class="about-capability-art about-capability-art--${visual}" aria-hidden="true"><i></i><i></i><i></i></span>${icon('up')}</a>`;
          }).join('')}
        </div>
        <div class="actions">${action('Explore All Capabilities', '/capabilities/', 'primary', 'up')}</div>
      </div>
    </div>
  </section>`;
}

const homepage = `
<section class="hero" aria-labelledby="hero-title" data-enter>
  <div class="hero-grain pointer-events-none" aria-hidden="true"></div>
  <div class="wrap hero-copy">
    <div data-enter-item>${label('Business systems engineering')}</div>
    <h1 id="hero-title" data-enter-item>Businesses are built <span>on <em>connections.</em></span></h1>
    <p class="hero-description" data-enter-item>We connect technology, creative capabilities, and strategic direction to help businesses build what comes next.</p>
    <div class="actions" data-enter-item>${action('Explore the Experience', '#complexity', 'primary', 'down')}${action('Our Work', '/work/', 'secondary', 'up')}</div>
  </div>
  <div class="hero-visual" data-visual>
    <div class="hero-art">
      <img src="/assets/hero-connection-2172.webp" srcset="/assets/hero-connection-1280.webp 1280w, /assets/hero-connection-2172.webp 2172w" sizes="(max-width: 620px) 620px, 100vw" width="2172" height="724" fetchpriority="high" alt="A human hand reaches toward a robotic hand" data-source="Original generated artwork" data-subject="The connection between people and technology">
      <span class="hero-contact" aria-hidden="true"></span>
    </div>
  </div>
  <div class="wrap hero-footer"><a href="#complexity" class="scroll-link"><span>${icon('down')}</span>Scroll to explore</a><span class="hero-signoff">End to End. Simplified.</span></div>
</section>
${section('complexity', storyArches + heading('Hidden complexity', 'Where work<br><em>breaks down.</em>', 'When sales, operations, and finance work in separate tools, people fill the gaps by hand.') + disconnectedWorkflow(), 'section--story')}
${aboutSection()}
${section('ecosystem', heading('The ecosystem', 'Three disciplines.<br>One business system.', 'Technology, creative work, and strategic direction support different parts of the same business.') + overview() + '<div class="actions">' + action('Explore the Ecosystem', '/ecosystem/', 'secondary') + '</div>')}
${section('conversations', label('Business conversations') + '<div class="routes"><h2>What brought<br>you <em>here?</em></h2><div>' + [
  ['We spend hours on repetitive tasks.', 'Estimate the time you could save', '/discover/'],
  ['We need our tools to work together.', 'Map your system', '/build/'],
  ['We have a partnership in mind.', 'Tell us about your idea', '/connect/?type=partnership'],
].map(([need, next, href], i) => `<a href="${href}"><small>0${i+1}</small><div>${need}<span>${next}</span></div>${icon('up')}</a>`).join('') + '</div></div>')}
${section('founder', `<div class="invitation"><div>${label('A conversation with our founder')}<h2>Let’s talk.</h2></div><a href="/connect/?type=founder" aria-label="Start a conversation with the founder">${icon('up')}</a></div>
<div class="invite-base"><p>What would you change about the way your team works? Bring one example to Irfan Sadiq Mahi, our founder.</p><div class="actions">${action('Start a conversation', '/connect/?type=founder', 'secondary')}<a class="text-link" data-booking hidden>Schedule a conversation ${icon('up')}</a></div></div>`, 'invite')}
`;

page('/', 'SIXOLAB — End to End. Simplified.', 'SIXOLAB connects technology, creative capabilities, and strategy. Explore operating scenarios, map workflows, and build a solution blueprint.', homepage);
page('/build/', 'Business Builder | SIXOLAB', 'Assemble a preliminary business system blueprint.', section('builder', app('builder-app'), 'studio'));
page('/discover/', 'Solution Discovery | SIXOLAB', 'Assess manual workflows and find a practical place to start.', intro('Solution Discovery', 'Where does the work<br><em>get stuck?</em>', 'Describe a workflow, estimate the staff time it takes, and get an initial assessment. No account or email is needed.') + section('assessment', app('discovery-app'), 'section--tool'));
page('/capabilities/', 'Capabilities | SIXOLAB', 'Explore business systems by operational need.', intro('Capabilities', 'Systems for the way<br><em>you work.</em>', 'Explore the capabilities that can go into your business blueprint. Feasibility, integrations, and scope are reviewed for each project.', action('Open Business Builder', '/build/')) + section('catalog', app('catalog-app'), 'section--tool'));
for (const item of moduleList) {
  page('/capabilities/' + item.id + '/', item.title + ' | SIXOLAB', item.outcome,
    intro(item.category, item.title + '<span class="accent">.</span>', item.outcome, action('Add to Business Builder', '/build/?add=' + item.id) + action('Discuss This Capability', '/connect/?module=' + item.id, 'secondary')) +
    section('scope', heading('Capability scope', 'What to bring to a scoping discussion') + cards([
      [null, 'Business problem', item.problem], [null, 'Possible scope', item.examples],
      [null, 'Inputs to review', item.inputs], [null, 'Dependencies', item.dependencies.map((id) => moduleList.find((module) => module.id === id).title).join(', ') || 'Confirm dependencies during scoping.'],
      [null, 'Integrations to verify', item.integrations], [null, 'Metrics to track', item.kpi],
    ]) + '<p class="fine-print">Delivery ownership and technical feasibility are confirmed during scoping.</p>'));
}
const weave = Array.from({length: 34}, (_, i) =>
  `<path d="M-60 ${110+i*10} C180 ${-300+i*20} 390 ${920-i*19} 780 ${40+i*12}"/>`).join('');
page('/work/', 'Work | SIXOLAB', 'Website work for FameWoven, a creator marketing agency.', section('projects', `
  <header>${label('Selected work')}<span>01 / Website</span></header>
  <div class="feature">
    <a class="weave" href="/work/famewoven/" aria-label="Explore the FameWoven case study">
      <svg viewBox="0 0 720 560" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">${weave}</svg>
      <span>FW</span>${icon('up')}
    </a>
    <div><h1>FameWoven<span class="accent">.</span></h1>
      <p>A web presence for a creator marketing agency.</p>
      <dl><div><dt>Sector</dt><dd>Creator marketing</dd></div><div><dt>Scope</dt><dd>Website</dd></div></dl>
      <div class="actions">${action('View case study', '/work/famewoven/')}<a class="text-link" href="${famewoven}">Visit live site ${icon('up')}</a></div>
    </div>
  </div>`, 'work-index'));
page('/work/famewoven/', 'FameWoven Case Study | SIXOLAB', 'SIXOLAB website work for FameWoven.', intro('Selected work / Website', 'FameWoven<span class="accent">.</span>', 'SIXOLAB delivered website work for FameWoven, a creator marketing agency.', action('Visit FameWoven', famewoven, 'primary', 'up') + action('View All Work', '/work/', 'secondary')) + section('project', caseStage() + cards([[null, 'Client', 'FameWoven'], [null, 'Sector', 'Creator marketing'], [null, 'SIXOLAB scope', 'Website work']]), 'section--tool'));
page('/company/', 'Company | SIXOLAB', 'Get to know SIXOLAB and its three disciplines.', `
  <section class="company-intro">
    <h1>One Team Behind<br>Your Business Systems.</h1>
    <p>SIXOLAB brings technology, creative work and strategy together to simplify daily operations.</p>
    ${action('Get in touch', '/connect/', 'primary', 'up')}
    <img src="/assets/hero-connection-2172.webp" alt="A robotic hand reaching toward a human hand">
    <p>Our three disciplines</p>
    <a class="disciplines" href="/ecosystem/"><span>Technology</span><span>Creative</span><span>Strategy</span></a>
    <p>Led by <a href="/connect/?type=founder">Irfan Sadiq Mahi</a>, Founder &amp; Managing Director</p>
  </section>`);
page('/ecosystem/', 'Ecosystem | SIXOLAB', 'Explore the SIXOLAB disciplines and verified relationships.', intro('Ecosystem', 'The relationships<br><em>behind the work.</em>', 'Explore how the SIXOLAB disciplines, technology partner, creative heritage, and client work fit together.') + section('relationships', app('ecosystem-app'), 'section--tool'));
page('/connect/', 'Business Conversations | SIXOLAB', 'Bring a project, blueprint, assessment, or partnership idea to SIXOLAB.', section('inquiry', `
    <div class="contact-art" aria-hidden="true">CONTACT</div>
    <div class="contact-grid"><aside>
      <span class="contact-label">${icon('chat')} Contact</span><h1>Get in touch</h1>
      <p>Have a question or a project in mind? Tell us what you’re working on.</p>
      <div class="contact-links">
        <a href="${linkedin}">${icon('chat')}<span>LinkedIn<small>SIXOLAB</small></span>${icon('up')}</a>
        <a data-booking hidden>${icon('chat')}<span>Schedule a conversation</span>${icon('up')}</a>
        <a href="#lab">${icon('layers')}<span>Transformation Lab<small>Estimate your workload</small></span>${icon('down')}</a>
        <div>${icon('target')}<span>Our location<small>Dhaka, Bangladesh</small></span></div>
      </div>
    </aside>${app('inquiry-app')}</div>`, 'contact') +
  section('lab', heading('Transformation lab', 'What does manual work cost?', 'Change the assumptions to explore capacity, operating metrics, and illustrative payback.') + app('lab-app'), 'section--lab'));
page('/privacy/', 'Privacy | SIXOLAB', 'How this website handles scenario, blueprint, and inquiry data.', intro('Privacy', 'How this site handles<br><em>your information.</em>', 'The simulator, assessment, and builder run in your browser.') + section('data-use', '<div class="prose"><h2>Browser data</h2><p>Blueprints, assessments, and simulator settings are stored locally for return visits. Shared scenario links include assumptions in the link. Avoid entering confidential information.</p><h2>Business inquiries</h2><p>When you submit a consented inquiry on an enabled installation, the site stores the contact details, message, and context you choose to attach so the team can review and reply. Use the company’s LinkedIn channel for questions about an inquiry or a deletion request.</p><a class="text-link" href="' + linkedin + '">Contact SIXOLAB on LinkedIn ' + icon('up') + '</a></div>'));
page('/staff/', 'Staff Inbox | SIXOLAB', 'Authorized SIXOLAB lead review.', intro('Staff', 'Lead review<span class="accent">.</span>', 'Open the inquiry inbox with your staff access token.') + section('staff-inbox', app('staff-app'), 'section--tool'));
console.log('Generated SIXOLAB pages.');
