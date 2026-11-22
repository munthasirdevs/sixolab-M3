import { $, all, escape, field, link, option } from './ui.mjs';
import { moduleList, relationships } from './catalog.mjs';

export function mountCatalog(root) {
  root.innerHTML = `<div class="catalog-toolbar">
    ${field('Search capabilities', '<input type="search" name="query" placeholder="Try automation or analytics">')}
    ${field('Filter by category', `<select name="category">${option('', 'All categories')}${moduleList.map((item) => option(item.category, item.category)).join('')}</select>`)}
  </div><p class="hint" role="status"></p><div class="catalog-grid"></div>`;
  const query = $('[name="query"]', root);
  const category = $('[name="category"]', root);
  function render() {
    const term = query.value.trim().toLowerCase();
    const matches = moduleList.filter((item) => (!category.value || category.value === item.category) && [item.title, item.problem, item.category, item.examples].some((text) => text.toLowerCase().includes(term)));
    $('.hint', root).textContent = matches.length + (matches.length === 1 ? ' capability' : ' capabilities');
    $('.catalog-grid', root).innerHTML = matches.map((item) => `<article class="panel catalog-card"><small>${escape(item.category)}</small><h2>${escape(item.title)}</h2><p>${escape(item.outcome)}</p><div class="tool-links">${link('View Capability', '/capabilities/' + item.id + '/')}</div></article>`).join('');
  }
  query.addEventListener('input', render);
  category.addEventListener('change', render);
  render();
}

export function mountEcosystem(root) {
  const types = [...new Set(relationships.map((node) => node.type))];
  let filter = '', selected = 0;
  root.innerHTML = `<div class="pills" role="group" aria-label="Relationship type"><button type="button" class="pill" data-filter="" aria-pressed="true">All relationships</button>${types.map((type) => `<button type="button" class="pill" data-filter="${escape(type)}" aria-pressed="false">${escape(type)}</button>`).join('')}</div>
    <div class="ecosystem-layout"><div class="panel"><div class="verse-root">SIXOLAB</div><div class="verse-nodes"></div></div><div class="panel verse-detail" aria-live="polite"></div></div>`;
  const nodes = $('.verse-nodes', root);
  const detail = $('.verse-detail', root);
  function render() {
    const active = relationships[selected];
    all('[data-filter]', root).forEach((control) => control.setAttribute('aria-pressed', String(control.dataset.filter === filter)));
    nodes.innerHTML = relationships.map(({ name, type }, i) => !filter || type === filter ? `<button type="button" class="pill" data-node="${i}" aria-pressed="${i === selected}"><strong>${name}</strong><span>${type}</span></button>` : '').join('');
    detail.innerHTML = `<span class="node-type">${active.type}</span><h2>${active.name}</h2><p>${active.copy}</p>${active.href ? '<div class="tool-links">' + link('View Case Study', active.href) + '</div>' : ''}`;
  }
  root.addEventListener('click', (event) => {
    const filterButton = event.target.closest('[data-filter]');
    const nodeButton = event.target.closest('[data-node]');
    if (filterButton) {
      filter = filterButton.dataset.filter;
      selected = filter ? relationships.findIndex((node) => node.type === filter) : 0;
      render();
    }
    if (nodeButton) {
      selected = Number(nodeButton.dataset.node);
      render();
      $(`[data-node="${selected}"]`, root)?.focus({ preventScroll: true });
    }
  });
  render();
}
