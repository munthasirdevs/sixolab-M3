import { $, all, button, field, link, copyText, money, number, read, save, sitePath } from './ui.mjs';
import { calculateScenario, normalizeScenario, scenarioDefault, scenarioFields, SCENARIO_VERSION } from './model.mjs';

const kpis = {
  efficiency: { title: 'Efficiency', inputs: ['Staff-hours', 'Completed tasks'], unit: 'hours per task', formula: 'Total staff-hours ÷ completed tasks', base: [120, 100], scenario: [81, 100], calc: (a, b) => b ? a / b : null },
  conversion: { title: 'Conversion', inputs: ['New customers', 'Qualified leads'], unit: '%', formula: 'New customers ÷ qualified leads × 100', base: [12, 150], scenario: [16, 150], calc: (a, b) => b && a <= b ? a / b * 100 : null },
  accuracy: { title: 'Error rate', inputs: ['Incorrect transactions', 'All transactions'], unit: '%', formula: 'Incorrect transactions ÷ all transactions × 100', base: [14, 250], scenario: [9, 250], calc: (a, b) => b && a <= b ? a / b * 100 : null },
  speed: { title: 'Cycle time', inputs: ['Start hour', 'Completion hour'], unit: 'hours', formula: 'Completion time − start time, expressed in hours', base: [0, 36], scenario: [0, 24], calc: (a, b) => b >= a ? b - a : null },
};

function readShared() {
  const param = new URLSearchParams(location.search).get('scenario');
  if (!param) return null;
  try { return JSON.parse(param); } catch { return null; }
}

function plot(result) {
  const { months, period } = result;
  const scale = Math.max(period, 1);
  const y = (v) => 154 - 122 * v / scale;
  const x = (m) => 91 + 477 * m / months;
  const yTicks = [0, .5, 1];
  const tickValue = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
  const xTicks = [...new Set([0, Math.floor(months / 2), months])];
  const d = `M${x(0)} ${y(0)}L${x(months)} ${y(period)}`;
  return `<svg viewBox="0 0 602 190" role="img" aria-label="Cumulative recovered capacity value over ${months} months. Baseline: BDT 0. Scenario: ${money(period)}.">
    ${yTicks.map((tick) => `<line x1="91" y1="${y(tick * scale)}" x2="568" y2="${y(tick * scale)}"/><text x="2" y="${y(tick * scale) + 4}">${tickValue.format(tick * period)}</text>`).join('')}
    ${xTicks.map((tick) => `<text x="${x(tick)}" y="180" text-anchor="middle">${tick} mo</text>`).join('')}
    <text x="2" y="13">BDT</text>
    <path class="scenario-fill" d="${d}V154Z"/>
    <path class="baseline-line" d="M91 154H568"/>
    <path class="scenario-line" d="${d}"/><circle cx="568" cy="${y(period)}" r="4.5" fill="currentColor"/>
  </svg><div class="chart-legend"><span><i></i>Scenario capacity value</span><span><i class="baseline"></i>Baseline, no recovered value</span></div>`;
}

function mountKpis(root) {
  let current = 'efficiency';
  const measurements = Object.fromEntries(Object.entries(kpis).map(([key, value]) => [key, { base: [...value.base], scenario: [...value.scenario] }]));
  const detail = $('[data-kpi-detail]', root);
  function renderValues() {
    const selected = kpis[current];
    const vals = measurements[current];
    const measures = ['base', 'scenario'].map((key) => vals[key].every((v) => v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0) ? selected.calc(...vals[key].map(Number)) : null);
    const max = Math.max(...measures, 1e-9);
    $('[data-kpi-compare]', root).innerHTML = measures.map((value, i) => `<div class="kpi-compare"><p>${i ? 'Scenario' : 'Baseline'} <strong>${value === null ? '—' : number(value, 2) + ' ' + selected.unit}</strong></p><div class="kpi-bar" aria-hidden="true"><i class="${i ? '' : 'baseline'}" style="width:${value === null ? 0 : value / max * 100}%"></i></div></div>`).join('') + (measures.includes(null) ? '<p class="hint">Check the entries. Ratios need a positive denominator, and counts or times must follow the formula.</p>' : '');
  }
  function render() {
    const selected = kpis[current];
    all('[data-kpi]', root).forEach((control) => control.setAttribute('aria-pressed', String(control.dataset.kpi === current)));
    detail.innerHTML = `<p>${selected.formula}. Enter your own baseline and scenario to compare.</p><div class="field-grid">
      ${['base', 'scenario'].flatMap((key) => selected.inputs.map((title, i) => field((key === 'base' ? 'Baseline' : 'Scenario') + ' · ' + title, `<input type="number" min="0" step="any" data-measure="${key}" data-index="${i}" value="${measurements[current][key][i]}">`))).join('')}
    </div><div class="field-grid" data-kpi-compare aria-live="polite"></div>`;
    renderValues();
  }
  root.addEventListener('click', (event) => {
    const key = event.target.closest('[data-kpi]')?.dataset.kpi;
    if (key) { current = key; render(); }
  });
  detail.addEventListener('input', (event) => {
    const { measure, index } = event.target.dataset;
    if (!measure) return;
    measurements[current][measure][index] = event.target.value;
    renderValues();
  });
  render();
}

export function mountLab(root) {
  const initial = normalizeScenario(readShared() ?? read('scenario', scenarioDefault));
  root.innerHTML = `<div class="lab-layout">
    <details class="panel lab-inputs" open><summary>Scenario assumptions</summary>
      <form class="tool-form">
        ${scenarioFields.map(({ key, label, max, min = 0 }) => field(label, `<input type="number" name="${key}" min="${min}" max="${max}" step="${key === 'months' ? '1' : 'any'}" value="${initial[key]}" required>`)).join('')}
        <div class="tool-links">${button('Reset example', 'reset')}${button('Copy scenario link', 'share')}</div>
        <p class="status" role="status"></p>
      </form>
    </details>
    <div class="panel lab-results">
      <div><div class="panel-head"><h3>Scenario results</h3><span class="node-type">Illustrative model</span></div><dl class="kpi-values" aria-live="polite"></dl></div>
      <div class="recovery-map" aria-label="How hours are recovered"></div>
      <div class="chart"></div>
      <p class="fine-print result-summary"></p>
      <p class="fine-print">Capacity value represents time made available for other work. Estimates exclude recurring costs, implementation delay, taxes, and operational constraints.</p>
      <div class="tool-links" data-scenario-discussion>${link('Discuss This Scenario', '/connect/?attach=scenario#inquiry')}</div>
    </div>
  </div>
  <div class="panel kpi-details"><h3>KPI explorer</h3><div class="pills" role="group" aria-label="KPI">
    ${Object.entries(kpis).map(([key, entry]) => `<button type="button" class="pill" data-kpi="${key}" aria-pressed="false">${entry.title}</button>`).join('')}
    </div><div class="kpi-details" data-kpi-detail></div></div>`;

  const form = $('form', root);
  const results = $('.kpi-values', root);
  const status = $('.status', root);
  let assumptions = initial;
  function publishScenario(attach = false) {
    save('scenario', assumptions);
    const inquiry = $('#inquiry-app');
    return inquiry?.dispatchEvent(new CustomEvent('sixolab:scenario', { cancelable: attach, detail: { scenario: assumptions, attach } })) === false;
  }
  function update() {
    if (!form.checkValidity()) {
      status.textContent = 'Enter a value within the allowed range for each assumption.';
      return;
    }
    status.textContent = '';
    assumptions = normalizeScenario(Object.fromEntries(new FormData(form)));
    publishScenario();
    const result = calculateScenario(assumptions);
    results.innerHTML = [
      ['Hours recovered per month', number(result.recovered) + ' h'],
      ['Monthly capacity value', money(result.capacity)],
      ['Value over ' + result.months + ' months', money(result.period)],
      ['Illustrative payback', result.payback === null ? '—' : number(result.payback) + ' mo'],
    ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
    $('.chart', root).innerHTML = plot(result);
    $('.recovery-map', root).innerHTML = [['Manual work', result.hours], ['Suitable for automation', result.hours * result.share / 100], ['Recovered capacity', result.recovered]].map(([title, hours]) => '<div><strong>' + number(hours) + ' h</strong><span>' + title + '</span></div>').join('');
    $('.result-summary', root).textContent = `At ${result.share}% suitability and ${result.effectiveness}% effectiveness, ${number(result.recovered)} of ${number(result.hours)} monthly staff-hours could be recovered. At ${money(result.value)} per hour, that equals ${money(result.capacity)} in monthly capacity value.`;
  }
  $('[data-scenario-discussion] a', root).addEventListener('click', (event) => {
    if (!form.reportValidity()) { event.preventDefault(); return; }
    const inPlace = !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
    if (publishScenario(inPlace)) event.preventDefault();
  });
  form.addEventListener('input', update);
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('click', async (event) => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'reset') {
      for (const [key, value] of Object.entries(scenarioDefault)) form.elements.namedItem(key).value = value;
      update();
      status.textContent = 'Example restored.';
    }
    if (action === 'share' && form.reportValidity()) {
      const url = new URL(sitePath('/connect/#lab'), location.href);
      url.searchParams.set('scenario', JSON.stringify({ version: SCENARIO_VERSION, ...assumptions }));
      if (await copyText(url.href)) status.textContent = 'Scenario link copied.';
      else status.textContent = url.href;
    }
  });
  update();
  mountKpis(root);
}
