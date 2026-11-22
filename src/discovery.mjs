import { $, all, choices, download, escape, field, link, number, option, read, save } from './ui.mjs';
import { assessWorkflow, frequencies, impacts, priorities, timelines, tools, workTypes, workflowDefaults } from './model.mjs';

const steps = ['Workflow', 'Process', 'Impact', 'Tools', 'Priorities', 'Assessment'];
const frequencyLabels = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', irregular: 'Irregular' };

export function mountDiscovery(root) {
  const data = { ...workflowDefaults, ...read('workflow-draft', {}) };
  const savedStep = read('workflow-step', 0);
  let step = Number.isInteger(savedStep) && savedStep >= 0 && savedStep < steps.length ? savedStep : 0;
  let finished = step === steps.length - 1;

  const select = (name, label, options) => field(label, `<select name="${name}">${options.map(([value, title]) => option(value, title, data[name])).join('')}</select>`);
  const textarea = (name, label, limit) => field(label, `<textarea name="${name}" maxlength="${limit}">${escape(data[name])}</textarea>`);
  const text = (name, label) => field(label, `<input type="text" name="${name}" maxlength="150" value="${escape(data[name])}">`);
  const num = (name, label, min, required = true) => field(label, `<input type="number" inputmode="decimal" name="${name}" min="${min}" max="${name === 'people' ? 10000 : 100000}" step="${name === 'minutes' ? 'any' : 1}" ${required ? 'required' : ''} value="${escape(data[name])}">`);

  function result() {
    const result = assessWorkflow(data);
    return `<div class="assessment-output">
      <p>${escape(result.workflow)} · ${escape(result.priority)} · ${escape(result.timeline)}</p>
      ${result.description ? `<p>${escape(result.description)}</p>` : ''}
      <p class="tool-note"><strong>${result.hours === null ? 'Monthly workload unavailable' : number(result.hours, 2) + ' staff-hours per month'}</strong><br>
      ${result.hours === null ? 'Add a typical monthly volume to estimate workload.' : `Based on ${number(result.count)} occurrences per ${result.unit} × ${number(result.minutes)} staff-minutes across the team ÷ 60${result.multiplier === 1 ? '.' : ' × ' + result.multiplier + ' periods per month.'}`}</p>
      ${result.tools.length ? '<p>Current tools · ' + result.tools.map(escape).join(', ') + '</p>' : ''}
      ${result.impacts.length ? '<p>Reported friction · ' + result.impacts.map(escape).join(', ') + '</p>' : ''}
      <h3>Where to start</h3><p>${escape(result.direction)}</p>
      <h3>What to verify</h3><ul>${(result.flags.length ? result.flags : ['Review the baseline and validate access with the people doing the work.']).map((flag) => '<li>' + escape(flag) + '</li>').join('')}</ul>
      <p>${escape(result.confidence)}</p>
      <p class="fine-print">Use this estimate to guide a scoping discussion.</p>
      <div class="tool-links">${link('Discuss This Assessment', '/connect/?attach=assessment', 'primary')}<button type="button" class="button button--quiet" data-export>Export Assessment</button></div>
    </div>`;
  }

  function content() {
    if (step === 0) return select('type', 'What kind of workflow is it?', Object.entries(workTypes).map(([key, value]) => [key, value[0]])) + textarea('description', 'Describe the workflow (optional)', 1200);
    if (step === 1) return select('frequency', 'How often does it happen?', Object.entries(frequencyLabels)) +
      `<div class="field-grid" data-volume>${volume()}</div>` +
      '<p class="hint">Use the total staff time per occurrence. If two people each spend five minutes, enter ten minutes.</p>';
    if (step === 2) {
      const { hours } = assessWorkflow(data);
      return choices('Where do you see friction?', 'impacts', impacts, data.impacts) +
        '<p class="tool-note">' + (hours === null ? 'No typical monthly volume was entered.' : 'Estimated workload · ' + number(hours, 2) + ' staff-hours per month.') + '</p>';
    }
    if (step === 3) return choices('Which tools are involved?', 'tools', tools, data.tools) + '<div class="field-grid">' +
      text('source', 'Where does the input come from?') + text('destination', 'Where does the output go?') + '</div>' +
      select('access', 'Can the tools exchange data?', [['unsure', 'Unsure'], ['yes', 'Access is available'], ['no', 'Access is limited']]);
    if (step === 4) {
      const entries = (values) => values.map((title) => [title, title]);
      const yesNo = [['unsure', 'Unsure'], ['yes', 'Yes'], ['no', 'No']];
      return '<div class="field-grid">' + select('priority', 'What matters most?', entries(priorities)) + select('timeline', 'When do you want to act?', entries(timelines)) + select('standard', 'Does it follow consistent steps?', yesNo) + select('sensitive', 'Does it include sensitive information?', yesNo) + '</div>' + textarea('exceptions', 'Exceptions or approval rules (optional)', 600);
    }
    return result();
  }

  function volume() {
    const unit = frequencies[data.frequency]?.[1] ?? 'month';
    const irregular = data.frequency === 'irregular';
    return num('count', (irregular ? 'Occurrences in a typical month (optional)' : 'Occurrences per ' + unit), 0, !irregular) + num('minutes', 'Total staff-minutes per occurrence', 0) + num('people', 'People involved', 1);
  }

  function collect(form) {
    const fd = new FormData(form);
    for (const [key, value] of fd) if (key !== 'impacts' && key !== 'tools') data[key] = value;
    if (step === 2) data.impacts = fd.getAll('impacts');
    if (step === 3) data.tools = fd.getAll('tools');
    save('workflow-draft', data);
  }

  function render(focus = false) {
    save('workflow-step', step);
    root.innerHTML = `<section class="panel wizard" aria-labelledby="wizard-heading">
      <div class="panel-head"><span class="node-type">Step ${step + 1} of ${steps.length}</span><span class="node-type">${steps[step]}</span></div>
      <progress class="wizard-progress" aria-label="Assessment progress" value="${step + 1}" max="${steps.length}"></progress>
      <h2 id="wizard-heading" tabindex="-1">${steps[step] === 'Assessment' ? 'Your workflow assessment' : steps[step]}</h2>
      <form class="tool-form">${content()}<div class="wizard-nav"><button type="button" class="button button--quiet" data-back ${step ? '' : 'disabled'}>Back</button>
      ${step === 5 ? '<button type="button" class="button button--secondary" data-restart>Start over</button>' : `<button type="submit" class="button button--primary">${step === 4 ? 'View Assessment' : 'Continue'}</button>`}</div></form>
    </section>`;
    if (focus) {
      $('#wizard-heading', root).focus({ preventScroll: true });
      root.scrollIntoView({ block: 'nearest' });
    }
  }

  root.addEventListener('submit', (event) => {
    event.preventDefault();
    if (step === 5) return;
    collect(event.target);
    step++;
    if (step === 5) {
      finished = true;
      save('assessment', assessWorkflow(data));
    }
    render(true);
  });
  root.addEventListener('change', (event) => {
    if (step >= 5) return;
    const form = event.target.form;
    const previousFrequency = data.frequency;
    collect(form);
    if (step === 1 && event.target.name === 'frequency') {
      if (previousFrequency !== data.frequency) data.count = '';
      $('[data-volume]', root).innerHTML = volume();
      save('workflow-draft', data);
    }
  });
  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-back]') && step > 0) {
      if (step < 5) collect($('form', root));
      step--;
      render(true);
    }
    if (event.target.closest('[data-export]') && finished) download('sixolab-workflow-assessment.json', assessWorkflow(data));
    if (event.target.closest('[data-restart]')) {
      Object.assign(data, structuredClone(workflowDefaults));
      save('workflow-draft', data);
      step = 0;
      finished = false;
      render(true);
    }
  });

  render();
}
