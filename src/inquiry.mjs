import { $, button, download, escape, field, number, option, read, loadConfig, sitePath } from './ui.mjs';
import { calculateScenario, CONSENT_VERSION } from './model.mjs';
import { moduleById } from './catalog.mjs';

const types = [['project', 'Business project'], ['workflow', 'Workflow assessment'], ['founder', 'Founder conversation'], ['partnership', 'Partnership']];
const names = { blueprint: 'Business blueprint', assessment: 'Workflow assessment', scenario: 'Capacity scenario', module: 'Capability' };

export function mountInquiry(root) {
  const params = new URLSearchParams(location.search);
  const available = { blueprint: read('blueprint', null), scenario: read('scenario', null), assessment: read('assessment', null) };
  if (Object.hasOwn(moduleById, params.get('module'))) available.module = { id: params.get('module') };
  const attached = new Set(params.getAll('attach').filter((key) => Object.hasOwn(available, key) && available[key]));
  if (available.module) attached.add('module');
  const descriptions = {
    blueprint: () => number(available.blueprint.nodes?.length ?? 0, 0) + ' modules selected',
    scenario: () => number(calculateScenario(available.scenario).recovered) + ' hours recovered per month in the illustrative model',
    assessment: () => available.assessment.workflow,
    module: () => moduleById[available.module.id].title,
  };

  const attachmentText = (key) => names[key] + ' · ' + descriptions[key]();
  const attachmentChoice = (key, checked) => `<label class="choice"><input type="checkbox" name="attachment" value="${key}" ${checked ? 'checked' : ''}> <span>${escape(attachmentText(key))}</span></label>`;

  root.innerHTML = `<section class="panel" aria-labelledby="inquiry-heading"><h2 class="sr-only" id="inquiry-heading" tabindex="-1">Your inquiry</h2>
  <form class="tool-form">
    ${field('Conversation type', `<select name="type">${types.map(([id, title]) => option(id, title, params.get('type') || (attached.has('assessment') ? 'workflow' : 'project'))).join('')}</select>`)}
    <div class="field-grid">
      ${field('Full name', '<input name="name" autocomplete="name" maxlength="100" required>')}
      ${field('Work email', '<input type="email" name="email" autocomplete="email" maxlength="180" required>')}
      ${field('Organization', '<input name="organization" autocomplete="organization" maxlength="120" required>')}
      ${field('Role (optional)', '<input name="role" autocomplete="organization-title" maxlength="100">')}
    </div>
    ${field('What are you working on?', '<textarea name="message" maxlength="3000" required></textarea>')}
    <div class="inquiry-context"><p>Include any context you want SIXOLAB to review.</p>
      <div data-inquiry-attachments>${Object.entries(available).filter(([, value]) => value).map(([key]) => attachmentChoice(key, attached.has(key))).join('') || '<p class="hint">Build a blueprint, complete an assessment, or explore a scenario to attach it here.</p>'}</div>
    </div>
    <label class="choice"><input type="checkbox" name="consent" required> I agree to be contacted about this inquiry and to share the context I selected.</label>
    <p class="fine-print">See the <a class="text-link" href="${sitePath('/privacy/')}">privacy notice</a> for how your information is handled.</p>
    <div hidden><label>Leave this field empty <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    <div class="tool-links"><button type="submit" class="button button--primary">Send Inquiry</button>${button('Download Draft', 'download')}</div>
    <p class="status" role="status"></p>
  </form></section>`;

  const form = $('form', root);
  const submit = $('[type="submit"]', root);
  const status = $('.status', root);
  const attachments = $('[data-inquiry-attachments]', form);
  root.addEventListener('sixolab:scenario', (event) => {
    const { scenario, attach } = event.detail;
    available.scenario = scenario;
    const checkbox = $('[value="scenario"]', attachments);
    if (checkbox) {
      $('span', checkbox.closest('label')).textContent = attachmentText('scenario');
      if (attach) checkbox.checked = true;
    } else {
      $('.hint', attachments)?.remove();
      attachments.insertAdjacentHTML('beforeend', attachmentChoice('scenario', attach));
    }
    if (attach) {
      event.preventDefault();
      if (location.hash !== '#inquiry') history.pushState(history.state, '', '#inquiry');
      root.closest('#inquiry')?.scrollIntoView();
      $('#inquiry-heading', root).focus({ preventScroll: true });
    }
  });
  let attempt = { serialized: '', id: '' };
  function payload() {
    const fd = new FormData(form);
    const values = Object.fromEntries(fd);
    delete values.attachment;
    return { ...values, consent: fd.has('consent'), consentVersion: CONSENT_VERSION, source: document.documentElement.dataset.route, context: Object.fromEntries(fd.getAll('attachment').filter((key) => Object.hasOwn(available, key)).map((key) => [key, available[key]])) };
  }

  form.addEventListener('click', (event) => {
    if (event.target.closest('[data-action="download"]')) download('sixolab-inquiry-draft.json', payload());
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    submit.disabled = true;
    status.textContent = 'Sending inquiry…';
    try {
      const dataToSend = payload();
      const serialized = JSON.stringify(dataToSend);
      if (serialized !== attempt.serialized) attempt = { serialized, id: globalThis.crypto?.randomUUID?.() || '' };
      if (!(await loadConfig()).serverAvailable) throw new Error('Online submission is unavailable. Download your draft or contact SIXOLAB on LinkedIn.');
      const response = await fetch(sitePath('/api/discovery/leads'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...dataToSend, requestId: attempt.id }) });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.reference) throw new Error(data?.error || 'Online submission is unavailable. Download your draft or contact SIXOLAB on LinkedIn.');
      status.textContent = 'Inquiry received. Reference ' + data.reference + '.';
      form.reset();
      attempt = { serialized: '', id: '' };
    } catch (error) {
      status.textContent = error.message === 'Failed to fetch' ? 'Online submission is unavailable. Download your draft or contact SIXOLAB on LinkedIn.' : error.message;
    } finally {
      submit.disabled = false;
    }
  });
}
