import { relativeSitePath } from './paths.mjs';

export const sitePath = (path) => relativeSitePath(path, document.documentElement.dataset.root);

let configRequest;
export function loadConfig() {
  if (location.protocol === 'file:') return Promise.resolve({});
  configRequest ??= fetch(sitePath('/assets/config.json'))
    .then((response) => response.ok ? response.json() : {})
    .catch(() => ({}));
  return configRequest;
}

export const $ = (selector, root = document) => root.querySelector(selector);
export const all = (selector, root = document) => [...root.querySelectorAll(selector)];
export const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const money = (number) => 'BDT ' + new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 }).format(number);
export const number = (value, precision = 1) => new Intl.NumberFormat('en', { maximumFractionDigits: precision }).format(value);
export const arrow = '<svg class="icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';

export const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem('sixolab:' + key)) ?? fallback; }
  catch { return fallback; }
};

export const save = (key, value) => {
  try { localStorage.setItem('sixolab:' + key, JSON.stringify(value)); }
  catch { return false; }
  return true;
};

export const option = (value, text, selected) => `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${escape(text)}</option>`;
export const field = (label, input, wide = false) => `<label class="field${wide ? ' field--wide' : ''}"><span>${label}</span>${input}</label>`;
export const button = (copy, id, style = 'quiet') => `<button type="button" class="button button--${style} button--small" data-action="${id}">${copy}</button>`;
export const link = (copy, href, style = 'secondary') => `<a href="${sitePath(href)}" class="button button--${style}">${copy}${arrow}</a>`;
export const choices = (title, name, items, checked) => `<fieldset><legend>${title}</legend><div class="form-choices">${items.map((item) => `<label class="choice"><input type="checkbox" name="${name}" value="${escape(item)}"${checked.includes(item) ? ' checked' : ''}> ${escape(item)}</label>`).join('')}</div></fieldset>`;

export function download(filename, data, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(value); return true; }
    catch { /* Use a selection if the browser denies clipboard access. */ }
  }
  const field = document.createElement('textarea');
  field.value = value;
  field.style.position = 'fixed';
  field.style.left = '-100vw';
  document.body.append(field);
  field.select();
  try { return document.execCommand('copy'); }
  finally { field.remove(); }
}
