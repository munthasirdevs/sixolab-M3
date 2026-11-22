export const SCENARIO_VERSION = 1;
export const CONSENT_VERSION = '2026-11-v1';

export const scenarioFields = [
  { key: 'investment', label: 'Implementation (BDT)', initial: 150000, max: 1000000000, step: 5000 },
  { key: 'hours', label: 'Manual hours per month', initial: 120, max: 100000, step: 5 },
  { key: 'value', label: 'Staff-hour value (BDT)', initial: 350, max: 100000, step: 10 },
  { key: 'share', label: 'Automation-suitable share (%)', initial: 50, max: 100, step: 1 },
  { key: 'effectiveness', label: 'Effectiveness (%)', initial: 65, max: 100, step: 1 },
  { key: 'months', label: 'Horizon (months)', initial: 12, min: 1, max: 60, step: 1 },
];

export const scenarioDefault = Object.fromEntries(scenarioFields.map(({ key, initial }) => [key, initial]));
export function normalizeScenario(input = {}) {
  const source = input ?? {};
  return Object.fromEntries(scenarioFields.map(({ key, initial, min = 0, max }) => {
    const item = source[key];
    const value = item !== '' && (typeof item === 'string' || typeof item === 'number') ? Number(item) : initial;
    return [key, Math.min(max, Math.max(min, Number.isFinite(value) ? (key === 'months' ? Math.round(value) : value) : initial))];
  }));
}

export function calculateScenario(input) {
  const resolved = normalizeScenario(input);
  const recovered = resolved.hours * (resolved.share / 100) * (resolved.effectiveness / 100);
  const capacity = recovered * resolved.value;
  return { ...resolved, recovered, capacity, period: capacity * resolved.months, payback: capacity > 0 ? resolved.investment / capacity : null };
}

export const workTypes = {
  entry: ['Data entry or reporting', 'Review data capture, validation, deduplication, and automated reporting.'],
  leads: ['Lead management', 'Review CRM intake, lead assignment, follow-up, and ownership.'],
  approval: ['Approvals', 'Map approval stages, notifications, escalations, and the audit trail.'],
  finance: ['Finance or administration', 'Review invoice processing, reconciliation, controls, and integration.'],
  orders: ['Orders or operations', 'Review structured order capture, inventory, order status, and fulfillment.'],
  other: ['Other', 'Map the workflow with the people who do the work before choosing an implementation.'],
};
export const frequencies = { daily: [22, 'working day'], weekly: [4.33, 'week'], monthly: [1, 'month'], irregular: [1, 'typical month'] };
export const impacts = ['Time', 'Errors', 'Delay', 'Visibility', 'Scalability'];
export const tools = ['Spreadsheets', 'Email', 'WhatsApp', 'CRM', 'ERP', 'Paper', 'Custom tools', 'Other'];
export const priorities = ['Save time', 'Improve accuracy', 'Improve speed', 'Improve visibility', 'Support higher volume'];
export const timelines = ['Exploring', 'Within 3 months', 'Within 6 months', 'Later'];
export const workflowDefaults = { type: 'entry', description: '', frequency: 'weekly', count: '10', minutes: '15', people: '1', impacts: [], tools: [], priority: 'Save time', timeline: 'Exploring', standard: 'unsure', access: 'unsure', sensitive: 'unsure', exceptions: '', source: '', destination: '' };

export function assessWorkflow(input) {
  const type = Object.hasOwn(workTypes, input.type) ? input.type : 'other';
  const frequency = Object.hasOwn(frequencies, input.frequency) ? input.frequency : 'irregular';
  const [multiplier, unit] = frequencies[frequency];
  const cleanNum = (v, min, max) => v === '' || !['number', 'string'].includes(typeof v) || !Number.isFinite(Number(v)) ? null : Math.max(min, Math.min(max, Number(v)));
  const count = cleanNum(input.count, 0, 100000);
  const minutes = cleanNum(input.minutes, 0, 100000);
  const people = cleanNum(input.people, 1, 10000);
  const hours = count === null || minutes === null ? null : count * minutes * multiplier / 60;
  const selectedImpacts = Array.isArray(input.impacts) ? impacts.filter((item) => input.impacts.includes(item)) : [];
  const selectedTools = Array.isArray(input.tools) ? tools.filter((item) => input.tools.includes(item)) : [];
  const flags = [];
  let direction = workTypes[type][1];
  if (selectedTools.includes('CRM') && selectedImpacts.includes('Errors')) {
    direction = 'Audit the existing CRM configuration and the quality of records before scoping a replacement.';
  }
  if (input.standard === 'no' || (hours !== null && hours < 2)) {
    direction = 'Review and document the process first. Choose a small, repeatable step to evaluate once the process is understood.';
  }
  if (selectedTools.length > 1 && people > 1) flags.push('Review whether an integration or a shared view would reduce handoffs.');
  if (input.sensitive !== 'no') flags.push('Confirm data sensitivity, permissions, and security requirements.');
  if (input.access !== 'yes') flags.push('Verify integration access before estimating feasibility.');
  if (input.standard !== 'yes') flags.push('Capture the normal path and document the exceptions.');
  return {
    version: 1,
    type,
    workflow: workTypes[type][0],
    description: String(input.description ?? '').slice(0, 1200),
    frequency, count, minutes, people, unit, multiplier, hours,
    impacts: selectedImpacts, tools: selectedTools,
    priority: priorities.includes(input.priority) ? input.priority : priorities[0],
    timeline: timelines.includes(input.timeline) ? input.timeline : timelines[0],
    standard: ['yes', 'no', 'unsure'].includes(input.standard) ? input.standard : 'unsure',
    access: ['yes', 'no', 'unsure'].includes(input.access) ? input.access : 'unsure',
    sensitive: ['yes', 'no', 'unsure'].includes(input.sensitive) ? input.sensitive : 'unsure',
    exceptions: String(input.exceptions ?? '').slice(0, 600),
    source: String(input.source ?? '').slice(0, 150),
    destination: String(input.destination ?? '').slice(0, 150),
    direction, flags,
    confidence: selectedTools.length && input.standard === 'yes' && hours !== null ? 'Ready for an initial scoping discussion' : 'Preliminary. More workflow detail is needed.',
  };
}
