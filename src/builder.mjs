import { $, all, button, download, escape, field, link, number, option, read, save, sitePath } from './ui.mjs';
import { moduleList, moduleById } from './catalog.mjs';
import { calculateScenario, normalizeScenario } from './model.mjs';

const canvas = { width: 1100, height: 850, nodeWidth: 148, nodeHeight: 52 };
const initialContext = { business: '', stage: 'Planning', team: '', objectives: '', systems: '', kpi: '', target: '', notes: '' };
const blank = () => ({ version: 1, context: { ...initialContext }, nodes: [], edges: [], includeScenario: false, scenario: null });
const known = (id) => Object.hasOwn(moduleById, id);
const bound = (value, max) => Math.max(8, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : 8));
const defaultStages = ['Planning', 'Early operations', 'Growing', 'Established', 'Modernizing'];

function validateState(saved) {
  const state = blank();
  if (saved?.version !== 1) return state;
  for (const key of Object.keys(initialContext)) state.context[key] = String(saved.context?.[key] ?? initialContext[key]).slice(0, 900);
  for (const item of Array.isArray(saved.nodes) ? saved.nodes : []) {
    if (!item || !known(item.id) || state.nodes.some((node) => node.id === item.id)) continue;
    state.nodes.push({ id: item.id, x: bound(item.x, canvas.width - canvas.nodeWidth), y: bound(item.y, canvas.height - canvas.nodeHeight), notes: String(item.notes ?? '').slice(0, 900) });
  }
  for (const pair of Array.isArray(saved.edges) ? saved.edges : []) {
    if (!pair || pair.from === pair.to || !state.nodes.some(({ id }) => id === pair.from) || !state.nodes.some(({ id }) => id === pair.to)) continue;
    if (!state.edges.some((edge) => edge.from === pair.from && edge.to === pair.to)) state.edges.push({ from: pair.from, to: pair.to, status: pair.status === 'confirmed' ? 'confirmed' : 'unverified' });
  }
  state.includeScenario = Boolean(saved.includeScenario);
  state.scenario = state.includeScenario && saved.scenario ? normalizeScenario(saved.scenario) : null;
  return state;
}

function dependencies(state) {
  return state.nodes.flatMap((node) => moduleById[node.id].dependencies.map((from) => {
    const present = state.nodes.some(({ id }) => id === from);
    const confirmed = state.edges.some((edge) => edge.from === from && edge.to === node.id);
    return { from, to: node.id, present, confirmed };
  }));
}

function openQuestions(state) {
  return [
    ...(!state.context.objectives.trim() ? ['What operational objective should this system support?'] : []),
    ...(!state.context.systems.trim() ? ['Which existing systems and data sources should be reviewed?'] : []),
    ...dependencies(state).filter(({ confirmed }) => !confirmed).map(({ from, to, present }) => moduleById[to].title + ' · ' + (present ? 'Confirm the connection from ' : 'Assess whether the blueprint needs ') + moduleById[from].title + '.'),
    ...state.edges.filter(({ status }) => status === 'unverified').map(({ from, to }) => 'Verify ' + moduleById[from].title + ' → ' + moduleById[to].title + '.'),
  ];
}

function exported(state) {
  return { ...state, kind: 'sixolab-blueprint', questions: openQuestions(state), assumptions: ['Module scope, delivery ownership, integration access, and feasibility require a scoping review.'] };
}

export function mountBuilder(root) {
  let state = validateState(read('blueprint', null));
  const previous = [], later = [];
  let current = state.nodes[0]?.id ?? '';
  let view = { x: 0, y: 0, scale: 1, auto: true };
  let drag = null, moved = false;
  const query = new URLSearchParams(location.search);
  const incoming = query.get('add');
  const quick = [
    ['business', 'Business type', 'text'], ['team', 'Team size', 'text'], ['objectives', 'Business priorities', 'textarea'], ['systems', 'Existing systems', 'textarea'],
    ['kpi', 'KPI goal', 'text'], ['target', 'Target or baseline', 'text'], ['notes', 'Blueprint notes', 'textarea'],
  ];
  root.innerHTML = `<header class="studio-head"><div><h1>Business Builder<span class="accent">.</span></h1><p>Map how your tools work together, then export a brief for your team.</p></div>${button('How to build', 'tour')}</header>
    <details class="panel builder-context"><summary>Project goals &amp; saved scenario · Optional</summary><div class="field-grid">
    ${field('Business stage', `<select name="stage" data-context>${defaultStages.map((stage) => option(stage, stage, state.context.stage)).join('')}</select>`)}
    ${quick.map(([name, title, type]) => field(title, type === 'textarea' ? `<textarea name="${name}" maxlength="900" data-context>${escape(state.context[name])}</textarea>` : `<input name="${name}" maxlength="150" value="${escape(state.context[name])}" data-context>`)).join('')}
    </div><div class="tool-links"><label class="choice"><input type="checkbox" data-scenario ${state.includeScenario ? 'checked' : ''}> Attach saved scenario</label><a class="text-link" href="${sitePath('/connect/#lab')}">Open Transformation Lab</a></div><p class="hint" data-scenario-note></p></details>
    <div class="builder-layout">
      <aside class="panel builder-catalog"><h3>01 · Add modules</h3>${field('Search modules', '<input type="search" data-module-search placeholder="Search modules">')}<p class="hint">Choose a tool below or drag it onto the map. A check means it’s already on the map.</p><div class="builder-catalog-list"></div></aside>
      <div class="panel builder-center"><h3>02 · Arrange your map</h3><p class="hint">Drag modules to move them. Select one to edit inputs. Dashed lines need review.</p><div class="canvas-tools" aria-label="Canvas controls">
        ${button('Zoom in', 'zoom-in')}${button('Zoom out', 'zoom-out')}${button('Fit to view', 'fit')}${button('Undo', 'undo')}${button('Redo', 'redo')}${button('Reset', 'reset')}
        </div>
        <div class="graph-window"><div class="graph-world"><svg class="graph-edges" viewBox="0 0 1100 850" aria-hidden="true"></svg><div class="graph-nodes"></div></div><div class="graph-empty">Choose your first module from step 01.</div></div>
        <div class="graph-roster" aria-label="Selected modules"></div><button type="button" class="button button--secondary mobile-inspect" data-action="inspect" hidden>03 · Edit inputs &amp; notes</button><div class="status" role="status"></div>
      </div>
      <aside class="panel builder-inspector" aria-label="Module inspector"></aside>
    </div>
    <dialog class="inspector-dialog" aria-labelledby="inspector-dialog-title"><div class="inspector-dialog-head"><h2 id="inspector-dialog-title">Module inspector</h2><button type="button" class="button button--quiet button--small" data-action="close-inspector">Close</button></div><div class="inspector-dialog-body"></div><p class="status inspector-message" role="status"></p></dialog>
    <section class="panel builder-output" aria-labelledby="blueprint-summary"></section>`;

  const graph = $('.graph-window', root);
  const world = $('.graph-world', root);
  const edgeLayer = $('.graph-edges', root);
  const nodeLayer = $('.graph-nodes', root);
  const inspector = $('.builder-inspector', root);
  const inspectorHome = inspector.parentElement;
  const inspectButton = $('[data-action="inspect"]', root);
  const dialog = $('.inspector-dialog', root);
  const compact = matchMedia('(max-width:767px)');
  dialog.addEventListener('close', () => {
    inspectorHome.append(inspector);
    if (compact.matches && !inspectButton.hidden) inspectButton.focus({ preventScroll: true });
  });
  compact.addEventListener('change', () => { if (!compact.matches && dialog.open) dialog.close(); });
  const message = $('.status', root);
  const contextEls = all('[data-context]', root);
  const catalog = $('.builder-catalog-list', root);
  const search = $('[data-module-search]', root);

  function persist() { return save('blueprint', exported(state)); }

  function commit(before = structuredClone(state)) {
    previous.push(before);
    if (previous.length > 60) previous.shift();
    later.length = 0;
  }

  function say(copy) {
    message.textContent = copy;
    if (dialog.open) $('.inspector-message', dialog).textContent = copy;
  }

  function updateTransform() { graph.style.touchAction = view.auto ? "pan-y" : "none"; world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.scale})`; }

  function fit() {
    const pts = state.nodes;
    if (!pts.length) { view = { x: 0, y: 0, scale: 1, auto: true }; updateTransform(); return; }
    const minX = Math.min(...pts.map((node) => node.x)), minY = Math.min(...pts.map((node) => node.y));
    const width = Math.max(...pts.map((node) => node.x)) - minX + canvas.nodeWidth;
    const height = Math.max(...pts.map((node) => node.y)) - minY + canvas.nodeHeight;
    const scale = Math.max(.24, Math.min(1, (graph.clientWidth - 32) / width, (graph.clientHeight - 32) / height));
    view = { x: (graph.clientWidth - width * scale) / 2 - minX * scale, y: (graph.clientHeight - height * scale) / 2 - minY * scale, scale, auto: true };
    updateTransform();
  }

  function zoom(multiplier) {
    const scale = Math.max(.24, Math.min(2.5, view.scale * multiplier));
    view.x = graph.clientWidth / 2 - (graph.clientWidth / 2 - view.x) * scale / view.scale;
    view.y = graph.clientHeight / 2 - (graph.clientHeight / 2 - view.y) * scale / view.scale;
    view.scale = scale;
    view.auto = false;
    updateTransform();
  }

  function suggested() { return dependencies(state).filter(({ present, confirmed }) => present && !confirmed); }

  function renderEdges() {
    const paths = [...suggested().map((entry) => ({ ...entry, className: 'suggested' })), ...state.edges.map((entry) => ({ ...entry, className: entry.status === 'confirmed' ? 'confirmed' : 'suggested' }))];
    edgeLayer.innerHTML = '<defs><marker id="graph-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 7 4 1 7" stroke="#ff915e"/></marker></defs>' + paths.map(({ from, to, className }) => {
      const a = state.nodes.find((node) => node.id === from), b = state.nodes.find((node) => node.id === to);
      const x = a.x + (a.x < b.x ? canvas.nodeWidth : 0), y = a.y + canvas.nodeHeight / 2;
      const target = b.x + (a.x < b.x ? 0 : canvas.nodeWidth), endY = b.y + canvas.nodeHeight / 2;
      const bend = Math.max(25, Math.abs(target - x) * .45) * (a.x < b.x ? 1 : -1);
      return `<path class="${className}" d="M${x} ${y}C${x+bend} ${y} ${target-bend} ${endY} ${target} ${endY}" marker-end="url(#graph-arrow)"/>`;
    }).join('');
  }

  function renderGraph() {
    nodeLayer.innerHTML = state.nodes.map(({ id, x, y }) => `<button type="button" class="graph-node" data-node="${id}" aria-pressed="${current === id}" style="left:${x}px;top:${y}px"><i></i>${moduleById[id].title}</button>`).join('');
    $('.graph-empty', root).hidden = state.nodes.length > 0;
    $('.graph-roster', root).innerHTML = state.nodes.map(({ id }) => `<button type="button" class="pill" data-roster="${id}" aria-pressed="${current === id}">${moduleById[id].title}</button>`).join('');
    renderEdges();
    if (view.auto) fit();
    else updateTransform();
  }

  function renderCatalog() {
    const term = search.value.trim().toLowerCase();
    const matches = moduleList.filter(({ title, category }) => [title, category].some((text) => text.toLowerCase().includes(term)));
    catalog.innerHTML = matches.length ? matches.map(({ id, title }) => {
      const added = state.nodes.some((node) => node.id === id);
      return `<button type="button" class="builder-item" data-add="${id}" draggable="${!added}">${title}<span aria-hidden="true">${added ? '✓' : '+'}</span></button>`;
    }).join('') : '<p>No matching modules.</p>';
  }

  function renderInspector() {
    const node = state.nodes.find(({ id }) => id === current);
    inspectButton.hidden = !node;
    if (!node && dialog.open) dialog.close();
    if (!node) { inspector.innerHTML = '<h3>03 · Connect inputs</h3><p>Select a module to inspect its inputs and connections.</p>'; return; }
    const entry = moduleById[node.id];
    const deps = dependencies(state).filter(({ to }) => to === node.id);
    const stateLabel = deps.some(({ present }) => !present) ? 'Missing input' : node.notes ? 'Configured' : 'Selected';
    const edgeOptions = state.nodes.filter(({ id }) => id !== node.id && !state.edges.some(({ from, to }) => from === id && to === current));
    const links = state.edges.filter(({ to }) => to === current);
    inspector.innerHTML = `<h3>03 · Connect inputs</h3><span class="node-type">${stateLabel} · ${entry.category}</span><h3>${entry.title}</h3>
      <details><summary>What this module does</summary><dl><div><dt>Problem</dt><dd>${entry.problem}</dd></div><div><dt>Possible scope</dt><dd>${entry.examples}</dd></div><div><dt>Inputs</dt><dd>${entry.inputs}</dd></div><div><dt>Integrations to verify</dt><dd>${entry.integrations}</dd></div><div><dt>KPI</dt><dd>${entry.kpi}</dd></div></dl></details>
      ${deps.filter(({ confirmed }) => !confirmed).map(({ from, present }) => `<div class="tool-note">${moduleById[from].title} → ${entry.title}<br>${present ? 'Suggested connection' : 'Input to evaluate'} ${!present ? button('Add dependency', 'dep-' + from) : button('Confirm', 'confirm-' + from)}</div>`).join('')}
      ${edgeOptions.length ? field('Connect an input', `<select data-edge-from>${option('', 'Choose a source')}${edgeOptions.map(({ id }) => option(id, moduleById[id].title)).join('')}</select>`) + button('Add connection', 'edge') : ''}
      ${links.map(({ from, status }) => `<div class="tool-note">${moduleById[from].title} → ${entry.title}<br>${status === 'confirmed' ? 'Confirmed' : 'Unverified connection'} ${button('Remove connection', 'unlink-' + from)}</div>`).join('')}
      ${field('Module notes', `<textarea data-node-notes maxlength="900">${escape(node.notes)}</textarea>`)}
      <div class="tool-links">${link('View Capability', '/capabilities/' + node.id + '/')}${button('Remove module', 'remove')}</div>`;
  }

  function renderOutput() {
    const summary = $('.builder-output', root);
    const questions = openQuestions(state);
    const scenario = state.includeScenario && state.scenario ? calculateScenario(state.scenario) : null;
    summary.innerHTML = `<h2 id="blueprint-summary">04 · Review your blueprint</h2><p>Business stage · ${escape(state.context.stage)}</p>
      <p>${state.nodes.length} selected ${state.nodes.length === 1 ? 'module' : 'modules'} · ${state.edges.length} ${state.edges.length === 1 ? 'connection' : 'connections'}.</p>
      ${Object.entries(state.context).filter(([key, value]) => value.trim() && key !== 'stage').map(([key, value]) => `<p><strong>${({ business: 'Business', team: 'Team size', objectives: 'Priorities', systems: 'Existing systems', kpi: 'KPI goal', target: 'KPI target', notes: 'Notes' })[key]}</strong> ${escape(value)}</p>`).join('')}
      ${state.nodes.length ? '<h3>Modules</h3><ul>' + state.nodes.map(({ id, notes }) => '<li>' + moduleById[id].title + (notes ? ' · ' + escape(notes) : '') + '</li>').join('') + '</ul>' : ''}
      ${state.edges.length ? '<h3>Connections</h3><ul>' + state.edges.map(({ from, to, status }) => '<li>' + moduleById[from].title + ' → ' + moduleById[to].title + ' · ' + status + '</li>').join('') + '</ul>' : ''}
      ${scenario ? `<p>Attached illustrative scenario · ${number(scenario.recovered)} monthly hours recovered over a ${scenario.months}-month horizon.</p>` : ''}
      ${questions.length ? '<h3>Open questions</h3><ul>' + questions.map((question) => '<li>' + escape(question) + '</li>').join('') + '</ul>' : ''}
      <p class="fine-print">Scope, integrations, and feasibility are reviewed with a person before quotation.</p>
      <div class="tool-links">${button('Export Blueprint', 'export')}${button('Print Summary', 'print')}${link('Request a Scope Discussion', '/connect/?attach=blueprint', 'primary')}</div>`;
  }

  function render() {
    for (const control of all('[data-action^="zoom"],[data-action="fit"]', root)) control.disabled = !state.nodes.length;
    $('[data-scenario]', root).disabled = !state.includeScenario && !read('scenario', null);
    if (!state.nodes.some(({ id }) => id === current)) current = state.nodes[0]?.id ?? '';
    renderCatalog();
    renderGraph();
    renderInspector();
    renderOutput();
    for (const control of contextEls) if (document.activeElement !== control) control.value = state.context[control.name];
    $('[data-scenario]', root).checked = state.includeScenario;
    $('[data-scenario-note]', root).textContent = state.includeScenario && state.scenario ? 'Simulator assumptions attached to this blueprint.' : 'Save a scenario in the Transformation Lab to attach it here.';
    $('[data-action="undo"]', root).disabled = !previous.length;
    $('[data-action="redo"]', root).disabled = !later.length;
  }

  function sync() { if (!persist()) say('Local storage is unavailable. Export a copy to keep your work.'); }

  function add(id, point = null, keepSelection = false) {
    if (!known(id)) return;
    if (!keepSelection) current = id;
    if (!point) view.auto = true;
    if (!state.nodes.some((node) => node.id === id)) {
      commit();
      const cells = Array.from({ length: 27 }, (_, i) => [28 + i % 3 * 175, 38 + Math.floor(i / 3) * 83]);
      const [x, y] = cells.find(([a, b]) => !state.nodes.some((node) => Math.abs(node.x - a) < canvas.nodeWidth && Math.abs(node.y - b) < canvas.nodeHeight)) ?? [28, 38];
      if (point) {
        point.x = bound(point.x, canvas.width - canvas.nodeWidth);
        point.y = bound(point.y, canvas.height - canvas.nodeHeight);
        if (state.nodes.some(node => Math.abs(node.x - point.x) < canvas.nodeWidth && Math.abs(node.y - point.y) < canvas.nodeHeight)) point = null;
      }
      state.nodes.push({ id, x: bound(point?.x ?? x, canvas.width - canvas.nodeWidth), y: bound(point?.y ?? y, canvas.height - canvas.nodeHeight), notes: '' });
      view.auto = !point;
      say(moduleById[id].title + ' added.');
      sync();
    }
    render();
  }

  function connect(from) {
    if (!known(from) || !known(current) || !state.nodes.some((node) => node.id === from)) { say('Choose a source module to connect.'); return; }
    if (from === current || moduleById[from].dependencies.includes(current) || state.edges.some((edge) => edge.from === current && edge.to === from)) {
      say('This direction conflicts with an existing connection or prerequisite. Review which module provides the input.');
      return;
    }
    if (state.edges.some((edge) => edge.from === from && edge.to === current)) return;
    commit();
    const status = moduleById[current].dependencies.includes(from) ? 'confirmed' : 'unverified';
    state.edges.push({ from, to: current, status });
    say(status === 'confirmed' ? 'Suggested connection confirmed.' : 'Unverified connection added.');
    sync();
    render();
  }

  search.addEventListener('input', renderCatalog);
  root.addEventListener('click', (event) => {
    const clickedModule = event.target.closest('[data-add]');
    const clickedNode = event.target.closest('[data-node], [data-roster]');
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (clickedModule) {
      add(clickedModule.dataset.add);
      $(`[data-add="${clickedModule.dataset.add}"]`, root)?.focus({ preventScroll: true });
      if (compact.matches) graph.scrollIntoView({ block: "center" });
    }
    if (clickedNode && !moved) {
      if (clickedNode.dataset.roster) view.auto = true;
      current = clickedNode.dataset.node || clickedNode.dataset.roster;
      renderGraph();
      renderInspector();
      const selector = clickedNode.dataset.node ? 'data-node' : 'data-roster';
      $(`[${selector}="${current}"]`, root)?.focus({ preventScroll: true });
    }
    if (action === 'tour') startTour();
    if (action === 'inspect' && compact.matches) {
      $('.inspector-dialog-body', dialog).append(inspector);
      $('.inspector-message', dialog).textContent = '';
      dialog.showModal();
    }
    if (action === 'close-inspector') dialog.close();
    if (action === 'zoom-in' || action === 'zoom-out') zoom(action === 'zoom-in' ? 1.25 : .8);
    if (action === 'fit') fit();
    if (action === 'export') download('sixolab-blueprint.json', exported(state));
    if (action === 'print') print();
    if (action === 'edge') connect($('[data-edge-from]', root).value);
    if (action?.startsWith('dep-')) add(action.slice(4), null, true);
    if (action?.startsWith('confirm-')) connect(action.slice(8));
    if (action?.startsWith('unlink-')) {
      const id = action.slice(7);
      commit();
      state.edges = state.edges.filter(({ from, to }) => from !== id || to !== current);
      say('Connection removed.');
      sync(); render();
    }
    if (action === 'remove') {
      commit();
      state.nodes = state.nodes.filter(({ id }) => id !== current);
      state.edges = state.edges.filter(({ from, to }) => from !== current && to !== current);
      say('Module removed.');
      sync(); render();
    }
    if (action === 'reset' && confirm('Reset all modules, connections, and business context? You can undo this action.')) {
      commit(); state = blank(); current = '';
      say('Blueprint reset.'); sync(); render();
    }
    if (action === 'undo' && previous.length) {
      later.push(structuredClone(state)); state = previous.pop(); view.auto = true;
      say('Change undone.'); sync(); render();
    }
    if (action === 'redo' && later.length) {
      previous.push(structuredClone(state)); state = later.pop(); view.auto = true;
      say('Change restored.'); sync(); render();
    }
  });

  root.addEventListener('change', (event) => {
    const input = event.target;
    if (input.hasAttribute('data-context') && state.context[input.name] !== input.value) {
      commit();
      state.context[input.name] = input.value;
    } else if (input.hasAttribute('data-node-notes')) {
      const node = state.nodes.find(({ id }) => id === current);
      if (!node || node.notes === input.value) return;
      commit();
      node.notes = input.value;
    } else if (input.hasAttribute('data-scenario')) {
      const scenario = read('scenario', null);
      if (input.checked && !scenario) { input.checked = false; return; }
      commit();
      state.includeScenario = input.checked;
      state.scenario = input.checked ? normalizeScenario(scenario) : null;
    } else return;
    sync();
    renderOutput();
    $('[data-action="undo"]', root).disabled = !previous.length;
    $('[data-action="redo"]', root).disabled = !later.length;
    $('[data-scenario-note]', root).textContent = state.includeScenario ? 'Simulator assumptions attached to this blueprint.' : 'Save a scenario in the Transformation Lab to attach it here.';
  });

  catalog.addEventListener('dragstart', (event) => {
    const id = event.target.closest('[data-add]')?.dataset.add;
    if (id) event.dataTransfer.setData('text/plain', id);
  });
  graph.addEventListener('dragover', (event) => event.preventDefault());
  graph.addEventListener('drop', (event) => {
    event.preventDefault();
    const rect = graph.getBoundingClientRect();
    add(event.dataTransfer.getData('text/plain'), {
      x: (event.clientX - rect.left - view.x) / view.scale - canvas.nodeWidth / 2,
      y: (event.clientY - rect.top - view.y) / view.scale - canvas.nodeHeight / 2,
    });
  });
  graph.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const target = event.target.closest('[data-node]');
    if (!target && event.pointerType === 'touch' && view.auto) return;
    const node = target ? state.nodes.find(({ id }) => id === target.dataset.node) : null;
    drag = { id: event.pointerId, target, node, firstX: event.clientX, firstY: event.clientY, x: node?.x ?? view.x, y: node?.y ?? view.y, before: null };
    moved = false;
  });
  graph.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.firstX, dy = event.clientY - drag.firstY;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    if (!moved) {
      moved = true;
      graph.setPointerCapture(event.pointerId);
      graph.classList.add('is-panning');
      if (drag.node) drag.before = structuredClone(state);
    }
    view.auto = false;
    if (drag.node) {
      drag.node.x = bound(drag.x + dx / view.scale, canvas.width - canvas.nodeWidth);
      drag.node.y = bound(drag.y + dy / view.scale, canvas.height - canvas.nodeHeight);
      drag.target.style.left = drag.node.x + 'px';
      drag.target.style.top = drag.node.y + 'px';
      renderEdges();
    } else {
      view.x = drag.x + dx; view.y = drag.y + dy; updateTransform();
    }
  });
  function finishDrag() {
    if (!drag) return;
    if (drag.before && state.nodes.some(other => other !== drag.node && Math.abs(other.x - drag.node.x) < canvas.nodeWidth && Math.abs(other.y - drag.node.y) < canvas.nodeHeight)) {
      Object.assign(drag.node, { x: drag.x, y: drag.y });
      drag.before = null;
      say('Modules need separate spaces. Try a clear spot.');
      renderGraph();
    }
    if (drag.before) { commit(drag.before); sync(); $('[data-action="undo"]', root).disabled = false; $('[data-action="redo"]', root).disabled = true; }
    drag = null;
    graph.classList.remove('is-panning');
    setTimeout(() => { moved = false; }, 0);
  }
  graph.addEventListener('pointerup', finishDrag);
  graph.addEventListener('pointercancel', finishDrag);
  graph.addEventListener('pointerleave', () => { if (!moved) finishDrag(); });
  new ResizeObserver(() => { if (view.auto) fit(); }).observe(graph);

  const steps = [
    ['Project goals', 'Set the context', 'Open Project goals to add priorities, a target and existing tools. You can attach a scenario saved in the Transformation Lab. These details appear in your brief.'],
    ['＋ Module   →   ✓ Added', 'Choose a module', 'Search by tool or category. Tap a result or drag it onto the map. Choose a second module to see how they can work together.'],
    ['Zoom in   ·   Fit to view', 'Arrange your map', 'Drag modules to move them. Zoom in and drag the background to pan. Fit to view brings everything back. Undo and Redo also cover moves and resets.'],
    ['Input   ⇢   Module   →   Confirm', 'Connect your tools', 'Select the module that receives the input. On a phone, tap Edit inputs & notes. Add any missing dependency, then confirm the dashed suggestion to make it solid. Custom connections stay dashed for review.'],
    ['Notes   →   Summary   →   Export', 'Review and share', 'Add module notes and review open questions in step 04. Changes save on this device when storage is available. Export a JSON copy, print your summary or bring it to a scope discussion.']
  ];
  const guide = document.createElement('dialog');
  guide.className = 'tour panel';
  guide.setAttribute('aria-labelledby', 'tour-title');
  root.append(guide);
  let step;
  function showStep() {
    const [example, title, copy] = steps[step];
    guide.dataset.step = step;
    guide.innerHTML = `<small>BUILDER GUIDE / 0${step+1} OF 0${steps.length}</small>
      <div class="example"><span>${example}</span></div><h2 id="tour-title" tabindex="-1">${title}</h2><p>${copy}</p>
      <nav>${button('Skip', 'skip')}${step ? button('Back', 'back') : ''}${button(step === steps.length-1 ? 'Start building' : 'Next', 'next')}</nav>`;
    if (!guide.open) guide.showModal();
    $('h2', guide).focus();
    guide.scrollTop = 0;
  }
  function startTour() { step = 0; showStep(); }
  guide.onclick = event => {
    const action = event.target.closest('button')?.dataset.action;
    if (!action) return;
    if (action === 'skip' || (action === 'next' && step === steps.length-1)) return guide.close();
    step += action === 'back' ? -1 : 1;
    showStep();
  };
  guide.onclose = () => save('builder-guide-v1', true);
  render();
  if (!read('builder-guide-v1', false)) startTour();
  if (known(incoming)) {
    add(incoming);
    if (location.protocol === 'file:') return;
    const currentUrl = new URL(location.href);
    currentUrl.searchParams.delete('add');
    history.replaceState(history.state, '', currentUrl);
  }
}
