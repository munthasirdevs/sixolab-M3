import { $, button, escape, field, option, loadConfig, sitePath } from './ui.mjs';

export function mountStaff(root) {
  root.innerHTML = `<section class="panel"><h2>Lead inbox</h2><form class="tool-form" data-auth>${field('Staff access token', '<input name="token" type="password" required autocomplete="current-password">')}<div><button class="button button--primary" type="submit">Open Inbox</button></div></form>
  <p class="status" role="status"></p><div class="admin-list"></div><div data-lead></div></section>`;
  const list = $('.admin-list', root), details = $('[data-lead]', root), status = $('.status', root);
  let token = '', selected = '', stages = [];

  async function query(path = '', method = 'GET', body) {
    if (!(await loadConfig()).serverAvailable) throw new Error('Open the site through the SIXOLAB server to access the staff inbox.');
    const response = await fetch(sitePath('/api/admin/leads' + path), { method, headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }
  function error(err) { status.textContent = err.message || 'The request could not be completed.'; }
  async function refresh() {
    const data = await query();
    stages = data.stages;
    list.innerHTML = data.leads.length ? data.leads.map(({ id, stage, organization, name }) => `<button class="pill" type="button" data-lead-id="${id}">${escape(organization)} · ${escape(name)} · ${escape(stage)}</button>`).join('') : '<p>No inquiries yet.</p>';
  }
  function render({ lead, notes }) {
    details.innerHTML = `<div class="panel"><h3>${escape(lead.organization)}</h3><p>${escape(lead.name)} · ${escape(lead.email)} · ${escape(lead.type)}</p>
      <p class="admin-info">${escape(lead.message)}</p><p class="hint">Consent: ${escape(lead.consentVersion)} · ${escape(lead.date)}</p>
      <details><summary>Attached context</summary><pre class="admin-info">${escape(JSON.stringify(lead.context, null, 2))}</pre></details>
      <form class="tool-form" data-update><div class="field-grid">
      ${field('Stage', `<select name="stage">${stages.map((stage) => option(stage, stage, lead.stage)).join('')}</select>`)}
      ${field('Owner', `<input name="owner" maxlength="100" value="${escape(lead.owner)}">`)}
      ${field('Next action', `<input name="nextAction" maxlength="300" value="${escape(lead.nextAction)}">`)}
      ${field('Due date', `<input name="due" type="date" value="${escape(lead.due)}">`)}
      </div><div><button class="button button--primary" type="submit">Save Status</button></div></form>
      <form class="tool-form" data-note>${field('Add a note', '<textarea name="note" maxlength="1600" required></textarea>')}<div><button class="button button--quiet" type="submit">Save Note</button></div></form>
      ${notes.map((note) => `<p class="tool-note">${escape(note.body)}<br><small>${escape(note.date)}</small></p>`).join('')}
      <div class="tool-links">${button('Close Inquiry', 'close')}</div></div>`;
  }
  root.addEventListener('click', async (event) => {
    const id = event.target.closest('[data-lead-id]')?.dataset.leadId;
    if (id) {
      try {
        selected = id;
        status.textContent = '';
        const item = await query('/' + id);
        if (selected === id) render(item);
      } catch (err) { error(err); }
    }
    if (event.target.closest('[data-action="close"]')) { selected = ''; details.innerHTML = ''; }
  });
  root.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.textContent = '';
    const values = Object.fromEntries(new FormData(event.target));
    try {
      if (event.target.matches('[data-auth]')) {
        token = values.token;
        selected = '';
        details.innerHTML = '';
        list.innerHTML = '';
        await refresh();
        event.target.reset();
      } else if (selected) {
        const id = selected;
        const note = event.target.matches('[data-note]');
        const item = await query('/' + id + (note ? '/notes' : ''), note ? 'POST' : 'PATCH', values);
        if (selected === id) render(item);
        await refresh();
        status.textContent = note ? 'Note saved.' : 'Inquiry updated.';
      }
    } catch (err) { error(err); }
  });
}
